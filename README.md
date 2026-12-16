# ai-core — base de connaissance personnelle

Mes bonnes pratiques ratifiées : travail avec les agents IA, ingénierie logicielle, architecture, infra, méthode.
Repo privé, un seul utilisateur.

## Ce qu'il y a dedans

```
practices/<id>.md            ← les pratiques (règles, commandes, sentinelles), en anglais
CATALOG.md                   ← l'index du catalogue, généré
.claude/skills/kb-apply/     ← installer des pratiques dans un projet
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

## Les deux flux

Toujours depuis une session Claude Code ouverte **ici**, le projet cible ajouté par `claude --add-dir <projet>`.

- **Appliquer** (`/kb-apply`) : choisir des pratiques, les agents cibles (Claude, Copilot, Codex, Cursor,
  Gemini), relire le diff, GO. Le projet ne reçoit que des fichiers natifs tamponnés (`SKILL.md` ou une
  section de `CLAUDE.md` / `AGENTS.md`…), jamais de config ni de commit.
- **Repasser les choix** (`/kb-choices`) : revoir un par un les choix du projet (niveau d'autonomie, rythme
  des revues, mutation testing, langues…), confirmer ou changer, relire le diff, GO. `/kb-apply` la propose
  à la fin de chaque passage.
- **Récolter** (`/kb-harvest`) : énumérer les pratiques du projet, choisir celles à importer ou à amender,
  passer le test de la conférence et le contrôle de fuite, relire, GO → une PR ici. Le merge ratifie.

Les formats, les marqueurs et les règles de mise à jour sont décrits dans
[ADR-0006](docs/adr/ADR-0006-refonte-base-de-connaissance.md).
