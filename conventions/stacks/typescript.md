---
applyTo: ["**/*.ts", "**/*.tsx"]
kind: language
detectFiles: ["tsconfig.json"]
detectDependency: typescript
---

# Stack — TypeScript (scoped : `.ts` / `.tsx`)

> Règles du **langage** TypeScript, valables partout où il y a du TS. Un framework (React, Angular…)
> les **étend** (`extends: typescript`) — il ajoute ses propres règles par-dessus, sans les répéter.

- **Strict mode** : pas de `any`, pas d'assertions de type (`as`) sauf inévitable et justifié.
- **Unions discriminées** plutôt que l'héritage pour les types à variantes.
- **`type` pour les DTO**, `interface` pour les contrats (à étendre/implémenter).
- **Switch exhaustif** sur les unions : branche `never` pour forcer la complétude à la compilation.
- **Immuable par défaut** : `readonly`, `Readonly<T>`, `as const`.

## Nommage

- Booléens (props/variables) : préfixe `is` / `has` / `should`.
- Pas de logique métier dans le code de présentation — extraire vers des fonctions/utilitaires testables.
