// Pure parsing and validation of practices/<id>.md (format: ADR-0006 §3). No IO here.

export const CANONICAL_SECTIONS = ['Rule', 'Steps', 'Why', 'When to apply'];
export const CATALOGUE_SECTIONS = ['Examples', 'References'];
const SECTION_ORDER = [...CANONICAL_SECTIONS, ...CATALOGUE_SECTIONS];

const REQUIRED_FIELDS = ['id', 'title', 'version', 'delivery', 'origin', 'description'];
const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_ID_LENGTH = 64; // Agent Skills `name` limit
const MAX_DESCRIPTION_LENGTH = 1024; // Agent Skills `description` limit
const DELIVERIES = ['on-demand', 'always'];
const KINDS = ['rule', 'command', 'sentinel'];
const INVOCATIONS = ['auto', 'manual'];

export function normalizeEol(text) {
  return text.replace(/\r\n?/g, '\n');
}

export function parsePractice(text) {
  const match = normalizeEol(text).match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error('missing frontmatter (--- … ---)');
  const [, frontmatter, body] = match;

  const meta = {};
  for (const line of frontmatter.split('\n')) {
    const field = line.match(/^([A-Za-z][\w-]*):\s?(.*)$/);
    if (field) meta[field[1]] = field[2].trim();
  }

  const sections = body
    .split(/^## /m)
    .slice(1)
    .map(chunk => {
      const newline = chunk.indexOf('\n');
      const heading = (newline === -1 ? chunk : chunk.slice(0, newline)).trim();
      const content = newline === -1 ? '' : chunk.slice(newline + 1);
      return { heading, body: content.trim() };
    });

  return { meta, sections };
}

export function canonicalSections(practice) {
  return practice.sections.filter(s => CANONICAL_SECTIONS.includes(s.heading));
}

export function validatePractice(practice, fileName) {
  const { meta, sections } = practice;
  const errors = [];
  const kind = meta.kind ?? 'rule';

  for (const field of REQUIRED_FIELDS) {
    if (!meta[field]) errors.push(`missing frontmatter field: ${field}`);
  }

  if (meta.id) {
    if (!ID_PATTERN.test(meta.id) || meta.id.length > MAX_ID_LENGTH) {
      errors.push(`invalid id "${meta.id}": kebab-case [a-z0-9-], at most ${MAX_ID_LENGTH} characters`);
    }
    if (fileName && fileName !== `${meta.id}.md`) {
      errors.push(`id "${meta.id}" does not match file name "${fileName}"`);
    }
  }

  if (meta.version && !/^[1-9]\d*$/.test(meta.version)) {
    errors.push(`invalid version "${meta.version}": positive integer expected`);
  }
  if (meta.delivery && !DELIVERIES.includes(meta.delivery)) {
    errors.push(`invalid delivery "${meta.delivery}": expected ${DELIVERIES.join(' | ')}`);
  }
  if (meta.description && meta.description.length > MAX_DESCRIPTION_LENGTH) {
    errors.push(`description longer than ${MAX_DESCRIPTION_LENGTH} characters`);
  }

  if (!KINDS.includes(kind)) {
    errors.push(`invalid kind "${kind}": expected ${KINDS.join(' | ')}`);
  } else if (kind === 'sentinel') {
    errors.push('kind "sentinel": format not ratified yet (ADR-0006 §2)');
  }

  if (meta.invocation !== undefined) {
    if (kind !== 'command') errors.push('invocation is only allowed when kind is command');
    else if (!INVOCATIONS.includes(meta.invocation)) {
      errors.push(`invalid invocation "${meta.invocation}": expected ${INVOCATIONS.join(' | ')}`);
    }
  }
  if (kind === 'command' && meta.delivery === 'always') {
    errors.push('a command must use delivery on-demand');
  }

  const headings = sections.map(s => s.heading);
  const required = kind === 'command' ? ['Rule', 'Steps', 'Why', 'When to apply'] : ['Rule', 'Why', 'When to apply'];
  for (const heading of required) {
    if (!headings.includes(heading)) errors.push(`missing section: ## ${heading}`);
  }
  if (kind !== 'command' && headings.includes('Steps')) {
    errors.push('section ## Steps is only allowed when kind is command');
  }
  for (const heading of headings) {
    if (!SECTION_ORDER.includes(heading)) errors.push(`unknown section: ## ${heading}`);
  }
  const known = headings.filter(h => SECTION_ORDER.includes(h));
  const ordered = [...known].sort((a, b) => SECTION_ORDER.indexOf(a) - SECTION_ORDER.indexOf(b));
  if (known.join('|') !== ordered.join('|')) {
    errors.push(`sections out of order: expected ${SECTION_ORDER.join(', ')}`);
  }

  return errors;
}
