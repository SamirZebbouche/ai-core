// kb upstream: what the base's local branch must integrate from an official ref (ADR-0007 §6).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const KB = join(dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'kb.mjs');

const practiceText = (id, version, rule) => `---
id: ${id}
title: Title
version: ${version}
delivery: on-demand
origin: o
description: Use when needed.
---

## Rule
${rule}

## Why
W.

## When to apply
A.
`;

// main: git-a v1, tools/x.txt, CATALOG.md. local (from main): git-a v2, new my-new v1, CATALOG.md c2.
// main then: git-a v2 (another rule), tools/x.txt changed, CATALOG.md c2 (the same change).
function withDivergedBase(fn) {
  const base = mkdtempSync(join(tmpdir(), 'kb-upstream-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=kb', '-c', 'user.email=kb@example.invalid', ...args], { cwd: base, encoding: 'utf8', stdio: 'pipe' }).trim();
  const write = (path, text) => writeFileSync(join(base, path), text);
  const commit = message => { git('add', '-A'); git('commit', '-q', '-m', message); };
  try {
    mkdirSync(join(base, 'practices'));
    mkdirSync(join(base, 'tools'));
    git('init', '-q', '-b', 'main');
    write('practices/git-a.md', practiceText('git-a', 1, 'Rule.'));
    write('tools/x.txt', '1\n');
    write('CATALOG.md', 'c1\n');
    commit('start');
    git('switch', '-q', '-c', 'local');
    write('practices/git-a.md', practiceText('git-a', 2, 'Local rule.'));
    write('practices/my-new.md', practiceText('my-new', 1, 'Mine.'));
    write('CATALOG.md', 'c2\n');
    commit('local harvest');
    git('switch', '-q', 'main');
    write('practices/git-a.md', practiceText('git-a', 2, 'Official rule.'));
    write('tools/x.txt', '2\n');
    write('CATALOG.md', 'c2\n');
    commit('official');
    git('switch', '-q', 'local');
    const kb = (...args) => spawnSync(process.execPath, [KB, ...args], { cwd: base, encoding: 'utf8' });
    return fn({ kb, mergeBase: git('merge-base', 'HEAD', 'main') });
  } finally {
    rmSync(base, { recursive: true, force: true });
  }
}

test('Should_ReportBranchCountsAndTheSideOfEachChangedPath_When_LocalAndRefDiverged', () => {
  withDivergedBase(({ kb, mergeBase }) => {
    const r = kb('upstream', 'main', '--json');
    assert.equal(r.status, 0, r.stderr);
    const report = JSON.parse(r.stdout);
    assert.deepEqual({ ...report, rows: undefined }, { branch: 'local', ref: 'main', ahead: 1, behind: 1, mergeBase, rows: undefined });
    assert.deepEqual(report.rows, [
      { path: 'CATALOG.md', side: 'same', local: 'M', official: 'M' },
      { path: 'practices/git-a.md', side: 'both', local: 'M', official: 'M', id: 'git-a', versions: { base: 1, local: 2, official: 2, merged: 3 } },
      { path: 'practices/my-new.md', side: 'local', local: 'A', official: null, id: 'my-new', versions: { base: null, local: 1, official: null } },
      { path: 'tools/x.txt', side: 'official', local: null, official: 'M' },
    ]);
  });
});

test('Should_PrintOneLinePerPathWithTheMergedVersion_When_NotJson', () => {
  withDivergedBase(({ kb }) => {
    const r = kb('upstream', 'main');
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^local: 1 ahead, 1 behind main \(merge base [0-9a-f]{7,}\)/);
    assert.match(r.stdout, /^both\s+practices\/git-a\.md\s+v1 → local v2, official v2; merged v3$/m);
    assert.match(r.stdout, /^official\s+tools\/x\.txt$/m);
  });
});

test('Should_FailWithUsage_When_TheRefIsMissingOrUnknown', () => {
  withDivergedBase(({ kb }) => {
    assert.equal(kb('upstream').status, 2);
    const r = kb('upstream', 'no-such-ref');
    assert.equal(r.status, 2);
    assert.match(r.stderr, /no-such-ref/);
  });
});
