## .NET — serveur de dev
- **API / app en hot-reload** : `dotnet watch run --project src/<App>` (recompile + redémarre à chaud sur changement).
- Repère le projet exécutable (`<App>.csproj` avec `Sdk=...Web` / `OutputType=Exe`), pas le projet de tests.
- Confirme le projet et le port avant de geler/lancer.
