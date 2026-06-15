# commands/ — packs de commandes GÉNÉRALISTES du cœur (partagés, gouvernés)

Structure : `commands/<pack>/<cmd>/command.md` (+ fragments `<stack>.md`). Un **pack** = namespace opt-in
(`commands: ["git","craft"]`) → `/<pack>:<cmd>` (Claude/Gemini) · `<pack>-<cmd>` (Copilot, aplati). La
collision est résolue **par construction**. Une commande **project-spécifique** vit dans `.ai/commands/<cmd>/`
(à plat, bespoke, toujours générée) — pas ici.

> **Pack `tests`** : `check` — **l'oracle** (verdict « est-ce vert ? » complet, à la demande, avant commit) ·
> `live-test` — les **tests en continu** (re-run à chaque save, inner loop RED→GREEN). **Pack `run`** : `watch` —
> lance l'**application en dev** (hot-reload), voir le code live dans l'app qui tourne. **Trois essences distinctes** :
> *certifier* (check) · *tester en continu* (live-test) · *faire tourner l'app* (watch). Tous démontrent la
> **complétion guidée** : concret *découvert + confirmé* au 1ᵉʳ run, **gelé** dans `.ai/resolved/<cmd>.md`, **exécuté verbatim** ensuite.
>
> **Pack `craft`** (méta sur le système de conventions) : `codify-rule` (friction récurrente → règle
> ratifiable, method §6), `audit-conventions` (élague le mort · pondère les conflits · repère les mauvais
> foyers, architecture §9). Agnostiques.
>
> **Pack `git`** (agnostique du forge) : `commit` (Conventional Commits serré), `clean-orphan-branches`
> (élagage local, pur git), `create-pr` (substance agnostique + fragment **`github.md`** = `gh pr create`,
> `Closes #`). Le forge (github/gitlab/azdev — **mutuellement exclusifs**) est une **stack** qui *colore*
> `create-pr` via son fragment ; `github` peut n'exister **que** comme fragment (pas de convention dédiée).
>
> La **délibération** (proposeur ↔ réfuteur) n'est **PAS** une commande : c'est un **skill de base**,
> toujours actif (`conventions/method.md`, inliné). On n'invoque pas « réfléchis » — l'IA délibère par défaut.
> (En faire une commande la rendrait *opt-in*, ce qui contredit « délibère AVANT de proposer ».)

Format d'une commande : `<nom>/command.md` (+ fragments `<stack>.md` additifs, injectés à `{{stacks}}`) — cf. `tools/sync-ai.md`.
