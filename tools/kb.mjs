#!/usr/bin/env node
// Orchestrator: the only place doing IO. Pure logic lives in tools/lib/.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parsePractice, validatePractice } from './lib/practice.mjs';

const USAGE = `usage: node tools/kb.mjs <command>

commands:
  validate [dir]   check every practice against the format (default dir: practices)`;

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

const commands = { validate };
const [name, ...args] = process.argv.slice(2);
if (!commands[name]) {
  console.error(USAGE);
  process.exit(2);
}
process.exit(commands[name](...args));
