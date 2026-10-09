#!/usr/bin/env node
// Orchestrator: the only place doing IO. Pure logic lives in tools/lib/.
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parsePractice, validatePractice, normalizeEol } from './lib/practice.mjs';
import { scanText, parseTerms } from './lib/leak.mjs';
import { renderCatalog } from './lib/catalog.mjs';

const USAGE = `usage: node tools/kb.mjs <command>

commands:
  validate [dir]                          check every practice against the format (default dir: practices)
  leak-check [--terms <file>]... <path>...  scan files or directories for generic leak patterns and
                                          forbidden terms (one per line, # comments); exit 1 on any finding
  catalog [--check] [dir] [out]           write CATALOG.md from the practices (defaults: practices, CATALOG.md);
                                          --check exits 1 when it is out of date`;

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

const commands = { validate, 'leak-check': leakCheck, catalog };
const [name, ...args] = process.argv.slice(2);
if (!commands[name]) {
  console.error(USAGE);
  process.exit(2);
}
process.exit(commands[name](...args));
