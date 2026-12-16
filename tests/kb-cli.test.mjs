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

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function withProject(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'kb-apply-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('Should_PrintDiffAndWriteNothing_When_ApplyRunsWithoutWrite', () => {
  withProject(dir => {
    writeFileSync(join(dir, 'CLAUDE.md'), '# Project\n');
    const plan = join(dir, '..', `${Date.now()}-plan.json`);
    writeFileSync(plan, JSON.stringify({ agents: ['claude'], practices: [{ id: 'git-action-gate', local: 'Level: `commit`' }, { id: 'git-commit' }] }));
    try {
      const r = spawnSync(process.execPath, [KB, 'apply', '--plan', plan, '--project', dir], { encoding: 'utf8', cwd: ROOT });
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, /\+<!-- ai-core:git-action-gate@v\d+ -->/);
      assert.match(r.stdout, /--- \/dev\/null\n\+\+\+ b\/\.claude\/skills\/git-commit\/SKILL\.md/);
      assert.match(r.stdout, /2 files would change/);
      assert.equal(readFileSync(join(dir, 'CLAUDE.md'), 'utf8'), '# Project\n');
    } finally {
      rmSync(plan, { force: true });
    }
  });
});

test('Should_WriteExactlyThePlannedFiles_When_ApplyRunsWithWrite', () => {
  withProject(dir => {
    const plan = join(dir, '..', `${Date.now()}-plan-w.json`);
    writeFileSync(plan, JSON.stringify({ agents: ['claude'], practices: [{ id: 'git-commit', local: 'Scope: api, web.' }] }));
    try {
      const r = spawnSync(process.execPath, [KB, 'apply', '--plan', plan, '--project', dir, '--write'], { encoding: 'utf8', cwd: ROOT });
      assert.equal(r.status, 0, r.stderr);
      const skill = readFileSync(join(dir, '.claude', 'skills', 'git-commit', 'SKILL.md'), 'utf8');
      assert.match(skill, /<!-- ai-core:git-commit@v\d+ -->/);
      assert.match(skill, /## In this project\nScope: api, web\.\n$/);
      const again = spawnSync(process.execPath, [KB, 'apply', '--plan', plan, '--project', dir], { encoding: 'utf8', cwd: ROOT });
      assert.match(again.stdout, /no change/);
    } finally {
      rmSync(plan, { force: true });
    }
  });
});

test('Should_ChangeNothing_When_AiCoreAppliesItsOwnAlwaysPractices', () => {
  const ids = ['method-deliberation', 'method-reviewable-batches', 'git-action-gate', 'test-tdd-cycle', 'lang-conversation-and-code'];
  const plan = join(tmpdir(), `${Date.now()}-dogfood.json`);
  writeFileSync(plan, JSON.stringify({ agents: ['claude'], practices: ids.map(id => ({ id })) }));
  try {
    const r = spawnSync(process.execPath, [KB, 'apply', '--plan', plan, '--project', ROOT], { encoding: 'utf8', cwd: ROOT });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /no change/);
  } finally {
    rmSync(plan, { force: true });
  }
});

test('Should_FollowClaudeMdImports_When_InventoryingAProject', () => {
  const project = mkdtempSync(join(tmpdir(), 'kb-imports-'));
  try {
    mkdirSync(join(project, 'docs', 'conventions'), { recursive: true });
    writeFileSync(join(project, 'CLAUDE.md'), '# P\n\n@docs/conventions/global.md\n@docs/missing.md\n');
    writeFileSync(join(project, 'docs', 'conventions', 'global.md'), '# Global\n\n@unity.md\n');
    writeFileSync(join(project, 'docs', 'conventions', 'unity.md'), '# Unity\n\n@global.md\n');
    const r = run('inventory', project, '--json');
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout).local.map(l => l.path), ['CLAUDE.md', 'docs/conventions/global.md', 'docs/conventions/unity.md']);
  } finally {
    rmSync(project, { recursive: true, force: true });
  }
});

test('Should_ListTheProjectChoicesWithTheirState_When_ChoicesRunsOnAProject', () => {
  withProject(dir => {
    writeFileSync(join(dir, 'CLAUDE.md'), '# P\n\n<!-- ai-core:git-action-gate@v1 -->\n## G\n<!-- /ai-core:git-action-gate -->\n\n### In this project\nLevel: `pr`\n\n<!-- ai-core:test-mutation-testing@v1 -->\n## M\n<!-- /ai-core:test-mutation-testing -->\n\n### In this project\nNo project-specific notes.\n');
    const json = spawnSync(process.execPath, [KB, 'choices', dir, '--json'], { encoding: 'utf8', cwd: ROOT });
    assert.equal(json.status, 0, json.stderr);
    const rows = JSON.parse(json.stdout);
    assert.deepEqual(rows.map(r => [r.id, r.state]), [['git-action-gate', 'declared'], ['test-mutation-testing', 'undeclared']]);
    assert.match(rows[0].options, /autonomous-pr/);
    const text = spawnSync(process.execPath, [KB, 'choices', dir], { encoding: 'utf8', cwd: ROOT });
    assert.equal(text.status, 0, text.stderr);
    assert.match(text.stdout, /^declared {5}git-action-gate\n {2}CLAUDE\.md: Level: `pr`$/m);
    assert.match(text.stdout, /^undeclared {3}test-mutation-testing\n {2}CLAUDE\.md: —$/m);
  });
});

test('Should_SayNoChoice_When_ProjectHasNoChoicePractice', () => {
  withProject(dir => {
    writeFileSync(join(dir, 'CLAUDE.md'), '# P\n');
    const r = spawnSync(process.execPath, [KB, 'choices', dir], { encoding: 'utf8', cwd: ROOT });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /no choice practice installed in this project/);
  });
});

test('Should_ExitTwoWithUsage_When_ChoicesHasNoProject', () => {
  assert.equal(run('choices').status, 2);
});

test('Should_ValidateTheBaseGivenByBase_When_RunFromAnotherFolder', () => {
  withProject(dir => {
    const r = spawnSync(process.execPath, [KB, 'validate', '--base', ROOT], { encoding: 'utf8', cwd: dir });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /\d+ practices valid/);
  });
});

test('Should_ApplyAndReportStatusFromTheBase_When_RunFromTheProjectFolder', () => {
  withProject(dir => {
    writeFileSync(join(dir, 'CLAUDE.md'), '# P\n');
    const plan = join(dir, '..', `${Date.now()}-plan-base.json`);
    writeFileSync(plan, JSON.stringify({ agents: ['claude'], practices: [{ id: 'git-action-gate', local: 'Level: `pr`' }] }));
    try {
      const kb = (...args) => spawnSync(process.execPath, [KB, ...args, '--base', ROOT], { encoding: 'utf8', cwd: dir });
      const write = kb('apply', '--plan', plan, '--project', '.', '--write');
      assert.equal(write.status, 0, write.stderr);
      assert.match(readFileSync(join(dir, 'CLAUDE.md'), 'utf8'), /<!-- ai-core:git-action-gate@v\d+ -->/);
      const status = kb('status', '.');
      assert.equal(status.status, 0, status.stderr);
      assert.match(status.stdout, /^up-to-date +git-action-gate/m);
      const choices = kb('choices', '.');
      assert.match(choices.stdout, /^declared +git-action-gate\n {2}CLAUDE\.md: Level: `pr`$/m);
    } finally {
      rmSync(plan, { force: true });
    }
  });
});

test('Should_ExitTwoWithUsage_When_BaseHasNoFolder', () => {
  assert.equal(run('validate', '--base').status, 2);
});

test('Should_ExitTwoWithUsage_When_CommandIsUnknown', () => {
  const r = run('nope');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage/i);
});
