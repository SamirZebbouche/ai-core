# ai-core — base de connaissance personnelle

Mes bonnes pratiques ratifiées : travail avec les agents IA, ingénierie logicielle, architecture, infra, méthode.
Repo public, sous [licence MIT](LICENSE), un seul utilisateur.

## Ce qu'il y a dedans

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

## L'outillage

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

## Les flux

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

## Le plug-in

- **Installer** : télécharger [ai-core.zip](https://github.com/SamirZebbouche/ai-core/releases/latest/download/ai-core.zip),
  le zip de la dernière release, et l'importer comme plug-in dans Claude.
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
