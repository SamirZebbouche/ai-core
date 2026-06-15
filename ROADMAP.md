# ROADMAP — ai-core

> État vivant des **trous dans la raquette** et des évolutions. Capturé pour ne plus avoir à tout tenir
> en tête. Coché = fait ; le reste = à arbitrer. Priorités : 🔜 court terme · 🟠 cœur (contenu, par PR)
> · 💡 gros morceaux · 🔒 limites connues.

## 📖 Glossaire (vocabulaire verrouillé — pour ne plus s'emmêler)

> 📖 **Source canonique : [`docs/lexique.md`](docs/lexique.md)** (hors cœur, non embarqué). Rappel rapide ci-dessous ; **en cas de conflit, le lexique fait foi.**

| Terme | C'est… | Où |
|---|---|---|
| **ai-core** *(l'outil)* | l'**application** (sync + matière embarquée) — **≠ « cœur »** | le paquet npm |
| **Cœur** | la source **embarquée & ratifiée** | `conventions/` + `commands/` |
| **Socle** *(agnostique)* | la part du cœur **sans langage** | `method` / `global` / `meta` |
| **Pack** | **namespace** de commandes (opt-in ; résout la collision par construction) | `commands/<pack>/` |
| **Skill** *(de base)* | comportement **TOUJOURS appliqué** (jamais invoqué) — ex. la délibération | `conventions/method.md` (inliné) |
| **Convention** | règle **déclarative** (*quoi* respecter) | `conventions/` (cœur) + `.ai/contexts/` (projet) |
| **Commande** *(cœur)* | action **DÉCLENCHÉE** (invoquée), généraliste, complétée par stack | `commands/` (**cœur**) |
| **Fragment** `<stack>.md` | partie **stack-spécifique** d'une **commande** multi-techno (additif) | dans une commande cœur |
| **Commande project-local** | commande **bespoke**, **OPAQUE** (ai-core n'y touche pas) | `.ai/commands/` |
| **`--consolidate`** | **(auj.)** *copie* les commandes natives → `.ai/commands/` · **(cible)** *déplace* + *redistribue* verbatim | CLI |

## ✅ Acquis (rappel d'orientation)

- **Hexagonal** : cœur neutre `conventions/` + `commands/` → adapters **générés** (Claude / Copilot / Gemini).
- **Sélection additive** : `models` · `stacks` · `commands` ; **défaut sain** (détecté, jamais « tous »).
- **Souplesse** : bloc managé (zone libre préservée) ; orphelins **proposés** ; garde-fous (marqueurs, options inconnues, collisions).
- **Détection** récursive profonde + **justifiée** (cite le fichier-preuve).
- **CLI transparence** : `--list` · `--detect-config` · `--config` (écrit, additif) · `--conventions` · `--consolidate` (rassemble les commandes natives) · `--help`.
- **Conventions auto-suffisantes** (plus de lien-fichier mort).
- **Commandes multi-techno additives** (project-local) ; la **délibération** est un *skill de base* (`method.md`), pas une commande.
- **CI** multi-Node + **couverture gatée** (~84 % branches) + **deliver** sur tag. 38 tests.

## 🧭 Modèle stabilisé — commandes · stacks · extensibilité *(session 12/06)*

> Vocabulaire canonique : **[`docs/lexique.md`](docs/lexique.md)** (hors cœur, **non embarqué**). Ci-dessous, les décisions.

**Commandes : packs = namespaces (la collision, résolue *par construction*)**
- Un **pack** = namespace de commandes par domaine, **opt-in** (`commands`), **agnostique par construction**.
- **Collision résolue par construction** : `commands/git/commit/` vs `commands/craft/commit/` → `/git:commit` vs `/craft:commit` (chemins de sortie distincts). Claude/Gemini = sous-dossiers natifs ; **Copilot dégrade** (préfixe plat `git-commit`). *Vraie* collision = **même pack + même nom** → le sync **échoue**. Local vs cœur = override volontaire (le local gagne, warn — déjà le cas).
- Packs candidats : **git** (create-pr, clean-orphan-branches) · **craft** (codify-rule = method §6, audit-conventions = §9, ratify) · **analyse** (audit, investigate, hotspots) · **tests** · **develop** · **infra**. **git + craft** = path-agnostiques → cœur **immédiat**.

**Chemins : complétion guidée (1ʳᵉ exéc.) — ⚡ remplace la « paramétrisation statique »**
- Plus de schéma de params en dur. Le **fragment** `<stack>.md` embarque une **méta-instruction** : au 1ᵉʳ run, l'IA **découvre** le concret (chemins de tests…), **demande confirmation**, puis **fige** en project-local. *Agnostique livré → concret au 1ᵉʳ run → déterministe ensuite.*
- Effet : **débloque** tests/develop/infra (plus « gatés par la paramétrisation ») et **dogfoode la méthode** (propose → gate humain → codifie).

**Stacks : détection *file-driven*, zéro table JS, zéro catalogue (B épurée)**
- **Une stack = un fichier `conventions/stacks/<x>.md`.** Sa détection vit dans son **frontmatter** : `detect: { files:[…] }` ou `detect: { dependency: … }`. Le moteur lit `stacks/*.md` → détection = **donnée**, plus du code (pas de table JS, **pas de fallback**, pas de catalogue).
- **Pas de fichier → pas d'avis → rien à détecter.** L'état « détecté mais non colorié » **n'existe pas** (artefact de l'ancien JS hardcodé). Projet vide → rien. ✅
- Stack manquante → **invitation à contribuer dans le README** (statique) : « PR sur `conventions/stacks/<x>.md` ». **Pas** de moteur runtime pour ça.
- **Conséquence assumée** : les détections JS java/go/python/rust **partent** ; un test change (`requirements.txt → python`). C'est une **simplification**.

**Stacks à embarquer : le moins possible, exprès (YAGNI)**
- Cœur public = **dotnet** (✓) **+ react/typescript** (dus). **Pas** de java/go/rust spéculatifs (= « pattern appliqué uniformément » que le réfuteur doit tuer).
- **Hiérarchie langage/framework** : une stack a un `kind` (*langage* / *framework*) ; un **framework `extends` un langage** (`react extends typescript`). Tu listes le **framework** → le **langage** vient **transitivement**, `applyTo` scope chacun. **Config inchangée** (`stacks: ["react"]`). *Transparence : `--list`/`--conventions` logge `react → +typescript`.* (dotnet pourra se split pareil : `csharp` + `aspnet` — YAGNI.)
- **Aspect** (testing, security, a11y) **≠ stack** (techno) : reste dans socle/stack tant qu'une friction ne l'émancipe pas.

**Extensibilité : deux horizons**
- **H1 (bientôt)** : packs = dossiers + frontmatter dans le cœur, sélection par config. Ajouter une stack/un pack = **des `.md`, zéro JS**.
- **H2 (plus tard)** : packs = **paquets npm tiers** (`@toi/ai-core-pack-git`) découverts par ai-core = modèle **plugin**. Réalise la vision « entreprise B reprend le cœur craft de A ». YAGNI tant qu'il n'y a qu'un cœur — mais le seam H1 le rend trivial.

**Références : cascade `@import › lien relatif › inline`** *(⚠️ nuancé par [ADR-0001](docs/adr/ADR-0001-adapters-inlines.md))*
- **On NE matérialise PAS le cœur stable dans `.ai/`** (branche écartée — ADR-0001). Le stable reste **inliné** : duplication **générée** (zéro drift) + **garantie** d'être en contexte. La cascade est un **repli par référence PONCTUELLE**, pas un objectif de tout pousser dans `.ai/`.
- Par référence, le **meilleur mécanisme dispo** : ① `@import` (Claude/CLAUDE.md, **pas** les commandes) › ② lien relatif / méta-ordre (runtime) › ③ inline (filet garanti, **défaut pour le stable**). *Diagramme : [`docs/lexique.md §F`](docs/lexique.md).*
- **`.ai/` = volatil/authored/runtime** : `contexts/` (toi), `commands/` (atelier d'assemblage), `resolved/` (gel runtime). Pas la constitution.
- **Mono-LLM → `.ai/` disparaît** : le hub neutre ne vaut qu'en **multi-LLM** ; un seul LLM → écrire **directement dans son dossier** (`.claude/` + `CLAUDE.md`).

**Contexts ⟂ ADR (la boucle fermée)**
- Un **context** = les **règles** d'un bounded context ; ses règles **architecturales** sont **adossées à un ADR** (qu'il pointe). **ADR** = le *pourquoi* (décision gated + branches tuées = sortie `method.md §5`) ; **context** = le *quoi* (la règle que le réfuteur applique, en citant l'ADR).
- Boucle : **délibération → ADR → règle de context → réfuteur → (friction §6) → nouvel ADR.** *(Pas tout context n'a besoin d'un ADR — seulement les règles architecturales / portes à sens unique.)*
- → **élève l'ADR** dans `taxonomy.md` : d'« une référence à pointer » à **épine dorsale des contexts**.

**Décidé cette session (ratifié)** : ✅ **pack** · ✅ **pas de fallback JS** (détection = donnée, une source) · ✅ **détection B-épurée** (stack = fichier) · ✅ **complétion guidée** > param statique · ✅ **cascade `@import›lien›inline`** (repli ponctuel — **PAS** de matérialisation du stable dans `.ai/`, cf. [ADR-0001](docs/adr/ADR-0001-adapters-inlines.md)) · ✅ **lexique dans `docs/`** (hors cœur).

**Implémenté (session `feat/roadmap-applys`)** : 🛠️ **détection file-driven** (frontmatter `detectFiles`/`detectDependency`, plus de table JS — java/go/python/rust partent) · 🛠️ **hiérarchie `kind`/`extends`** (`react extends typescript`, tirage transitif + trace dans le log/`--list`/`--conventions`) · 🛠️ **stacks `typescript.md` + `react.md`** · 🛠️ **`templates/` retiré**. *Restent décidés-non-faits : complétion guidée, packs cœur, cascade/matérialisation `.ai/`.*

## 🔜 Court terme

- [ ] **Tag `v0.3.0`** — bundle le patch prévu (fix liens morts + `--import-commands`) **et** les features de cette session (moteur stacks `kind`/`extends`, détection file-driven, react/typescript). `package.json` déjà bumpé en `0.3.0`.
- [ ] **Resserrer l'auto-suffisance** : *stacks / contexts = **zéro renvoi*** (ils partent SEULS chez Copilot, scopés) ; self-contain `global.md`. La taxonomy est encore molle là-dessus.
- [x] ~~**Pointeurs de conventions GÉNÉRÉS depuis `package.json`**~~ — **fait** : `"ai-core": { "conventions": { "ADR": "docs/adr/", "Lexique": "docs/LEXIQUE.md", "Architecture": "…", "others": ["docs/","README.md"] } }` → le **sync génère un bloc « Références projet » (liens relatifs, labels explicites)** dans le bloc managé (CLAUDE.md / copilot-instructions / GEMINI.md), suivi **à la demande**. Changer la config → re-sync → pointage à jour, **zéro `.ai/contexts/` manuel** pour le cas « pointe ce doc » (cohérent ADR-0001 : *pointe le volatil*). `referencesBlock` pur dans `assemble.mjs`. **Reste** : que `--detect-config` **suggère** le bloc `conventions` (depuis `findConventionDocs`) ; rendre la regex de détection configurable. *(Les contexts PORTANT DES RÈGLES — design-system = 7 règles + pointeur — restent authored `.ai/contexts/`.)*
- [ ] **Doc-debt** : ~~**#5** README détection~~ (résolu : README simplifié, détection = donnée frontmatter) · ~~**#8** `templates/` mort~~ → **retiré** (l'extensibilité est native — un `.md`, pas un gabarit à maintenir ; grep anti-retour en CI) · ~~**#9** versions~~ → **résolu** : `package.json` bumpé `0.1.0` → **`0.3.0`** (les tags étaient à v0.2.1 + features de la session).

## 🟠 Cœur — contenu (gouverné par PR)

- [x] ~~**Stack react/typescript** — **split** : `stacks/typescript.md` (langage) **+** `stacks/react.md` (framework, `extends: typescript`)~~ — **fait** (branche `feat/roadmap-applys`) : split depuis cvGenerator + moteur `kind`/`extends` (sélectionner `react` tire `typescript`) + détection **file-driven** (frontmatter `detect*`, table JS supprimée → java/go/python/rust partent). Logique pure dans `tools/lib/stacks.mjs`.
- [x] ~~**Remonter la stack .NET riche** de cvGenerator (procédure rich-vs-anemic, DI)~~ — **fait** : `stacks/dotnet.md` enrichi (procédure rich-vs-anemic, DI, couche domaine, erreurs, nommage). **Généralisé** — l'exemple `Session`/CVSmithing spécifique reste pour le `.ai/contexts/` de cvGenerator (cf. 🎯 Adoption), pas le cœur.
- [x] ~~**Frontmatter interne qui fuit chez Copilot**~~ — **fait** : `dropFrontmatterKeys` (pur, `text.mjs`) retire `kind`/`extends`/`detect*` (liste `STACK_META_KEYS`, source unique) des `.instructions.md` Copilot ; `applyTo` gardé. *(Claude OK : `stripFrontmatter`.)*
- [ ] **Testing = craft → migrer au CŒUR** (révélé par cvGenerator `testing.instructions`) : le **générique** (TDD red-first, Arrange-Act-Assert, nommage `Should_X_When_Y`, **pas de mock du domaine**, doubles) est du **craft universel** → enrichir `global.md` (TDD) ou un **aspect** `conventions/aspects/testing.md`. **Séparer** le **layout projet** (orga `tests/<projet>/Unit/Domaine/`, chemins) qui reste **project-local** (`.ai/contexts/`). *(Confirme la règle « Aspect ≠ stack : reste dans socle tant qu'une friction ne l'émancipe pas » — ici la friction émancipe testing.)*
- [~] **Bibliothèque de commandes *craft* au cœur** — **packs `git` + `craft` posés** (session `feat/roadmap-applys`) : `git` = `commit` · `clean-orphan-branches` · `create-pr` (+ fragment `github.md`) ; `craft` = `codify-rule` (friction → règle, method §6) · `audit-conventions` (élague/pondère, architecture §9). **Restent** : `/check`/`/watch` (fragments par stack, **débloqués par la complétion guidée** — le fragment découvre/confirme/fige les chemins au 1ᵉʳ run). *(Bespoke = project-local opaque.)*
- [ ] **ai-core dogfoode-t-il ses propres commandes ?** Aujourd'hui `commands: []` (il dogfoode les *conventions* / CLAUDE.md, pas les commandes). Le pack `craft` (`codify-rule`, `audit-conventions`) est pourtant **maximalement pertinent** pour le repo des conventions → opt-in `commands: ["craft"]` + un check CI « commands à jour » ? (scope : génère `.claude/commands/craft/*` committés).

**Modèle forge & natures de commande — EN DÉLIBÉRATION (session `feat/roadmap-applys`)** *(MVP posé : `git` pack + `create-pr` colorée par fragment `github.md`. Le reste est ouvert.)* :
- **Acquis** : `git` = **pack de commandes**. Le forge **colore** via le mécanisme de **fragment de stack** existant (`github` peut n'exister **que** comme fragment).
- **Natures de commande vis-à-vis des stacks** : **A** agnostique (`commit`) · **B** composée multi-stack (`/check` = dotnet+react, additif). Une 3ᵉ nature « scopée à UNE stack » a été envisagée mais **aucun cas réel** ne la motive (pas de `/storybook`-like) — **seul le forge** s'en approche. → ne pas fabriquer le mécanisme pour un cas spéculatif (*gagne ton archi*).
- **Forge = catégorie B** (fragment qui colore une commande partagée) tant qu'il n'y a qu'un cas. `/create-pr` reste dans le pack `git`, coloré par `github.md`. **Exclusivité = non-sujet** : pas de machinerie « pick one » (le système de stacks n'en a pas) ; si 2 forges étaient un jour actifs, on tranchera avec un vrai besoin (`/create-mr` propre à gitlab).
- **Namespacing de pack** (`/git:commit`, aplatissement Copilot, sélection par pack) — **PAS différé par YAGNI** (erreur corrigée : pour une **lib**, les chemins de commande = **contrat public** = porte à sens unique ; flat→namespacé plus tard casse tous les consommateurs). On est **pré-release** → fenêtre pour figer le bon contrat. À décider : **faire maintenant**.
- [x] ~~**Détection forge par remote**~~ — **fait** : `detectForge()` lit l'URL du remote `origin` (`.git/config`), **suggestion seule** (jamais auto-appliqué), forge = nom activateur du fragment `create-pr/<forge>.md` (**pas** une stack-fichier). On ne détecte que ce que l'URL **révèle** : host SaaS connu (github/gitlab/bitbucket) **+ Azure DevOps via la signature `/_git/`** (survit à un host on-prem opaque). Host **opaque** (GitLab on-prem `btvm231090` → zéro signal) → **INCERTAIN assumé** : la détection le **DIT** (« remote vu, forge non reconnu, ajoute-le toi-même »), ne devine pas (pas de fausse confiance), n'injecte rien dans `stacks`. *(host-token matching écarté : futile sur host opaque.)*

**Bonnes pratiques captées sur cvGenerator** — **✅ ratifiées** (session `feat/roadmap-applys`) *(la boucle `method.md` §6 en vrai : friction → codifier → ratifier ; futur `/codify-rule`)* :
- [x] ~~**Lots relisibles**~~ → `method.md` §8 : tâche large = **lots cohérents relisibles** (1 lot = 1 commit TDD), **pause-revue** entre lots.
- [x] ~~**Rename cross-stack**~~ → `global.md` §Couplage : valeur partagée renommée ⇒ **grep des DEUX côtés** (back + front + CLI + tests + docs).
- [x] ~~**Messages de commit serrés**~~ → `global.md` §Commits : sujet ≤ 72, corps 2-5 lignes (le *WHY*), **1 commit par pause**.
- [x] ~~**Bug > refacto**~~ → `meta/architecture-principles.md` §10 : le bug d'abord, sauf si le refacto **dérisque** le fix.
- [x] ~~**Gate d'action (commit/push)**~~ → `global.md` §Commits & actions distantes : jamais committer/pousser sans **GO explicite**. *(Vécu cette session.)*
- [x] ~~**1 PR = 1 paquet livrable**~~ → `global.md` §Branches : commits TDD **dans** la branche, pas de branches stackées. *(« merge `main` = déploiement » reste project-local.)*

## 💡 Gros morceaux (plus tard)

- [ ] **🚧 Retravailler `audit` — ÉNORME feature, PR DÉDIÉE, pas encore spécifiée.** L'`/audit` à venir n'a **rien à voir** avec le petit `craft:audit-conventions` (hygiène de la constitution) — c'est une vraie feature d'**analyse** adossée à une **« Grille Radar & stratégie de contenu »** (source : `Téléchargements/Grille Radar & strat de contenu.xlsx`, à rapatrier dans le repo/`docs/` quand on l'attaque). **À cadrer en délibération avant tout code** ; sans doute son propre pack (`analyse`). *(Placeholder posé sur demande — périmètre non discuté, ne pas présumer.)*
- [x] ~~**Complétion guidée**~~ (ex-« paramétrisation des commandes ») — **fait** : méta-ordre (runtime/LLM, **zéro code sync**), pas un schéma de params. Pattern **résoudre / apprendre** : si `.ai/resolved/<cmd>.md` existe → **exécute verbatim** (déterministe) ; sinon **découvre + confirme + gèle** au format `- <stack> : <cmd>`. Zone `.ai/resolved/` (runtime, ≠ `.ai/commands/` authored & sortie sync). Démontré par **3 commandes à essences distinctes** (ne pas conflé) : `tests:check` (oracle, **verdict complet** à la demande) · `tests:live-test` (**tests en continu**, inner loop) · `run:watch` (lancer l'**app en dev**/hot-reload). Clé : le squelette **guide intention + action** (« pour chaque stack : … »), la **composition** (fragments) fournit le comment. Guide contributeur : `CONTRIBUTING.md`.
- [ ] **`--config` préserve le formatage** de `package.json` (insert chirurgical au lieu de `JSON.stringify` qui reflow les tableaux).
- [ ] **npm publish** au deliver (si un registry est voulu ; aujourd'hui : GitHub Release seule).

## 🔒 Limites connues (pas actionnables côté ai-core)

- **Duplication des commandes par modèle** : aucun outil ne lit-à-travers une référence **statique (`@import`, Claude seul)** → **recopies forcées** d'UNE source (sans drift). Symlinks non viables (Windows/git/assemblage multi-fichiers). **Nuance (12/06)** : un **méta-ordre runtime** (« lis tel fichier et exécute-le ») contourne ça sur **tous** les outils, pour le **volatil / conditionnel / la composition project-local** — au prix du **non-déterminisme** + **chemin valide au runtime** (donc **pas** vers le cœur en `node_modules`). → recopies forcées **seulement** quand la **garantie d'inline** est requise (stable, toujours-requis). Cf. `docs/lexique.md` §F.
- **Valeur de `.ai/commands/` (et de `--consolidate`) conditionnelle** : utile en **multi-LLM** (une source → N copies sans drift) **ou** pour l'**additif** (fragments = dossier obligatoire). En **mono-LLM + commande simple** → indirection pure ; autant garder `.claude/commands/` à la main. ai-core ne force pas. *(Le « réemploi » est à la génération, pas à la lecture.)*
- **Project-local = OPAQUE** : ai-core **n'interfère JAMAIS avec le contenu** d'une commande projet. `--consolidate` la **déplace + redistribue verbatim** (pas de parsing, pas de décomposition, on se moque du contenu).
- **Fragments `<stack>.md` (additif) = commandes du CŒUR uniquement** : une commande **généraliste** (`commands/`) s'assemble depuis des fragments stack-spécifiques et **s'adapte aux stacks détectées** (ex. un `/check` *cœur* = `dotnet.md` + `react.md`). → Un `/check` fragmenté serait une **commande cœur** (futur, cf. complétion guidée), **jamais** du project-local.
- **Pas d'oracle de design** : la méthode (délibération) est *injectée*, pas *garantie* — seul l'humain rate les décisions. L'oracle (tests/build) ne couvre que l'implémentation.
- **Pointeur non uniforme** : la structure diffère selon le LLM (Claude tout en un / Copilot scopé) → un renvoi valide chez l'un est mort chez l'autre. Réponse : **auto-suffisance** (voir 🔜).

## 🎯 Adoption cvGenerator (le terrain réel)

- [ ] `git checkout main -- .claude/commands` → `npx ai-core-sync --consolidate` → commandes **opaques** (project-local, **zéro ingérence** : move + redistribue verbatim). *(Un `/check` fragmenté = future commande cœur, pas ici.)*
- [ ] Context-pointeurs : `.ai/contexts/lexique.md` (→ `docs/LEXIQUE.md`), `.ai/contexts/adr.md` (→ `docs/adr/`).
- [ ] Règles projet (couplage back/front, testing) → `.ai/contexts/`.
- [ ] **Design-system** → `.ai/contexts/design-system.md` = les **règles** (les 7 de cvGenerator) **+ un pointeur** vers `tailwind.config.js` + `index.css`. **Le catalogue** (tokens, classes CSS) **ne s'inline pas** (volatil = duplique le code → drift). *(Cas d'école « inline le stable, pointe le volatil » ; règle #3 du fichier = `method §6`.)*

## ➕ Tes ajouts (cités au fil)

- [ ] **`--help <command>`** : afficher le rôle/description d'une commande (lit son `command.md`). *(DX)*
- [ ] **`--config` en une étape** : qu'il **consolide** aussi les commandes natives et **active** celles
  compatibles avec les **stacks détectées** (setup complet, pas juste `models` + `stacks`).
- [~] **`--consolidate` = bouger + redistribuer** (commandes custom) : **le sync CONSOLIDE puis GÉNÈRE** désormais (auto, en in-place) → la native est importée en `.ai/commands/` **avant** génération, puis **redistribuée sur tous les LLM** (le sync régénère par-dessus l'originale, ai-signée). **Content-opaque**. **Reste** : le *move* (retirer l'original natif non-ai-signé pour éviter la coexistence flat/namespacé) — aujourd'hui **copie** (non destructif).
- [x] ~~**`--dry-run` / `--preview`**~~ — **fait** : génère **TOUT** (consolidate + adapters) dans **`.preview/`** (purgé à chaque run), **zéro mutation** de l'arbre réel ; la découverte des commandes lit aussi `.preview/.ai/commands` (la native consolidée est re-générée dans la preview). *Remplace le hack `--out .preview`.*
- [ ] **Consolider les *stacks*** : étendre `--consolidate` aux **conventions de stack/context natives**
  (`.github/instructions/*.instructions.md`) → source `.ai/contexts/`. C'est aussi le canal pour
  *remonter la stack .NET riche* de cvGenerator. Aujourd'hui `--consolidate` ne prend que les commandes.
- [x] ~~**Dogfooding** : ai-core n'utilise pas ai-core~~ — **fait (PR #1, mergée)** : `CLAUDE.md` généré à
  la racine depuis ses propres `conventions/` + job CI `dogfood` (anti-dérive) + `.gitattributes` (LF).
- [x] ~~`/deliberate` = *skill de base* (method.md), pas une commande~~ — **fait**.
