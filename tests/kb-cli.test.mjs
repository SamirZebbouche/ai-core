import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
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

test('Should_ExitZero_When_NoLeakIsFound', () => {
  withPractices({ 'git-sample.md': VALID }, dir => {
    const r = run('leak-check', dir);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /no leak/i);
  });
});

test('Should_ExitOneWithLocation_When_AGenericPatternMatches', () => {
  withPractices({ 'git-sample.md': VALID.replace('R.', 'Call 10.0.0.1 first.') }, dir => {
    const r = run('leak-check', dir);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /git-sample\.md:11:\d+ ipv4 "10\.0\.0\.1"/);
  });
});

test('Should_ReportForbiddenTerm_When_TermsFileIsGiven', () => {
  withPractices({ 'git-sample.md': VALID.replace('R.', 'Built for Globex.'), 'terms.txt': '# private\nglobex\n' }, dir => {
    const r = run('leak-check', '--terms', join(dir, 'terms.txt'), join(dir, 'git-sample.md'));
    assert.equal(r.status, 1);
    assert.match(r.stderr, /term "Globex"/);
  });
});

test('Should_ExitTwo_When_NoPathIsGiven', () => {
  const r = run('leak-check');
  assert.equal(r.status, 2);
});

test('Should_WriteCatalog_When_CatalogCommandRuns', () => {
  withPractices({ 'git-sample.md': VALID }, dir => {
    const out = join(dir, 'CATALOG.md');
    const r = run('catalog', dir, out);
    assert.equal(r.status, 0, r.stderr);
    assert.match(readFileSync(out, 'utf8'), /\[git-sample\]\(practices\/git-sample\.md\)/);
  });
});

test('Should_ExitOne_When_CatalogIsOutdatedInCheckMode', () => {
  withPractices({ 'git-sample.md': VALID, 'CATALOG.md': '# stale\n' }, dir => {
    const r = run('catalog', '--check', dir, join(dir, 'CATALOG.md'));
    assert.equal(r.status, 1);
    assert.match(r.stderr, /out of date/);
  });
});

test('Should_ExitZero_When_CatalogIsUpToDateInCheckMode', () => {
  withPractices({ 'git-sample.md': VALID }, dir => {
    const out = join(dir, 'CATALOG.md');
    run('catalog', dir, out);
    const r = run('catalog', '--check', dir, out);
    assert.equal(r.status, 0, r.stderr);
  });
});

test('Should_ListAgentsStampedAndLocalRules_When_InventoryRunsOnAProject', () => {
  const project = mkdtempSync(join(tmpdir(), 'kb-project-'));
  try {
    mkdirSync(join(project, '.claude', 'skills', 'deploy'), { recursive: true });
    writeFileSync(join(project, 'CLAUDE.md'), '# Project\r\n\r\n<!-- ai-core:git-a@v2 -->\r\n## A\r\n<!-- /ai-core:git-a -->\r\n');
    writeFileSync(join(project, '.claude', 'skills', 'deploy', 'SKILL.md'), '---\nname: deploy\ndescription: Deploy.\n---\n');
    writeFileSync(join(project, 'README.md'), 'not a rule file');
    const r = run('inventory', project, '--json');
    assert.equal(r.status, 0, r.stderr);
    const result = JSON.parse(r.stdout);
    assert.deepEqual(result.agents.map(a => a.agent), ['claude']);
    assert.deepEqual(result.stamped, [{ id: 'git-a', version: 2, path: 'CLAUDE.md' }]);
    assert.deepEqual(result.local.map(l => l.path), ['CLAUDE.md', '.claude/skills/deploy/SKILL.md']);
    const text = run('inventory', project);
    assert.match(text.stdout, /git-a@v2 {2}CLAUDE\.md/);
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test('Should_ExitTwoWithUsage_When_CommandIsUnknown', () => {
  const r = run('nope');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage/i);
});
