---
description: "Tests en CONTINU : relance les tests pertinents à chaque sauvegarde (rapide, affecté) — l'inner loop du RED→GREEN."
---

# /live-test — les tests en continu (inner loop TDD)

**Intention** : un **retour de correction quasi-instantané** pendant que tu codes — relancer **automatiquement
les tests** pertinents **à chaque sauvegarde**, en mode watch, optimisé **vitesse** (seulement l'affecté).
C'est l'**inner loop** du RED→GREEN.
*(≠ `/check` : lui produit le **verdict complet** à la demande, avant commit. ≠ `/run:watch` : lui lance
l'**application en dev** pour voir le code tourner — ici on ne lance que les **tests**.)*

**Donc, concrètement** : pour **CHAQUE stack / projet actif**, **lance ses tests en mode watch**. Plusieurs
stacks → **plusieurs runners en parallèle**. Le **comment** par stack vient de la **composition** ci-dessous.
Processus **longue durée** : tu les laisses tourner.

Le concret est **agnostique à la livraison**, **résolu au 1ᵉʳ run**, **déterministe ensuite** :

1. **RÉSOUDRE — si `.ai/resolved/live-test.md` existe** → **lance VERBATIM** la commande de chaque stack
   listée (telle quelle, **sans re-découvrir ni re-demander**). Fin.
2. **APPRENDRE — sinon (1ᵉʳ run, ou stack absente)** → résous les **commandes de test-watch réelles** (indices
   ci-dessous), **propose-les, fais confirmer**, puis **écris-les** dans **`.ai/resolved/live-test.md`** au format ci-dessous.

{{stacks}}

## Le fichier gelé `.ai/resolved/live-test.md` (le **contrat** de résolution)
**Une ligne par stack**, format **exact** `- <stack> : <commande>` — relue et **lancée verbatim** par le cas 1 :
```
# Résolu — /live-test (confirmé)
- dotnet : dotnet watch test
- react  : npm run test -- --watch
```
Committé · éditable à la main. *(Zone `.ai/resolved/` = gelée au runtime, distincte de `.ai/commands/` et de la sortie du sync.)*
