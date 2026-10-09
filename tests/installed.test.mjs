import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePractice } from '../tools/lib/practice.mjs';
import { renderSkill, renderInstructionBlock } from '../tools/lib/render.mjs';
import { findStampedBlocks, canonicalOf, inventory, ruleFileKind, importsOf } from '../tools/lib/installed.mjs';

const practice = (id, version = 1, extra = '') => parsePractice(`---
id: ${id}
title: Title of ${id}
version: ${version}
delivery: on-demand
origin: o
description: Use when ${id}.
${extra}---

## Rule
Rule of ${id}.

## Why
W.

## When to apply
A.
`);

test('Should_FindBlockWithVersionCanonicalAndLocal_When_SkillIsStamped', () => {
  const text = renderSkill(practice('git-a', 4), 'Local A.');
  const [block] = findStampedBlocks(text);
  assert.equal(block.id, 'git-a');
  assert.equal(block.version, 4);
  assert.match(block.canonical, /^## Rule\nRule of git-a\./);
  assert.ok(block.canonical.endsWith('A.'));
  assert.equal(block.local, 'Local A.');
});

test('Should_SeparateEachBlockLocal_When_InstructionFileHoldsSeveralBlocks', () => {
  const text = `# My project\n\nOwn rule.\n\n${renderInstructionBlock(practice('git-a'), 'Local A.')}\n${renderInstructionBlock(practice('git-b', 2), 'Local B.')}\n## Project section\nMore.\n`;
  const blocks = findStampedBlocks(text);
  assert.deepEqual(blocks.map(b => [b.id, b.version, b.local]), [['git-a', 1, 'Local A.'], ['git-b', 2, 'Local B.']]);
  assert.equal(text.slice(blocks[1].end).trimStart().startsWith('## Project section'), true);
});

test('Should_ReturnEmptyLocal_When_NoLocalHeadingFollowsTheBlock', () => {
  const [block] = findStampedBlocks('<!-- ai-core:git-a@v1 -->\n## T\n<!-- /ai-core:git-a -->\n\n## Other\n');
  assert.equal(block.local, '');
});

test('Should_Throw_When_ClosingMarkerIsMissing', () => {
  assert.throws(() => findStampedBlocks('<!-- ai-core:git-a@v1 -->\n## T\n'), /git-a/);
});

test('Should_IncludeSkillDescriptionInCanonical_When_ComparingInstalledSkills', () => {
  const p = practice('git-a');
  const original = renderSkill(p, 'x');
  const reworded = original.replace('description: "Use when git-a."', 'description: "Use whenever."');
  assert.notEqual(canonicalOf(reworded, 'git-a'), canonicalOf(original, 'git-a'));
  assert.equal(canonicalOf(original.replace(/\n/g, '\r\n'), 'git-a'), canonicalOf(original, 'git-a'));
});

test('Should_ClassifyRuleFiles_When_PathIsKnownToAnAgent', () => {
  assert.deepEqual(ruleFileKind('CLAUDE.md'), { type: 'instructions', agents: ['claude'] });
  assert.deepEqual(ruleFileKind('.agents/skills/x/SKILL.md'), { type: 'skill', agents: ['codex', 'cursor', 'gemini'] });
  assert.deepEqual(ruleFileKind('.github/instructions/api.instructions.md'), { type: 'instructions', agents: ['copilot'] });
  assert.deepEqual(ruleFileKind('.claude/rules/dotnet.md'), { type: 'instructions', agents: ['claude'] });
  assert.deepEqual(ruleFileKind('.claude/rules/back/api.md'), { type: 'instructions', agents: ['claude'] });
  assert.equal(ruleFileKind('src/README.md'), null);
});

test('Should_ListMarkdownImports_When_InstructionFileImportsOtherFiles', () => {
  const text = '# P\n\n@docs/conventions/global.md\n@docs/conventions/unity.md\nSee also @README.md for setup.\nMail me@example.org, not an import.\n';
  assert.deepEqual(importsOf(text), ['docs/conventions/global.md', 'docs/conventions/unity.md', 'README.md']);
});

test('Should_InventoryImportedFilesAsLocalRules_When_TheyCarryAKind', () => {
  const files = [{ path: 'docs/conventions/global.md', text: '# Global\n## Branches\n', kind: { type: 'instructions', agents: ['claude'] } }];
  assert.deepEqual(inventory(files).local, [{ path: 'docs/conventions/global.md', type: 'instructions', headings: ['Global', 'Branches'] }]);
});

test('Should_ReportAgentsStampedAndLocalRules_When_InventoryingAProject', () => {
  const files = [
    { path: 'CLAUDE.md', text: `# Project\n\n## Testing\nUse the real database.\n\n${renderInstructionBlock(practice('git-a', 2), 'L.')}` },
    { path: '.claude/skills/git-b/SKILL.md', text: renderSkill(practice('git-b'), 'L.') },
    { path: '.claude/skills/deploy/SKILL.md', text: '---\nname: deploy\ndescription: Deploy the app.\n---\n\nSteps.\n' },
    { path: 'AGENTS.md', text: renderInstructionBlock(practice('git-a', 2), 'L.') },
  ];
  const result = inventory(files);
  assert.deepEqual(result.agents.map(a => a.agent), ['claude', 'codex', 'cursor']);
  assert.deepEqual(result.stamped.map(s => [s.id, s.version, s.path]), [
    ['git-a', 2, 'CLAUDE.md'], ['git-b', 1, '.claude/skills/git-b/SKILL.md'], ['git-a', 2, 'AGENTS.md'],
  ]);
  assert.deepEqual(result.local, [
    { path: 'CLAUDE.md', type: 'instructions', headings: ['Project', 'Testing'] },
    { path: '.claude/skills/deploy/SKILL.md', type: 'skill', name: 'deploy', description: 'Deploy the app.' },
  ]);
});
