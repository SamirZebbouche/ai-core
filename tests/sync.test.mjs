// tests/sync.test.mjs — tests du générateur, runner INTÉGRÉ de Node (zéro dépendance).
// Lancer :  npm test     (ou directement :  node --test)
// Chaque test lance le vrai CLI dans un dossier temporaire et vérifie fichiers + avertissements.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const SYNC = resolve(here, '..', 'tools', 'sync-ai.mjs');

function sync(extraArgs, cwd) {
  const dir = cwd || mkdtempSync(join(tmpdir(), 'aicore-'));
  const r = spawnSync(process.execPath, [SYNC, ...extraArgs], { cwd: dir, encoding: 'utf8' });
  assert.equal(r.status, 0, `sync a échoué (code ${r.status}) :\n${r.stderr}`);
  return { dir, out: r.stdout || '', err: r.stderr || '' };
}
const clean = (d) => rmSync(d, { recursive: true, force: true });
function withCheckCommand(dir) {
  mkdirSync(join(dir, '.ai', 'commands', 'check'), { recursive: true });
  writeFileSync(join(dir, '.ai', 'commands', 'check', 'command.md'), '---\ndescription: check\n---\nVérifs :\n\n{{stacks}}\n\n## Fin\nrésume.\n');
  writeFileSync(join(dir, '.ai', 'commands', 'check', 'dotnet.md'), '## Back\n- dotnet test (BaseOutputPath isolé)\n');
  writeFileSync(join(dir, '.ai', 'commands', 'check', 'react.md'), '## Front\n- vitest --run\n');
}

test('modèles : --models copilot ne génère QUE .github (ni CLAUDE ni GEMINI)', () => {
  const { dir } = sync(['--models', 'copilot']);
  assert.ok(existsSync(join(dir, '.github', 'copilot-instructions.md')), 'copilot-instructions manquant');
  assert.ok(!existsSync(join(dir, 'CLAUDE.md')), 'CLAUDE.md ne devrait pas exister');
  assert.ok(!existsSync(join(dir, 'GEMINI.md')), 'GEMINI.md ne devrait pas exister');
  clean(dir);
});

test('alias : --models claude est accepté comme anthropic (génère CLAUDE.md)', () => {
  const { dir } = sync(['--models', 'claude']);
  assert.ok(existsSync(join(dir, 'CLAUDE.md')), 'l\'alias claude→anthropic doit générer CLAUDE.md');
  clean(dir);
});

test('stacks : --stacks dotnet produit dotnet.instructions.md avec applyTo en ligne 1', () => {
  const { dir } = sync(['--models', 'copilot', '--stacks', 'dotnet']);
  const f = join(dir, '.github', 'instructions', 'dotnet.instructions.md');
  assert.ok(existsSync(f), 'dotnet.instructions.md manquant');
  assert.match(readFileSync(f, 'utf8'), /^---\r?\napplyTo:/, 'le frontmatter applyTo doit rester en tête');
  clean(dir);
});

test('scope inliné : CLAUDE.md porte un MÉTA-ORDRE de portée dérivé d\'applyTo (pas d\'applyTo natif)', () => {
  const { dir } = sync(['--models', 'anthropic', '--stacks', 'dotnet']);
  const claude = readFileSync(join(dir, 'CLAUDE.md'), 'utf8');
  assert.match(claude, /📌 \*\*Portée\*\*.*`\*\*\/\*\.cs`/, 'la section dotnet doit être scopée par un méta-ordre (**/*.cs)');
  assert.doesNotMatch(claude, /^applyTo:/m, 'pas d\'applyTo natif inliné (Claude n\'a pas ce mécanisme)');
  clean(dir);
});

test('Copilot : les clés INTERNES (kind/extends/detect*) ne FUITENT pas du FRONTMATTER (applyTo gardé)', () => {
  const { dir } = sync(['--models', 'copilot', '--stacks', 'react']); // react = kind/extends/detectDependency + tire typescript
  for (const name of ['react', 'typescript']) {
    const c = readFileSync(join(dir, '.github', 'instructions', `${name}.instructions.md`), 'utf8');
    assert.match(c, /^---\r?\napplyTo:/, `${name} : applyTo doit rester en tête`);
    const fm = (c.match(/^---\r?\n([\s\S]*?)\r?\n---/) || [, ''])[1]; // SEUL le frontmatter (le corps peut citer "extends:" en prose)
    assert.doesNotMatch(fm, /kind:|extends:|detectFiles:|detectDependency:/, `${name} : aucune clé interne ne doit fuiter du frontmatter`);
  }
  clean(dir);
});

test('zone managée : un re-sync préserve la zone libre et ne duplique pas le bloc', () => {
  const { dir } = sync(['--models', 'anthropic']);
  const claude = join(dir, 'CLAUDE.md');
  writeFileSync(claude, 'MANUEL-HAUT\n\n' + readFileSync(claude, 'utf8') + '\nMANUEL-BAS\n');
  sync(['--models', 'anthropic'], dir);
  const after = readFileSync(claude, 'utf8');
  assert.match(after, /MANUEL-HAUT/, 'zone libre du haut perdue');
  assert.match(after, /MANUEL-BAS/, 'zone libre du bas perdue');
  assert.equal((after.match(/ai-core:start/g) || []).length, 1, 'le bloc managé a été dupliqué');
  clean(dir);
});

test('garde anti-collision : un stack et un context de même nom → avertissement', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  mkdirSync(join(dir, '.ai', 'contexts'), { recursive: true });
  writeFileSync(join(dir, '.ai', 'contexts', 'dotnet.md'), '---\ncontext: dotnet\n---\n# dup\n- règle.\n');
  const { err } = sync(['--stacks', 'dotnet', '--models', 'copilot'], dir);
  assert.match(err, /collision/i, 'la collision stack/context doit être signalée');
  clean(dir);
});

test('orphelins : un modèle dé-sélectionné est PROPOSÉ à la suppression, pas supprimé', () => {
  const { dir } = sync(['--models', 'anthropic,gemini']);
  assert.ok(existsSync(join(dir, 'GEMINI.md')));
  const { err } = sync(['--models', 'anthropic'], dir);
  assert.match(err, /[Oo]rphelin/, 'GEMINI.md devrait être signalé orphelin');
  assert.ok(existsSync(join(dir, 'GEMINI.md')), 'le sync ne doit JAMAIS supprimer tout seul');
  clean(dir);
});

test('intégrité des marqueurs : un bloc malformé est ignoré (pas de duplication)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  writeFileSync(join(dir, 'CLAUDE.md'), '# CLAUDE.md\n\n<!-- ai-core:start -->\nbloc sans fin\n');
  const { err } = sync(['--models', 'anthropic'], dir);
  assert.match(err, /malform/i, 'les marqueurs malformés doivent être signalés');
  const after = readFileSync(join(dir, 'CLAUDE.md'), 'utf8');
  assert.equal((after.match(/ai-core:start/g) || []).length, 1, 'ne doit pas ajouter un 2e bloc');
  clean(dir);
});

test('lisibilité : sommaire navigable + provenance, uniformément (Claude + Copilot)', () => {
  const { dir } = sync([]);
  const claude = readFileSync(join(dir, 'CLAUDE.md'), 'utf8');
  assert.match(claude, /## Sommaire/, 'sommaire absent de CLAUDE.md');
  assert.match(claude, /- \[.+\]\(#.+\)/, 'le sommaire doit être navigable (liens vers ancres)');
  assert.match(claude, /─────/, 'marqueurs de provenance absents de CLAUDE.md');
  const copilot = readFileSync(join(dir, '.github', 'copilot-instructions.md'), 'utf8');
  assert.match(copilot, /## Sommaire/, 'sommaire absent de copilot-instructions (interop cassée)');
  clean(dir);
});

test('la délibération est un SKILL DE BASE (dans les conventions, pas une commande)', () => {
  const { dir } = sync(['--models', 'anthropic']);
  const claude = readFileSync(join(dir, 'CLAUDE.md'), 'utf8');
  assert.match(claude, /délibère|réfuteur/i, 'la délibération doit être inlinée (skill de base via method.md)');
  assert.ok(!existsSync(join(dir, '.claude', 'commands', 'deliberate.md')), 'la délibération ne doit PLUS être une commande');
  clean(dir);
});

test('commande additive : /check assemble les fragments des stacks sélectionnées', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  withCheckCommand(dir);
  sync(['--models', 'anthropic', '--stacks', 'dotnet,react'], dir);
  let check = readFileSync(join(dir, '.claude', 'commands', 'check.md'), 'utf8');
  assert.match(check, /Back/, 'fragment dotnet manquant');
  assert.match(check, /Front/, 'fragment react manquant (additif cassé)');
  sync(['--models', 'anthropic', '--stacks', 'dotnet'], dir);
  check = readFileSync(join(dir, '.claude', 'commands', 'check.md'), 'utf8');
  assert.match(check, /Back/, 'fragment dotnet manquant');
  assert.doesNotMatch(check, /Front/, 'react ne doit PAS être inclus si non sélectionné (additif)');
  clean(dir);
});

test('composition de techno : fragments composés selon les stacks (présence, ordre, sélectivité, position)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  const cmd = join(dir, '.ai', 'commands', 'build');
  mkdirSync(cmd, { recursive: true });
  writeFileSync(join(cmd, 'command.md'), '---\ndescription: build\n---\nPRE-MARKER\n\n{{stacks}}\n\nPOST-MARKER\n');
  writeFileSync(join(cmd, 'dotnet.md'), 'FRAG-DOTNET\n');
  writeFileSync(join(cmd, 'react.md'), 'FRAG-REACT\n');
  writeFileSync(join(cmd, 'python.md'), 'FRAG-PYTHON\n');
  const out = join(dir, '.claude', 'commands', 'build.md');

  // 3 technos → composition complète
  sync(['--models', 'anthropic', '--stacks', 'dotnet,react,python'], dir);
  let s = readFileSync(out, 'utf8');
  for (const f of ['FRAG-DOTNET', 'FRAG-REACT', 'FRAG-PYTHON']) assert.match(s, new RegExp(f), `${f} manquant`);
  // ordre = tri des fragments (dotnet < python < react)
  assert.ok(s.indexOf('FRAG-DOTNET') < s.indexOf('FRAG-PYTHON') && s.indexOf('FRAG-PYTHON') < s.indexOf('FRAG-REACT'), 'ordre des fragments incorrect');
  // position : injectés à la place de {{stacks}}, entre PRE et POST
  assert.ok(s.indexOf('PRE-MARKER') < s.indexOf('FRAG-DOTNET') && s.indexOf('FRAG-REACT') < s.indexOf('POST-MARKER'), 'fragments mal positionnés');

  // sous-ensemble → seules les stacks choisies se composent
  sync(['--models', 'anthropic', '--stacks', 'dotnet,python'], dir);
  s = readFileSync(out, 'utf8');
  assert.match(s, /FRAG-DOTNET/); assert.match(s, /FRAG-PYTHON/);
  assert.doesNotMatch(s, /FRAG-REACT/, 'react ne doit pas être composé si non sélectionné');
  clean(dir);
});

test('catalogue : --list imprime les modèles et les stacks', () => {
  const { dir, out } = sync(['--list']);
  assert.match(out, /anthropic/, 'modèles absents du catalogue');
  assert.match(out, /stacks/i, 'stacks absentes du catalogue');
  clean(dir);
});

test('--conventions : liste les conventions injectées (cœur) ET repère les docs de convention', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  writeFileSync(join(dir, 'LEXIQUE.md'), '# Lexique\n');
  const { out } = sync(['--conventions'], dir);
  assert.match(out, /Méthode de travail IA/, 'doit citer la convention method.md (cœur)');
  assert.match(out, /Principes d'architecture/, 'doit citer architecture-principles');
  assert.match(out, /LEXIQUE\.md/, 'doit repérer le doc de convention LEXIQUE.md');
  clean(dir);
});

test('garde-fou : une option inconnue échoue (ne lance PAS le sync) et suggère', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  const r = spawnSync(process.execPath, [SYNC, '--convention'], { cwd: dir, encoding: 'utf8' }); // typo
  assert.notEqual(r.status, 0, 'une option inconnue doit faire échouer');
  assert.match(r.stderr, /inconnue/i, 'doit signaler l\'option inconnue');
  assert.match(r.stderr, /--conventions/, 'doit suggérer --conventions');
  assert.ok(!existsSync(join(dir, 'CLAUDE.md')), 'le sync ne doit PAS avoir écrit de fichier');
  clean(dir);
});

test('auto-suffisance : aucune convention ne référence un fichier-source du cœur (lien mort une fois inliné/scopé)', () => {
  const { dir } = sync(['--models', 'anthropic,copilot', '--stacks', 'dotnet']);
  const claude = readFileSync(join(dir, 'CLAUDE.md'), 'utf8');
  const dotnet = readFileSync(join(dir, '.github', 'instructions', 'dotnet.instructions.md'), 'utf8');
  for (const [name, content] of [['CLAUDE.md', claude], ['dotnet.instructions.md', dotnet]]) {
    assert.doesNotMatch(content, /\]\((method\.md|global\.md|meta\/|stacks\/)/, `${name} : lien-fichier vers le cœur (mort chez le consommateur)`);
    assert.doesNotMatch(content, /cf\.\s*`?meta\//, `${name} : référence meta/ par chemin (morte)`);
  }
  clean(dir);
});

test('--consolidate : rassemble les commandes natives en source .ai/commands/ (skip les générées, non destructif)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  mkdirSync(join(dir, '.claude', 'commands'), { recursive: true });
  writeFileSync(join(dir, '.claude', 'commands', 'check.md'), '---\ndescription: ma check\n---\nLance les tests.\n');
  writeFileSync(join(dir, '.claude', 'commands', 'deliberate.md'), '<!-- GÉNÉRÉ par ai-core/tools/sync-ai -->\nblabla\n');
  sync(['--consolidate'], dir);
  assert.ok(existsSync(join(dir, '.ai', 'commands', 'check', 'command.md')), 'check doit être consolidé');
  assert.match(readFileSync(join(dir, '.ai', 'commands', 'check', 'command.md'), 'utf8'), /Lance les tests/);
  assert.ok(!existsSync(join(dir, '.ai', 'commands', 'deliberate')), 'une commande générée ne doit pas être consolidée');
  const r2 = sync(['--consolidate'], dir); // non destructif au 2e passage
  assert.match(r2.out, /Déjà présentes|Aucune/, 'non destructif');
  clean(dir);
});

test('sync = consolidate PUIS génère : une commande native est importée en .ai/commands/ et re-générée', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  mkdirSync(join(dir, '.claude', 'commands'), { recursive: true });
  writeFileSync(join(dir, '.claude', 'commands', 'deploy.md'), '---\ndescription: ma commande\n---\nDéploie le projet.\n');
  sync(['--models', 'anthropic'], dir);
  assert.ok(existsSync(join(dir, '.ai', 'commands', 'deploy', 'command.md')), 'la native doit être consolidée en .ai/commands/ (avant génération)');
  assert.match(readFileSync(join(dir, '.claude', 'commands', 'deploy.md'), 'utf8'), /Déploie le projet/, 're-générée (project-local) avec son contenu');
  clean(dir);
});

test('--dry-run : génère dans .preview/ sans toucher l\'arbre réel', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  const { out } = sync(['--models', 'anthropic', '--dry-run'], dir);
  assert.ok(existsSync(join(dir, '.preview', 'CLAUDE.md')), 'la preview doit contenir CLAUDE.md');
  assert.ok(!existsSync(join(dir, 'CLAUDE.md')), 'l\'arbre réel ne doit PAS être touché');
  assert.match(out, /preview/i, 'doit signaler le mode preview');
  clean(dir);
});

test('--dry-run : consolidate + génération vont TOUS dans .preview/ (native consolidée re-générée, vrai .ai/ intact)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  mkdirSync(join(dir, '.claude', 'commands'), { recursive: true });
  writeFileSync(join(dir, '.claude', 'commands', 'deploy.md'), '---\ndescription: x\n---\nDéploie.\n');
  sync(['--models', 'anthropic', '--dry-run'], dir);
  assert.ok(existsSync(join(dir, '.preview', '.ai', 'commands', 'deploy', 'command.md')), 'consolidate → .preview/.ai/commands');
  assert.ok(existsSync(join(dir, '.preview', '.claude', 'commands', 'deploy.md')), 'la native consolidée est re-générée DANS la preview');
  assert.ok(!existsSync(join(dir, '.ai')), 'le vrai .ai/ ne doit PAS être créé en dry-run');
  clean(dir);
});

test('aide : --help imprime l\'usage ; --detect-config affiche le bloc package.json', () => {
  const a = sync(['--help']);
  assert.match(a.out, /Usage/, '--help doit imprimer l\'usage');
  const b = sync(['--detect-config']);
  assert.match(b.out, /"ai-core"/, '--detect-config doit afficher le bloc ai-core');
  assert.match(b.out, /"stacks"/, '--detect-config doit proposer des stacks');
  clean(a.dir); clean(b.dir);
});

test('--config crée le bloc, puis AJOUTE additivement les stacks détectées en préservant models', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'demo' }, null, 2) + '\n');
  writeFileSync(join(dir, 'app.csproj'), '');
  // 1) création
  sync(['--config'], dir);
  let pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  assert.deepEqual(pkg['ai-core'].stacks, ['dotnet']);
  // l'utilisateur restreint ses models
  pkg['ai-core'].models = ['anthropic'];
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  // 2) un front react apparaît → --config AJOUTE react, PRÉSERVE models
  mkdirSync(join(dir, 'src', 'front'), { recursive: true });
  writeFileSync(join(dir, 'src', 'front', 'package.json'), JSON.stringify({ dependencies: { react: '^18' } }));
  sync(['--config'], dir);
  pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  assert.deepEqual(pkg['ai-core'].stacks, ['dotnet', 'react'], 'react ajouté additivement');
  assert.deepEqual(pkg['ai-core'].models, ['anthropic'], 'models de l\'utilisateur préservés');
  // 3) rien de neuf → no-op
  const r3 = sync(['--config'], dir);
  assert.match(r3.out, /jour|rien/i, 'rien à ajouter si déjà à jour');
  clean(dir);
});

test('pointeurs de conventions : "ai-core".conventions → bloc Références généré dans CLAUDE.md (zéro fichier manuel)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'demo', 'ai-core': { models: ['anthropic'], conventions: { ADR: 'docs/adr/', Lexique: 'docs/LEXIQUE.md', others: ['README.md'] } } }, null, 2));
  sync([], dir);
  const claude = readFileSync(join(dir, 'CLAUDE.md'), 'utf8');
  assert.match(claude, /## Références projet/, 'le bloc Références doit être généré');
  assert.match(claude, /\*\*ADR\*\* : \[docs\/adr\/\]\(docs\/adr\/\)/, 'lien relatif vers l\'ADR');
  assert.match(claude, /\*\*Lexique\*\* : \[docs\/LEXIQUE\.md\]/, 'lien vers le Lexique');
  assert.match(claude, /\*\*Autres\*\* :.*README\.md/, 'others → Autres');
  clean(dir);
});

test('défaut sain : sans config ni techno détectée → AUCUNE stack (pas "toutes")', () => {
  const { dir } = sync(['--models', 'copilot']); // dossier temp vide → rien à détecter
  assert.ok(!existsSync(join(dir, '.github', 'instructions', 'dotnet.instructions.md')), 'aucune stack ne doit être injectée sans config ni détection');
  clean(dir);
});

test('défaut sain : un .csproj présent → stack dotnet auto-détectée', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  writeFileSync(join(dir, 'app.csproj'), '<Project></Project>\n');
  sync(['--models', 'copilot'], dir);
  assert.ok(existsSync(join(dir, '.github', 'instructions', 'dotnet.instructions.md')), 'dotnet aurait dû être auto-détectée via .csproj');
  clean(dir);
});

test('détection : variantes .NET en profondeur (.fsproj enfoui) → dotnet', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  mkdirSync(join(dir, 'a', 'b', 'c'), { recursive: true });
  writeFileSync(join(dir, 'a', 'b', 'c', 'lib.fsproj'), '');
  const { out } = sync(['--detect-config'], dir);
  assert.match(out, /dotnet/, '.fsproj (même profond) doit compter comme dotnet');
  clean(dir);
});

test('détection file-driven (B-épurée) : sans stack-fichier correspondant → RIEN (requirements.txt ne fait plus python)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  mkdirSync(join(dir, 'poc'), { recursive: true });
  writeFileSync(join(dir, 'poc', 'requirements.txt'), 'flask\n');
  const { out } = sync(['--detect-config'], dir);
  assert.doesNotMatch(out, /python/, 'python ne doit PLUS être détecté (aucune conventions/stacks/python.md)');
  assert.match(out, /Aucune stack/i, 'sans fichier-preuve d\'une stack connue → rien détecté');
  clean(dir);
});

test('détection file-driven : tsconfig.json → typescript (detectFiles en frontmatter), avec sa preuve', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  writeFileSync(join(dir, 'tsconfig.json'), '{}');
  const { out } = sync(['--detect-config'], dir);
  assert.match(out, /typescript/, 'tsconfig.json doit détecter typescript (via son frontmatter detectFiles)');
  assert.match(out, /tsconfig\.json/, 'la détection doit CITER son fichier-preuve');
  clean(dir);
});

test('extends : --stacks react TIRE typescript (framework → langage), le génère et le logge', () => {
  const { dir, out } = sync(['--models', 'copilot', '--stacks', 'react']);
  assert.ok(existsSync(join(dir, '.github', 'instructions', 'react.instructions.md')), 'react.instructions.md attendu');
  assert.ok(existsSync(join(dir, '.github', 'instructions', 'typescript.instructions.md')), 'typescript doit être tiré par extends');
  assert.match(out, /react → \+typescript/, 'le tirage extends doit être tracé');
  clean(dir);
});

test('catalogue : --list montre la hiérarchie framework → langage (react → typescript)', () => {
  const { dir, out } = sync(['--list']);
  assert.match(out, /react.*→.*typescript/, '--list doit afficher react → typescript');
  clean(dir);
});

test('pack git (cœur) NAMESPACÉ : commit & clean-orphan-branches sous .claude/commands/git/ (/git:cmd)', () => {
  const { dir } = sync(['--models', 'anthropic']);
  assert.ok(existsSync(join(dir, '.claude', 'commands', 'git', 'clean-orphan-branches.md')), 'git/clean-orphan-branches manquante');
  assert.ok(existsSync(join(dir, '.claude', 'commands', 'git', 'commit.md')), 'git/commit manquante');
  assert.ok(!existsSync(join(dir, '.claude', 'commands', 'commit.md')), 'le cœur ne doit PAS être à plat (namespacé sous git/)');
  clean(dir);
});

test('namespacing : Copilot APLATIT (pas de namespace natif) → .github/prompts/git-commit.prompt.md', () => {
  const { dir } = sync(['--models', 'copilot']);
  assert.ok(existsSync(join(dir, '.github', 'prompts', 'git-commit.prompt.md')), 'Copilot doit aplatir en git-commit');
  clean(dir);
});

test('sélection par PACK : --commands git inclut le pack, un pack inconnu est signalé', () => {
  const { dir } = sync(['--models', 'anthropic', '--commands', 'git']);
  assert.ok(existsSync(join(dir, '.claude', 'commands', 'git', 'commit.md')), 'pack git demandé → généré');
  const { err } = sync(['--models', 'anthropic', '--commands', 'git,inexistant']);
  assert.match(err, /pack.*inconnu/i, 'un pack inconnu doit être signalé');
  clean(dir);
});

test('pack git : la stack forge github COLORE create-pr (fragment gh), et ne fuite PAS sans elle', () => {
  const { dir } = sync(['--models', 'anthropic', '--stacks', 'github']);
  const pr = readFileSync(join(dir, '.claude', 'commands', 'git', 'create-pr.md'), 'utf8');
  assert.match(pr, /gh pr create/, 'fragment github (mécanique gh) manquant');
  assert.match(pr, /WHY/, 'substance agnostique (le WHY) doit rester');
  const { dir: d2 } = sync(['--models', 'anthropic', '--stacks', 'dotnet']);
  const pr2 = readFileSync(join(d2, '.claude', 'commands', 'git', 'create-pr.md'), 'utf8');
  assert.doesNotMatch(pr2, /gh pr create/, 'le fragment github ne doit pas fuiter sans la stack forge github');
  clean(dir); clean(d2);
});

test('extensibilité (§11) : ajouter le pack craft est ADDITIF — /craft:codify-rule namespacé, sans toucher git', () => {
  const { dir } = sync(['--models', 'anthropic']);
  assert.ok(existsSync(join(dir, '.claude', 'commands', 'craft', 'codify-rule.md')), 'craft/codify-rule manquante');
  assert.ok(existsSync(join(dir, '.claude', 'commands', 'craft', 'audit-conventions.md')), 'craft/audit-conventions manquante');
  assert.ok(existsSync(join(dir, '.claude', 'commands', 'git', 'commit.md')), 'le pack git ne doit pas être affecté (additif)');
  clean(dir);
});

test('complétion guidée : /tests:check GUIDE (lint+test par stack) + pattern de gel + composition des fragments', () => {
  const { dir } = sync(['--models', 'anthropic', '--stacks', 'dotnet,react']);
  const check = readFileSync(join(dir, '.claude', 'commands', 'tests', 'check.md'), 'utf8');
  // intention + GUIDAGE : pour chaque stack, lint ET test
  assert.match(check, /CHAQUE stack/i, 'doit guider : agir pour chaque stack/projet');
  assert.match(check, /linter/i, 'doit ordonner de linter');
  assert.match(check, /tester/i, 'doit ordonner de tester');
  // pattern de complétion guidée (gel project-local) + RÉSOLUTION déterministe (verbatim)
  assert.match(check, /\.ai\/resolved\/check\.md/, 'doit référencer le fichier gelé (project-local)');
  assert.match(check, /1ᵉʳ run|résolu au/i, 'doit décrire le pattern résolu-au-1er-run');
  assert.match(check, /verbatim/i, 'doit dire COMMENT résoudre le fichier gelé (exécuter verbatim) → déterminisme');
  // composition : le COMMENT par stack vient des fragments
  assert.match(check, /dotnet test/, 'fragment dotnet (comment) manquant');
  assert.match(check, /vitest|npm run test/, 'fragment react (comment) manquant');
  clean(dir);
});

test('complétion guidée : /tests:live-test = TESTS en continu (≠ check, ≠ watch), gel .ai/resolved/live-test.md', () => {
  const { dir } = sync(['--models', 'anthropic', '--stacks', 'dotnet,react']);
  const lt = readFileSync(join(dir, '.claude', 'commands', 'tests', 'live-test.md'), 'utf8');
  assert.match(lt, /tests en continu|inner loop/i, 'essence : tests en continu');
  assert.match(lt, /\.ai\/resolved\/live-test\.md/, 'fichier gelé propre à live-test');
  assert.match(lt, /verbatim/i, 'résolution déterministe');
  assert.match(lt, /dotnet watch test/, 'fragment dotnet (test-watch)');
  assert.doesNotMatch(lt, /dotnet watch run|npm run dev/, 'live-test ne lance PAS l\'app (c\'est le rôle de /run:watch)');
  clean(dir);
});

test('le VRAI /run:watch = lance l\'APP en dev (hot-reload), pas les tests ; gel .ai/resolved/watch.md', () => {
  const { dir } = sync(['--models', 'anthropic', '--stacks', 'dotnet,react']);
  const w = readFileSync(join(dir, '.claude', 'commands', 'run', 'watch.md'), 'utf8');
  assert.match(w, /application en dev|hot-reload|serveur de dev/i, 'essence : lancer l\'app en dev');
  assert.match(w, /\.ai\/resolved\/watch\.md/, 'fichier gelé propre à watch');
  assert.match(w, /npm run dev|dotnet watch run/, 'fragments = serveurs de dev (app), pas tests');
  assert.doesNotMatch(w, /dotnet watch test|vitest/, 'watch ne lance PAS les tests (c\'est /tests:live-test)');
  clean(dir);
});

test('project-local reste À PLAT (bespoke, pas de pack) et toujours généré', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  mkdirSync(join(dir, '.ai', 'commands', 'deploy'), { recursive: true });
  writeFileSync(join(dir, '.ai', 'commands', 'deploy', 'command.md'), '---\ndescription: deploy\n---\nDéploie.\n');
  sync(['--models', 'anthropic', '--commands', 'git'], dir); // sélectionne le pack git, mais le local reste
  assert.ok(existsSync(join(dir, '.claude', 'commands', 'deploy.md')), 'la commande project-local doit rester à plat et toujours générée');
  assert.ok(!existsSync(join(dir, '.claude', 'commands', 'git', 'deploy.md')), 'le project-local n\'est pas namespacé');
  clean(dir);
});

test('détection non-dogmatique : react détecté hors src/ (nom de dossier arbitraire)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  mkdirSync(join(dir, 'mon-webapp'), { recursive: true });
  writeFileSync(join(dir, 'mon-webapp', 'package.json'), JSON.stringify({ dependencies: { react: '^18' } }));
  const { out } = sync(['--detect-config'], dir);
  assert.match(out, /react/, 'react doit être détecté dans un dossier arbitraire (pas seulement src/)');
  clean(dir);
});

test('détection monorepo : react dans src/<front>/package.json est détecté (back .sln à la racine)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  writeFileSync(join(dir, 'app.sln'), '');
  mkdirSync(join(dir, 'src', 'app-front'), { recursive: true });
  writeFileSync(join(dir, 'src', 'app-front', 'package.json'), JSON.stringify({ dependencies: { react: '^18' } }));
  const { out } = sync(['--detect-config'], dir);
  assert.match(out, /dotnet/, 'dotnet attendu (via .sln racine)');
  assert.match(out, /react/, 'react attendu (via src/app-front/package.json)');
  clean(dir);
});

function withGitRemote(dir, url) {
  mkdirSync(join(dir, '.git'), { recursive: true });
  writeFileSync(join(dir, '.git', 'config'), `[remote "origin"]\n\turl = ${url}\n\tfetch = +refs/heads/*:refs/remotes/origin/*\n`);
}

test('détection forge : host SaaS connu (github.com) → suggéré, avec preuve', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  withGitRemote(dir, 'git@github.com:acme/app.git');
  const { out } = sync(['--detect-config'], dir);
  assert.match(out, /"stacks": \[[^\]]*"github"/, 'github doit entrer dans la suggestion stacks');
  assert.match(out, /remote origin → github\.com/, 'doit citer le remote comme preuve');
  clean(dir);
});

test('détection forge : Azure DevOps ON-PREM via la signature /_git/ (host opaque) → azdev quand même', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  withGitRemote(dir, 'https://btvm231090/tfs/Collection/Project/_git/app');
  const { out } = sync(['--detect-config'], dir);
  assert.match(out, /"stacks": \[[^\]]*"azdev"/, 'azdev détecté via /_git/ malgré un host opaque');
  clean(dir);
});

test('détection forge : host OPAQUE (GitLab on-prem btvm231090) → INCERTAIN, oriente (convivial), PAS dans stacks', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  withGitRemote(dir, 'git@btvm231090:groupe/app.git');
  const { out } = sync(['--detect-config'], dir);
  assert.match(out, /ne reconnais pas son forge/i, 'doit signaler l\'incertitude, sans se taire');
  assert.match(out, /btvm231090/, 'doit citer le remote opaque vu');
  assert.match(out, /stacks.*--list|--list/i, 'doit orienter vers stacks + la liste des forges');
  assert.match(out, /"stacks": \[\]/, 'un forge incertain ne doit PAS être injecté dans stacks');
  clean(dir);
});

test('catalogue : --list liste les forges, github embarqué (✓) vs reconnus (fragment à contribuer)', () => {
  const { dir, out } = sync(['--list']);
  assert.match(out, /forges/i, 'la ligne forges doit exister');
  assert.match(out, /github ✓/, 'github a un fragment create-pr embarqué → ✓');
  assert.match(out, /gitlab/, 'les forges reconnus mais sans fragment restent listés');
  clean(dir);
});

test('détection forge : pas de .git → aucun forge, aucune note (best-effort silencieux)', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aicore-'));
  const { out } = sync(['--detect-config'], dir);
  assert.doesNotMatch(out, /forge NON reconnu|github|gitlab|azdev|bitbucket/, 'sans remote, ni forge ni note');
  clean(dir);
});
