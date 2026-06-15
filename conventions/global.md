# Constitution globale — s'applique PARTOUT

> Règles non négociables, tous projets, tous contextes. (Exemple représentatif — à durcir par équipe.)

## Langue & nommage
- Conversation avec l'humain en **français** ; **code, noms, commentaires en anglais**.
- Utiliser l'**Ubiquitous Language** du domaine (pas de synonymes maison).

## Discipline de branches (STRICT)
- ⚠️ **Jamais directement sur `main`.** `main` n'arrive que par PR relue, CI verte.
- Un sujet = une branche. Préfixe conventional-commit : `feat/ fix/ chore/ ci/ docs/ refactor/ test/`.
- **1 PR = 1 paquet livrable** : tous les commits (TDD) vivent **dans** la branche ; **pas de branches stackées**. La PR est l'unité de ratification.

## Commits & actions distantes (STRICT)
- ⚠️ **Ne jamais committer, pousser, ni déclencher d'action distante à la place de l'humain sans GO présent et explicite.** Décrire un plan ≠ être autorisé à l'exécuter ; une approbation passée ne couvre pas le coup suivant.
- **Messages de commit serrés** : sujet ≤ 72 car. (Conventional Commits) ; corps **2-5 lignes max** — le **WHY**, pas le WHAT ; au-delà → la **description de PR**. **1 commit par pause de revue**, jamais un commit par fichier.

## TDD — workflow obligatoire
- ⚠️ **Jamais de code de production sans test rouge préalable.** RED → GREEN → REFACTOR (sur vert).
- Petits incréments, un comportement à la fois. Bug = reproduire en test d'abord.
- Noms de tests = comportement, pas implémentation (`Should_X_When_Y`).

## Couplage back/front
- Un changement back n'est **pas fini** tant que le front n'est pas vérifié compatible (et vice-versa) :
  routes, DTOs/contrats, modèle de domaine, variables d'env.
- **Renommer une valeur partagée** (claim, en-tête HTTP, champ de DTO, code d'erreur, clé d'env) ⇒ **grep des DEUX côtés** (back + front + CLI + tests + docs) : un rename à moitié fait casse le contrat **en silence**.

> Les principes de design (SOLID, hexagonal, « gagne ton archi », anti sur-engineering) et le *comment
> travailler* (protocole de délibération) font partie de ce bundle — voir les sections **Principes
> d'architecture** et **Méthode**.
