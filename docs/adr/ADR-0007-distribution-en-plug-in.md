# ADR-0007 — Distribution d'ai-core en plug-in, lancé depuis le projet ciblé

- **Statut** : Proposé — 2026-12-16 (ratifié au merge de la PR `feat/2026-12-16-plugin`).
- **Amende** : ADR-0006 (§2 et §9 ; les flux ne partent plus forcément d'une session ouverte dans ai-core).
- **Amendé** : 2026-12-16, §6 « Version locale » (branche `feat/2026-12-16-local-ai-core`) : trois
  procédures, récolte dans le clone, fusion logique des évolutions officielles.
- **Amendé** : 2026-12-16, §7 « Contribuer » (branche `feat/2026-12-16-contribute`) : `/ai-core:contribute`.
- **Amendé** : 2026-12-16, §3 et conséquences (branche `chore/2026-12-16-node-24`) : Node ≥ 24 au lieu de ≥ 18.
- **Amendé** : 2026-12-16, §3, §6 et conséquences (branche `feat/2026-12-16-shell-tooling`, issue #52) :
  l'outillage passe en bash et Git ; Node sort des prérequis.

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
- La récolte (`kb-harvest`) reste **interne** à ai-core. *Amendé par le §6 : trois procédures, dont
  `HARVEST.md`, et `/ai-core:harvest`.*

### 2. Le catalogue : un clone git persistant, mis à jour à chaque appel
- Le plug-in tient un **clone git d'ai-core** dans un dossier fixe hors du projet : la variable
  d'environnement `AI_CORE_HOME`, sinon `$HOME/.ai-core`. Il le crée au premier appel, puis le met à jour
  (`git pull --ff-only`) à chaque appel.
- Le clone apporte la dernière version ratifiée (`main`), l'**historique complet** et les `tools/` de la même
  révision.
- Le dépôt est public : le clone ne demande pas d'identifiants. (Écrit d'abord pour un dépôt privé, où
  l'accès passait par les identifiants git de la machine.)
- Le clone est en lecture seule pour l'agent : une mise à jour qui ne passe pas en avance rapide est un
  arrêt, signalé à l'humain, jamais une réécriture. *Amendé par le §6 : `main` du clone reste en lecture
  seule ; la version locale vit sur la branche `local`.*

### 3. L'outillage : celui du clone, avec `--base`
- Les commandes s'exécutent avec les `tools/` du clone : `bash <clone>/tools/kb <commande> … --base
  <clone>` (*amendé le 2026-12-16, issue #52* : `node <clone>/tools/kb.mjs` auparavant). L'option `--base` (ajoutée en TDD) désigne la base : pratiques, catalogue et historique git y
  sont lus, quel que soit le dossier courant. Sans elle, la base reste le dossier courant (usage interne).
- Prérequis sur la machine du projet ciblé : git et bash, celui de Git Bash sous Windows (ADR-0006 §9).
  *Amendé le 2026-12-16 (issue #52) : Node ≥ 24 auparavant, et Node ≥ 18 avant lui.*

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

### 6. Version locale : récolte dans le clone, fusion logique (amendement du 2026-12-16)
But : chacun fait évoluer **sa version locale** d'ai-core tout en profitant des évolutions officielles.

**Trois procédures, une source chacune.**
- `APPLY.md` (appliquer), `CHOICES.md` (repasser les choix, sorti de la partie B d'`APPLY.md`) et
  `HARVEST.md` (récolter, sorti de `kb-harvest`), en anglais, à la racine d'ai-core.
- Les commandes internes `kb-apply`, `kb-choices`, `kb-harvest` et les skills du plug-in `/ai-core:apply`,
  `/ai-core:choices`, `/ai-core:harvest` ne font que **renvoyer** chacune vers son fichier.
- L'étape « obtenir la base » est écrite une fois, dans `APPLY.md` ; les deux autres y renvoient.

**Un clone déjà présent.** Sans `AI_CORE_HOME` ni `$HOME/.ai-core`, l'agent demande à l'humain, avant de
cloner, s'il a déjà un clone d'ai-core et où ; jamais de recherche sur le disque. Si oui, ce clone sert de
base (contrôlé : `APPLY.md`, `tools/kb`, remote `origin`), et l'agent propose de fixer `AI_CORE_HOME`
vers lui ; il ne lance la commande que sur un oui explicite. Le contrôle de branche ci-dessous s'y applique :
un dépôt de travail sur une autre branche, ou modifié, est un arrêt. Branche écartée : la recherche
automatique d'un clone (lente, intrusive, et un dossier trouvé n'est pas forcément celui à utiliser).

**Deux branches dans le clone.**
- `main` suit `origin/main` en avance rapide et n'est **jamais** modifiée localement.
- `local`, la branche dédiée, porte la version locale : les récoltes, et les évolutions officielles
  intégrées. Le clone est sur `main` tant qu'aucune récolte locale n'existe, puis sur `local`.

**Récolter dans le clone** (`/ai-core:harvest`, depuis le projet ciblé).
- Récupérer `origin/main` ; sur `main`, avancer `main` puis créer `local` depuis ce `main` à jour ; déjà sur
  `local`, la synchroniser d'abord (ci-dessous). Puis récolter les pratiques du projet ciblé sur `local`.
- Seuls `practices/` et `CATALOG.md` changent. Les garde-fous de confidentialité sont ceux de la récolte
  interne : test de la conférence, contrôle de fuite avec la liste personnelle (`$DENYLIST`, sinon
  `DENYLIST.txt` dans le dossier parent de la base ; absente : arrêt).
- Commit **local** sur `local`, après revue complète et **GO explicite** : dans le clone, aucune PR ne fait
  barrière. **Jamais de push** depuis le clone.
- Dans ai-core lui-même (`kb-harvest`), rien ne change : branche `harvest/<date>-<sujet>` depuis un `main` à
  jour, commit, push et PR selon le niveau déclaré.

**Synchroniser avant d'appliquer, de repasser les choix ou de récolter.**
- `git fetch origin`. Sur `main` : avance rapide, sinon arrêt.
- Sur `local` en retard sur `origin/main` : **fusion logique**, pas une fusion git du texte.
  `kb upstream origin/main` classe chaque fichier changé depuis l'ancêtre commun : officiel seul, local
  seul, identique, ou des deux côtés.
  - **Officiel seul** : la version officielle est prise. **Local seul** : gardé. Hors de `practices/`, un
    changement local est une anomalie : arrêt, l'humain décide.
  - **Une pratique changée des deux côtés** : fusion **sur le fond**, clause par clause, sans doublon ni
    contradiction ; sa version devient max(locale, officielle) + 1.
  - Une nouveauté locale qui recouvre une nouveauté officielle (autre `id`) : proposer l'amendement plutôt
    que le doublon.
  - **Vrai désaccord** (deux règles qu'on ne peut pas concilier) : le pilote tranche.
  - `CATALOG.md` est régénéré ; `validate` et `check-versions origin/main` passent.
- La fusion s'enregistre par un **commit de fusion dont le premier parent est `local`** (`git merge
  --no-commit -s ours origin/main`, puis les fichiers décidés) : git sait ce qui est intégré, sans fusionner
  aucun texte.
- Pourquoi le premier parent et max + 1 : `kb` retrouve l'origine d'une pratique installée dans l'historique
  premier parent de la base. Sur la ligne de `local`, chaque version d'une pratique n'existe donc qu'une fois,
  et les projets équipés depuis ce clone gardent une origine sans ambiguïté.

**Sécurité.** Hors de `practices/` et `CATALOG.md`, tout vient de l'officiel : le code de `tools/` exécuté est
toujours celui de `main`, et le §5 tient.

Branches écartées pour le §6 :
- **Fusion git du texte** : marqueurs de conflit dans les pratiques, et des clauses doublées ou
  contradictoires qui passent sans conflit.
- **Rebase de `local`** : réécrit l'historique local et rejoue chaque commit, conflit par conflit.
- **Une branche par récolte** : chaque nouvelle branche perdrait les récoltes précédentes.
- **Fusion sans commit de fusion** : `local` resterait « en retard » et chaque appel referait la fusion.

### 7. Contribuer : de la version locale vers ai-core officiel (amendement du 2026-12-16)
- Une quatrième procédure, **`CONTRIBUTE.md`**, propose les pratiques de `local` à ai-core officiel : **un
  sujet par branche, une PR par sujet**. `kb-contribute` et `/ai-core:contribute` ne font qu'y renvoyer.
- `/ai-core:harvest` ne change pas : la récolte reste locale, sans push ; les récoltes suivantes continuent
  d'arriver sur `local`.
- Chaque branche `contribute/<date>-<sujet>` part d'`origin/main` et ne reprend que les fichiers des
  pratiques du sujet, pris sur `local`, dans un commit neuf. L'historique de `local` (messages, fusions) n'est
  jamais poussé, ni `local` ni `main`.
- Publier dans un dépôt public demande, avant tout push : le test de la conférence et le contrôle de fuite
  avec la liste personnelle sur chaque pratique, chaque message de commit et chaque description ; puis un
  **GO explicite** (depuis le projet ciblé : toujours ; dans ai-core : selon le niveau déclaré).
- Destination : `origin` si le compte a le droit d'écrire, sinon un fork. Le fork est créé sans toucher aux
  remotes (`gh repo fork --clone=false`, puis un remote `fork`), car `origin` doit rester ai-core officiel.
- Après la fusion d'une contribution, la synchronisation trouve la même pratique des deux côtés (`same`),
  même après une fusion par squash : pas de doublon. Une pratique modifiée en revue apparaît des deux côtés
  et suit la fusion logique (version max + 1).
- Chaque contribution régénère `CATALOG.md` : à chaque appel, les branches ouvertes en retard sur
  `origin/main` sont mises à jour par une fusion d'`origin/main` (catalogue régénéré si besoin ; tout autre
  conflit est un arrêt), jamais par une réécriture.
- La fusion des PR, l'approbation et la suppression des branches distantes restent à l'humain.

Branches écartées pour le §7 :
- **Pousser `local`** : publierait l'historique local (fusions, messages) et tous les sujets d'un bloc.
- **Une PR pour toutes les récoltes** : un sujet refusé bloquerait les autres, et la revue serait illisible.
- **`gh repo fork` avec ses remotes par défaut** : il renomme `origin` en `upstream`, ce qui casserait la
  synchronisation.
- **Ne pas versionner `CATALOG.md`** pour éviter les conflits entre contributions : touche au format de
  l'ADR-0006 ; la mise à jour des branches ouvertes suffit.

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
- ➖ git, bash et le réseau sont requis à l'appel ; le premier appel clone le dépôt.
- ➖ Le code de `main` s'exécute sur la machine du projet ciblé : `main` doit rester protégée par la revue.
- ➕ (§6) Chacun récolte dans sa version locale et continue de recevoir les évolutions officielles.
- ➖ (§6) La fusion logique demande du jugement : l'agent propose, le pilote tranche les vrais désaccords. Une
  version locale ne remonte pas d'elle-même vers ai-core.
- ➕ (§7) Une version locale se propose à ai-core sujet par sujet, sans publier son historique.
- ➖ (§7) Les contributions ouvertes en même temps se gênent sur `CATALOG.md` : chaque appel les remet à jour.
