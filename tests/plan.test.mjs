import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePractice } from '../tools/lib/practice.mjs';
import { renderSkill, renderInstructionBlock } from '../tools/lib/render.mjs';
import { targetsFor, planChanges, activationReminders, choiceReminders } from '../tools/lib/plan.mjs';
import { unifiedDiff } from '../tools/lib/diff.mjs';

const make = (id, { version = 1, delivery = 'on-demand', command = false } = {}) => parsePractice(`---
id: ${id}
title: Title ${id}
version: ${version}
${command ? 'kind: command\ninvocation: manual\n' : ''}delivery: ${delivery}
origin: o
description: Use when ${id}.
---

## Rule
Rule ${id}.
${command ? '\n## Steps\n0. Guard.\n' : ''}
## Why
W.

## When to apply
A.
`);

const PRACTICES = new Map([
  ['git-skill', make('git-skill')],
  ['git-tool', make('git-tool', { command: true })],
  ['git-always', make('git-always', { delivery: 'always' })],
  ['git-other', make('git-other', { delivery: 'always', version: 2 })],
]);

const project = files => path => files[path] ?? null;
const run = (plan, files = {}) => planChanges({ plan, practices: PRACTICES, readFile: project(files) });
const byPath = changes => Object.fromEntries(changes.map(c => [c.path, c]));

test('Should_MapAgentsToTheMinimalSetOfLocations_When_ResolvingTargets', () => {
  assert.deepEqual(targetsFor(['claude']), { skillDirs: ['.claude/skills'], instructionFiles: ['CLAUDE.md'] });
  assert.deepEqual(targetsFor(['codex', 'cursor', 'gemini']), { skillDirs: ['.agents/skills'], instructionFiles: ['AGENTS.md', 'GEMINI.md'] });
  assert.deepEqual(targetsFor(['copilot']), { skillDirs: ['.github/skills'], instructionFiles: ['.github/copilot-instructions.md'] });
  assert.deepEqual(targetsFor(['claude', 'copilot']).skillDirs, ['.claude/skills']);
  assert.throws(() => targetsFor(['vim']), /unknown agent "vim"/);
});

test('Should_CreateSkillFiles_When_OnDemandPracticeIsNew', () => {
  const changes = byPath(run({ agents: ['claude', 'codex'], practices: [{ id: 'git-skill', local: 'Note.' }] }));
  assert.deepEqual(Object.keys(changes).sort(), ['.agents/skills/git-skill/SKILL.md', '.claude/skills/git-skill/SKILL.md']);
  assert.equal(changes['.claude/skills/git-skill/SKILL.md'].before, null);
  assert.equal(changes['.claude/skills/git-skill/SKILL.md'].after, renderSkill(PRACTICES.get('git-skill'), 'Note.'));
});

test('Should_AddCodexPolicy_When_ManualCommandTargetsCodex', () => {
  const changes = byPath(run({ agents: ['claude', 'codex'], practices: [{ id: 'git-tool' }] }));
  assert.ok(changes['.agents/skills/git-tool/agents/openai.yaml']);
  assert.ok(!changes['.claude/skills/git-tool/agents/openai.yaml']);
  const claudeOnly = byPath(run({ agents: ['claude'], practices: [{ id: 'git-tool' }] }));
  assert.ok(!Object.keys(claudeOnly).some(p => p.endsWith('openai.yaml')));
});

test('Should_AppendBlockAndKeepProjectText_When_InstructionFileExists', () => {
  const before = '# My project\n\nOur own rule.\n';
  const { after } = byPath(run({ agents: ['claude'], practices: [{ id: 'git-always', local: 'L.' }] }, { 'CLAUDE.md': before }))['CLAUDE.md'];
  assert.equal(after, `${before}\n${renderInstructionBlock(PRACTICES.get('git-always'), 'L.')}`);
});

test('Should_InsertAfterExistingBlocks_When_FileAlreadyHoldsPractices', () => {
  const existing = `# P\n\n${renderInstructionBlock(PRACTICES.get('git-always'), 'L.')}\n## Project notes\nKeep me.\n`;
  const { after } = byPath(run({ agents: ['claude'], practices: [{ id: 'git-other', local: 'O.' }] }, { 'CLAUDE.md': existing }))['CLAUDE.md'];
  assert.ok(after.indexOf('ai-core:git-always') < after.indexOf('ai-core:git-other'));
  assert.ok(after.indexOf('ai-core:git-other') < after.indexOf('## Project notes'));
  assert.ok(after.endsWith('## Project notes\nKeep me.\n'));
});

test('Should_ProduceNoChange_When_SamePracticeIsAlreadyInstalledAndNoLocalIsGiven', () => {
  const files = { 'CLAUDE.md': `# P\n\n${renderInstructionBlock(PRACTICES.get('git-always'), 'Kept.')}` };
  assert.deepEqual(run({ agents: ['claude'], practices: [{ id: 'git-always' }] }, files), []);
});

test('Should_ReplaceOnlyTheLocalSection_When_NewLocalIsGiven', () => {
  const files = { 'CLAUDE.md': renderInstructionBlock(PRACTICES.get('git-always'), 'Old.') };
  const { after } = run({ agents: ['claude'], practices: [{ id: 'git-always', local: 'New.' }] }, files)[0];
  assert.equal(after, renderInstructionBlock(PRACTICES.get('git-always'), 'New.'));
});

test('Should_PreserveCrlf_When_ExistingFileUsesIt', () => {
  const files = { 'CLAUDE.md': '# P\r\n\r\nOwn.\r\n' };
  const { after } = run({ agents: ['claude'], practices: [{ id: 'git-always' }] }, files)[0];
  assert.ok(after.includes('\r\n') && !/[^\r]\n/.test(after));
});

test('Should_Refuse_When_ALocalSkillHasTheSameName', () => {
  const files = { '.claude/skills/git-skill/SKILL.md': '---\nname: git-skill\ndescription: Mine.\n---\n' };
  assert.throws(() => run({ agents: ['claude'], practices: [{ id: 'git-skill' }] }, files), /local skill/);
});

test('Should_Refuse_When_InstalledVersionDiffersFromBase', () => {
  const old = make('git-always', { delivery: 'always', version: 7 });
  const edited = renderInstructionBlock(old, 'L.').replace('Rule git-always.', 'Rule, edited.');
  assert.throws(() => run({ agents: ['claude'], practices: [{ id: 'git-always' }] }, { 'CLAUDE.md': edited }), /v7.*v1.*unknown origin/);
});

test('Should_Refuse_When_PracticeIsUnknown', () => {
  assert.throws(() => run({ agents: ['claude'], practices: [{ id: 'nope' }] }), /unknown practice "nope"/);
});

test('Should_RemindToRunEachSentinel_When_PlanInstallsSentinels', () => {
  const sentinel = make('git-guard', { command: true });
  sentinel.meta.kind = 'sentinel';
  const practices = new Map([...PRACTICES, ['git-guard', sentinel]]);
  const plan = { agents: ['claude'], practices: [{ id: 'git-guard' }, { id: 'git-tool' }, { id: 'nope' }] };
  assert.deepEqual(activationReminders(plan, practices), [
    'sentinel git-guard is installed but NOT active: run /git-guard in the project to set up the guard',
  ]);
});

test('Should_FlagUndecidedChoices_When_PracticeHasOptionsAndNoLocalChoice', () => {
  const choice = parsePractice(`---
id: git-regime
title: Regime
version: 1
delivery: on-demand
origin: o
description: d
---

## Rule
Decide.

## Options
- a
- b

## Why
W.

## When to apply
A.
`);
  const practices = new Map([...PRACTICES, ['git-regime', choice]]);
  const installed = new Map([['git-regime', '']]);
  assert.deepEqual(choiceReminders({ practices: [{ id: 'git-regime' }, { id: 'git-skill' }] }, practices, installed), [
    'git-regime offers options: ask the human and declare the choice in its "In this project" section',
  ]);
  assert.deepEqual(choiceReminders({ practices: [{ id: 'git-regime', local: 'Regime: a.' }] }, practices, installed), []);
  assert.deepEqual(choiceReminders({ practices: [{ id: 'git-regime' }] }, practices, new Map([['git-regime', 'Regime: b.']])), []);
  assert.equal(choiceReminders({ practices: [{ id: 'git-regime' }] }, practices, new Map([['git-regime', 'No project-specific notes.']])).length, 1);
});

test('Should_ShowAddedAndRemovedLinesWithContext_When_DiffingTwoTexts', () => {
  const diff = unifiedDiff('CLAUDE.md', 'a\nb\nc\nd\n', 'a\nb\nX\nd\n');
  assert.equal(diff, '--- a/CLAUDE.md\n+++ b/CLAUDE.md\n@@ -1,4 +1,4 @@\n a\n b\n-c\n+X\n d\n');
});

test('Should_DiffAgainstDevNull_When_FileIsNew', () => {
  assert.equal(unifiedDiff('x.md', null, 'one\n'), '--- /dev/null\n+++ b/x.md\n@@ -0,0 +1,1 @@\n+one\n');
});
