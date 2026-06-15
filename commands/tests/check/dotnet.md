## .NET — lint + test (+ build strict)
- **Test** : `dotnet test` (repère `*.sln` / `*Tests.csproj`).
- **Lint / format** : `dotnet format --verify-no-changes`.
- **Build strict** (tient lieu de vérif types) : `dotnet build -warnaserror`.
- Confirme la commande **exacte** (filtres, projet précis, isolation Windows si besoin) avant de geler.
