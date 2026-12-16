// CLI commands that read the base's git history: status, apply (update path), check-versions.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePractice } from '../tools/lib/practice.mjs';
import { renderSkill } from '../tools/lib/render.mjs';

const KB = join(dirname(fileURLToPath(import.meta.url)), '..', 'tools', 'kb.mjs');

const practiceText = (version, rule) => `---
id: git-a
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

function withBase(fn) {
  const base = mkdtempSync(join(tmpdir(), 'kb-base-'));
  const project = mkdtempSync(join(tmpdir(), 'kb-target-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=kb', '-c', 'user.email=kb@example.invalid', ...args], { cwd: base, stdio: 'pipe' });
  const commit = (version, rule) => {
    writeFileSync(join(base, 'practices', 'git-a.md'), practiceText(version, rule));
    git('add', '.');
    git('commit', '-q', '-m', `v${version}`);
  };
  const kb = (...args) => spawnSync(process.execPath, [KB, ...args], { cwd: base, encoding: 'utf8' });
  try {
    mkdirSync(join(base, 'practices'));
    git('init', '-q');
    commit(1, 'Rule.');
    return fn({ base, project, commit, kb });
  } finally {
    rmSync(base, { recursive: true, force: true });
    rmSync(project, { recursive: true, force: true });
  }
}

const installV1 = (project, edit = s => s) => {
  mkdirSync(join(project, '.claude', 'skills', 'git-a'), { recursive: true });
  writeFileSync(join(project, '.claude', 'skills', 'git-a', 'SKILL.md'), edit(renderSkill(parsePractice(practiceText(1, 'Rule.')), 'Our note.')));
};

test('Should_ReportUpdate_When_BaseMovedOnAndProjectIsUntouched', () => {
  withBase(({ project, commit, kb }) => {
    installV1(project);
    commit(2, 'Rule, improved.');
    const r = kb('status', project, '--json');
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout).map(s => [s.id, s.installed, s.base, s.state]), [['git-a', 1, 2, 'update']]);
  });
});

test('Should_ApplyTheUpdateKeepingTheLocalNote_When_PlanSelectsAnUpdatablePractice', () => {
  withBase(({ base, project, commit, kb }) => {
    installV1(project);
    commit(2, 'Rule, improved.');
    const plan = join(base, '..', `${Date.now()}-update.json`);
    writeFileSync(plan, JSON.stringify({ agents: ['claude'], practices: [{ id: 'git-a' }] }));
    try {
      const r = kb('apply', '--plan', plan, '--project', project);
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, /-<!-- ai-core:git-a@v1 -->\n\+<!-- ai-core:git-a@v2 -->/);
      assert.match(r.stdout, /\+Rule, improved\./);
      assert.doesNotMatch(r.stdout, /[-+]Our note\./);
    } finally {
      rmSync(plan, { force: true });
    }
  });
});

test('Should_ReportConflict_When_BothSidesChanged', () => {
  withBase(({ project, commit, kb }) => {
    installV1(project, s => s.replace('Rule.', 'Rule, our way.'));
    commit(2, 'Rule, improved.');
    assert.equal(JSON.parse(kb('status', project, '--json').stdout)[0].state, 'conflict');
  });
});

test('Should_ShowOriginToProjectAndOriginToBaseDiffs_When_ArbitratingAConflict', () => {
  withBase(({ project, commit, kb }) => {
    installV1(project, s => s.replace('Rule.', 'Rule, our way.'));
    commit(2, 'Rule, improved.');
    const r = kb('diff', project, 'git-a');
    assert.equal(r.status, 0, r.stderr);
    const [projectSide, baseSide] = r.stdout.split('+++ b/base');
    assert.match(projectSide, /\+\+\+ b\/project.*\n[\s\S]*\+Rule, our way\./);
    assert.match(baseSide, /\+Rule, improved\./);
  });
});

test('Should_FailVersionCheck_When_CanonicalChangesWithoutBump', () => {
  withBase(({ base, kb }) => {
    writeFileSync(join(base, 'practices', 'git-a.md'), practiceText(1, 'Rule, silently changed.'));
    const r = kb('check-versions', 'HEAD');
    assert.equal(r.status, 1);
    assert.match(r.stderr, /git-a: canonical part changed without a version bump/);
    writeFileSync(join(base, 'practices', 'git-a.md'), practiceText(2, 'Rule, silently changed.'));
    assert.equal(kb('check-versions', 'HEAD').status, 0);
  });
});

test('Should_ReadTheBaseHistory_When_StatusRunsFromTheProjectWithBase', () => {
  withBase(({ base, project, commit }) => {
    installV1(project);
    commit(2, 'Rule, improved.');
    const r = spawnSync(process.execPath, [KB, 'status', '.', '--json', '--base', base], { cwd: project, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout).map(s => [s.id, s.installed, s.base, s.state]), [['git-a', 1, 2, 'update']]);
  });
});

test('Should_CheckVersionsAgainstTheBaseHistory_When_RunFromAnotherFolderWithBase', () => {
  withBase(({ base, project }) => {
    writeFileSync(join(base, 'practices', 'git-a.md'), practiceText(1, 'Rule, silently changed.'));
    const r = spawnSync(process.execPath, [KB, 'check-versions', 'HEAD', '--base', base], { cwd: project, encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /git-a: canonical part changed without a version bump/);
  });
});
