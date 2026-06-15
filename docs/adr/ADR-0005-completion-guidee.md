# ADR-0005 — Complétion guidée : méta-ordre **résoudre / apprendre** + gel `.ai/resolved/<cmd>.md`

- **Statut** : Accepté — 2026-06-15 (démontré : `tests/check`, `tests/live-test`, `run/watch`).

## Contexte

Une commande cœur a souvent besoin de **concret projet** (la commande de test exacte, le serveur de dev, des
chemins). Mais le fragment cœur doit rester **agnostique** (aucun chemin en dur). La paramétrisation statique
a été écartée ([ADR-0002]) : rigide, et pousse le concret dans la config.

## Décision

- **Complétion guidée = un méta-ordre** embarqué dans la commande, **résolu au runtime par le LLM** → **zéro
  code sync** (ce n'est pas une feature du moteur, c'est un *pattern d'écriture de fragment*).
- **Pattern résoudre / apprendre** :
  1. **RÉSOUDRE** — si `.ai/resolved/<cmd>.md` existe → **exécute VERBATIM** ce qu'il liste (dans l'ordre,
     **sans re-découvrir ni re-demander**) → **déterminisme**.
  2. **APPRENDRE** — sinon (1ᵉʳ run) → **découvre** (indices par stack), **fais confirmer** à l'humain, puis
     **gèle** au format `- <stack> : <commande>`. Au run suivant, on retombe sur RÉSOUDRE.
- **Zone `.ai/resolved/`** = **gelée au runtime**, distincte de `.ai/commands/` (authored) et de la sortie du sync.
- Le **squelette guide intention + action** (« pour chaque stack : … ») ; la **composition** (fragments) fournit les indices de découverte.

## Branches écartées

- **Paramétrisation statique** (schéma de params dans `package.json`) : rigide, ne s'adapte pas, pousse le
  concret projet dans la config. → découverte + confirmation + gel au 1ᵉʳ run.
- **Chemins en dur dans les fragments** : casse l'agnosticité du cœur (un fragment cœur ne connaît pas l'arbo du projet).

## Conséquences

- ➕ **Agnostique livré → concret au 1ᵉʳ run → déterministe ensuite.** Le cœur reste portable ; le projet capture son concret une fois.
- ➕ **Zéro code sync** : c'est de la prose (méta-ordre) — le moteur ne change pas.
- ⚠️ **Le déterminisme EXIGE le « exécute verbatim, sans re-découvrir »** : sans cette consigne explicite de
  *résolution*, le LLM pourrait re-interpréter → non déterministe. Le format du fichier gelé est donc un **contrat** ([ADR-0001]/§11).
- Démontré par trois essences distinctes : `tests:check` (verdict), `tests:live-test` (tests continus), `run:watch` (app en dev) — chacune gèle son propre `.ai/resolved/<cmd>.md`.

[ADR-0001]: ADR-0001-adapters-inlines.md
[ADR-0002]: ADR-0002-commandes-packs-namespaces.md
