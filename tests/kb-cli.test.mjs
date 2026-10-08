import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const KB = join(dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'kb.mjs');
const run = (...args) => spawnSync(process.execPath, [KB, ...args], { encoding: 'utf8' });

const VALID = `---
id: git-sample
title: Sample
version: 1
delivery: on-demand
origin: personal practice
description: Use when testing.
---

## Rule
R.

## Why
W.

## When to apply
A.
`;

function withPractices(files, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'kb-'));
  try {
    for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('Should_ExitZero_When_AllPracticesAreValid', () => {
  withPractices({ 'git-sample.md': VALID }, dir => {
    const r = run('validate', dir);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /1 practice/);
  });
});

test('Should_ExitOneAndNameTheFile_When_APracticeIsInvalid', () => {
  withPractices({ 'git-sample.md': VALID, 'wrong-name.md': VALID }, dir => {
    const r = run('validate', dir);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /wrong-name\.md: .*file name/);
  });
});

test('Should_ExitOne_When_FileHasNoFrontmatter', () => {
  withPractices({ 'broken.md': '## Rule\nNothing.\n' }, dir => {
    const r = run('validate', dir);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /broken\.md: .*frontmatter/);
  });
});

test('Should_ExitTwoWithUsage_When_CommandIsUnknown', () => {
  const r = run('nope');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage/i);
});
