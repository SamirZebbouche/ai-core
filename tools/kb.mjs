#!/usr/bin/env node
// Orchestrator: the only place doing IO. Pure logic lives in tools/lib/.
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, resolve, relative, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { statusOf, versionBumpErrors, renderAs, typeOf } from './lib/versions.mjs';
import { planChanges, activationReminders, choiceReminders } from './lib/plan.mjs';
import { unifiedDiff } from './lib/diff.mjs';
import { inventory, ruleFileKind, findStampedBlocks, importsOf, RULE_LOCATIONS } from './lib/installed.mjs';
import { parsePractice, validatePractice, normalizeEol } from './lib/practice.mjs';
import { scanText, parseTerms } from './lib/leak.mjs';
import { renderCatalog } from './lib/catalog.mjs';
import { projectChoices } from './lib/choices.mjs';
import { upstreamRows } from './lib/upstream.mjs';
import { NO_LOCAL_NOTES } from './lib/render.mjs';

const USAGE = `usage: node tools/kb.mjs <command>

commands:
  validate [dir]                          check every practice against the format (default dir: practices)
  leak-check [--terms <file>]... <path>...  scan files or directories for generic leak patterns and
                                          forbidden terms (one per line, # comments); exit 1 on any finding
  catalog [--check] [dir] [out]           write CATALOG.md from the practices (defaults: practices, CATALOG.md);
                                          --check exits 1 when it is out of date
  inventory <project> [--json]            list the project's agent rule files: detected agents, stamped
                                          practices, local (unstamped) rules — read-only
  apply --plan <plan.json> --project <dir> [--write]
                                          show the exact diff of installing the plan; --write writes it
                                          (plan: {"agents": [...], "practices": [{"id", "local"?, "resolve"?}]};
                                          resolve "take-base" overwrites a project edit)
  status <project> [--json]               state of each installed practice: up-to-date, update, amended,
                                          conflict, orphan, unknown-origin (origin read from git history)
  diff <project> <id>                     for arbitration: diff origin → project and origin → base
  choices <project> [--json]              each installed practice with options and the project's choice:
                                          declared, undeclared or inconsistent across agent files
  check-versions <ref>                    fail when a practice's canonical part changed since <ref> without
                                          a version bump (CI)
  upstream <ref> [--json]                 for the logical merge of <ref> into the base's local branch: commits
                                          ahead and behind, and each path changed since the merge base by
                                          side (official, local, same, both), with practice versions

options:
  --base <dir>                            the ai-core folder whose practices, catalogue and git history are
                                          read (default: the current folder); project paths stay relative
                                          to the current folder`;

// The base: where practices, CATALOG.md and the practices' git history are read (set by --base).
let BASE = '.';
const inBase = path => join(BASE, path);

// Practice <id> as it was at version <n>: the newest first-parent commit of HEAD where it had that version.
function makeOriginOf() {
  const cache = new Map();
  return (id, version) => {
    const key = `${id}@${version}`;
    if (cache.has(key)) return cache.get(key);
    let found = null;
    try {
      const file = `practices/${id}.md`;
      const hashes = execFileSync('git', ['log', '--first-parent', '--format=%H', 'HEAD', '--', file], { encoding: 'utf8', cwd: BASE }).split('\n').filter(Boolean);
      for (const hash of hashes) {
        const practice = parsePractice(execFileSync('git', ['show', `${hash}:${file}`], { encoding: 'utf8', cwd: BASE, stdio: ['ignore', 'pipe', 'ignore'] }));
        if (Number(practice.meta.version) === version) {
          found = practice;
          break;
        }
      }
    } catch {
      found = null;
    }
    cache.set(key, found);
    return found;
  };
}

function listFiles(path) {
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).sort().flatMap(entry => listFiles(join(path, entry)));
}

function validate(dir = inBase('practices')) {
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
  const [dir = inBase('practices'), out = inBase('CATALOG.md')] = check ? args.slice(1) : args;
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

  // Follow Claude Code `@path` imports (relative to the importing file, inside the project, 5 hops max).
  const seen = new Set(files.map(f => f.path));
  let frontier = files.filter(f => ruleFileKind(f.path)?.agents.includes('claude') && ruleFileKind(f.path).type === 'instructions');
  for (let hop = 0; hop < 5 && frontier.length; hop++) {
    const next = [];
    for (const file of frontier) {
      for (const target of importsOf(file.text)) {
        const rel = relative(project, resolve(project, dirname(file.path), target)).replace(/\\/g, '/');
        if (rel.startsWith('..') || seen.has(rel) || !isFile(rel)) continue;
        seen.add(rel);
        const imported = { path: rel, text: readFileSync(join(project, rel), 'utf8'), kind: { type: 'instructions', agents: ['claude'] } };
        files.push(imported);
        next.push(imported);
      }
    }
    frontier = next;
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

function loadPractices(dir = inBase('practices')) {
  const practices = new Map();
  for (const file of readdirSync(dir).filter(f => f.endsWith('.md'))) {
    const practice = parsePractice(readFileSync(join(dir, file), 'utf8'));
    practices.set(practice.meta.id, practice);
  }
  return practices;
}

function option(args, name) {
  const at = args.indexOf(name);
  return at === -1 ? undefined : args[at + 1];
}

function apply(...args) {
  const planFile = option(args, '--plan');
  const project = option(args, '--project');
  if (!planFile || !project || !isDirectory(project)) {
    console.error(USAGE);
    return 2;
  }
  let changes;
  let reminders;
  try {
    const plan = JSON.parse(readFileSync(planFile, 'utf8'));
    const practices = loadPractices();
    const readFile = rel => (existsSync(join(project, rel)) ? readFileSync(join(project, rel), 'utf8') : null);
    changes = planChanges({ plan, practices, readFile, originOf: makeOriginOf() });
    const installedLocals = new Map();
    for (const { text } of readRuleFiles(project)) {
      for (const block of findStampedBlocks(text)) if (block.local) installedLocals.set(block.id, block.local);
    }
    reminders = [...choiceReminders(plan, practices, installedLocals), ...activationReminders(plan, practices)];
  } catch (e) {
    console.error(e.message);
    return 1;
  }
  const remind = () => reminders.forEach(r => console.log(`⚠ ${r}`));
  if (!changes.length) {
    console.log('no change: the project already matches the plan');
    remind();
    return 0;
  }
  for (const c of changes) process.stdout.write(unifiedDiff(c.path, c.before, c.after));
  if (!args.includes('--write')) {
    console.log(`\n${changes.length} file${changes.length === 1 ? '' : 's'} would change (dry run: add --write after the human's GO)`);
    remind();
    return 0;
  }
  for (const c of changes) {
    mkdirSync(dirname(join(project, c.path)), { recursive: true });
    writeFileSync(join(project, c.path), c.after);
  }
  console.log(`\n${changes.length} file${changes.length === 1 ? '' : 's'} written`);
  remind();
  return 0;
}

function status(project, ...flags) {
  if (!project || !isDirectory(project)) {
    console.error(USAGE);
    return 2;
  }
  const rows = statusOf({ files: readRuleFiles(project), practices: loadPractices(), originOf: makeOriginOf() });
  if (flags.includes('--json')) {
    console.log(JSON.stringify(rows, null, 2));
    return 0;
  }
  if (!rows.length) console.log('no stamped practice in this project');
  for (const r of rows) console.log(`${r.state.padEnd(15)} ${r.id}  v${r.installed} → base ${r.base === null ? '—' : `v${r.base}`}  ${r.path}`);
  return 0;
}

function checkVersions(ref) {
  if (!ref) {
    console.error(USAGE);
    return 2;
  }
  const errors = [];
  for (const [id, after] of loadPractices()) {
    let before;
    try {
      before = parsePractice(execFileSync('git', ['show', `${ref}:practices/${id}.md`], { encoding: 'utf8', cwd: BASE, stdio: ['ignore', 'pipe', 'ignore'] }));
    } catch {
      continue; // new practice
    }
    errors.push(...versionBumpErrors(before, after));
  }
  for (const e of errors) console.error(e);
  if (errors.length) return 1;
  console.log(`versions consistent with ${ref}`);
  return 0;
}

function diff(project, id) {
  if (!project || !id || !isDirectory(project)) {
    console.error(USAGE);
    return 2;
  }
  const base = loadPractices().get(id);
  const originOf = makeOriginOf();
  let shown = 0;
  for (const { path, text: raw } of readRuleFiles(project)) {
    const text = normalizeEol(raw);
    const block = findStampedBlocks(text).find(b => b.id === id);
    if (!block) continue;
    const type = typeOf(path);
    const origin = base && Number(base.meta.version) === block.version ? base : originOf(id, block.version);
    if (!origin) {
      console.error(`${path}: ${id}@v${block.version} not found in the base history`);
      continue;
    }
    const originText = renderAs(type, origin, block.local);
    const installed = type === 'skill' ? text : text.slice(block.start, block.end);
    console.log(`# ${path} — ${id}: origin v${block.version} → project (the project's edits)`);
    process.stdout.write(unifiedDiff('project', originText, installed).replace('--- a/project', `--- a/origin-v${block.version}`) || '(no project edit)\n');
    console.log(`# ${path} — ${id}: origin v${block.version} → base${base ? ` v${base.meta.version}` : ' (removed)'}`);
    process.stdout.write(base ? unifiedDiff('base', originText, renderAs(type, base, block.local)).replace('--- a/base', `--- a/origin-v${block.version}`) || '(no base change)\n' : '');
    shown++;
  }
  if (!shown) console.log(`${id} is not installed in this project`);
  return 0;
}

function choices(project, ...flags) {
  if (!project || !isDirectory(project)) {
    console.error(USAGE);
    return 2;
  }
  const rows = projectChoices({ files: readRuleFiles(project), practices: loadPractices() });
  if (flags.includes('--json')) {
    console.log(JSON.stringify(rows, null, 2));
    return 0;
  }
  if (!rows.length) console.log('no choice practice installed in this project');
  for (const r of rows) {
    console.log(`${r.state.padEnd(13)}${r.id}`);
    for (const { path, local } of r.files) console.log(`  ${path}: ${local && local !== NO_LOCAL_NOTES ? local.split('\n').join(' / ') : '—'}`);
  }
  return 0;
}

function upstream(ref, ...flags) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', cwd: BASE, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  if (!ref) {
    console.error(USAGE);
    return 2;
  }
  let mergeBase;
  try {
    mergeBase = git('merge-base', 'HEAD', ref);
  } catch {
    console.error(`unknown ref or no common history with HEAD: ${ref}`);
    return 2;
  }
  const changes = to => new Map(git('diff', '--no-renames', '--name-status', mergeBase, to).split('\n').filter(Boolean)
    .map(line => { const [status, path] = line.split('\t'); return [path, status[0]]; }));
  const blob = (rev, path) => { try { return git('rev-parse', `${rev}:${path}`); } catch { return null; } };
  const version = (rev, path) => {
    try {
      return Number(parsePractice(git('show', `${rev}:${path}`)).meta.version) || null;
    } catch {
      return null;
    }
  };
  const [local, official] = [changes('HEAD'), changes(ref)];
  const same = new Set([...local.keys()].filter(path => official.has(path) && blob('HEAD', path) === blob(ref, path)));
  const rows = upstreamRows({ local, official, same,
    versionsOf: path => ({ base: version(mergeBase, path), local: version('HEAD', path), official: version(ref, path) }) });
  const report = { branch: git('branch', '--show-current'), ref,
    ahead: Number(git('rev-list', '--count', `${ref}..HEAD`)), behind: Number(git('rev-list', '--count', `HEAD..${ref}`)),
    mergeBase, rows };
  if (flags.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
    return 0;
  }
  const v = n => (n === null ? '—' : `v${n}`);
  console.log(`${report.branch}: ${report.ahead} ahead, ${report.behind} behind ${ref} (merge base ${mergeBase.slice(0, 7)})`);
  for (const row of rows) {
    const { base, local: mine, official: theirs, merged } = row.versions ?? {};
    const versions = !row.versions ? ''
      : `  ${v(base)} → local ${v(mine)}, official ${v(theirs)}${row.side === 'both' ? `; merged v${merged}` : ''}`;
    console.log(`${row.side.padEnd(9)} ${row.path}${versions}`);
  }
  return 0;
}

const commands = { validate, 'leak-check': leakCheck, catalog, inventory: inventoryCommand, apply, status, diff, choices, 'check-versions': checkVersions, upstream };
const [name, ...rest] = process.argv.slice(2);
const baseAt = rest.indexOf('--base');
if (baseAt !== -1) {
  BASE = rest[baseAt + 1];
  rest.splice(baseAt, 2);
}
if (!commands[name] || !BASE || !isDirectory(BASE)) {
  console.error(USAGE);
  process.exit(2);
}
process.exit(commands[name](...rest));
