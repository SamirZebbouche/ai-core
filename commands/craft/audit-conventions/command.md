---
description: "Audite les conventions (cœur + .ai/contexts) : élague le mort, pondère les conflits, repère les mauvais foyers."
---

# /audit-conventions — hygiène de la constitution

Deux opérations **DISTINCTES** (ne pas les confondre) :

1. **Élaguer** une règle **morte / redondante** (ne se déclenche jamais, doublon exact) → hygiène pure :
   **propose la suppression**.
2. **Pondérer** deux règles **qui se contredisent** → **ne supprime PAS** ; rappelle laquelle est la plus
   **lourde** (la plus fondamentale gagne ce round), **modulée par le contexte**. Aucune n'est retirée.

Vérifie aussi :
- **Mauvais foyer** (taxonomy) : une règle techno dans `global`, une règle projet dans le cœur → propose le bon foyer.
- **Renvoi mort** : une convention qui pointe un fichier-source du cœur (lien cassé une fois inliné/scopé chez le consommateur).
- **Drift** : une règle inlinée qui recopie un doc volatil (devrait *pointer*, pas recopier).

⚠️ **Rapport pour décision humaine.** Ne modifie rien d'autorité.
