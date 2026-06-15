# ADR — décisions d'architecture d'ai-core

> Le *pourquoi* + les **branches tuées** des décisions structurantes (sortie de `method.md` §5). On **pointe**
> un ADR, on ne le recopie pas ([taxonomy](../../conventions/meta/taxonomy.md)). Format : contexte · décision ·
> branches écartées · conséquences · statut.

| # | Décision | Statut |
|---|---|---|
| [0001](ADR-0001-adapters-inlines.md) | Adapters **inlinés** (le stable) ; `.ai/` = volatil — **pas** de matérialisation-vers-`.ai/` + pointeurs | ✅ Accepté |
| [0002](ADR-0002-commandes-packs-namespaces.md) | **Commandes** : packs **namespacés** + fragments additifs + sélection **par pack** | ✅ Accepté |
| [0003](ADR-0003-stacks-kind-extends-detection-file-driven.md) | **Stacks** : hiérarchie `kind`/`extends` + détection **file-driven** (B-épurée, zéro table JS) | ✅ Accepté |
| 0004 | **Forge** : un **fragment** (pas une stack-fichier) + détection **suggestion seule** (SaaS + `/_git/`, opaque = on le dit) | 🕓 à rédiger |
| 0005 | **Complétion guidée** : méta-ordre **résoudre/apprendre** + gel `.ai/resolved/<cmd>.md` | 🕓 à rédiger |

> Le principe **« contrat public extensible »** est codifié en [`architecture-principles.md` §11](../../conventions/meta/architecture-principles.md)
> — c'est un **principe** (règle de jugement permanente), pas un ADR (décision ponctuelle).
