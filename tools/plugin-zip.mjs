#!/usr/bin/env node
// Builds dist/ai-core-<version>.zip from the plugin/ folder of a v* tag (ADR-0007): the tag given as the
// only argument, otherwise the highest v* tag in version order. Reachability from HEAD does not matter:
// squash merges leave a tagged branch commit outside main's history. The version is the tag's, never a
// value written in plugin.json: the zipped manifest gets it injected. Zero dependency: `git archive` zips
// the tagged tree, so neither later commits nor uncommitted edits ship.
// Run from the repository root; needs git >= 2.39 (--add-virtual-file).
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const MANIFEST = '.claude-plugin/plugin.json';
const git = args => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const fail = message => { console.error(message); process.exit(1); };

const tag = process.argv[2] ?? git(['tag', '--list', 'v*', '--sort=-v:refname']).split('\n')[0];
if (!tag) fail('no v* tag: tag the release first (git tag v<version>)');
const version = tag.slice(1);

let manifest;
try {
  manifest = JSON.parse(git(['show', `${tag}:plugin/${MANIFEST}`]));
} catch {
  fail(`no plugin/${MANIFEST} at ${tag}`);
}
const { name, version: _ignored, ...rest } = manifest;
const stamped = JSON.stringify({ name, version, ...rest }, null, 2);

mkdirSync('dist', { recursive: true });
const out = join('dist', `ai-core-${version}.zip`);
execFileSync('git', ['archive', '--format=zip', '-o', out, `--add-virtual-file=${MANIFEST}:${stamped}\n`,
  `${tag}:plugin`, '--', `:!${MANIFEST}`]);
console.log(`${out} written from ${tag}:plugin`);
