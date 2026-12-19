# ai-core — des bonnes pratiques pour agents de code, installées et tenues à jour

Une base de connaissance personnelle de bonnes pratiques (travail avec les agents IA, ingénierie
logicielle, architecture, infra, méthode), et l'outillage qui les installe dans vos projets, au format natif
de chaque agent : Claude, Copilot, Codex, Cursor, Gemini. Dépôt public, sous [licence MIT](LICENSE).

## Le problème

Les consignes données aux agents de code se copient d'un projet à l'autre, puis divergent : une règle
améliorée ici n'arrive jamais là-bas, une leçon apprise sur un projet reste dans ce projet, et chaque agent
attend son propre fichier. ai-core en fait un **catalogue versionné** :

- on **installe** une pratique dans un projet sans le polluer : seulement des fichiers natifs (une skill
  `SKILL.md`, une section de `CLAUDE.md` ou d'`AGENTS.md`…), qu'un humain aurait pu écrire ; ni config, ni
  dépendance, ni commit ;
- on la **met à jour** plus tard sans écraser ce que le projet y a ajouté ;
- ce qu'un projet a appris **remonte** dans la base, après un contrôle de confidentialité.

Un humain relit et dit GO à chaque passage, dans les deux sens.

## Une pratique : un texte commun et la section du projet

Une pratique est un bloc cohérent qu'on adopte ou qu'on refuse d'un coup : une **règle** (« vérifier avant
d'affirmer »), une **commande** invocable par son nom (« créer une PR ») ou une **sentinelle**, qui met en
place des garde-fous exécutables (hooks, CI). Certaines sont des **pratiques à choix** : elles posent une
décision propre à chaque projet (niveau d'autonomie de l'agent, rythme des revues, langues…).

Installée, elle a deux parties :

```markdown
<!-- ai-core:method-verify-before-claiming@v2 -->
## Verify before claiming
### Rule
No claim of success without fresh evidence from this session: …
### Why
…
<!-- /ai-core:method-verify-before-claiming -->

### In this project
Preuves ici : `npm test` pour l'outillage ; …
```

- entre les marqueurs, le **texte commun**, identique dans tous les projets, tamponné de son `id` et de sa
  version (`@v2`) ;
- après, la section **« In this project »**, qui appartient au projet : les commandes concrètes, le choix
  retenu, les exceptions. Elle n'est jamais écrasée.

Le tampon permet de comparer, à la mise à jour, la version d'origine, celle de la base et celle du projet :
la pratique est à jour, une mise à jour est proposée, le projet l'a amendée (candidate à la récolte), ou les
deux ont changé et l'humain tranche. Le catalogue complet : [CATALOG.md](CATALOG.md).

## Le cycle : appliquer, récolter, contribuer

```
            appliquer (diff, GO)
   ai-core ──────────────────────▶ projet
      ▲  ◀──────────────────────
      │      récolter (test de la conférence, contrôle de fuite, GO)
      │
      └── contribuer : votre version locale propose ses récoltes à ai-core, une PR par sujet
```

- **Appliquer** : choisir des pratiques et les agents cibles, relire le diff exact, GO. Les mêmes commandes
  mettent à jour un projet déjà équipé. **Repasser les choix** revoit un par un ceux du projet.
- **Récolter** : reprendre les règles qu'un projet a écrites ou amendées. Rien n'entre sans le **test de la
  conférence** (« pourrait-on le dire sur scène, devant l'employeur et les clients ? ») et un contrôle de fuite
  déterministe. Depuis un projet, la récolte va dans **votre version locale** d'ai-core, jamais poussée.
- **Contribuer** : proposer ces récoltes à ai-core officiel, un sujet par PR.

## S'y mettre

**Avec le plug-in Claude**, depuis le projet à équiper :

1. télécharger [ai-core.zip](https://github.com/SamirZebbouche/ai-core/releases/latest/download/ai-core.zip)
   et l'importer comme plug-in dans Claude ; prérequis : git et bash (Git Bash sous Windows) ;
2. lancer `/ai-core:apply` : au premier appel, le plug-in clone ai-core (dans `$HOME/.ai-core`, ou là où
   pointe `AI_CORE_HOME`), puis le met à jour à chaque appel ;
3. ensuite, au besoin : `/ai-core:choices` (repasser les choix), `/ai-core:harvest` (récolter),
   `/ai-core:contribute` (contribuer).

**Depuis ce dépôt**, avec Claude Code : ouvrir une session ici, ajouter le projet par
`claude --add-dir <projet>`, puis `/kb-apply`, `/kb-choices`, `/kb-harvest` ou `/kb-contribute`.

**Avec un autre agent** : lui faire suivre [APPLY.md](APPLY.md) ; c'est la procédure que les commandes
ci-dessus ne font que lancer.

## La carte

Pour qui sait déjà où il va.

### Ce qu'il y a dedans

```
practices/<id>.md            ← les pratiques (règles, commandes, sentinelles), en anglais
CATALOG.md                   ← l'index du catalogue, généré
APPLY.md                     ← la procédure d'application (en anglais)
CHOICES.md                   ← la procédure de revue des choix (en anglais)
HARVEST.md                   ← la procédure de récolte (en anglais)
CONTRIBUTE.md                ← la procédure de contribution de la version locale (en anglais)
plugin/                      ← le plug-in ai-core : /ai-core:apply, /ai-core:choices, /ai-core:harvest,
                               /ai-core:contribute
.claude/skills/kb-apply/     ← renvoie vers APPLY.md, depuis ai-core
.claude/skills/kb-choices/   ← renvoie vers CHOICES.md, depuis ai-core
.claude/skills/kb-harvest/   ← renvoie vers HARVEST.md, depuis ai-core
.claude/skills/kb-contribute/ ← renvoie vers CONTRIBUTE.md, depuis ai-core
tools/                       ← l'outillage déterministe (bash, awk, sed, grep et Git ; rien à installer)
docs/adr/                    ← les décisions de la base
```

### L'outillage

`bash tools/kb <commande>` — les skills l'appellent ; on peut aussi l'utiliser à la main. Il tourne sous
Linux, macOS (bash 3.2) et le Git Bash de Windows.

| Commande | Rôle |
|---|---|
| `validate` | chaque pratique respecte le format (ADR-0006) |
| `leak-check [--terms <f>] <chemins>` | motifs génériques de fuite + termes interdits en mot entier (jamais stockés ici ; liste personnelle : `$DENYLIST`, sinon `DENYLIST.txt` à côté du dépôt) |
| `catalog [--check]` | (re)génère `CATALOG.md` |
| `inventory <projet>` | agents détectés, pratiques tamponnées, règles locales d'un projet |
| `status <projet>` | état de chaque pratique installée (`up-to-date`, `update`, `amended`, `conflict`…) |
| `diff <projet> <id>` | origine → projet et origine → base, pour arbitrer un conflit |
| `apply --plan <p> --project <d> [--write]` | diff exact d'une installation, puis écriture sur GO |
| `check-versions <ref>` | toute modification du canonique incrémente la version |
| `choices <projet> [--json]` | les pratiques à choix installées et le choix du projet (`declared`, `undeclared`, `inconsistent`) |

`npm test` lance les tests (Node ≥ 24, pour le développement et la CI seulement : un apply n'en a pas
besoin). La CI vérifie tests, format, fuites, catalogue et versions sur chaque PR.

### Les flux en détail

Chaque flux a une seule procédure : [`APPLY.md`](APPLY.md), [`CHOICES.md`](CHOICES.md),
[`HARVEST.md`](HARVEST.md) et [`CONTRIBUTE.md`](CONTRIBUTE.md). On les lance **depuis le projet ciblé** avec
le plug-in (`/ai-core:apply`, `/ai-core:choices`, `/ai-core:harvest`, `/ai-core:contribute`), ou depuis une
session Claude Code ouverte **ici**, le projet ajouté par `claude --add-dir <projet>` (`/kb-apply`,
`/kb-choices`, `/kb-harvest`, `/kb-contribute`). Un agent sans plug-in suit le fichier directement.

- **Appliquer** (`/ai-core:apply`, `/kb-apply`) : choisir des pratiques, les agents cibles (Claude, Copilot, Codex, Cursor,
  Gemini), relire le diff, GO. Le projet ne reçoit que des fichiers natifs tamponnés (`SKILL.md` ou une
  section de `CLAUDE.md` / `AGENTS.md`…), jamais de config ni de commit.
- **Repasser les choix** (`/ai-core:choices`, `/kb-choices`) : revoir un par un les choix du projet (niveau d'autonomie, rythme
  des revues, mutation testing, langues…), confirmer ou changer, relire le diff, GO. L'application la propose
  à la fin de chaque passage.
- **Récolter** (`/ai-core:harvest`, `/kb-harvest`) : énumérer les pratiques du projet, choisir celles à
  importer ou à amender, passer le test de la conférence et le contrôle de fuite, relire, GO. Depuis ici, cela
  donne une PR, que le merge ratifie ; depuis le projet ciblé, un commit local dans **sa version locale**
  d'ai-core (branche `local` du clone), jamais poussé.
- **Contribuer** (`/ai-core:contribute`, `/kb-contribute`) : découper les récoltes de `local` en un sujet par
  branche, passer le test de la conférence et le contrôle de fuite, relire, GO → une PR par sujet vers ai-core
  officiel (directement, ou depuis un fork sans droit d'écriture). Une fois fusionnée, la synchronisation
  retrouve la pratique sans doublon.

Les formats, les marqueurs et les règles de mise à jour sont décrits dans
[ADR-0006](docs/adr/ADR-0006-refonte-base-de-connaissance.md) ; la distribution en plug-in dans
[ADR-0007](docs/adr/ADR-0007-distribution-en-plug-in.md).

### Le plug-in

- **Installer** : `ai-core.zip`, le zip de la dernière release (lien dans « S'y mettre »), à importer comme
  plug-in dans Claude.
- **À l'appel**, le plug-in tient un clone d'ai-core dans `$AI_CORE_HOME`, sinon `$HOME/.ai-core`. S'il n'y en
  a pas, il demande d'abord si un clone existe déjà sur le poste, et propose de faire pointer `AI_CORE_HOME`
  dessus ; sinon il clone dans `$HOME/.ai-core`. Puis il le met à jour. Prérequis : git et bash (Git Bash sous Windows).
- **Version locale** : `/ai-core:harvest` récolte sur la branche `local` du clone. Ensuite, chaque appel y
  intègre les évolutions officielles par une **fusion logique**, pratique par pratique, sans doublon ni
  contradiction ; un vrai désaccord est tranché par l'humain (ADR-0007 §6).
- **Version** : celle du dernier tag `v*` (ordre des versions) ; `plugin/.claude-plugin/plugin.json` n'en
  porte pas.
- **Publier** : le propriétaire pousse un tag `v<version>`, c'est tout. Le workflow `Plug-in release` fabrique
  le zip et crée la release du tag avec `ai-core.zip` et `ai-core-<version>.zip`. Un merge qui touche le
  plug-in publie la release du dernier tag si elle manque, et avertit si `plugin/` a changé depuis ce tag :
  il faut alors un nouveau tag.
- **Zip local**, pour vérifier : `npm run plugin:zip [v<version>]` → `dist/ai-core-<version>.zip` (contenu de
  `plugin/` au commit du tag, version du tag injectée dans le manifeste du zip).

## Licence

[MIT](LICENSE).
