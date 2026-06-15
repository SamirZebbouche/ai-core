---
description: "Lance l'application en mode DEV (hot-reload) : vois tes changements de code en live dans l'app qui tourne."
---

# /watch — lancer l'app en dev (hot-reload)

**Intention** : faire **tourner l'application en mode développement** pour **voir tes changements de code en
live** dans l'app — serveurs de dev avec rechargement à chaud (HMR / restart auto). C'est le **runtime de dev**,
pas la vérification.
*(≠ `/check` : le verdict. ≠ `/tests:live-test` : les **tests** en continu. Ici on lance **l'application elle-même**.)*

**Donc, concrètement** : pour **CHAQUE stack / projet actif**, **lance son serveur de dev**. Une app back+front
→ **les deux en parallèle** (l'API *et* le front, chacun son port). Le **comment** par stack vient de la
**composition** ci-dessous. Processus **longue durée** : laisse-les tourner pendant que tu développes.

Le concret est **agnostique à la livraison**, **résolu au 1ᵉʳ run**, **déterministe ensuite** :

1. **RÉSOUDRE — si `.ai/resolved/watch.md` existe** → **lance VERBATIM** la commande de dev de chaque stack
   listée (telle quelle, **sans re-découvrir ni re-demander**). Fin.
2. **APPRENDRE — sinon (1ᵉʳ run, ou stack absente)** → résous les **commandes de dev réelles** (indices
   ci-dessous), **propose-les, fais confirmer**, puis **écris-les** dans **`.ai/resolved/watch.md`** au format ci-dessous.
   ⚠️ Confirme avant de lancer/geler.

{{stacks}}

## Le fichier gelé `.ai/resolved/watch.md` (le **contrat** de résolution)
**Une ligne par stack**, format **exact** `- <stack> : <commande dev>` — relue et **lancée verbatim** par le cas 1 :
```
# Résolu — /watch (confirmé)
- dotnet : dotnet watch run --project src/Api
- react  : npm run dev
```
Committé · éditable à la main. *(Zone `.ai/resolved/` = gelée au runtime, distincte de `.ai/commands/` et de la sortie du sync.)*
