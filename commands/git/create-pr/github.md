## Forge — GitHub (`gh`)

- **`gh` installé ?** (`gh --version`). **Absent → propose de l'installer** avec la commande adaptée à l'OS
  (`winget install GitHub.cli` · `brew install gh` · `apt install gh`…), **après GO explicite** (installer = action système).
  Refus ou `gh` indisponible → **repli navigateur** : `git push -u origin HEAD`, puis ouvre l'URL « compare »
  imprimée par le push (ou `…/compare/<branche>?expand=1`).
- **Auth** : `gh auth status` OK (sinon `gh auth login`).
- Ouvrir : `git push -u origin HEAD`, puis `gh pr create --fill` (ajuste titre/corps ; `--draft` si besoin).
- **Lier l'issue** dans le corps : `Closes #<n>` (la ferme à la merge).
- Politique par défaut : **squash-merge** (un commit propre sur la base) sauf décision contraire du projet.
