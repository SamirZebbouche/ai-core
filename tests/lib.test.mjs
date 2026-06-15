// tests/lib.test.mjs — tests UNITAIRES du cœur pur (tools/lib/), in-process. Couvre les branches
// difficiles à atteindre en boîte noire (marqueurs malformés, sélection, alias…).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stripFrontmatter, fmField, fmList, firstH1, slugify, dropFrontmatterKeys } from '../tools/lib/text.mjs';
import { managedBlock, MARK_START, MARK_END } from '../tools/lib/managed.mjs';
import { assembleConventions, assembleCommandBody, referencesBlock } from '../tools/lib/assemble.mjs';
import { MODELS, normModel, pick } from '../tools/lib/select.mjs';
import { stackMeta, fileMatches, resolveExtends } from '../tools/lib/stacks.mjs';

// --- text ---
test('text: stripFrontmatter retire le bloc ---…---', () => {
  assert.equal(stripFrontmatter('---\na: 1\n---\ncorps'), 'corps');
  assert.equal(stripFrontmatter('pas de fm'), 'pas de fm');
});
test('text: fmField / fmList extraient description et listes', () => {
  const s = '---\ndescription: "Hello"\nmodels: [anthropic, copilot]\n---\nx';
  assert.equal(fmField(s, 'description'), 'Hello');
  assert.deepEqual(fmList(s, 'models'), ['anthropic', 'copilot']);
  assert.deepEqual(fmList(s, 'absent'), []);
});
test('text: dropFrontmatterKeys retire les clés ciblées, garde le reste + le corps', () => {
  const s = '---\napplyTo: "**/*.tsx"\nkind: framework\nextends: typescript\ndetectDependency: react\n---\n# React\n- a';
  const out = dropFrontmatterKeys(s, ['kind', 'extends', 'detectDependency']);
  assert.match(out, /applyTo: "\*\*\/\*\.tsx"/, 'applyTo doit rester');
  assert.doesNotMatch(out, /kind:|extends:|detectDependency:/, 'les clés internes doivent partir');
  assert.match(out, /# React\n- a/, 'le corps est préservé');
  assert.equal(dropFrontmatterKeys('pas de frontmatter', ['kind']), 'pas de frontmatter', 'sans frontmatter → inchangé');
});
test('text: firstH1 prend le premier titre de niveau 1', () => {
  assert.equal(firstH1('## sous\n# Le Titre\n# autre'), 'Le Titre');
  assert.equal(firstH1('pas de titre'), '');
});
test('text: slugify façon VSCode (accents gardés, em-dash → double tiret, ponctuation retirée)', () => {
  assert.equal(slugify('Méthode de travail IA — protocole'), 'méthode-de-travail-ia--protocole');
  assert.equal(slugify('Stack — .NET / C#'), 'stack--net--c');
});

// --- managed (toutes les branches) ---
test('managed: fichier neuf → scaffold zone libre + bloc unique', () => {
  const { content, warning } = managedBlock(null, 'BODY', 'CLAUDE.md');
  assert.equal(warning, undefined);
  assert.match(content, /# CLAUDE\.md/);
  assert.match(content, /Zone LIBRE/);
  assert.match(content, /BODY/);
  assert.equal((content.match(/ai-core:start/g) || []).length, 1);
});
test('managed: sans marqueurs → AJOUTE (préserve le manuel)', () => {
  const { content } = managedBlock('MON MANUEL\n', 'BODY', 'X');
  assert.match(content, /MON MANUEL/);
  assert.match(content, /BODY/);
  assert.equal((content.match(/ai-core:start/g) || []).length, 1);
});
test('managed: un bloc présent → remplace EN PLACE, zone libre intacte', () => {
  const first = managedBlock(null, 'OLD', 'X').content;
  const edited = 'HAUT\n' + first + 'BAS\n';
  const { content } = managedBlock(edited, 'NEW', 'X');
  assert.match(content, /HAUT/);
  assert.match(content, /BAS/);
  assert.match(content, /NEW/);
  assert.doesNotMatch(content, /OLD/);
  assert.equal((content.match(/ai-core:start/g) || []).length, 1);
});
test('managed: marqueurs malformés (start sans end) → content null + warning', () => {
  const r = managedBlock('# X\n<!-- ai-core:start -->\nsans fin\n', 'B', 'X');
  assert.equal(r.content, null);
  assert.match(r.warning, /malform/i);
});
test('managed: end avant start → content null + warning', () => {
  const r = managedBlock(`${MARK_END}\nmilieu\n${MARK_START} -->`, 'B', 'X');
  assert.equal(r.content, null);
  assert.match(r.warning, /end.*start/i);
});

// --- assemble ---
test('assemble: conventions → sommaire navigable + provenance, frontmatter retiré', () => {
  const body = assembleConventions([
    { name: 'method.md', content: '# Méthode\n- a' },
    { name: 'dotnet.md', content: '---\napplyTo: x\n---\n# Stack .NET\n- b' },
  ]);
  assert.match(body, /## Sommaire/);
  assert.match(body, /- \[Méthode\]\(#méthode\)/);
  assert.match(body, /<!-- ───── method\.md ───── -->/);
  assert.match(body, /<!-- ───── dotnet\.md ───── -->/);
  assert.doesNotMatch(body, /applyTo/);
});
test('assemble: applyTo → MÉTA-ORDRE de portée inliné (Claude/Gemini), pas pour le socle sans applyTo', () => {
  const body = assembleConventions([
    { name: 'global.md', content: '# Global\n- a' },                              // pas d'applyTo → pas de portée
    { name: 'react.md', content: '---\napplyTo: ["**/*.ts", "**/*.tsx"]\n---\n# React\n- b' },
  ]);
  assert.match(body, /📌 \*\*Portée\*\*.*`\*\*\/\*\.ts`.*`\*\*\/\*\.tsx`/, 'le méta-ordre doit lister les globs d\'applyTo');
  // le socle (global, sans applyTo) ne reçoit PAS de portée
  const globalSection = body.slice(body.indexOf('global.md'), body.indexOf('react.md'));
  assert.doesNotMatch(globalSection, /Portée/, 'une section sans applyTo ne doit pas être scopée');
});
test('assemble: commande injecte les fragments à {{stacks}} (ordre conservé)', () => {
  const body = assembleCommandBody('---\nd: x\n---\nPRE\n{{stacks}}\nPOST', ['# A\n- 1', '# B\n- 2']);
  assert.ok(body.indexOf('PRE') < body.indexOf('# A'));
  assert.ok(body.indexOf('# A') < body.indexOf('# B'));
  assert.ok(body.indexOf('# B') < body.indexOf('POST'));
  assert.doesNotMatch(body, /\{\{stacks\}\}/);
});
test('assemble: commande sans {{stacks}} → fragments ajoutés à la fin (ou rien si aucun)', () => {
  assert.match(assembleCommandBody('SKEL', ['FRAG']), /SKEL[\s\S]*FRAG/);
  assert.equal(assembleCommandBody('SKEL', []), 'SKEL');
});
test('assemble: referencesBlock — map à labels (others→Autres), liens relatifs ; vide si rien', () => {
  const b = referencesBlock({ ADR: 'docs/adr/', Lexique: 'docs/LEXIQUE.md', others: ['docs/', 'README.md'] });
  assert.match(b, /## Références projet/);
  assert.match(b, /- \*\*ADR\*\* : \[docs\/adr\/\]\(docs\/adr\/\)/);
  assert.match(b, /- \*\*Lexique\*\* : \[docs\/LEXIQUE\.md\]/);
  assert.match(b, /- \*\*Autres\*\* : \[docs\/\].*·.*\[README\.md\]/, 'others → label Autres + liste');
  assert.equal(referencesBlock(undefined), '', 'rien déclaré → vide');
  assert.equal(referencesBlock({}), '', 'objet vide → vide');
  assert.equal(referencesBlock({ X: '' }), '', 'valeur vide ignorée → vide');
});

// --- select ---
test('select: normModel résout l\'alias claude → anthropic', () => {
  assert.equal(normModel('claude'), 'anthropic');
  assert.equal(normModel('CoPilot'), 'copilot');
  assert.equal(normModel('inconnu'), 'inconnu');
});
test('select: pick — flag > cfg > tout, et remonte les inconnus', () => {
  assert.deepEqual(pick('anthropic,copilot', null, MODELS, normModel).selected, ['anthropic', 'copilot']);
  assert.deepEqual(pick('claude', null, MODELS, normModel).selected, ['anthropic']);
  assert.deepEqual(pick(null, ['gemini'], MODELS, normModel).selected, ['gemini']);
  assert.deepEqual(pick(null, null, MODELS, normModel).selected, MODELS);
  assert.deepEqual(pick('zzz', null, MODELS, normModel).missing, ['zzz']);
});

// --- stacks (kind / extends / détection file-driven) ---
test('stacks: stackMeta lit kind/extends/detect depuis le frontmatter (défauts sains)', () => {
  const react = stackMeta('react', '---\nkind: framework\nextends: typescript\ndetectDependency: react\n---\n# React');
  assert.equal(react.kind, 'framework');
  assert.equal(react.extends, 'typescript');
  assert.equal(react.detectDependency, 'react');
  const ts = stackMeta('typescript', '---\nkind: language\ndetectFiles: ["tsconfig.json"]\n---\n# TS');
  assert.equal(ts.kind, 'language');
  assert.equal(ts.extends, null);
  assert.deepEqual(ts.detectFiles, ['tsconfig.json']);
  assert.equal(stackMeta('x', '# pas de frontmatter').kind, 'language'); // défaut sain
});
test('stacks: fileMatches — "*.ext" en suffixe, sinon nom exact (insensible à la casse)', () => {
  assert.ok(fileMatches('*.csproj', 'App.CsProj'));
  assert.ok(!fileMatches('*.csproj', 'app.sln'));
  assert.ok(fileMatches('tsconfig.json', 'tsconfig.json'));
  assert.ok(!fileMatches('tsconfig.json', 'tsconfig.base.json'));
});
test('stacks: resolveExtends — un framework tire son langage (transitif), avec trace ; idempotent', () => {
  const metas = new Map([
    ['react', stackMeta('react', '---\nkind: framework\nextends: typescript\n---\n# React')],
    ['typescript', stackMeta('typescript', '---\nkind: language\n---\n# TS')],
    ['dotnet', stackMeta('dotnet', '---\nkind: language\n---\n# .NET')],
  ]);
  const { selected, added } = resolveExtends(['react', 'dotnet'], metas);
  assert.ok(selected.has('typescript'), 'typescript doit être tiré par react');
  assert.ok(selected.has('react') && selected.has('dotnet'));
  assert.deepEqual(added, [{ framework: 'react', language: 'typescript' }]);
  assert.deepEqual(resolveExtends(['react', 'typescript'], metas).added, [], 'déjà listé → rien à tirer');
  assert.ok(resolveExtends(['python'], metas).selected.has('python'), 'nom inconnu conservé (fragment de commande)');
});
