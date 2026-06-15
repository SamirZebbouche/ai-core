---
description: "Élague les branches locales dont la branche distante a disparu (PR/MR mergée puis supprimée)."
---
<!-- GÉNÉRÉ par ai-core/tools/sync-ai — n'édite PAS, édite le cœur (conventions/, commands/) -->
# /clean-orphan-branches — élaguer les branches locales orphelines

Pur git, **agnostique du forge**. Nettoie les branches locales qui suivent une remote disparue.

1. `git fetch --prune` — met à jour les références, marque les upstreams disparus.
2. Repère les branches dont l'upstream est `[gone]` : `git branch -vv` → lignes contenant `: gone]`.
3. **Liste les candidates à l'humain et demande confirmation** avant toute suppression (porte à sens unique).
4. Sur GO : `git branch -d <branch>` (jamais `-D` sans raison explicite — `-d` refuse une branche non mergée).

⚠️ Ne touche **jamais** la branche courante ni la branche par défaut (`main`/`master`). Aucune action distante.
