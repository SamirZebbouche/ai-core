# Spécificités par fournisseur (Claude · Copilot · Gemini)

> **Pourquoi un même cœur produit des adapters DIFFÉRENTS selon l'outil.** ai-core applique sa propre
> archi hexagonale : un cœur stable (`conventions/`, `commands/`) → des adapters **générés**. Mais chaque
> outil a des **capacités différentes** (scope, références, namespaces). L'interop **dégrade gracieusement** :
> *même méthode, horsepower différent — pas « tous pareils », mais « tous la même méthode, chacun à son niveau ».*
> Ce doc est la **matrice** de ces différences.
>
> Il vit dans `docs/` (hors cœur, **non embarqué**) : il décrit comment ai-core **fabrique**, pas une règle
> à injecter chez le consommateur. Voir [`lexique.md` §F](lexique.md) pour la **cascade** de résolution des références.

## La matrice

| Dimension | Claude (`CLAUDE.md`) | Copilot (`.github/`) | Gemini (`GEMINI.md`) |
|---|---|---|---|
| **Socle** (method/global/meta) | inliné, toujours en contexte | inliné dans `copilot-instructions.md` | inliné, toujours en contexte |
| **Scope d'une stack/context** | **méta-ordre** dérivé d'`applyTo` | **`applyTo` NATIF** (fichier séparé `.github/instructions/<x>.instructions.md`) | **méta-ordre** (comme Claude) |
| **Référence** vers un autre doc | `@import` possible *dans `CLAUDE.md`* (pas les commandes) → sinon inline | pas d'`@import` → **inline** | pas d'`@import` → **inline** |
| **Commande — namespace** | sous-dossier natif → `/git:commit` | **aplati** `git-commit` (pas de namespace) | sous-dossier → `/git:commit` |
| **Frontmatter généré** | strippé (tout inliné) | **gardé** (`applyTo`), clés internes filtrées | strippé |

## Les deux leviers de portée (le point clé)

Une règle de stack/context ne s'applique qu'à **certains fichiers**. Deux façons d'y arriver, selon ce que l'outil sait faire :

1. **Natif** (Copilot) — l'`applyTo` du frontmatter est lu par l'outil → scoping **machine, précis**. C'est
   *pourquoi* stacks et contexts vont dans des fichiers `.instructions.md` **séparés** (pas inlinés dans le global).
2. **Méta-ordre** (Claude / Gemini) — pas de scope natif dans un fichier unique. Le sync **dérive** une
   instruction en langage naturel depuis `applyTo` et la **préfixe** à la section :
   ```
   > 📌 **Portée** — applique cette section **uniquement** aux fichiers `**/*.cs`.
   # Stack — .NET / C#
   ```
   Probabiliste, mais **universel** (marche sur n'importe quel outil agentique).

> **Source unique, anti-drift** : la portée est écrite **une seule fois** — `applyTo`, dans le frontmatter
> de la stack/context. Copilot l'utilise nativement ; Claude/Gemini la reçoivent en **méta-ordre dérivé**.
> Pas de double-écriture (le titre ne répète plus « (scoped : …) »), donc pas de dérive possible.

C'est la **cascade appliquée au scope**, sœur de la cascade `@import › lien › inline` des références
([`lexique.md` §F](lexique.md)) : *on prend le meilleur mécanisme que l'outil offre, on retombe sur le
filet universel (méta-ordre / inline) sinon.*

## Conséquences pratiques

- Un shop **Claude-only** (`models: ["anthropic"]`) n'a ni `.github/` ni `GEMINI.md` ; le scope passe par méta-ordre.
- Un shop **Copilot** a le scoping le plus **précis** (natif), mais pas d'`@import` (tout inliné).
- Le **namespacing** des commandes n'est natif que chez Claude/Gemini ; Copilot **aplatit** (`<pack>-<cmd>`) — la collision reste résolue *par construction* (cf. [`meta/architecture-principles.md`](../conventions/meta/architecture-principles.md) §11).
- **Même constitution, même méthode** partout — seul le *mécanisme d'application* diffère.
