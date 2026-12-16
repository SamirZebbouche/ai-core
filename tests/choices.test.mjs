import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectChoices } from '../tools/lib/choices.mjs';
import { parsePractice } from '../tools/lib/practice.mjs';

const practice = (id, { options } = {}) => parsePractice(`---
id: ${id}
title: Title of ${id}
version: 1
delivery: on-demand
origin: personal practice
description: Use when testing.
---

## Rule
R.
${options ? `\n## Options\n${options}\n` : ''}
## Why
W.

## When to apply
A.
`);

const PRACTICES = new Map([
  ['git-level', practice('git-level', { options: '| Level | ... |\nDefault: `none`.' })],
  ['git-plain', practice('git-plain')],
  ['test-pace', practice('test-pace', { options: 'Fast or slow.' })],
]);

const block = (id, local) => `<!-- ai-core:${id}@v1 -->\n## X\n<!-- /ai-core:${id} -->\n\n### In this project\n${local}\n`;

test('Should_ListOnlyInstalledChoicePractices_When_ProjectHasStampedBlocks', () => {
  const files = [{ path: 'CLAUDE.md', text: `# P\n\n${block('git-plain', 'Notes.')}\n${block('git-level', 'Level: `pr`')}` }];
  const rows = projectChoices({ files, practices: PRACTICES });
  assert.deepEqual(rows.map(r => r.id), ['git-level']);
  assert.equal(rows[0].title, 'Title of git-level');
  assert.equal(rows[0].options, '| Level | ... |\nDefault: `none`.');
});

test('Should_MarkChoiceDeclared_When_LocalSectionStatesIt', () => {
  const files = [{ path: 'CLAUDE.md', text: block('git-level', 'Level: `pr`') }];
  const [row] = projectChoices({ files, practices: PRACTICES });
  assert.equal(row.state, 'declared');
  assert.deepEqual(row.files, [{ path: 'CLAUDE.md', version: 1, local: 'Level: `pr`' }]);
});

test('Should_MarkChoiceUndeclared_When_LocalSectionIsEmptyOrDefault', () => {
  const files = [
    { path: 'CLAUDE.md', text: block('git-level', 'No project-specific notes.') },
    { path: '.claude/skills/test-pace/SKILL.md', text: '---\nname: test-pace\n---\n<!-- ai-core:test-pace@v1 -->\n## X\n<!-- /ai-core:test-pace -->\n' },
  ];
  const rows = projectChoices({ files, practices: PRACTICES });
  assert.deepEqual(rows.map(r => [r.id, r.state]), [['git-level', 'undeclared'], ['test-pace', 'undeclared']]);
});

test('Should_MarkChoiceInconsistent_When_AgentFilesDeclareItDifferently', () => {
  const files = [
    { path: 'CLAUDE.md', text: block('git-level', 'Level: `pr`') },
    { path: 'AGENTS.md', text: block('git-level', 'Level: `commit`') },
  ];
  const [row] = projectChoices({ files, practices: PRACTICES });
  assert.equal(row.state, 'inconsistent');
  assert.deepEqual(row.files.map(f => f.path), ['CLAUDE.md', 'AGENTS.md']);
});

test('Should_MarkChoiceDeclared_When_AgentFilesAgreeUpToLineEndings', () => {
  const files = [
    { path: 'CLAUDE.md', text: block('git-level', 'Level: `pr`').replace(/\n/g, '\r\n') },
    { path: 'AGENTS.md', text: block('git-level', 'Level: `pr`') },
  ];
  assert.equal(projectChoices({ files, practices: PRACTICES })[0].state, 'declared');
});

test('Should_SkipPractice_When_ItIsNoLongerInTheBase', () => {
  const files = [{ path: 'CLAUDE.md', text: block('git-removed', 'Level: `pr`') }];
  assert.deepEqual(projectChoices({ files, practices: PRACTICES }), []);
});
