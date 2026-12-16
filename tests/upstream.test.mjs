import { test } from 'node:test';
import assert from 'node:assert/strict';
import { upstreamRows } from '../tools/lib/upstream.mjs';

const rows = ({ local = {}, official = {}, same = [], versions = {} }) => upstreamRows({
  local: new Map(Object.entries(local)),
  official: new Map(Object.entries(official)),
  same: new Set(same),
  versionsOf: path => versions[path] ?? null,
});

test('Should_MarkOfficial_When_OnlyTheRefChangedAPath', () => {
  assert.deepEqual(rows({ official: { 'tools/kb.mjs': 'M' } }), [
    { path: 'tools/kb.mjs', side: 'official', local: null, official: 'M' },
  ]);
});

test('Should_MarkLocal_When_OnlyHeadChangedAPath', () => {
  assert.deepEqual(rows({ local: { 'practices/my-new.md': 'A' }, versions: { 'practices/my-new.md': { base: null, local: 1, official: null } } }), [
    { path: 'practices/my-new.md', side: 'local', local: 'A', official: null, id: 'my-new', versions: { base: null, local: 1, official: null } },
  ]);
});

test('Should_MarkSame_When_BothSidesMadeTheSameChange', () => {
  assert.equal(rows({ local: { 'CATALOG.md': 'M' }, official: { 'CATALOG.md': 'M' }, same: ['CATALOG.md'] })[0].side, 'same');
});

test('Should_MarkBothWithMergedVersionAboveEachSide_When_APracticeChangedOnBothSides', () => {
  const [row] = rows({
    local: { 'practices/git-a.md': 'M' },
    official: { 'practices/git-a.md': 'M' },
    versions: { 'practices/git-a.md': { base: 3, local: 5, official: 4 } },
  });
  assert.equal(row.side, 'both');
  assert.deepEqual(row.versions, { base: 3, local: 5, official: 4, merged: 6 });
});

test('Should_MarkBoth_When_OneSideDeletedWhatTheOtherChanged', () => {
  const [row] = rows({ local: { 'practices/git-a.md': 'M' }, official: { 'practices/git-a.md': 'D' }, versions: { 'practices/git-a.md': { base: 1, local: 2, official: null } } });
  assert.equal(row.side, 'both');
  assert.equal(row.versions.merged, 3);
});

test('Should_SortRowsByPath_When_SeveralPathsChanged', () => {
  assert.deepEqual(rows({ local: { 'b.md': 'M' }, official: { 'a.md': 'M', 'c.md': 'A' } }).map(r => r.path), ['a.md', 'b.md', 'c.md']);
});
