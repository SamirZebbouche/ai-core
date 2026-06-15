# ai-core — Méthode & conventions IA partagées

Partager la méthode de travail avec l'IA (Claude, Copilot, Gemini) entre projets — une fois ratifiée, propagée par `npm update`.

Un **cœur versionné** (`conventions/`) → un sync qui génère les adapters (`CLAUDE.md`, `.github/copilot-instructions.md`, `GEMINI.md`). L'IA délibère avant de proposer ; les règles grandissent par la friction et sont ratifiées par PR.

→ [Pourquoi on a fait ça — l'histoire](docs/HISTOIRE.md)

---

## Installer dans un projet

```bash
npm i -D github:SamirZebbouche/ai-core            # dernière version (HEAD de main)
# reproductibilité : épingle un tag publié → github:SamirZebbouche/ai-core#v0.3.0
```

Déclare tes modèles et stacks dans `package.json` :

```json
"ai-core": { "models": ["anthropic"], "stacks": ["dotnet", "react"] }
```

Puis lance le sync :

```bash
npx ai-core-sync
```

Pas-à-pas complet : [HOWTO.md](HOWTO.md) · Découvrir le catalogue : `npx ai-core-sync --list`

---

## Ce que ça fait

### Les conventions embarquées

Chaque règle a une maison :

```
conventions/
  method.md        ← protocole de délibération (toujours actif, jamais opt-in)
  global.md        ← constitution : TDD, branches, langue — valable partout
  stacks/          ← scopé par techno : langage (typescript) · framework (react, extends typescript)…
  meta/            ← principes d'archi (le POURQUOI — architecture-principles.md)
```

Les **contexts** (règles par bounded context) sont **project-local** — dans `.ai/contexts/` de ton
projet, adossés à un ADR pour le *pourquoi*. C'est là qu'on écrit *« ES dans `billing`, CRUD assumé dans
`catalog` »*. Le sur-engineering vient de leur absence.

### Arborescence générée dans ton projet

```
mon-projet/
  .ai/contexts/  .ai/commands/      ← ton espace (bounded contexts + commandes, committé)
  package.json                       ← "ai-core": { "models": [...], "stacks": [...] }
  CLAUDE.md  GEMINI.md  .github/*   ← GÉNÉRÉS (bloc balisé) + ta zone libre
```

L'IA propose une règle → tu ratifies (PR) → bump de version → `npm update` à ton rythme.

### Finesse de sélection (sans config → tout)

- **`models`** : ne génère que les adapters des assistants utilisés (Claude-only → pas de `GEMINI.md`)
- **`stacks`** : liste un framework (`react`) → son langage (`typescript`) vient via `extends` ; si vide, auto-détectées
- **commandes** : packs cœur opt-in (`git`, `craft`…, namespacés `/git:commit`) **+** tes commandes project-local (`.ai/commands/`, à plat, assemblées par stack)

---

## Partis pris

- **Adapters générés committés** — un clone frais marche tout de suite ; le sync ne réécrit qu'un bloc balisé (`<!-- ai-core:start … end -->`), ta zone libre est préservée
- **Conventions inlinées, pas de pointeurs vers `.ai/`** — le stable est **copié** dans chaque adapter : duplication **générée** (zéro drift, re-sync = cohérent) et **garantie** d'être en contexte. `.ai/` est réservé à *ton* volatil (contexts, commandes, gel runtime) ; mono-LLM → pas de `.ai/`. Pourquoi (et l'alternative écartée) : [ADR-0001](docs/adr/ADR-0001-adapters-inlines.md)
- **Copilot/Gemini n'importent pas** de fichiers externes → leurs adapters sont bêtes, donc générés (coût : une étape de sync)
- **Contexts project-local** — un submodule ne peut pas porter les fichiers du projet parent ; le sync recolle
- **Interop gracieuse** — même méthode, horsepower différent (Claude = arbre agentique ; Copilot/Gemini = séquentiel)
- **Anti-bloat** — règle morte → élaguée ; règles contradictoires → pondérées, jamais supprimées (cf. [`architecture-principles.md`](conventions/meta/architecture-principles.md) §9)
- **Proportionnel à la porte** — on ne sur-délibère pas : porte à double sens → fait ; porte à sens unique → creuse

---

## Développer / contribuer

Aucun build — JS pur (ESM) + Markdown, zéro dépendance. Node ≥ 18.

```bash
npm test        # runner intégré Node — tests/lib.test.mjs + tests/sync.test.mjs
npm run sync    # démo : génère dans .sync-out/ (gitignoré)
```

Contribuer une règle = **PR sur ce repo** (l'IA propose, l'humain ratifie, bump de version). `npm update` dans les projets consommateurs. **Recettes (ajouter une stack / un pack / un forge) : [CONTRIBUTING.md](CONTRIBUTING.md).**

**Pour aller plus loin :** [`method.md`](conventions/method.md) · [`architecture-principles.md`](conventions/meta/architecture-principles.md) · [`taxonomy.md`](conventions/meta/taxonomy.md) · [Lexique interne](docs/lexique.md) · [Spécificités par fournisseur](docs/fournisseurs.md)
