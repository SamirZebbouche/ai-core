// tools/lib/stacks.mjs — métadonnée & résolution des stacks (kind / extends / detect). PUR : aucune IO.
//
// B-épurée : la détection vit dans le FRONTMATTER de chaque stack — plus de table JS, plus de catalogue.
// Une stack = un fichier conventions/stacks/<x>.md ; son frontmatter porte son AVIS de détection et sa
// place dans la hiérarchie langage/framework. « Pas de fichier → pas d'avis → rien à détecter. »

import { fmField, fmList } from './text.mjs';

// Clés de frontmatter INTERNES à ai-core (méta de stack) — à NE PAS laisser fuiter chez le consommateur
// (Copilot recopie le frontmatter verbatim ; il ne lit qu'applyTo). Étendre cette liste = additif (§11).
export const STACK_META_KEYS = ['kind', 'extends', 'detectFiles', 'detectDependency'];

// Lit la métadonnée d'une stack depuis son frontmatter brut.
//   kind             : 'language' (défaut) | 'framework'
//   extends          : le langage qu'un framework étend (react → typescript)
//   detectFiles      : motifs de fichiers-preuve ("*.csproj", "tsconfig.json"…)
//   detectDependency : dépendance npm-preuve (cherchée dans package.json)
export function stackMeta(name, raw) {
  return {
    name,
    kind: fmField(raw, 'kind') || 'language',
    extends: fmField(raw, 'extends') || null,
    detectFiles: fmList(raw, 'detectFiles'),
    detectDependency: fmField(raw, 'detectDependency') || null,
  };
}

// Un nom de fichier correspond-il à un motif de détection ? "*.ext" (suffixe) ou nom exact. Insensible à la casse.
export function fileMatches(pattern, filename) {
  const f = filename.toLowerCase(), p = pattern.toLowerCase();
  return p.startsWith('*.') ? f.endsWith(p.slice(1)) : f === p;
}

// Résout extends (transitif) : toute stack sélectionnée qui ÉTEND un langage tire ce langage.
// metas = Map<name, meta>. Renvoie { selected:Set, added:[{framework, language}] } — `added` = transparence.
// Conserve les noms inconnus (une stack peut n'exister que comme fragment de commande).
export function resolveExtends(selected, metas) {
  const out = new Set(selected);
  const added = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (const name of [...out]) {
      const m = metas.get(name);
      if (m && m.extends && !out.has(m.extends)) { out.add(m.extends); added.push({ framework: name, language: m.extends }); changed = true; }
    }
  }
  return { selected: out, added };
}
