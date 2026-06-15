# Contribuer à ai-core

> Contribuer = **éditer le cœur (`conventions/`, `commands/`) puis PR** — la PR **EST** la ratification
> (l'IA propose, l'humain ratifie, bump de version). Jamais éditer un adapter généré ni le bloc managé.

## Règles du jeu (non négociables)

- **Zéro dépendance, ESM pur, Node ≥ 18.** Tests = runner intégré `node:test` (`npm test`). Couverture gatée : **lines 95 / funcs 90 / branches 80**.
- **Hexagonal appliqué à l'outil** : la logique **pure** vit dans `tools/lib/*` (testable, sans IO) ; `tools/sync-ai.mjs` est l'**orchestrateur** (IO + CLI). Garde `lib/` pur.
- **Dogfood** : ai-core génère son propre `CLAUDE.md` depuis ses `conventions/`. Si tu touches au socle (`method/global/meta`), **relance `node tools/sync-ai.mjs`** et commite le `CLAUDE.md` régénéré — sinon la CI (`dogfood`) échoue.
- **TDD + lots relisibles** : 1 lot = 1 incrément testé = 1 commit ; pause-revue entre lots (cf. `conventions/method.md` §8).

## Recette — ajouter une **stack** (`conventions/stacks/<x>.md`)

Une stack = un fichier `.md`, **zéro JS** (détection *file-driven*). Frontmatter :

```yaml
---
applyTo: ["**/*.ts", "**/*.tsx"]   # scope Copilot NATIF ; sert AUSSI à dériver le méta-ordre de portée (Claude/Gemini)
kind: framework                    # language (défaut) | framework
extends: typescript                # un FRAMEWORK tire son LANGAGE transitivement (react → typescript)
detectFiles: ["tsconfig.json"]     # détection par fichier-preuve ("*.ext" suffixe, ou nom exact)
detectDependency: react            # détection par dépendance npm (lue dans package.json)
---
# Stack — React          ← NE répète PAS la portée dans le titre : elle vient d'applyTo (méta-ordre auto)
```

Particularités à ne pas louper :
- Les clés internes (`kind`/`extends`/`detect*` = `STACK_META_KEYS`) sont **filtrées** du `.instructions.md` Copilot (qui ne lit qu'`applyTo`). Ne t'étonne pas de ne pas les y voir.
- Une stack peut n'exister **que comme fragment de commande** (pas de convention dédiée) — cf. le forge.
- Détection = **suggestion** (`--detect-config`/`--config`), jamais imposée. Pas de fichier-preuve → rien détecté (c'est sain).

## Recette — ajouter une **commande** / un **pack** (`commands/<pack>/<cmd>/`)

```
commands/<pack>/<cmd>/
  command.md      # squelette AGNOSTIQUE + {{stacks}} (point d'injection des fragments)
  <stack>.md      # fragment : le CONCRET techno, ajouté SI la stack est active (composition additive)
```

- **Namespacé** : `/<pack>:<cmd>` (Claude/Gemini sous-dossier) · `<pack>-<cmd>` (Copilot, aplati). Collision résolue **par construction**.
- **Opt-in** par pack via `commands` (project-local `.ai/commands/<cmd>/` reste à plat, toujours généré).
- Le squelette **GUIDE l'intention + l'action** (« pour chaque stack : fais X ») ; les fragments fournissent le **comment**. La composition assemble. Cf. `commands/tests/check/` comme modèle.
- **Chemins / concret projet ⇒ JAMAIS en dur** → **complétion guidée** (ci-dessous).

## Recette — ajouter un **forge** (GitHub/GitLab/Azure DevOps…)

Un forge **n'est pas une stack-fichier** : c'est un **fragment** `commands/<pack>/create-pr/<forge>.md` (la mécanique `gh`/`glab`/`az`) **+** un nom dans `FORGES` (`tools/sync-ai.mjs`). La détection (best-effort) lit le remote `origin` : host SaaS connu, ou Azure DevOps via la signature `/_git/`. Host opaque (on-prem) → non deviné, la détection invite à le déclarer. Cf. [`docs/fournisseurs.md`](docs/fournisseurs.md).

## Pattern — **complétion guidée** (concret projet, sans le coder en dur)

Quand une commande a besoin de concret projet (commande de test, chemins), le fragment embarque un **méta-ordre** (résolu au runtime par le LLM, **zéro code sync**) :

1. **Résoudre** : si `.ai/resolved/<cmd>.md` existe → exécute **verbatim** ce qu'il liste (déterministe, sans re-découvrir).
2. **Apprendre** (1ᵉʳ run) : découvre, **fais confirmer** par l'humain, **gèle** le résultat dans `.ai/resolved/<cmd>.md`.

Zone `.ai/resolved/` = **gelée au runtime**, distincte de `.ai/commands/` (authored) et de la sortie du sync.

## Où va quelle règle ?

Avant de poser une règle, applique la **taxonomy** : universelle → `global`/`meta` · techno → `stacks/<x>` · projet → `.ai/contexts/` (project-local) · référence → context-pointeur. Détails : [`conventions/meta/taxonomy.md`](conventions/meta/taxonomy.md).

**Pour aller plus loin** : [`docs/lexique.md`](docs/lexique.md) (vocabulaire) · [`docs/fournisseurs.md`](docs/fournisseurs.md) (par outil) · [`conventions/method.md`](conventions/method.md) (méthode) · [`HOWTO.md`](HOWTO.md) (côté consommateur).
