---
applyTo: "**/*.cs"
kind: language
detectFiles: ["*.csproj", "*.vbproj", "*.fsproj", "*.sln"]
---

# Stack — .NET / C# (scoped : fichiers `.cs`)

> Règles de la stack .NET. (Exemple représentatif — à durcir/compléter par équipe via un context projet.)

## Général
- **Immutabilité par défaut** : `record` (Value Objects & DTOs), `readonly`, collections immuables.
- `sealed` sur ce qui n'est pas conçu pour l'héritage ; `required` pour les propriétés obligatoires.
- **Pattern matching** plutôt que checks de type + casts.
- **Async** de bout en bout ; pas de `.Result`/`.Wait()`.
- **Nullable reference types** activés ; valider aux frontières, *fail fast*.
- Pas de classe `static` utilitaire portant de la **logique métier** — injecter un service.

## Injection de dépendances
- Enregistrer via **interfaces**, jamais le type concret. Une implémentation par interface (sauf *keyed services*).
- **Injection par constructeur uniquement** (pas de service locator, pas d'injection par propriété).

## Couche domaine
- **Aucune référence à l'infra** (EF Core, HTTP, file system) depuis le domaine.
- Entités **protègent leurs invariants** : setters privés, méthodes-fabriques.
- **Value Objects dans le DOMAINE uniquement** — *pas* dans les requêtes SQL ni les ViewModels
  (« un modèle par couche » : on **traduit** aux frontières).
- *Domain events* pour la communication inter-agrégats.

### Rich vs Anemic — procédure de décision (AVANT d'écrire une méthode dans un `*Service`)
« Anémique » n'a **pas d'oracle** (pas vérifiable comme un test rouge) → on en fait une **procédure**.
Avant d'ajouter une méthode à un service, **STOP** et réponds :
1. **Change-t-elle l'état d'une entité, OU applique-t-elle une règle métier sur cette entité ?**
   → **OUI** : le comportement va **DANS l'entité** ; le service ne fait qu'**orchestrer** (charger, appeler, persister).
   L'écrire dans le service = **anémique**, ne le fais pas.
2. **Suis-je en train de LIRE l'état d'une entité pour décider à sa place ?**
   (`if (order.Lines.Count >= Max)` dans un service) → c'est **« Ask »**. Passe à **« Tell »** :
   expose la décision sur l'entité (`order.CanAddLine()`), l'entité **possède** son invariant.
3. **Cette entité aurait-elle au moins UN test unitaire de son propre comportement ?**
   → **NON** : odeur d'anémie. Soit le comportement est mal placé (dans un service), soit c'est un vrai
   VO de données pures — **décide explicitement, ne dérive pas.**

> **Le test de richesse** : *la règle peut-elle être violée depuis l'extérieur de l'entité ?* Si **oui** → anémique.
> En version riche, l'invariant a **exactement un foyer** (état privé, mutation impossible du dehors).

## Gestion d'erreur
- **Result pattern** ou exceptions de domaine — **pas** de retours `null`.
- Valider **aux frontières** (controllers, handlers) ; le domaine **lève** pour violation d'invariant.
- Ne **jamais** catcher `Exception` sauf au middleware top-level.

## Tests & nommage
- **xUnit**, Arrange-Act-Assert, **pas de mock des objets de domaine**.
- Interfaces préfixe `I` · méthodes async suffixe `Async` · champs privés `_camelCase`. Pas d'abréviations.
