# Pourquoi ai-core — l'histoire

*Comment on en est venus à formaliser une méthode de travail avec l'IA, par un détour inattendu par les mathématiques.*

---

## Le problème

Les assistants IA sont devenus de vrais compagnons de code. Mais **travailler *bien* avec eux** reste
un problème ouvert. On leur donne nos **règles** (TDD, SOLID, hexagonal) — et ils les suivent. On ne
leur donne pas notre **méthode** : ils passent de *« go »* à *« voilà le code »*, sans délibérer, sans
peser deux approches, sans se réfuter eux-mêmes.

Deux questions, donc :

1. **Comment leur donner une indépendance *qualitative*** sur le *comment* — sans perdre le contrôle ?
2. **Comment ne pas dupliquer** cette méthode entre Claude, Copilot, Gemini… (et l'améliorer une fois pour tous) ?

## Le constat — le bazar, et les missions lunaires

Sur un vrai projet, la config IA est **éparpillée** : `CLAUDE.md` ici, `.github/copilot-instructions.md`
là, chacun sa façon, des règles qui se dupliquent et **divergent** (on a vu une commande `/check`
exister en deux versions, dont une déjà périmée). Pire : le « commun » vit dans le dossier d'**un** outil,
et les autres « empruntent son hangar ». Pas de source neutre.

Et le symptôme profond, c'est le **sur-engineering** — qu'on a vu en vrai :

- de l'**Event-Sourcing / CQRS appliqué à *tout* un projet**, alors que 80 % du domaine était du CRUD
  qui paie la taxe pour les 20 % qui en avaient besoin ;
- des **Value Objects partout** — jusque dans les objets de requête SQL et les **ViewModels**. La
  *primitive obsession* soignée si fort qu'elle devient *VO obsession*.

Ces désastres sont passés **sans aucune gate de délibération**. On avait des règles ; on n'avait pas de
**méthode partagée et gouvernée** pour s'en servir.

## Le détour qui a tout éclairé : les mathématiques

Un soir, en reproduisant le pipeline d'une vidéo où une IA résout des problèmes de maths — *un LLM
**raisonne** → un outil **formalise** → un vérificateur **valide*** — on a monté un petit **harnais** :
un **proposeur** qui ose, un **sceptique** qui réfute, un **juge objectif** qui tranche,
de l'exploration **en arbre** (brancher, backtracker, persister), une **gate manuelle**, et un tri
honnête entre *« connu »* et *« neuf »*.

Et là, la révélation : **c'est du Software Craftsmanship.**

> Le **juge objectif** des maths, c'est **nos tests** (TDD). Le **proposeur ↔ sceptique**, c'est
> la **délibération** qu'on ne faisait pas. L'**arbre**, c'est explorer les approches au lieu de foncer
> sur la première. **Le même système**, transposé du théorème au code.

Ce repo, c'est cette transposition.
