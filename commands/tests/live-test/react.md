## React / TypeScript — tests en continu
- **Tests en watch** : `vitest` (mode watch par défaut) / `jest --watch` (lis les `scripts` de `package.json`).
- **Types en continu** (optionnel, second runner) : `tsc --noEmit --watch`.
- Privilégie le **mode affecté** (re-run seulement les tests touchés) pour la vitesse.
- Confirme la combinaison réelle avant de geler/lancer.
