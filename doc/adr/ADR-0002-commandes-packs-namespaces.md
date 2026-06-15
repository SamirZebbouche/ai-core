# ADR-0002 — Commandes : **packs namespacés** + fragments additifs + sélection **par pack**

- **Statut** : Accepté — 2026-06-15 (implémenté : packs `git`, `craft`, `tests`, `run`).

## Contexte

Le cœur veut fournir des commandes (`/commit`, `/check`…). Trois contraintes :
1. elles ne doivent **pas entrer en collision** entre elles ni avec les commandes **du consommateur** ;
2. elles doivent **s'adapter aux stacks** du projet (un `/check` = back .NET *et* front React) ;
3. elles sont **optionnelles** (un projet ne veut pas tout).

Et c'est une **lib** : les noms de commande sont un **contrat public** (cf. [ADR-0001] / §11) — un mauvais
choix de structure casserait les consommateurs en aval.

## Décision

- **Structure** : `commands/<pack>/<cmd>/command.md` + fragments `<stack>.md` **injectés à `{{stacks}}`** (additif).
- **Namespacé** : sortie `/<pack>:<cmd>` (Claude/Gemini = sous-dossier natif) · **aplati** `<pack>-<cmd>` (Copilot, pas de namespace natif).
- **Sélection par PACK** (opt-in via `"commands": ["git","craft"]`). Le **project-local** (`.ai/commands/<cmd>/`) reste **à plat** et **toujours généré** (tes commandes, opaques).
- **Collision résolue PAR CONSTRUCTION** : `/git:commit` ≠ `/craft:commit` (chemins distincts). Vraie collision (même pack + même nom) = impossible sur disque.
- Le **squelette guide intention + action** (« pour chaque stack : … ») ; la **composition** (fragments) fournit le *comment*.

## Branches écartées

- **Commandes à plat (sans namespace).** Dès que deux packs ou un consommateur ont le même nom → collision →
  **rename a posteriori = breaking change** pour tous les consommateurs (viole §11, contrat extensible). Le
  namespace résout la collision *par construction*, additivement.
- **Paramétrisation statique** (un schéma de params dans `package.json` pour le concret des commandes) :
  trop rigide, et pousse le concret projet dans la config. → remplacé par la **complétion guidée** ([ADR-0005]).

## Conséquences

- ➕ **Additif** : ajouter un pack/commande n'entre jamais en collision (croissance sans casse).
- ➕ **Copilot dégrade proprement** (préfixe plat) sans perdre la résolution de collision.
- ➕ **Project-local opaque** : ai-core ne touche jamais au contenu de tes commandes.
- ➖ Le namespace `/<pack>:<cmd>` est un poil plus long à taper que `/<cmd>` — acceptable vs le coût d'une collision.
- **Différé (YAGNI** mais **pas pour la forme** — cf. ADR-0001/§11) : packs comme **paquets npm tiers** (modèle plugin H2). Le seam (packs = dossiers) le rend trivial le jour venu.

[ADR-0001]: ADR-0001-adapters-inlines.md
[ADR-0005]: ADR-0005-completion-guidee.md
