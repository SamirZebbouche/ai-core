---
description: "L'oracle : verdict « est-ce vert ? » sur le changement. Lint + test (+ types/build) par stack ; concret résolu au 1ᵉʳ run."
---

# /check — l'oracle : le projet est-il sûr à livrer ?

**Intention** : produire un **verdict de confiance** « est-ce vert ? » sur le changement — toutes les portes
objectives qui certifient que c'est **sûr à committer** (ce que la CI exigerait). Si rouge → **dis ce qui casse**.

**Donc, concrètement** : pour **CHAQUE stack / projet actif**, tu dois **linter** ET **tester** (+ vérifier les
**types**, + **build** si pertinent). Le **comment** par stack vient de la **composition** ci-dessous — applique
chaque bloc à sa partie (back .NET, front React…), puis **agrège un seul verdict** (vert seulement si TOUT passe).

Le concret est **agnostique à la livraison**, **résolu au 1ᵉʳ run**, **déterministe ensuite** :

1. **RÉSOUDRE — si `.ai/resolved/check.md` existe** → c'est la **source déterministe**. Lis-le et, pour chaque
   ligne `- <stack> : <commande>`, **exécute la commande VERBATIM** (telle quelle, dans l'ordre) — **ne re-découvre
   PAS, ne re-demande PAS**. Puis **agrège un seul verdict** (vert seulement si tout passe ; rouge → dis ce qui casse). Fin.
2. **APPRENDRE — sinon (1ᵉʳ run, ou stack absente du fichier)** → résous les **commandes réelles** (lint + test +
   types par stack, indices ci-dessous), **propose-les, fais confirmer**, puis **écris-les** dans
   **`.ai/resolved/check.md`** au format ci-dessous. ⚠️ Rien d'irréversible sans GO ; on n'écrit qu'**après** confirmation.
   Au run suivant, on retombe sur le cas 1 (déterministe).

{{stacks}}

## Le fichier gelé `.ai/resolved/check.md` (le **contrat** de résolution)
**Une ligne par stack**, format **exact** `- <stack> : <commande shell>` — c'est ce que le cas 1 relit et exécute **verbatim** :
```
# Résolu — /check (confirmé)
- dotnet : dotnet test && dotnet format --verify-no-changes
- react  : npm run test && npm run typecheck && npm run lint
```
Committé (l'équipe le partage). Éditable à la main : changer une ligne change ce que `/check` exécutera, sans
re-découverte. *(Zone `.ai/resolved/` = gelée au runtime, distincte de `.ai/commands/` que tu écris et de la sortie du sync.)*
