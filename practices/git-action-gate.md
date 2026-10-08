---
id: git-action-gate
title: Git and remote action gate
version: 1
delivery: always
origin: personal practice, distilled from day-to-day work with coding agents
description: Use before any commit, push, pull request or other remote action — act only within the autonomy level the project declares.
---

## Rule
The agent acts on git and remote services only within the **autonomy level** declared in the project's
"In this project" section (e.g. `Level: pr`):

| Level | The agent may |
|---|---|
| `none` | edit and stage; never commit |
| `commit` | commit locally after an explicit GO; never push |
| `pr` | after an explicit GO: commit, push its own branch, open the pull request |
| `autonomous-pr` | commit, push its own branch and open the pull request without asking; the gate is the pull request review |

At every level:
- never work directly on `main`;
- never merge: the merge is the human ratification;
- never force-push or rewrite history that has been pushed;
- never trigger any other remote action (deploy, release, issue or comment, CI re-run) without an explicit GO.

If no level is declared, apply `none` and ask the human to choose one.

An explicit GO is present and specific. Describing a plan is not a GO; an earlier approval does not cover
the next action.

## Why
Commits, pushes and remote actions are outward-facing and hard to undo. The right amount of autonomy
depends on the project and on the person, not on the agent. Declaring the level removes guessing in both
directions: the agent neither oversteps nor keeps asking for what was already granted.

## When to apply
Every project where an agent can run git or a forge CLI. The level is a per-project choice; the
invariants hold at every level.
