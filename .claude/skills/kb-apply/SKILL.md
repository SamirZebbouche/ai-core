---
name: kb-apply
description: Installe ou met à jour, à la carte, des pratiques de la base ai-core dans un projet local, au format natif des agents cibles. À lancer uniquement à la main (/kb-apply <chemin-du-projet> [agents…]), depuis une session ouverte dans ai-core.
disable-model-invocation: true
---

# kb-apply — appliquer des pratiques de la base à un projet

La procédure est **`APPLY.md`**, à la racine d'ai-core : la seule source, partagée avec le plug-in `ai-core`
(`/ai-core:apply`, lancé depuis le projet ciblé). Cette commande n'ajoute ni ne retire aucune étape.

Lis `APPLY.md` en entier et suis sa **partie A « Apply »**, avec :
- **BASE** = ai-core, le dossier courant : pas de clone à mettre à jour (saute « Get the base ») ;
  `kb <commande>` s'écrit `node tools/kb.mjs <commande>` ;
- **PROJECT** = le dossier donné en argument, ajouté à la session par `claude --add-dir <projet>`.

Formats et décisions : `docs/adr/ADR-0006-refonte-base-de-connaissance.md`,
`docs/adr/ADR-0007-distribution-en-plug-in.md`.
