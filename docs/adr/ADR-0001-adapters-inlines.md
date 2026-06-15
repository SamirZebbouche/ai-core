# ADR-0001 — Adapters **inlinés** (le stable) ; `.ai/` pour le volatil — pas de matérialisation-vers-`.ai/` + pointeurs

- **Statut** : Accepté — 2026-06-15.
- **Révise** : la direction « matérialisation `.ai/` + adapters = pointeurs minces » envisagée plus tôt
  (lexique §F, roadmap). On la **nuance** ici après passage au réfuteur.

## Contexte

ai-core génère **N adapters** (Claude `CLAUDE.md`, Copilot `.github/*`, Gemini `GEMINI.md`) depuis **un cœur
unique** (`conventions/`). Question de structure : faut-il **inliner** les conventions dans chaque adapter
(donc des copies générées) **ou** les **matérialiser une fois** dans `.ai/` et faire **pointer** les adapters
dessus (`@import` / lien / méta-ordre) — pour « éviter la duplication d'instructions » ?

## Décision

- **Inliner le STABLE** (method / global / meta / stacks) dans chaque adapter.
- **Réserver `.ai/` au VOLATIL / AUTHORED / RUNTIME** : `contexts/` (écrits par le projet), `commands/`
  (atelier d'assemblage), `resolved/` (gel de complétion guidée au runtime).
- **Mono-LLM → pas de hub `.ai/`** : un seul consommateur ⇒ l'indirection est gratuite ⇒ on écrit
  directement dans son dossier natif (`.claude/` + `CLAUDE.md`).
- La **cascade `@import › lien › inline`** reste un **principe de repli par référence PONCTUELLE**
  (quand un outil offre mieux que l'inline pour *un* renvoi), **pas** un objectif de **tout pousser** dans `.ai/`.

## Pourquoi — les branches tuées

**Branche écartée : matérialiser le stable dans `.ai/` + adapters pointeurs.** Trois réfutations :

1. **La duplication évitée est GÉNÉRÉE, pas maintenue à la main.** DRY adresse le *drift* des artefacts
   **humains** ; des copies **machine** identiques ne dérivent jamais (re-sync = cohérent) et ne coûtent rien.
   → on optimiserait un **non-problème**.
2. **Les pointeurs ne marchent que pour Claude** (`@import`, et pas dans les commandes). Copilot/Gemini ne
   suivent pas → ils **inline de toute façon**. Dans le cas *visé* (multi-LLM), **2 outils sur 3 dupliquent
   quand même** : le but est **structurellement inatteignable**.
3. **Inline = garantie ; pointeur = pari.** La constitution **doit être** en contexte. Un pointeur est soit
   Claude-only, soit un méta-ordre **probabiliste**. On ne parie pas la constitution sur « merci de lire ce fichier ».

## Conséquences

- ➕ **Simple, garanti, self-contained** : un clone frais marche tout de suite ; **zéro drift** (re-sync = cohérent).
- ➕ Cohérent avec « inline le stable, méta-ordre/pointe le volatil » (on le suivait déjà à ~90 %).
- ➖ `CLAUDE.md`/`GEMINI.md` **volumineux** et **diff bruyant** à chaque changement de conventions — mais dans
  des fichiers **générés** (le relecteur les ignore ; le vrai diff est dans `conventions/`).
- ➖ Pas d'« économie de contexte » par pointeur — mais `@import` **charge** le contenu de toute façon, et les
  `.instructions.md` scopés (Copilot) sont déjà *lazy* via `applyTo`. Donc rien de perdu.
- **Porte à double sens** : réversible. Si une **vraie douleur** apparaît (pas une intuition DRY), on revisite.

## Pour le consommateur d'ai-core

Tes adapters (`CLAUDE.md`, `.github/*`, `GEMINI.md`) sont **inlinés et committés exprès** — voir le README, section *Partis pris*.
