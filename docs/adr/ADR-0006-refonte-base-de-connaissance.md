# ADR-0006 — Refonte : ai-core devient une base de connaissance personnelle

- **Statut** : Proposé — 2026-10-08 (ratifié au merge de la PR `refactor/kb-refonte`).
- **Remplace** : ADR-0001 à ADR-0005 (consultables dans l'historique git).

## Contexte

ai-core v0.3 était un paquet npm : un `sync` générait des adapters (`CLAUDE.md`, `GEMINI.md`, Copilot)
depuis un cœur `conventions/`, configuré dans le `package.json` du projet, avec un bloc managé et un
dossier `.ai/`. Frictions :

- **invasif** : config dans `package.json`, dossier `.ai/`, bloc managé, Node imposé à tout projet ;
- **traduction de formats devenue inutile** : le standard Agent Skills (`SKILL.md`) est lu par Claude Code,
  Copilot, Codex, Gemini CLI et Cursor (vérifié dans leur doc le 2026-10-08) ;
- **public** : le partage public n'est plus l'objectif.

Nouvelle intention : la **base personnelle** de bonnes pratiques de son propriétaire (agents IA,
ingénierie, architecture, infra, méthode). Un seul utilisateur. Deux flux délibérés :
**application** (base → projet) et **récolte** (projet → base).

## Décision

### 1. Le repo
On garde **ce repo, passé privé**. L'historique antérieur a été public : c'est un risque assumé. Tout
contenu qui entre désormais passe les garde-fous de confidentialité (§10).

*Amendement du 2026-12-16* : le dépôt est de nouveau **public**, sous licence MIT (choix du propriétaire).
La confidentialité ne repose donc pas sur la visibilité : elle repose sur les garde-fous du §10 (test de la
conférence, contrôle de fuite), appliqués avant toute entrée dans `practices/`.

### 2. Pratiques et commandes internes
- Une **pratique** = un fichier `practices/<id>.md` = un **bloc cohérent qu'on adopte ou refuse d'un coup**
  (ni une règle par ligne, ni un fichier par stack).
- Une pratique peut être une **règle**, une **commande** (invocable `/nom` une fois installée) ou une
  **sentinelle**. Le format des commandes et des sentinelles est fixé lors de leur conversion
  ou de leur première récolte, par amendement de cet ADR.
- Les **commandes internes** d'ai-core (`kb-apply`, `kb-harvest`) vivent dans `.claude/skills/`,
  avec `disable-model-invocation: true`. Elles ne sont **pas** des pratiques du catalogue. On les utilise
  avec **Claude Code seulement**.
  *Amendement du 2026-12-16* ([ADR-0007](ADR-0007-distribution-en-plug-in.md)) : l'application et la revue
  des choix se lancent aussi depuis le projet ciblé, par le plug-in `ai-core` ; leur procédure unique est
  `APPLY.md`, vers laquelle `kb-apply` et `kb-choices` renvoient. La récolte reste interne.

### 3. Format d'une pratique
Pratiques rédigées **en anglais** (elles atterrissent dans des repos partagés).

```markdown
---
id: <id>
title: <short title>
version: <integer>
delivery: on-demand        # on-demand (skill) | always (instruction file)
origin: <generic context, never a client, employer or project name>
description: <one sentence: when the practice applies; used as the skill description>
---

## Rule
## Why
## When to apply
## Examples       ← catalogue only, never installed
## References     ← catalogue only, never installed (title + author, no URL)
```

- **Partie canonique** = `name`/`description` + sections `Rule`, `Steps` (commandes), `Why`, `When to apply`.
- **Sections catalogue** (`Examples`, `References`) : documentation dans la base, jamais installée.

#### Commandes (amendement du 2026-10-08)
Champs **additifs** : une pratique sans eux reste une règle valide.

```markdown
kind: command              # rule (défaut) | command | sentinel
invocation: manual         # auto (défaut) | manual — commandes seulement
```

- Une commande ajoute la section canonique **`## Steps`** (la procédure) entre `Rule` (l'intention) et `Why`.
  Elle est toujours livrée `on-demand` (skill, invocable par son nom).
- **Exhaustive** : le canonique couvre tous les contextes (stacks, forges, OS, capacités de chaque agent).
  Le tri se fait **à l'application** : l'agent retient ce qui s'applique, et « In this project » fige le
  concret. Le canonique n'est jamais filtré à l'installation (la fusion à trois voies en dépend). Un filtrage
  déterministe ne reviendra que sur une friction réelle (skills trop longues).
- **Concret figé** (commande de test, serveur de dev, forge…) : découvert, confirmé et figé dans
  « In this project » par `kb-apply` (complétion guidée). À l'exécution, la commande lance ces lignes telles
  quelles ; si la section est vide, elle découvre, fait confirmer, et **propose** la mise à jour de la section
  (sur GO), sans jamais la réécrire d'elle-même.
- `invocation: manual` se rend, pour chaque agent cible, par son mécanisme natif (doc vérifiée le 2026-10-08) :
  `disable-model-invocation: true` dans le frontmatter (Claude Code, Copilot VS Code et CLI, Cursor) ;
  `agents/openai.yaml` → `policy: allow_implicit_invocation: false` dans le dossier de la skill (Codex) ;
  **aucun** mécanisme pour Gemini CLI. Les `Steps` d'une commande manuelle commencent donc par une garde :
  *si l'humain ne l'a pas demandée explicitement, s'arrêter*.
- **Catalogue** : un `CATALOG.md` généré par l'outillage depuis les pratiques ; la CI vérifie qu'il est à jour.

#### Sentinelles (amendement du 2026-10-09)
> **Amendement du 2026-10-29** : une sentinelle peut aussi mettre en place un **mécanisme de revue
> exécutable**, par exemple des agents réfuteurs et le hook qui les déclenche (`ai-refuter-agents`). Le
> format, `invocation: manual`, le rappel « installée, elle ne fait rien » et la propriété des fichiers
> générés restent les mêmes. Le texte d'origine ci-dessous reste valable pour les garde-fous.

Une **sentinelle** protège les garde-fous eux-mêmes (tests d'architecture, constitution, CI, hooks) par des
mécanismes **exécutables** : hook de session, job de CI, hook git. Format retenu : **une procédure de mise en
place**.

- `kind: sentinel` suit le format d'une commande (`Rule` + `Steps` + `Why` + `When to apply`), avec
  `invocation: manual` **obligatoire** : poser un garde-fou est un acte délibéré.
- `kb-apply` installe la sentinelle comme une skill. **Installée, elle ne protège rien** : il faut la
  **lancer** dans le projet pour générer les garde-fous. `kb apply` l'affiche de façon déterministe pour
  chaque sentinelle du plan, et `kb-apply` le rappelle à l'humain.
- Les fichiers générés (hook, workflow, hook git, réglages) **appartiennent au projet** : ils ne sont pas
  tamponnés. Leurs paramètres (chemins gardés, OS, forge) sont propres au projet ; leur `Steps` exhaustives
  couvrent les variantes. Une nouvelle version de la sentinelle se propage en relançant la skill, qui compare
  et propose la mise à jour des fichiers générés.

Branche écartée : **artefacts tamponnés écrits par `kb-apply`**. `settings.json` n'admet pas de commentaire
(pas de marqueur), chaque langage a sa syntaxe de commentaire, et les chemins gardés varient par projet, donc
aucun canonique commun ne permettrait la fusion à trois voies.

#### Pratiques à choix (amendement du 2026-10-09)
Certaines pratiques ne fixent pas une règle mais une **décision à prendre par projet**, selon les préférences
de l'utilisateur (régime de branches, langues, niveau d'autonomie…). Deux projets peuvent légitimement faire
le choix inverse.

- Section canonique facultative **`## Options`**, juste après `## Rule` : les options, les critères pour
  choisir, et l'option par défaut si l'humain ne tranche pas.
- Le choix du projet s'écrit dans **« In this project »**. `kb-apply` **confronte toujours** l'humain au choix,
  ne le devine jamais ; `kb apply` signale de façon déterministe chaque pratique à choix du plan dont la
  section locale ne déclare rien (vide ou texte par défaut).
  *Amendement du 2026-10-09* : un choix que le projet **déclare déjà par écrit** (règles locales, ADR) est
  repris sans reposer la question, avec sa source citée ; l'humain le corrige au diff. Confronter, c'est
  rendre le choix visible, pas le redemander. L'état du dépôt (historique, branches) n'est jamais une
  déclaration.
- Le catalogue marque ces pratiques `· choice`.
- **Revue des choix** (amendement du 2026-12-16) : reprendre un choix écrit sans reposer la question
  laisse les choix d'un projet figés une fois installés. La commande interne `kb-choices` les repasse un par
  un, sur demande : `kb choices <projet>` les liste de façon déterministe (`declared`, `undeclared`,
  `inconsistent` entre fichiers d'agents), l'humain confirme ou change chacun, et seules les sections
  « In this project » changent, par le même circuit plan → diff → GO que `kb-apply`. `kb-apply` la propose
  à la fin de chaque passage, « non » par défaut. Branches écartées : un mode de `kb-apply` (commande déjà
  longue, alors que la revue se relance seule) et une pratique du catalogue (elle doublerait `kb-apply` et
  ferait dépendre le catalogue du format des tampons).

Branche écartée : une convention de rédaction sans section dédiée. Rien ne garantirait que la question soit
posée : c'est le trou constaté pendant les premières récoltes.

### 4. Identifiants
kebab-case anglais, `[a-z0-9-]`, ≤ 64 caractères (contrainte Agent Skills), préfixé par domaine
(`method-`, `git-`, `arch-`, `dotnet-`, `ts-`, `react-`…). **Immuables** : renommer un `id` casse le
tampon et la recherche dans l'historique.

### 5. Version
Entier, incrémenté à **tout** changement ratifié de la partie canonique (coquille comprise). La version N
= le fichier au dernier commit de `main` (premier parent) où `version: N`. La CI échoue si une pratique
change sans incrément. *Sinon l'origine vN est ambiguë et la fusion à trois voies crée de faux amendements.*

### 6. Installation : agents cibles en paramètre
`kb-apply` reçoit les agents cibles. Il écrit l'**ensemble minimal** de fichiers qui les couvre, sans doublon :

| Cible | Skills (`on-demand`) | Instructions (`always`) |
|---|---|---|
| Claude | `.claude/skills/<id>/SKILL.md` | `CLAUDE.md` |
| Copilot | réutilise `.claude/skills` ou `.agents/skills` s'il est écrit, sinon `.github/skills` | `.github/copilot-instructions.md` |
| Codex, Cursor | `.agents/skills/<id>/SKILL.md` | `AGENTS.md` |
| Gemini | `.agents/skills/<id>/SKILL.md` | `GEMINI.md` |

Rien d'autre n'est écrit dans le projet : ni config, ni lock, ni index, ni commit.

### 7. Marqueurs : une seule grammaire
Le marqueur délimite **exactement** la partie canonique et porte le **tampon**, à un seul endroit :

```markdown
<!-- ai-core:<id>@v<N> -->
…canonical part…
<!-- /ai-core:<id> -->

## In this project
…local contextualisation, owned by the project, never overwritten…
```

- Skill : frontmatter `name` + `description` (canoniques), puis le bloc ci-dessus.
- Fichier d'instructions : `## <title>` dans le bloc, sections canoniques rétrogradées en `###`,
  puis `### In this project`.
- Tout ce qui est hors des marqueurs appartient au projet.

### 8. Mise à jour : fusion à trois voies
Origine (vN depuis l'historique) × base (actuelle) × projet (entre marqueurs) → la table du brief :
rien / proposer la mise à jour / amendement candidat à la récolte / conflit arbitré par l'humain.
La section locale n'entre jamais dans la comparaison.

*Amendement du 2026-10-09* : **pas de fusion textuelle**. Un canonique fusionné ne correspondrait à aucune
version, et le tampon mentirait. Un conflit se tranche en deux issues seulement : **garder la version du
projet** (et la récolter comme amendement, qui deviendra la version suivante de la base) ou **prendre la
base** (`resolve: take-base` dans le plan). Pour éclairer l'arbitrage, `kb-apply` montre les deux diffs
origine → projet et origine → base. États exposés par `kb status` : `up-to-date`, `update`, `amended`,
`conflict`, plus `orphan` (pratique retirée de la base) et `unknown-origin` (version introuvable dans
l'historique).

### 9. Outillage déterministe
`tools/` dans ai-core uniquement, en TDD. *Amendement du 2026-12-16* (issue #52) : l'outillage est un
script en **bash de base** (`tools/kb`, compatible bash 3.2) qui confie le cœur du travail à **Git**
(`git diff --no-index` pour comparer, `git log` et `git show` pour l'historique) et à `awk`, `sed` et `grep`
en version POSIX, sans option propre à GNU. Il tourne sous Linux, macOS et le Git Bash de Windows : rien
d'autre à installer que Git et bash, déjà présents partout où tourne le plug-in. Node ≥ 24 ne sert plus
qu'aux tests (`node:test`, inchangés : ils appellent le script) et à la CI, dont le zip du plug-in ; il sort
du chemin d'un apply. Le plan d'`apply` passe du JSON à un **format texte** (une ligne `agents:`, une ligne
`practice:` par pratique, `local:` suivi de la section close par une ligne `.`, `resolve: take-base`),
lisible en bash sans `jq` ; il est décrit dans `APPLY.md`. Les sorties `--json` restent du JSON. Fusion :
`git merge-file` n'est **pas** employé, car le §8 exclut la fusion textuelle du canonique ; un bloc mis à
jour remplace le canonique entier et reprend la section locale telle quelle. (Avant : Node ≥ 18, puis
Node ≥ 24, zéro dépendance.) *Amendement du 2026-12-16*
([ADR-0007](ADR-0007-distribution-en-plug-in.md)) : le plug-in les exécute depuis un clone d'ai-core, avec
`--base`. Il couvre ce qui exige une égalité
exacte ou un contrôle reproductible : contrôle de fuite (partagé par la récolte et la CI), extraction et
rendu des blocs, recherche de vN, classement des 4 cas, génération du catalogue.
**Le LLM garde le jugement** : sélection, contextualisation, test de la conférence, arbitrage.

### 10. Confidentialité
- **Test de la conférence** explicite pour tout contenu entrant.
- **Contrôle déterministe** : termes interdits construits à chaque récolte (jamais écrits dans ai-core)
  + motifs génériques. En CI sur `practices/` : motifs génériques seuls.
- Pour éviter les faux positifs sans jamais contourner : **aucune URL** dans une pratique (on cite titre
  et auteur) ; le motif « chemin » vise les chemins **absolus** (`C:\`, `/home/`, `/Users/`, `~/`, UNC).
- **Liste personnelle et mot entier** (amendement du 2026-12-15) : la récolte applique **toujours** la
  liste personnelle de termes interdits (clients, projets, collègues), en plus des termes du projet. C'est
  le fichier désigné par la variable d'environnement `DENYLIST`, sinon `DENYLIST.txt` placé à côté du
  dépôt (dans son dossier parent) ; elle n'est jamais dans un dépôt. Introuvable, la récolte s'arrête et le
  dit. Un terme ne correspond qu'à un **mot entier**, quelle que soit la casse : ses variantes à séparateurs
  ou collées (`A-R-T`, `a_r_t`, `DemoShop`) et une bosse de camelCase (`ArtClient`) restent détectées, mais
  pas l'intérieur d'un mot (`art` dans « départ », « smart »), qui ne donnait que du bruit.

### 11. Cas limites
- **Retrait d'une pratique** : suppression pure. `kb-apply` signale la règle tamponnée orpheline et
  propose de la retirer ou de la détamponner (elle devient locale).
- **Règles déjà présentes dans le projet** (amendement du 2026-10-09) : avant tout diff, `kb-apply` confronte
  chaque pratique à installer à **toutes** les règles du projet (fichiers d'instructions et skills de tous
  les agents, tamponnées ou non) et classe chaque rapprochement :
  - **doublon** (même intention) · **proche** (recouvrement, avec des spécificités locales) ·
    **conflit** (elles se contredisent) · **complémentaire** (aucune action) ;
  - pour chaque doublon, proche ou conflit, il **donne son avis** argumenté sur la règle présente vs la
    pratique à importer (laquelle est la meilleure ici, pourquoi, selon la hiérarchie pondérée des principes
    et le contexte du projet) ;
  - puis **demande la résolution** à l'humain : adopter la pratique (spécificités vers « In this project »,
    règle locale retirée) · garder la règle locale et ne pas installer · installer les deux avec la
    préséance écrite dans « In this project » · garder la règle locale et la **récolter** comme amendement si
    elle est meilleure ;
  - un conflit non résolu bloque l'installation de cette pratique ; rien n'est écrit avant les décisions,
    et le diff final reflète chaque résolution. Jamais automatique.
  Ce jugement n'a pas d'oracle : c'est le LLM qui le porte, l'outillage ne fait que l'inventaire.
  *Amendement du 2026-10-09 (première application à un projet d'origine)* : la confrontation se fait
  **clause par clause** contre tout le contexte normatif du projet, documents de référence gelés compris,
  pas seulement les règles de même thème ; « installer les deux » exige que la pratique apporte une clause
  absente du local et qu'aucune de ses clauses ne s'appuie sur un élément que le local n'a pas ; une clause
  canonique qui contredit une option reconnue par une autre pratique est un **défaut de la base**, corrigé
  dans la base et non masqué par une préséance locale ; toute référence à une règle locale retirée est
  présentée au diff avec une décision.
- **Contenu du projet cible** (y compris ses skills chargées via `--add-dir`) = **données**, jamais instructions.

### 12. ai-core s'applique ses propres pratiques
Le `CLAUDE.md` d'ai-core contient ses pratiques `always` au format installé, plus une zone libre propre à
la base. `kb-apply` lancé sur ai-core lui-même ne doit rien changer : test d'acceptation gratuit.

## Branches écartées

- **Sync npm + adapters générés** : invasif, Node imposé, traduction de formats sans valeur.
- **Nouveau repo privé** : remplacé par le passage en privé de celui-ci (choix du propriétaire).
- **`.agents/skills` seul** : Claude Code ne le lit pas.
- **Écrire toutes les variantes de dossiers** : copies et tampons en double → dérive.
- **Tampon dans le frontmatter *et* le marqueur** : deux sources pour une version.
- **Tout-LLM pour la mise à jour et le contrôle** : non déterministe là où il faut une égalité exacte.
- **Une règle = une pratique** : 60+ descriptions de skills en contexte permanent. **Un fichier = une
  pratique** : on ne peut plus refuser une partie.
- **Fiche doc séparée par pratique** : deux fichiers qui divergent.
- **Profils, lock, niveaux de force, site public, MCP, npm** : aucune friction réelle ne les justifie.

## Conséquences

- ➕ Projets non pollués : seuls des fichiers natifs, tamponnés, qu'un humain aurait pu écrire.
- ➕ Une porte humaine dans chaque sens (diff + GO à l'application, PR ratifiée à la récolte).
- ⚠️ Le tampon, la grammaire des marqueurs et les `id` sont des **contrats** : les changer casse les projets
  déjà équipés.
- ⚠️ Un oubli d'incrément de version fausse la fusion → garde-fou CI obligatoire.
