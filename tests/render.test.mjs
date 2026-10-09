import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parsePractice } from '../tools/lib/practice.mjs';
import { renderSkill, renderInstructionBlock, renderCodexPolicy, NO_LOCAL_NOTES } from '../tools/lib/render.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const RULE = parsePractice(`---
id: git-sample
title: Sample rule
version: 3
delivery: on-demand
origin: o
description: Use when testing: colons and "quotes" are safe.
---

## Rule
Do it.

## Why
Because.

## When to apply
Always.

## Examples
Not installed.
`);

const COMMAND = parsePractice(`---
id: git-tool
title: Sample command
version: 1
kind: command
invocation: manual
delivery: on-demand
origin: o
description: Use only when asked.
---

## Rule
R.

## Steps
0. Guard.

## Why
W.

## When to apply
A.
`);

test('Should_RenderSkillWithStampedCanonicalAndLocalSection_When_RuleIsInstalled', () => {
  assert.equal(renderSkill(RULE, 'Project note.'), [
    '---',
    'name: git-sample',
    'description: "Use when testing: colons and \\"quotes\\" are safe."',
    '---',
    '',
    '<!-- ai-core:git-sample@v3 -->',
    '## Rule',
    'Do it.',
    '',
    '## Why',
    'Because.',
    '',
    '## When to apply',
    'Always.',
    '<!-- /ai-core:git-sample -->',
    '',
    '## In this project',
    'Project note.',
    '',
  ].join('\n'));
});

test('Should_NeverInstallCatalogueSections_When_Rendering', () => {
  assert.doesNotMatch(renderSkill(RULE, 'x'), /Examples|Not installed/);
  assert.doesNotMatch(renderInstructionBlock(RULE, 'x'), /Examples|Not installed/);
});

test('Should_DisableModelInvocationAndKeepSteps_When_CommandIsManual', () => {
  const skill = renderSkill(COMMAND, 'x');
  assert.match(skill, /^---\nname: git-tool\ndescription: "Use only when asked\."\ndisable-model-invocation: true\n---\n/);
  assert.match(skill, /## Rule\nR\.\n\n## Steps\n0\. Guard\.\n\n## Why/);
});

test('Should_OmitDisableModelInvocation_When_RuleOrAutoCommand', () => {
  assert.doesNotMatch(renderSkill(RULE, 'x'), /disable-model-invocation/);
  const auto = { ...COMMAND, meta: { ...COMMAND.meta, invocation: 'auto' } };
  assert.doesNotMatch(renderSkill(auto, 'x'), /disable-model-invocation/);
});

test('Should_RenderSentinelAsManualSkill_When_KindIsSentinel', () => {
  const sentinel = { ...COMMAND, meta: { ...COMMAND.meta, kind: 'sentinel' } };
  assert.match(renderSkill(sentinel, 'x'), /disable-model-invocation: true/);
  assert.ok(renderCodexPolicy(sentinel));
});

test('Should_RenderCodexPolicy_When_CommandIsManual', () => {
  assert.equal(renderCodexPolicy(COMMAND), 'policy:\n  allow_implicit_invocation: false\n');
  assert.equal(renderCodexPolicy(RULE), null);
});

test('Should_DemoteHeadingsAndStampBlock_When_RenderingForAnInstructionFile', () => {
  assert.equal(renderInstructionBlock(RULE, 'Project note.'), [
    '<!-- ai-core:git-sample@v3 -->',
    '## Sample rule',
    '',
    '### Rule',
    'Do it.',
    '',
    '### Why',
    'Because.',
    '',
    '### When to apply',
    'Always.',
    '<!-- /ai-core:git-sample -->',
    '',
    '### In this project',
    'Project note.',
    '',
  ].join('\n'));
});

test('Should_WriteDefaultNote_When_LocalSectionIsEmpty', () => {
  assert.match(renderSkill(RULE, '  '), new RegExp(`## In this project\\n${NO_LOCAL_NOTES}\\n$`));
});

test('Should_ReproduceAiCoreClaudeMdByteForByte_When_RenderingItsAlwaysPractices', () => {
  const claudeMd = readFileSync(join(ROOT, 'CLAUDE.md'), 'utf8');
  const installed = claudeMd.slice(claudeMd.indexOf('<!-- ai-core:'));
  const ids = [...installed.matchAll(/<!-- ai-core:([a-z0-9-]+)@v\d+ -->/g)].map(m => m[1]);
  const blocks = installed.split(/\n(?=<!-- ai-core:[a-z0-9-]+@v\d+ -->)/);
  assert.equal(blocks.length, ids.length);
  blocks.forEach((block, i) => {
    const practice = parsePractice(readFileSync(join(ROOT, 'practices', `${ids[i]}.md`), 'utf8'));
    const local = block.slice(block.indexOf('### In this project\n') + '### In this project\n'.length).trimEnd();
    assert.equal(renderInstructionBlock(practice, local), block, ids[i]);
  });
});
