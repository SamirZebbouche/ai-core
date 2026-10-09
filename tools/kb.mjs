#!/usr/bin/env node
// Orchestrator: the only place doing IO. Pure logic lives in tools/lib/.
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { inventory, ruleFileKind, RULE_LOCATIONS } from './lib/installed.mjs';
import { parsePractice, validatePractice, normalizeEol } from './lib/practice.mjs';
import { scanText, parseTerms } from './lib/leak.mjs';
import { renderCatalog } from './lib/catalog.mjs';

const USAGE = `usage: node tools/kb.mjs <command>

commands:
  validate [dir]                          check every practice against the format (default dir: practices)
  leak-check [--terms <file>]... <path>...  scan files or directories for generic leak patterns and
                                          forbidden terms (one per line, # comments); exit 1 on any finding
  catalog [--check] [dir] [out]           write CATALOG.md from the practices (defaults: practices, CATALOG.md);
                                          --check exits 1 when it is out of date
  inventory <project> [--json]            list the project's agent rule files: detected agents, stamped
                                          practices, local (unstamped) rules — read-only`;

function listFiles(path) {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).sort().flatMap(entry => listFiles(join(path, entry)));
}

function validate(dir = 'practices') {
  const files = readdirSync(dir).filter(f => f.endsWith('.md')).sort();
  let failures = 0;
  for (const file of files) {
    let errors;
    try {
      errors = validatePractice(parsePractice(readFileSync(join(dir, file), 'utf8')), file);
    } catch (e) {
      errors = [e.message];
    }
    for (const error of errors) console.error(`${file}: ${error}`);
    if (errors.length) failures++;
  }
  if (failures) {
    console.error(`${failures} of ${files.length} practices invalid`);
    return 1;
  }
  console.log(`${files.length} practice${files.length === 1 ? '' : 's'} valid`);
  return 0;
}

function leakCheck(...args) {
  const terms = [];
  const paths = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--terms') terms.push(...parseTerms(readFileSync(args[++i], 'utf8')));
    else paths.push(args[i]);
  }
  if (!paths.length) {
    console.error(USAGE);
    return 2;
  }
  const files = paths.flatMap(listFiles);
  let count = 0;
  for (const file of files) {
    for (const f of scanText(readFileSync(file, 'utf8'), { terms })) {
      console.error(`${file}:${f.line}:${f.column} ${f.rule} "${f.match}"`);
      count++;
    }
  }
  if (count) {
    console.error(`${count} finding${count === 1 ? '' : 's'}: stop, rewrite, check again`);
    return 1;
  }
  console.log(`no leak found in ${files.length} file${files.length === 1 ? '' : 's'}`);
  return 0;
}

function catalog(...args) {
  const check = args[0] === '--check';
  const [dir = 'practices', out = 'CATALOG.md'] = check ? args.slice(1) : args;
  const files = readdirSync(dir).filter(f => f.endsWith('.md') && resolve(dir, f) !== resolve(out)).sort();
  let practices;
  try {
    practices = files.map(f => parsePractice(readFileSync(join(dir, f), 'utf8')));
  } catch (e) {
    console.error(`cannot read practices (${e.message}): run validate first`);
    return 1;
  }
  const content = renderCatalog(practices);
  if (check) {
    const current = existsSync(out) ? normalizeEol(readFileSync(out, 'utf8')) : '';
    if (current !== content) {
      console.error(`${out} is out of date: run node tools/kb.mjs catalog`);
      return 1;
    }
    console.log(`${out} is up to date`);
    return 0;
  }
  writeFileSync(out, content);
  console.log(`${out} written (${practices.length} practices)`);
  return 0;
}

// Reads every agent rule file of a project, as { path (forward slashes, relative), text }.
function readRuleFiles(project) {
  const files = [];
  const add = rel => files.push({ path: rel, text: readFileSync(join(project, rel), 'utf8') });
  const isFile = rel => existsSync(join(project, rel)) && statSync(join(project, rel)).isFile();
  const isDir = rel => existsSync(join(project, rel)) && statSync(join(project, rel)).isDirectory();

  for (const rel of RULE_LOCATIONS.files) if (isFile(rel)) add(rel);
  for (const dir of RULE_LOCATIONS.ruleDirs) {
    if (!isDir(dir)) continue;
    for (const file of listFiles(join(project, dir))) {
      const rel = relative(project, file).replace(/\\/g, '/');
      if (ruleFileKind(rel)) add(rel);
    }
  }
  for (const dir of RULE_LOCATIONS.skillDirs) {
    if (!isDir(dir)) continue;
    for (const name of readdirSync(join(project, dir)).sort()) {
      const rel = `${dir}/${name}/SKILL.md`;
      if (isFile(rel)) add(rel);
    }
  }
  return files;
}

function inventoryCommand(project, ...flags) {
  if (!project || !isDirectory(project)) {
    console.error(USAGE);
    return 2;
  }
  const result = inventory(readRuleFiles(project));
  if (flags.includes('--json')) {
    console.log(JSON.stringify(result, null, 2));
    return 0;
  }
  console.log('Agents (evidence — a suggestion, the targets are chosen explicitly):');
  for (const a of result.agents) console.log(`  ${a.agent}  ${a.evidence.join(', ')}`);
  console.log('Stamped practices:');
  for (const s of result.stamped) console.log(`  ${s.id}@v${s.version}  ${s.path}`);
  console.log('Local rules (unstamped):');
  for (const l of result.local) {
    console.log(l.type === 'skill' ? `  skill ${l.name}  ${l.path} — ${l.description}` : `  ${l.path}  ${l.headings.map(h => `# ${h}`).join(' · ')}`);
  }
  return 0;
}

const isDirectory = path => existsSync(path) && statSync(path).isDirectory();

const commands = { validate, 'leak-check': leakCheck, catalog, inventory: inventoryCommand };
const [name, ...args] = process.argv.slice(2);
if (!commands[name]) {
  console.error(USAGE);
  process.exit(2);
}
process.exit(commands[name](...args));
