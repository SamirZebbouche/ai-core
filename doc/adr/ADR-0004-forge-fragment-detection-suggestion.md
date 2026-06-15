# ADR-0004 — Forge : un **fragment** (pas une stack-fichier) + détection **suggestion seule**

- **Statut** : Accepté — 2026-06-15 (implémenté : fragment `create-pr/github.md`, `detectForge()`, `--list`/`--detect-config`).

## Contexte

`/create-pr` doit être **coloré par le forge** (GitHub → `gh pr create`, GitLab → `glab`…) et le forge doit
pouvoir être **détecté**. Questions : un forge est-il une **stack-fichier** ? un **pack** ? comment le détecte-t-on ?
Et les forges sont-ils **mutuellement exclusifs** ?

## Décision

- **Le forge n'est PAS une stack-fichier.** Ses conventions utiles (`Closes #`, squash) vivent dans le
  **fragment** `commands/<pack>/create-pr/<forge>.md` (là où elles servent). Le forge est un **nom activateur
  de fragment** — il peut n'exister **que** comme fragment (pas de `conventions/stacks/<forge>.md`).
- **Détection = lecture du remote `origin`** (`.git/config`), **NON file-driven** (un forge se lit du remote,
  pas d'un fichier projet) : host SaaS connu (github/gitlab/bitbucket) **+ Azure DevOps via la signature
  `/_git/`** (qui survit à un host on-prem opaque). **Suggestion seule** (`--detect-config`/`--config`), jamais auto-appliqué.
- **Host opaque non reconnu** (GitLab on-prem `btvm231090` → zéro signal) → on le **DIT** (convivial, oriente
  vers `--list`), on ne **devine pas**, on n'injecte rien dans `stacks`.
- **Pas d'exclusivité forcée** : un forge est un fragment-activateur normal ; 2 forges actifs → 2 commandes (correct pour un miroir).

## Branches écartées

- **Forge-as-stack-fichier** (`conventions/stacks/github.md`) : les conventions de forge ne sont **pas
  file-scopées** → `applyTo` ne colle pas → `.instructions.md` Copilot bancal. Rejeté : la mécanique vit dans le fragment `create-pr`.
- **Machinerie d'exclusivité** (XOR « pick one ») : ajoute une contrainte que le système de stacks n'a pas ;
  **inutile** (le modèle fragment la rend *moot*). KISS.
- **Host-token guessing** (« le host contient `gitlab` ») : **futile** sur host opaque (`btvm231090` = bt(ouygues)+vm,
  aucun signal) → **fausse confiance**. On ne détecte que ce que l'URL **révèle vraiment**.

## Conséquences

- ➕ Le forge **marche quel que soit l'hôte** (le fragment lance `gh`/`glab` contre le remote configuré, même on-prem).
- ➕ Détection **honnête** : reconnu → suggéré (cite le remote) ; opaque → l'avoue et oriente. Config = source de vérité.
- ➕ Azure DevOps **on-prem détectable** (signature `/_git/`) là où GitLab on-prem ne l'est pas — asymétrie assumée.
- ➖ Noms par plateforme (`/create-mr` GitLab) **différés** : arriveront avec la stack/fragment gitlab (YAGNI, pas de besoin réel aujourd'hui).
- `--list` affiche les forges : `github ✓` (fragment embarqué) vs reconnus (fragment à contribuer, cf. `CONTRIBUTING.md`).
