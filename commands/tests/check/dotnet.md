## .NET — lint + test (+ build strict)
- **Test** : `dotnet test` (repère `*.sln` / `*Tests.csproj`).
- **Lint / format** : `dotnet format --verify-no-changes`.
- **Build strict** (tient lieu de vérif types) : `dotnet build -warnaserror`.
- ⚠️ **Windows + `/run:watch` actif** : un `dotnet watch run` **verrouille** `bin/Debug` → `dotnet test` échoue (`MSB3027: file in use`). **Fix Windows** : isole le build des tests —
  `dotnet test --property:BaseOutputPath=<tmp>/bin/ --property:BaseIntermediateOutputPath=<tmp>/obj/` (se propage aux projets référencés).
  **Linux/macOS : pas de lock → inutile** ; si appliqué quand même, c'est juste un **build/restore à froid** dans un dossier séparé (plus lent, pas de gain). → choisis à la confirmation : isolation **conditionnelle à Windows**, ou partout par simplicité (en acceptant le coût hors Windows).
- Confirme la commande **exacte** (filtres, projet précis) avec l'humain avant de geler.
