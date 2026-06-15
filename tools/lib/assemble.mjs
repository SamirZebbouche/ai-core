// tools/lib/assemble.mjs — assemblage du corps (conventions + commandes). PUR : prend des contenus, rend une string.

import { stripFrontmatter, firstH1, slugify, fmList } from './text.mjs';

// Conventions inline + lisibilité : sommaire navigable + provenance. parts = [{ name, content }].
// SCOPE : les adapters inlinés (Claude/Gemini) n'ont PAS d'`applyTo` natif (un seul fichier) → on dérive
// un MÉTA-ORDRE de portée depuis `applyTo` (source unique, anti-drift) pour que le LLM s'auto-scope.
// (Copilot, lui, garde l'`applyTo` natif dans ses .instructions.md séparés — il ne passe pas par ici.)
export function assembleConventions(parts) {
  const p = parts.map(({ name, content }) => {
    const c = stripFrontmatter(content).trim();
    const applyTo = fmList(content, 'applyTo');
    const scope = applyTo.length ? `> 📌 **Portée** — applique cette section **uniquement** aux fichiers ${applyTo.map((g) => '`' + g + '`').join(', ')}.\n\n` : '';
    return { name, title: firstH1(c) || name, body: scope + c };
  });
  const toc = p.map((x) => `- [${x.title}](#${slugify(x.title)})`).join('\n');
  const sections = p.map((x) => `<!-- ───── ${x.name} ───── -->\n${x.body}`).join('\n\n');
  return `## Sommaire (généré — ne pas éditer)\n${toc}\n\n${sections}`;
}

// Commande multi-techno : squelette command.md + fragments des stacks sélectionnées (additif),
// injectés à {{stacks}} (sinon ajoutés à la fin). commandRaw + fragments = contenus bruts.
export function assembleCommandBody(commandRaw, fragments) {
  const skeleton = stripFrontmatter(commandRaw).trim();
  const fragText = fragments.map((f) => stripFrontmatter(f).trim()).join('\n\n');
  return skeleton.includes('{{stacks}}') ? skeleton.replace('{{stacks}}', fragText) : (fragText ? `${skeleton}\n\n${fragText}` : skeleton);
}
