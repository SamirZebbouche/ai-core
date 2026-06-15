# ADR-0003 — Stacks : hiérarchie `kind`/`extends` + détection **file-driven** (B-épurée)

- **Statut** : Accepté — 2026-06-15 (implémenté : `tools/lib/stacks.mjs`, stacks `dotnet`/`typescript`/`react`).

## Contexte

Une stack doit (1) être **détectée** quand elle s'applique à un projet, et (2) exprimer la relation
**langage/framework** (React *repose sur* TypeScript). L'implémentation initiale détectait via une **table JS
en dur** (`*.csproj → dotnet`, `go.mod → go`, `package.json:react → react`…) et n'avait **pas** de hiérarchie.

## Décision

- **Une stack = un fichier** `conventions/stacks/<x>.md`. Sa métadonnée vit dans son **frontmatter** :
  - `kind` : `language` (défaut) | `framework` ;
  - `extends` : le langage qu'un framework **tire transitivement** (`react extends typescript`) ;
  - `detectFiles` / `detectDependency` : la **détection = donnée** (fichier-preuve / dépendance npm).
- **Détection FILE-DRIVEN** : le moteur lit `stacks/*.md` → plus de table JS, plus de catalogue, plus de fallback.
  « Pas de fichier-stack correspondant → pas d'avis → rien à détecter. »
- **Sélectionner un framework tire son langage** (`resolveExtends`, transitif), `applyTo` scope chacun.
- Les clés internes (`kind`/`extends`/`detect*`) sont **filtrées** de la sortie Copilot (qui ne lit qu'`applyTo`).

## Branches écartées

- **Table de détection JS hardcodée.** Catalogue ouvert *dans le code* → ajouter une stack = du JS ; couple la
  détection au moteur ; produit l'artefact « détecté mais non colorié ». → **détection = donnée** (frontmatter).
- **Fallback / catalogue séparé.** Aucun. Une source unique (le fichier de la stack). Conséquence assumée : les
  détections spéculatives **java/go/python/rust partent** (un test change : `requirements.txt` ne fait plus `python`).
- **Pas de hiérarchie** (lister `react` **et** `typescript` à la main) : redondant et oublieux ; le framework doit tirer son langage.

## Conséquences

- ➕ **Ajouter une stack = un `.md`, zéro JS** (additif, §11) — contribuable sans toucher le moteur (cf. `CONTRIBUTING.md`).
- ➕ Détection **honnête** : pas de faux positifs spéculatifs ; cite sa preuve ; l'humain arbitre (suggestion).
- ➖ Perte des détections java/go/rust/python toutes faites — **simplification assumée** (elles reviennent comme stacks-fichiers si besoin).
- La **logique pure** (parse frontmatter, `fileMatches`, `resolveExtends`) vit dans `tools/lib/stacks.mjs` (hexagonal, 100 % testée).
