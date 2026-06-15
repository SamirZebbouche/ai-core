---
description: "La boucle de feedback : relance les vérifications pertinentes à chaque sauvegarde (rapide, continu) — l'inner loop du RED→GREEN."
---

# /watch — la boucle de feedback rapide (inner loop TDD)

**Intention** : un **retour quasi-instantané** pendant que tu codes — relancer **automatiquement** les
vérifications pertinentes **à chaque sauvegarde**, en **mode watch**, optimisé **vitesse** (seulement
l'affecté). C'est l'**inner loop** du RED→GREEN : tu écris, tu vois rouge/vert sans quitter l'éditeur.
*(≠ `/check` : lui **certifie** complet, à la demande, avant commit ; `/watch` **accompagne**, rapide et permanent.)*

**Donc, concrètement** : pour **CHAQUE stack / projet actif**, **lance sa boucle watch** (re-run sur
changement). Plusieurs stacks → **plusieurs watchers en parallèle** (back .NET *et* front React). Le
**comment** par stack vient de la **composition** ci-dessous. Ce sont des processus **longue durée** : tu les laisses tourner.

Le concret est **agnostique à la livraison**, **résolu au 1ᵉʳ run**, **déterministe ensuite** :

1. **RÉSOUDRE — si `.ai/resolved/watch.md` existe** → **lance VERBATIM** la commande watch de chaque stack
   listée (telle quelle, **sans re-découvrir ni re-demander**). Fin.
2. **APPRENDRE — sinon (1ᵉʳ run, ou stack absente)** → résous les **commandes watch réelles** (indices
   ci-dessous), **propose-les, fais confirmer**, puis **écris-les** dans **`.ai/resolved/watch.md`** au format ci-dessous.
   ⚠️ Confirme avant de lancer/geler.

{{stacks}}

## Le fichier gelé `.ai/resolved/watch.md` (le **contrat** de résolution)
**Une ligne par stack**, format **exact** `- <stack> : <commande watch>` — relue et **lancée verbatim** par le cas 1 :
```
# Résolu — /watch (confirmé)
- dotnet : dotnet watch test
- react  : npm run test -- --watch
```
Committé · éditable à la main. *(Zone `.ai/resolved/` = gelée au runtime, distincte de `.ai/commands/` et de la sortie du sync.)*
