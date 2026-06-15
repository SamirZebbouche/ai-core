---
description: "Ouvre une demande de revue : délibère une bonne description (le WHY + les branches tuées), lie l'issue."
---
<!-- GÉNÉRÉ par ai-core/tools/sync-ai — n'édite PAS, édite le cœur (conventions/, commands/) -->
# /create-pr — ouvrir une demande de revue

Substance **agnostique du forge** (la mécanique vient du fragment de la stack forge active) :

1. **Vérifie l'état** : branche à jour sur la base, suite verte localement (`npm test` ou équivalent), pas de WIP.
2. **Rédige la description** — pas un dump du diff : le **problème** et le **WHY** de l'approche ; les
   **branches tuées** (la sortie de la délibération) ; **comment tester**.
3. **Lie l'issue** concernée. Marque **draft** si la revue n'est pas encore voulue.
4. ⚠️ **Ne pousse ni n'ouvre la demande sans GO explicite.** Présente titre + description, attends la validation.

## Forge — GitHub (`gh`)

- **`gh` installé ?** (`gh --version`). **Absent → propose de l'installer** avec la commande adaptée à l'OS
  (`winget install GitHub.cli` · `brew install gh` · `apt install gh`…), **après GO explicite** (installer = action système).
  Refus ou `gh` indisponible → **repli navigateur** : `git push -u origin HEAD`, puis ouvre l'URL « compare »
  imprimée par le push (ou `…/compare/<branche>?expand=1`).
- **Auth** : `gh auth status` OK (sinon `gh auth login`).
- Ouvrir : `git push -u origin HEAD`, puis `gh pr create --fill` (ajuste titre/corps ; `--draft` si besoin).
- **Lier l'issue** dans le corps : `Closes #<n>` (la ferme à la merge).
- Politique par défaut : **squash-merge** (un commit propre sur la base) sauf décision contraire du projet.

> **1 PR = 1 paquet livrable** : les commits TDD vivent **dans** la branche, pas de branches stackées.
