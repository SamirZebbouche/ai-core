---
description: "Ouvre une demande de revue : délibère une bonne description (le WHY + les branches tuées), lie l'issue."
---

# /create-pr — ouvrir une demande de revue

Substance **agnostique du forge** (la mécanique vient du fragment de la stack forge active) :

1. **Vérifie l'état** : branche à jour sur la base, suite verte localement (`npm test` ou équivalent), pas de WIP.
2. **Rédige la description** — pas un dump du diff : le **problème** et le **WHY** de l'approche ; les
   **branches tuées** (la sortie de la délibération) ; **comment tester**.
3. **Lie l'issue** concernée. Marque **draft** si la revue n'est pas encore voulue.
4. ⚠️ **Ne pousse ni n'ouvre la demande sans GO explicite.** Présente titre + description, attends la validation.

{{stacks}}

> **1 PR = 1 paquet livrable** : les commits TDD vivent **dans** la branche, pas de branches stackées.
