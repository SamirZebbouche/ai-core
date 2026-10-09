import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePractice, canonicalSections, validatePractice } from '../tools/lib/practice.mjs';

const rule = (overrides = {}, body) => {
  const meta = {
    id: 'git-sample',
    title: 'Sample',
    version: '1',
    delivery: 'on-demand',
    origin: 'personal practice',
    description: 'Use when testing.',
    ...overrides,
  };
  const fm = Object.entries(meta).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${v}`).join('\n');
  return `---\n${fm}\n---\n\n${body ?? '## Rule\nDo it.\n\n## Why\nBecause.\n\n## When to apply\nAlways.\n'}`;
};

const errorsOf = (text, file = 'git-sample.md') => validatePractice(parsePractice(text), file);

test('Should_ParseFrontmatterAndSections_When_PracticeIsWellFormed', () => {
  const p = parsePractice(rule({ description: 'Use when: a colon is in the value.' }));
  assert.equal(p.meta.id, 'git-sample');
  assert.equal(p.meta.description, 'Use when: a colon is in the value.');
  assert.deepEqual(p.sections.map(s => s.heading), ['Rule', 'Why', 'When to apply']);
  assert.equal(p.sections[0].body, 'Do it.');
});

test('Should_NormalizeLineEndings_When_FileUsesCrlf', () => {
  const p = parsePractice(rule().replace(/\n/g, '\r\n'));
  assert.equal(p.meta.id, 'git-sample');
  assert.equal(p.sections[1].body, 'Because.');
});

test('Should_Throw_When_FrontmatterIsMissing', () => {
  assert.throws(() => parsePractice('## Rule\nNo frontmatter.\n'), /frontmatter/);
});

test('Should_ExcludeCatalogueSections_When_ExtractingCanonicalPart', () => {
  const p = parsePractice(rule({}, '## Rule\nR.\n\n## Why\nW.\n\n## When to apply\nA.\n\n## Examples\nE.\n\n## References\nX.\n'));
  assert.deepEqual(canonicalSections(p).map(s => s.heading), ['Rule', 'Why', 'When to apply']);
});

test('Should_ReturnNoError_When_RuleIsValid', () => {
  assert.deepEqual(errorsOf(rule()), []);
});

test('Should_ReportMissingField_When_RequiredFrontmatterIsAbsent', () => {
  for (const field of ['id', 'title', 'version', 'delivery', 'origin', 'description']) {
    assert.ok(errorsOf(rule({ [field]: undefined })).some(e => e.includes(field)), field);
  }
});

test('Should_ReportMismatch_When_IdDiffersFromFileName', () => {
  assert.ok(errorsOf(rule(), 'other-name.md').some(e => e.includes('file name')));
});

test('Should_ReportInvalidId_When_IdIsNotKebabCase', () => {
  for (const id of ['Git-Sample', 'git_sample', '-git', 'git--sample', 'a'.repeat(65)]) {
    assert.ok(errorsOf(rule({ id }), `${id}.md`).some(e => e.includes('id')), id);
  }
});

test('Should_ReportInvalidVersion_When_VersionIsNotAPositiveInteger', () => {
  for (const version of ['0', '1.2', 'v1', '-1']) {
    assert.ok(errorsOf(rule({ version })).some(e => e.includes('version')), version);
  }
});

test('Should_ReportInvalidValue_When_DeliveryKindOrInvocationIsUnknown', () => {
  assert.ok(errorsOf(rule({ delivery: 'sometimes' })).some(e => e.includes('delivery')));
  assert.ok(errorsOf(rule({ kind: 'recipe' })).some(e => e.includes('kind')));
});

test('Should_AcceptOptionsRightAfterRule_When_PracticeIsAChoice', () => {
  const body = '## Rule\nDecide.\n\n## Options\n- a\n- b\n\n## Why\nW.\n\n## When to apply\nA.\n';
  assert.deepEqual(errorsOf(rule({}, body)), []);
  assert.deepEqual(canonicalSections(parsePractice(rule({}, body))).map(s => s.heading), ['Rule', 'Options', 'Why', 'When to apply']);
  const misplaced = '## Rule\nDecide.\n\n## Why\nW.\n\n## Options\n- a\n\n## When to apply\nA.\n';
  assert.ok(errorsOf(rule({}, misplaced)).some(e => e.includes('order')));
});

const STEPS_BODY ='## Rule\nR.\n\n## Steps\n0. Guard.\n\n## Why\nW.\n\n## When to apply\nA.\n';

test('Should_AcceptSentinel_When_ItHasStepsAndManualInvocation', () => {
  assert.deepEqual(errorsOf(rule({ kind: 'sentinel', invocation: 'manual' }, STEPS_BODY)), []);
});

test('Should_RequireManualInvocation_When_KindIsSentinel', () => {
  assert.ok(errorsOf(rule({ kind: 'sentinel' }, STEPS_BODY)).some(e => e.includes('invocation')));
  assert.ok(errorsOf(rule({ kind: 'sentinel', invocation: 'auto' }, STEPS_BODY)).some(e => e.includes('invocation')));
});

test('Should_RequireSteps_When_KindIsSentinel', () => {
  assert.ok(errorsOf(rule({ kind: 'sentinel', invocation: 'manual' })).some(e => e.includes('Steps')));
});

test('Should_ReportMissingSection_When_RequiredSectionIsAbsent', () => {
  const errors = errorsOf(rule({}, '## Rule\nR.\n\n## When to apply\nA.\n'));
  assert.ok(errors.some(e => e.includes('Why')));
});

test('Should_ReportUnknownSection_When_HeadingIsNotPartOfTheFormat', () => {
  const errors = errorsOf(rule({}, '## Rule\nR.\n\n## Why\nW.\n\n## When to apply\nA.\n\n## Notes\nN.\n'));
  assert.ok(errors.some(e => e.includes('Notes')));
});

test('Should_ReportOrder_When_SectionsAreOutOfOrder', () => {
  const errors = errorsOf(rule({}, '## Why\nW.\n\n## Rule\nR.\n\n## When to apply\nA.\n'));
  assert.ok(errors.some(e => e.includes('order')));
});

test('Should_RequireSteps_When_KindIsCommand', () => {
  const errors = errorsOf(rule({ kind: 'command', invocation: 'manual' }));
  assert.ok(errors.some(e => e.includes('Steps')));
});

test('Should_AcceptCommand_When_StepsAndInvocationArePresent', () => {
  const body = '## Rule\nR.\n\n## Steps\n1. Do.\n\n## Why\nW.\n\n## When to apply\nA.\n';
  assert.deepEqual(errorsOf(rule({ kind: 'command', invocation: 'manual' }, body)), []);
});

test('Should_ReportSteps_When_KindIsRule', () => {
  const body = '## Rule\nR.\n\n## Steps\n1. Do.\n\n## Why\nW.\n\n## When to apply\nA.\n';
  assert.ok(errorsOf(rule({}, body)).some(e => e.includes('Steps')));
});

test('Should_ReportInvocation_When_KindIsNotCommand', () => {
  assert.ok(errorsOf(rule({ invocation: 'manual' })).some(e => e.includes('invocation')));
});

test('Should_ReportDelivery_When_CommandIsAlwaysOn', () => {
  const body = '## Rule\nR.\n\n## Steps\n1. Do.\n\n## Why\nW.\n\n## When to apply\nA.\n';
  assert.ok(errorsOf(rule({ kind: 'command', delivery: 'always' }, body)).some(e => e.includes('delivery')));
});

test('Should_ReportDescription_When_LongerThanSkillLimit', () => {
  assert.ok(errorsOf(rule({ description: 'x'.repeat(1025) })).some(e => e.includes('description')));
});
