# ADR-0007 — Distribution d'ai-core en plug-in, lancé depuis le projet ciblé

- **Statut** : Proposé — 2026-12-16 (ratifié au merge de la PR `feat/2026-12-16-plugin`).
- **Amende** : ADR-0006 (§2 et §9 ; les flux ne partent plus forcément d'une session ouverte dans ai-core).

## Contexte

Jusqu'ici, appliquer des pratiques (`kb-apply`) ou repasser les choix d'un projet (`kb-choices`) se faisait
depuis une session ouverte **dans ai-core**, le projet ciblé ajouté par `--add-dir`. Le propriétaire veut
lancer ces deux flux **depuis le projet ciblé**, avec n'importe quel agent, et toujours sur la **dernière
version** ratifiée du catalogue.

Contrainte qui tranche : `kb status`, `kb apply` et `kb diff` lisent l'**historique git** d'ai-core pour
retrouver la version d'origine de chaque pratique installée (mise à jour ou amendement, ADR-0006 §8). Un
catalogue distant doit apporter cet historique, pas seulement les fichiers du jour.

## Décision

### 1. Un plug-in mince, une procédure unique
- ai-core publie un **plug-in** `ai-core` (dossier `plugin/`) avec deux skills-commandes, lancées à la main
  depuis le projet ciblé : **`/ai-core:apply`** et **`/ai-core:choices`**.
- **`APPLY.md`**, à la racine d'ai-core, est la **seule source** de la procédure : partie A « appliquer »,
  partie B « repasser les choix ». Il est rédigé en anglais, en langage naturel, pour tout agent, avec ou
  sans plug-in.
- Les skills du plug-in et les commandes internes `kb-apply` et `kb-choices` ne font que **renvoyer** vers
  `APPLY.md`. Corriger la procédure ne demande donc ni de republier le plug-in, ni de toucher trois textes.
- La récolte (`kb-harvest`) reste **interne** à ai-core.

### 2. Le catalogue : un clone git persistant, mis à jour à chaque appel
- Le plug-in tient un **clone git d'ai-core** dans un dossier fixe hors du projet : la variable
  d'environnement `AI_CORE_HOME`, sinon `$HOME/.ai-core`. Il le crée au premier appel, puis le met à jour
  (`git pull --ff-only`) à chaque appel.
- Le clone apporte la dernière version ratifiée (`main`), l'**historique complet** et les `tools/` de la même
  révision.
- Le dépôt est public : le clone ne demande pas d'identifiants. (Écrit d'abord pour un dépôt privé, où
  l'accès passait par les identifiants git de la machine.)
- Le clone est en lecture seule pour l'agent : une mise à jour qui ne passe pas en avance rapide est un
  arrêt, signalé à l'humain, jamais une réécriture.

### 3. L'outillage : celui du clone, avec `--base`
- Les commandes s'exécutent avec les `tools/` du clone : `node <clone>/tools/kb.mjs <commande> … --base
  <clone>`. L'option `--base` (ajoutée en TDD) désigne la base : pratiques, catalogue et historique git y
  sont lus, quel que soit le dossier courant. Sans elle, la base reste le dossier courant (usage interne).
- Prérequis sur la machine du projet ciblé : git et Node ≥ 18 (ADR-0006 §9 : zéro dépendance).

### 4. Publication
- La version du plug-in est celle du **dernier tag `v*`** (le plus haut dans l'ordre des versions, qu'il
  soit ou non dans l'historique de `main` : une fusion par squash l'en laisse dehors), jamais une valeur
  écrite dans le dépôt : `plugin.json` ne porte pas de `version`.
- Le zip se fabrique par `npm run plugin:zip [v<version>]` : `git archive` du dossier `plugin/` **au commit
  du tag**, sans dépendance, avec la version du tag injectée dans le `plugin.json` du zip (git ≥ 2.39). Le
  contenu du zip correspond donc toujours à sa version. Sans tag `v*`, la commande échoue.
- **Poser le tag est l'acquittement humain** (pratique `git-action-gate`) : le propriétaire le pousse. La
  release suit sans étape manuelle : le workflow `Plug-in release` fabrique le zip et crée la release du tag,
  avec un asset au nom fixe `ai-core.zip` (lien stable « dernière release ») et `ai-core-<version>.zip`. Il
  part du push du tag, ou d'un merge qui touche le plug-in (il publie alors la release du dernier tag si
  elle manque, et avertit si `plugin/` a changé depuis ce tag). Une release existante n'est jamais refaite.
- *Amendements du 2026-12-16* : la version venait d'abord de `plugin.json` ; elle vient désormais du tag,
  pour n'avoir qu'une source de vérité, posée par le propriétaire. La release, d'abord manuelle, est faite
  par la CI.
- Le plug-in change rarement : la procédure et le catalogue vivent dans le clone.

### 5. Sécurité et confidentialité
- À chaque appel, le plug-in exécute le code de `tools/` tel qu'il est sur `main`. C'est acceptable parce
  que tout ce qui arrive sur `main` passe par une PR que le propriétaire fusionne ; une branche ou un fork
  n'est jamais une source.
- Rien du projet ciblé ne remonte vers ai-core ; le plan vit dans le dossier temporaire de la session ;
  seuls les fichiers natifs montrés au diff sont écrits, après GO ; aucun commit ni push dans le projet.

## Branches écartées
- **Lire le catalogue par l'API GitHub** : pas d'historique ; il faudrait publier un index des versions de
  chaque pratique et l'outillage pour le lire.
- **Embarquer le catalogue dans le zip** : contraire à « la dernière version à l'appel » ; le zip vieillirait
  à chaque merge.
- **Copier `tools/` dans le zip** : outils et catalogue divergeraient, et l'origine des pratiques serait mal
  lue.
- **Deux textes de procédure** (skills internes et skills du plug-in, chacune complète) : ils finiraient par
  diverger.
- **Noms `ai-core-apply` / `ai-core-choices`** : le préfixe du plug-in les rend redondants
  (`/ai-core:ai-core-apply`).

## Conséquences
- ➕ Les deux flux partent du projet ciblé, avec n'importe quel agent ; toujours la dernière version.
- ➕ Une seule procédure ; l'outillage et le catalogue viennent toujours du même commit.
- ➖ git, Node ≥ 18 et le réseau sont requis à l'appel ; le premier appel clone le dépôt.
- ➖ Le code de `main` s'exécute sur la machine du projet ciblé : `main` doit rester protégée par la revue.
