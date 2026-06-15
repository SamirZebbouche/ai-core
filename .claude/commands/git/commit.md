---
description: "Compose un commit Conventional Commits serré (sujet ≤ 72, le WHY pas le WHAT) après revue du diff."
---
<!-- GÉNÉRÉ par ai-core/tools/sync-ai — n'édite PAS, édite le cœur (conventions/, commands/) -->
# /commit — un commit propre, conventionnel

1. **Inspecte** le diff *stagé* (`git diff --cached`). Si rien n'est stagé, montre `git status` et demande
   quoi inclure — ne `git add` pas à l'aveugle.
2. **Un commit = un incrément cohérent** (1 lot TDD). Si le diff mélange plusieurs sujets, **propose de
   découper** plutôt que de tout empaqueter. Jamais un commit par fichier.
3. **Rédige le message** : sujet `<type>(scope): …` **≤ 72 car.** (types : `feat fix chore ci docs refactor test`) ;
   corps **2-5 lignes max**, le **WHY** pas le WHAT ; au-delà → c'est pour la **description de PR**.
4. ⚠️ **Ne committe pas sans GO explicite de l'humain.** Présente le message proposé, attends la validation.
