// Deterministic leak check (ADR-0006 §10). Pure: text in, findings out. No IO here.
// A finding means stop, rewrite, check again — never an allowlist.

const OCTET = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
const TLDS = 'com|org|net|io|fr|eu|dev|app|cloud|ai|co|local|internal|corp|lan';

export const PATTERNS = [
  { rule: 'email', regex: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g },
  { rule: 'ipv4', regex: new RegExp(`(?<![\\d.])${OCTET}(?:\\.${OCTET}){3}(?![\\d.])`, 'g') },
  { rule: 'url', regex: /\b(?:https?|ftp|ssh|git):\/\/\S+|\bwww\.\S+|\bgit@[\w.-]+:\S+/g },
  // Lowercase only: "ASP.NET" or "System.IO" are not hostnames.
  { rule: 'hostname', regex: new RegExp(`\\b[a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.(?:${TLDS})\\b`, 'g') },
  { rule: 'guid', regex: /\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/g },
  { rule: 'secret-prefix', regex: /\b(?:ghp_|gho_|ghs_|ghu_|github_pat_|glpat-|sk-|sk_live_|pk_live_|xox[abprs]-|AIza|AKIA|ASIA)[A-Za-z0-9_-]{8,}/g },
  { rule: 'secret-assignment', regex: /\b[\w-]*(?:api[_-]?key|secret|token|passw(?:or)?d|pwd)\b\s*[:=]\s*\S+/gi },
  { rule: 'private-key', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  // Opaque strings (hashes, keys): an unbroken alphanumeric run of 24+ characters mixing letters and
  // digits. Separators break the run, so kebab-case names and file paths never qualify.
  { rule: 'long-token', regex: /\b(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]{24,}\b/g },
  { rule: 'absolute-path', regex: /(?<![\w/])[A-Za-z]:[\\/][^\s`'"]*|(?:\/home\/|\/Users\/|\/root\/)\S*|(?<![\w/])~\/\S*|\\\\[A-Za-z0-9][\w.$-]*\\\S*/g },
];

export function parseTerms(text) {
  return text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'));
}

const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Case-insensitive by hand: the `i` flag would make \p{Lu} and \p{Ll} match both cases.
const anyCase = ch => {
  const [lower, upper] = [ch.toLowerCase(), ch.toUpperCase()];
  if (lower === upper || [...lower].length > 1 || [...upper].length > 1) return escapeRegex(ch);
  return `[${escapeRegex(lower)}${escapeRegex(upper)}]`;
};

// A term matches whole words only, so "art" never fires inside "start" or "artefact". A camelCase hump
// is a word edge too: identifiers like "ArtClient" or "loadARTConfig" still leak the name.
const WORD_START = '(?:(?<![\\p{L}\\p{N}])|(?<=\\p{Ll})(?=\\p{Lu}))';
const WORD_END = '(?:(?![\\p{L}\\p{N}])|(?<=\\p{Ll})(?=\\p{Lu})|(?=\\p{Lu}\\p{Ll}))';

// A name leaks under many spellings: "demo-shop" also matches "Demo shop", "DemoShop", "demo_shop",
// and "ART" matches "A-R-T" or "a_r_t".
function termRegex(term) {
  const letters = [...term.replace(/[-_. ]+/g, '')].map(anyCase);
  return new RegExp(`${WORD_START}${letters.join('[-_. ]?')}${WORD_END}`, 'gu');
}

export function scanText(text, { terms = [] } = {}) {
  const patterns = [
    ...PATTERNS,
    ...terms.map(term => ({ rule: 'term', regex: termRegex(term) })),
  ];
  const findings = [];
  text.split(/\r?\n/).forEach((lineText, index) => {
    for (const { rule, regex } of patterns) {
      for (const m of lineText.matchAll(regex)) {
        findings.push({ rule, line: index + 1, column: m.index + 1, match: m[0] });
      }
    }
  });
  return findings.sort((a, b) => a.line - b.line || a.column - b.column);
}
