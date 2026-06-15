# commands/ — skills GÉNÉRALISTES du cœur (partagés, gouvernés)

Les commandes ici sont **project-agnostiques** (aucun chemin en dur) et générées pour tout projet qui les
sélectionne. Une commande **project-spécifique** vit dans `.ai/commands/` (pas ici).

> **Pack `git`** (agnostique du forge) : `commit` (Conventional Commits serré), `clean-orphan-branches`
> (élagage local, pur git), `create-pr` (substance agnostique + fragment **`github.md`** = `gh pr create`,
> `Closes #`). Le forge (github/gitlab/azdev — **mutuellement exclusifs**) est une **stack** qui *colore*
> `create-pr` via son fragment ; `github` peut n'exister **que** comme fragment (pas de convention dédiée).
>
> La **délibération** (proposeur ↔ réfuteur) n'est **PAS** une commande : c'est un **skill de base**,
> toujours actif (`conventions/method.md`, inliné). On n'invoque pas « réfléchis » — l'IA délibère par défaut.
> (En faire une commande la rendrait *opt-in*, ce qui contredit « délibère AVANT de proposer ».)

Format d'une commande : `<nom>/command.md` (+ fragments `<stack>.md` additifs, injectés à `{{stacks}}`) — cf. `tools/sync-ai.md`.
