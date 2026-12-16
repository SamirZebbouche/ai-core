---
name: kb-contribute
description: Propose les pratiques de la version locale d'ai-core (branche `local`) à ai-core officiel, un sujet par branche et une PR par sujet, après le test de la conférence, le contrôle de fuite et un GO. À lancer uniquement à la main (/kb-contribute), depuis une session ouverte dans ai-core.
disable-model-invocation: true
---

# kb-contribute — proposer la version locale à ai-core officiel

La procédure est **`CONTRIBUTE.md`**, à la racine d'ai-core : la seule source, partagée avec le plug-in
`ai-core` (`/ai-core:contribute`, lancé depuis le projet ciblé). Cette commande n'ajoute ni ne retire aucune
étape.

Lis `CONTRIBUTE.md` en entier et suis-le, avec :
- **BASE** = ai-core, le dossier courant, qui doit porter la branche `local` (dépôt de travail utilisé comme
  clone) ; `kb <commande>` s'écrit `node tools/kb.mjs <commande>` ;
- push et PR selon le niveau déclaré dans `CLAUDE.md` (« In this project » de `git-action-gate`) ; la fusion
  des PR reste à l'humain.

Décisions : `docs/adr/ADR-0007-distribution-en-plug-in.md` (§6 et §7).
