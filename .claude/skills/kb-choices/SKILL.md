---
name: kb-choices
description: Repasse un par un les choix d'un projet local (les pratiques à choix qu'il a installées : niveau d'autonomie git, rythme des revues, déclenchement du mutation testing, langues…) pour que l'humain confirme ou change chacun. À lancer uniquement à la main (/kb-choices <chemin-du-projet>), depuis une session ouverte dans ai-core ; kb-apply la propose à la fin de chaque passage.
disable-model-invocation: true
---

# kb-choices — repasser les choix d'un projet

La procédure est **`APPLY.md`**, à la racine d'ai-core : la seule source, partagée avec le plug-in `ai-core`
(`/ai-core:choices`, lancé depuis le projet ciblé). Cette commande n'ajoute ni ne retire aucune étape.

Lis `APPLY.md` en entier et suis sa **partie B « Review the project's choices »**, avec :
- **BASE** = ai-core, le dossier courant : pas de clone à mettre à jour (saute « Get the base ») ;
  `kb <commande>` s'écrit `node tools/kb.mjs <commande>` ;
- **PROJECT** = le dossier donné en argument, ajouté à la session par `claude --add-dir <projet>`.

Formats et décisions : `docs/adr/ADR-0006-refonte-base-de-connaissance.md`,
`docs/adr/ADR-0007-distribution-en-plug-in.md`.
