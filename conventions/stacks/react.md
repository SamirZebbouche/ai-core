---
applyTo: ["**/*.tsx"]
kind: framework
extends: typescript
detectDependency: react
---

# Stack — React (framework, `extends: typescript`)

> Règles **React** ajoutées **par-dessus** TypeScript. Sélectionner `react` tire `typescript`
> transitivement (`extends`) — on ne redit pas ici les règles du langage.

## Composants

- **Composants fonctionnels uniquement** — pas de classes.
- Petits, focalisés : **une responsabilité par composant**.
- Extraire la logique réutilisable en **hooks personnalisés**.
- Interface de props nommée `{ComponentName}Props`.
- Éviter le *prop drilling* : composition ou context (avec parcimonie).

## État

- **État local d'abord** (`useState`, `useReducer`).
- Ne *remonter* l'état que si des composants frères en ont besoin.
- État serveur via une lib de data-fetching (React Query, SWR…).
- Pas d'état global pour une donnée propre à une seule route.

## Nommage

- Composants : `PascalCase` (fichiers et exports).
- Hooks : préfixe `use` (`useConsultant`, `useTemplateList`).
- Gestionnaires d'événements : préfixe `handle` (`handleSubmit`, `handleClick`).

## À éviter

- Styles *inline* (utiliser les classes utilitaires, ex. Tailwind).
- `useEffect` pour de l'état dérivé (le calculer au rendu).
- L'index comme `key` dans une liste sujette aux mutations.
- De la logique métier dans les composants (extraire en hooks/utils).
