# ai-core — base de connaissance personnelle

Mes bonnes pratiques ratifiées : travail avec les agents IA, ingénierie logicielle, architecture, infra, méthode.
Repo privé, un seul utilisateur.

## Ce qu'il y a dedans

```
practices/<id>.md            ← les pratiques (règles, commandes, sentinelles), en anglais
CATALOG.md                   ← l'index du catalogue, généré
.claude/skills/kb-apply/     ← installer des pratiques dans un projet
.claude/skills/kb-harvest/   ← récolter les pratiques d'un projet vers la base
tools/                       ← l'outillage déterministe (contrôle de fuite, fusion, catalogue)
docs/adr/                    ← les décisions de la base
```

## Les deux flux

Toujours depuis une session Claude Code ouverte **ici**, le projet cible ajouté par `claude --add-dir <projet>`.

- **Appliquer** (`/kb-apply`) : choisir des pratiques, les agents cibles (Claude, Copilot, Codex, Cursor,
  Gemini), relire le diff, GO. Le projet ne reçoit que des fichiers natifs tamponnés (`SKILL.md` ou une
  section de `CLAUDE.md` / `AGENTS.md`…), jamais de config ni de commit.
- **Récolter** (`/kb-harvest`) : énumérer les pratiques du projet, choisir celles à importer ou à amender,
  passer le test de la conférence et le contrôle de fuite, relire, GO → une PR ici. Le merge ratifie.

Les formats, les marqueurs et les règles de mise à jour sont décrits dans
[ADR-0006](docs/adr/ADR-0006-refonte-base-de-connaissance.md).
