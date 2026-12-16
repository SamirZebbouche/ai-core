---
name: kb-harvest
description: Récolte, en lecture seule, les pratiques d'un projet local (nouvelles ou amendées) et les propose à la base ai-core sous forme de PR. À lancer uniquement à la main (/kb-harvest <chemin-du-projet>), depuis une session ouverte dans ai-core.
disable-model-invocation: true
---

# kb-harvest — tirer les pratiques d'un projet vers ai-core

La procédure est **`HARVEST.md`**, à la racine d'ai-core : la seule source, partagée avec le plug-in
`ai-core` (`/ai-core:harvest`, lancé depuis le projet ciblé). Cette commande n'ajoute ni ne retire aucune
étape.

Lis `HARVEST.md` en entier et suis-le dans son cas **« inside ai-core »**, avec :
- **BASE** = ai-core, le dossier courant ; `kb <commande>` s'écrit `node tools/kb.mjs <commande>` ;
- **PROJECT** = le dossier donné en argument, ajouté à la session par `claude --add-dir <projet>` ;
- commit, push et PR selon le niveau déclaré dans `CLAUDE.md` (« In this project » de `git-action-gate`) ;
  la ratification, c'est le merge de la PR, que l'humain seul fait.

Formats et décisions : `docs/adr/ADR-0006-refonte-base-de-connaissance.md`,
`docs/adr/ADR-0007-distribution-en-plug-in.md`.
