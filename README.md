# ai-core — base de connaissance personnelle

Mes bonnes pratiques ratifiées : travail avec les agents IA, ingénierie logicielle, architecture, infra, méthode.
Repo privé, un seul utilisateur.

## Ce qu'il y a dedans

```
practices/<id>.md            ← les pratiques (règles, commandes, sentinelles), en anglais
CATALOG.md                   ← l'index du catalogue, généré
APPLY.md                     ← la procédure unique : appliquer, repasser les choix (en anglais)
plugin/                      ← le plug-in ai-core : /ai-core:apply, /ai-core:choices
.claude/skills/kb-apply/     ← renvoie vers APPLY.md, depuis ai-core
.claude/skills/kb-choices/   ← renvoie vers APPLY.md, depuis ai-core
.claude/skills/kb-harvest/   ← récolter les pratiques d'un projet vers la base
tools/                       ← l'outillage déterministe (Node ≥ 18, zéro dépendance)
docs/adr/                    ← les décisions de la base
```

## L'outillage

`node tools/kb.mjs <commande>` — les skills l'appellent ; on peut aussi l'utiliser à la main.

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

`npm test` lance les tests. La CI vérifie tests, format, fuites, catalogue et versions sur chaque PR.

## Les flux

Appliquer et repasser les choix suivent [`APPLY.md`](APPLY.md), la seule procédure. On les lance **depuis le
projet ciblé** avec le plug-in (`/ai-core:apply`, `/ai-core:choices`), ou depuis une session Claude Code
ouverte **ici**, le projet ajouté par `claude --add-dir <projet>` (`/kb-apply`, `/kb-choices`). Un agent sans
plug-in suit `APPLY.md` directement. La récolte se lance toujours d'ici.

- **Appliquer** (`/ai-core:apply`, `/kb-apply`) : choisir des pratiques, les agents cibles (Claude, Copilot, Codex, Cursor,
  Gemini), relire le diff, GO. Le projet ne reçoit que des fichiers natifs tamponnés (`SKILL.md` ou une
  section de `CLAUDE.md` / `AGENTS.md`…), jamais de config ni de commit.
- **Repasser les choix** (`/ai-core:choices`, `/kb-choices`) : revoir un par un les choix du projet (niveau d'autonomie, rythme
  des revues, mutation testing, langues…), confirmer ou changer, relire le diff, GO. L'application la propose
  à la fin de chaque passage.
- **Récolter** (`/kb-harvest`) : énumérer les pratiques du projet, choisir celles à importer ou à amender,
  passer le test de la conférence et le contrôle de fuite, relire, GO → une PR ici. Le merge ratifie.

Les formats, les marqueurs et les règles de mise à jour sont décrits dans
[ADR-0006](docs/adr/ADR-0006-refonte-base-de-connaissance.md) ; la distribution en plug-in dans
[ADR-0007](docs/adr/ADR-0007-distribution-en-plug-in.md).

## Le plug-in

- **Installer** : importer le zip `ai-core.zip` de la dernière release GitHub comme plug-in dans Claude
  (dépôt privé : la release se télécharge avec un compte qui y a accès, par exemple
  `gh release download --repo <propriétaire>/ai-core --pattern ai-core.zip`).
- **À l'appel**, le plug-in tient un clone d'ai-core dans `$AI_CORE_HOME`, sinon `$HOME/.ai-core` : il le crée
  la première fois, puis le met à jour en avance rapide. Prérequis : git, Node ≥ 18, accès au dépôt.
- **Version** : celle du dernier tag `v*` ; `plugin/.claude-plugin/plugin.json` n'en porte pas.
- **Fabriquer le zip** : `npm run plugin:zip` → `dist/ai-core-<version>.zip` : contenu de `plugin/` au commit
  du dernier tag `v*`, version du tag injectée dans le manifeste du zip. Sans tag, la commande échoue.
- **Publier** (actes du propriétaire), sur `main` à jour :
  ```sh
  git tag v1.0.0 && git push origin v1.0.0
  npm run plugin:zip
  cp dist/ai-core-1.0.0.zip dist/ai-core.zip
  gh release create v1.0.0 dist/ai-core.zip dist/ai-core-1.0.0.zip --title "ai-core plug-in 1.0.0"
  ```
  Une modification de `plugin/` se publie par un nouveau tag.
