import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePractice } from '../tools/lib/practice.mjs';
import { renderSkill, renderInstructionBlock } from '../tools/lib/render.mjs';
import { classify, versionBumpErrors, statusOf } from '../tools/lib/versions.mjs';
import { planChanges } from '../tools/lib/plan.mjs';

const make = ({ id = 'git-a', version = 1, rule = 'Rule.', delivery = 'on-demand', examples = '' } = {}) => parsePractice(`---
id: ${id}
title: Title
version: ${version}
delivery: ${delivery}
origin: o
description: Use when needed.
---

## Rule
${rule}

## Why
W.

## When to apply
A.
${examples ? `\n## Examples\n${examples}\n` : ''}`);

test('Should_ClassifyTheFourCases_When_ComparingOriginBaseAndProject', () => {
  assert.equal(classify({ projectModified: false, baseModified: false }), 'up-to-date');
  assert.equal(classify({ projectModified: false, baseModified: true }), 'update');
  assert.equal(classify({ projectModified: true, baseModified: false }), 'amended');
  assert.equal(classify({ projectModified: true, baseModified: true }), 'conflict');
});

test('Should_RequireABump_When_CanonicalPartChanges', () => {
  assert.match(versionBumpErrors(make(), make({ rule: 'Changed.' }))[0], /git-a.*version/);
  assert.deepEqual(versionBumpErrors(make(), make({ rule: 'Changed.', version: 2 })), []);
});

test('Should_NotRequireABump_When_OnlyCatalogueSectionsChange', () => {
  assert.deepEqual(versionBumpErrors(make(), make({ examples: 'New example.' })), []);
});

test('Should_RejectADecrease_When_VersionGoesDown', () => {
  assert.match(versionBumpErrors(make({ version: 3 }), make({ version: 2 }))[0], /decrease/);
});

const V1 = make();
const V2 = make({ version: 2, rule: 'Rule, improved.' });
const originOf = (id, version) => ({ 1: V1, 2: V2 })[version] ?? null;

const statusFor = (fileText, path = '.claude/skills/git-a/SKILL.md', base = V2) =>
  statusOf({ files: [{ path, text: fileText }], practices: new Map([['git-a', base]]), originOf })[0].state;

test('Should_ReportEachState_When_ComputingStatusOfInstalledPractices', () => {
  assert.equal(statusFor(renderSkill(V2, 'L.')), 'up-to-date');
  assert.equal(statusFor(renderSkill(V1, 'L.')), 'update');
  assert.equal(statusFor(renderSkill(V1, 'L.').replace('Rule.', 'Rule, our way.')), 'conflict');
  assert.equal(statusFor(renderSkill(V2, 'L.').replace('improved', 'ours'), undefined), 'amended');
  assert.equal(statusFor(renderInstructionBlock(V1, 'L.'), 'CLAUDE.md'), 'update');
});

test('Should_ReportUpdateNotConflict_When_ProjectAlreadyHoldsTheBaseText', () => {
  // A harvested amendment became v2 in the base: the project holds v2's text under a v1 stamp.
  const harvested = renderSkill(V1, 'L.').replace('Rule.', 'Rule, improved.');
  assert.equal(statusFor(harvested), 'update');
  const [change] = plan({ id: 'git-a' }, { '.claude/skills/git-a/SKILL.md': harvested });
  assert.equal(change.after, renderSkill(V2, 'L.'));
});

test('Should_ReportOrphanOrUnknownOrigin_When_BaseOrHistoryLacksThePractice', () => {
  assert.equal(statusOf({ files: [{ path: 'CLAUDE.md', text: renderInstructionBlock(V1, 'L.') }], practices: new Map(), originOf })[0].state, 'orphan');
  const v7 = make({ version: 7 });
  assert.equal(statusFor(renderSkill(v7, 'L.')), 'unknown-origin');
});

const practices = new Map([['git-a', V2]]);
const plan = (entry, files) => planChanges({ plan: { agents: ['claude'], practices: [entry] }, practices, originOf, readFile: p => files[p] ?? null });

test('Should_UpdateCanonicalAndKeepLocal_When_ProjectIsUnmodifiedAndBaseMovedOn', () => {
  const [change] = plan({ id: 'git-a' }, { '.claude/skills/git-a/SKILL.md': renderSkill(V1, 'Our note.') });
  assert.equal(change.after, renderSkill(V2, 'Our note.'));
});

test('Should_Refuse_When_BothSidesChangedAndNoResolutionIsGiven', () => {
  const files = { '.claude/skills/git-a/SKILL.md': renderSkill(V1, 'L.').replace('Rule.', 'Rule, our way.') };
  assert.throws(() => plan({ id: 'git-a' }, files), /conflict/);
});

test('Should_TakeTheBase_When_ResolutionIsTakeBase', () => {
  const files = { '.claude/skills/git-a/SKILL.md': renderSkill(V1, 'L.').replace('Rule.', 'Rule, our way.') };
  const [change] = plan({ id: 'git-a', resolve: 'take-base' }, files);
  assert.equal(change.after, renderSkill(V2, 'L.'));
});
