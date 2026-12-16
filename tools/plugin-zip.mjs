#!/usr/bin/env node
// Builds dist/ai-core-<version>.zip from the committed plugin/ folder (ADR-0007). Zero dependency:
// `git archive` zips the tree at HEAD, so uncommitted edits never ship. Run from the repository root.
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const MANIFEST = 'plugin/.claude-plugin/plugin.json';

let version;
try {
  version = JSON.parse(execFileSync('git', ['show', `HEAD:${MANIFEST}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })).version;
} catch {
  version = undefined;
}
if (!version) {
  console.error(`no committed ${MANIFEST} with a version at HEAD`);
  process.exit(1);
}

mkdirSync('dist', { recursive: true });
const out = join('dist', `ai-core-${version}.zip`);
execFileSync('git', ['archive', '--format=zip', '-o', out, 'HEAD:plugin']);
console.log(`${out} written from HEAD:plugin`);
