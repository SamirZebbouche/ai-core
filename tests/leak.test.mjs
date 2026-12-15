import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scanText, parseTerms } from '../tools/lib/leak.mjs';

const rulesOf = (text, options) => scanText(text, options).map(f => f.rule);

const POSITIVES = {
  email: ['contact alice.martin@example.org today'],
  ipv4: ['server at 10.12.0.254 is down'],
  url: ['see https://example.org/page', 'see http://intranet/page', 'clone ssh://host/repo', 'open www.example.org'],
  hostname: ['deploy to api.example.com', 'reach build.internal', 'the box db01.corp'],
  guid: ['tenant 0f8fad5b-d9cb-469f-a165-70867728950e'],
  'secret-prefix': ['token ghp_abcdefghijklmnopqrstuvwxyz0123', 'key AKIAABCDEFGHIJKLMNOP', 'glpat-abcdefghij1234'],
  'secret-assignment': ['password: hunter2', 'API_KEY=abc123', 'client_secret = s3cr3t'],
  'private-key': ['-----BEGIN RSA PRIVATE KEY-----'],
  'long-token': ['value 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08'],
  'absolute-path': ['open C:\\Users\\bob\\file.txt', 'open D:/work/repo', 'see /home/bob/repo', 'see /Users/bob/repo', 'see ~/projects/x', 'share \\\\fileserver\\docs'],
};

for (const [rule, samples] of Object.entries(POSITIVES)) {
  for (const sample of samples) {
    test(`Should_Report_${rule}_When_TextContains "${sample}"`, () => {
      assert.ok(rulesOf(sample).includes(rule), `expected ${rule} in ${JSON.stringify(scanText(sample))}`);
    });
  }
}

const NEGATIVES = [
  'Use ASP.NET Core and .NET 8 with System.IO.',
  'Run `dotnet test` and `npm run lint`; read package.json and tsconfig.json.',
  'Write `**/*.cs` globs and `src/Api` relative paths, `<tmp>/bin/` placeholders.',
  'The id ai-instructions-point-dont-copy stays kebab-case.',
  'See docs/adr/ADR-0006-refonte-base-de-connaissance.md and dotnet-8-minimal-api-endpoint-conventions-v2.',
  'Call console.log(x) and Math.PI; version 1.2.3 ships.',
  'The token is mentioned, a secret is kept; passwords are hashed.',
  'Prefixes such as sk-learn or AKIA alone are fine.',
  'Use git commit -F - with a heredoc.',
];

for (const sample of NEGATIVES) {
  test(`Should_ReportNothing_When_TextIsGeneric "${sample.slice(0, 40)}"`, () => {
    assert.deepEqual(scanText(sample), []);
  });
}

test('Should_ReportLineAndColumn_When_FindingIsOnALaterLine', () => {
  const [finding] = scanText('first line\nsecond with 10.0.0.1 inside');
  assert.equal(finding.line, 2);
  assert.equal(finding.column, 13);
  assert.equal(finding.match, '10.0.0.1');
});

test('Should_ReportTerm_When_ForbiddenTermAppearsInAnyCase', () => {
  const findings = scanText('We shipped it for ACME Corp last year', { terms: ['acme corp'] });
  assert.deepEqual(findings.map(f => [f.rule, f.match]), [['term', 'ACME Corp']]);
});

test('Should_MatchTermLiterally_When_TermContainsRegexCharacters', () => {
  assert.equal(scanText('the project a.b+c is here', { terms: ['a.b+c'] }).length, 1);
  assert.equal(scanText('the project axb+c is here', { terms: ['a.b+c'] }).length, 0);
});

test('Should_MatchSeparatorVariants_When_TermHasSeparators', () => {
  for (const variant of ['Demo shop', 'DemoShop', 'demo_shop', 'DEMO.SHOP', 'demo-shop']) {
    assert.equal(scanText(`built for ${variant} last year`, { terms: ['demo-shop'] }).length, 1, variant);
  }
  assert.equal(scanText('a demo of the shop', { terms: ['demo-shop'] }).length, 0);
});

const termMatches = (text, term) => scanText(text, { terms: [term] }).filter(f => f.rule === 'term').map(f => f.match);

test('Should_NotReportTerm_When_TermIsInsideAWord', () => {
  for (const text of ['a fresh start', 'the departure gate', 'smarter tools', 'un artefact rendu', 'party']) {
    assert.deepEqual(termMatches(text, 'ART'), [], text);
  }
});

test('Should_ReportTerm_When_TermIsAWholeWordOrItsSeparatedLetters', () => {
  for (const variant of ['ART', 'art', 'A-R-T', 'a_r_t', 'a.r.t']) {
    assert.deepEqual(termMatches(`built for ${variant}, last year`, 'ART'), [variant], variant);
  }
});

test('Should_ReportTerm_When_TermIsACamelCaseOrSnakeCasePart', () => {
  for (const [text, match] of [['new ArtClient()', 'Art'], ['the clientArt field', 'Art'], ['loadARTConfig()', 'ART'], ['ART_CONFIG=1', 'ART']]) {
    assert.deepEqual(termMatches(text, 'art'), [match], text);
  }
});

test('Should_UseUnicodeWordBoundaries_When_TermHasAccents', () => {
  assert.deepEqual(termMatches('un CAFÉ serré', 'café'), ['CAFÉ']);
  assert.deepEqual(termMatches('du décaféiné', 'café'), []);
});

test('Should_IgnoreBlankLinesAndComments_When_ParsingTermsFile', () => {
  assert.deepEqual(parseTerms('# clients\nAcme\n\n  Globex  \r\n# end\n'), ['Acme', 'Globex']);
});
