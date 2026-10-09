// Renders a practice into its installed, native form (ADR-0006 §6–7). Pure and byte-exact:
// the three-way merge compares these bytes, so any change here is a contract change.
import { canonicalSections } from './practice.mjs';

export const LOCAL_HEADING = 'In this project';
export const NO_LOCAL_NOTES = 'No project-specific notes.';

export const openMarker = ({ id, version }) => `<!-- ai-core:${id}@v${version} -->`;
export const closeMarker = ({ id }) => `<!-- /ai-core:${id} -->`;

const isManualProcedure = ({ meta }) => (meta.kind === 'command' || meta.kind === 'sentinel') && meta.invocation === 'manual';
const localText = local => (local ?? '').trim() || NO_LOCAL_NOTES;

function canonicalBody(practice, level) {
  const hashes = '#'.repeat(level);
  return canonicalSections(practice).map(s => `${hashes} ${s.heading}\n${s.body}`).join('\n\n');
}

export function renderSkill(practice, local) {
  const { meta } = practice;
  // Double-quoted YAML (JSON strings are valid YAML) keeps colons and quotes safe.
  const frontmatter = [
    '---',
    `name: ${meta.id}`,
    `description: ${JSON.stringify(meta.description)}`,
    ...(isManualProcedure(practice) ? ['disable-model-invocation: true'] : []),
    '---',
  ];
  return [
    ...frontmatter,
    '',
    openMarker(meta),
    canonicalBody(practice, 2),
    closeMarker(meta),
    '',
    `## ${LOCAL_HEADING}`,
    localText(local),
    '',
  ].join('\n');
}

// Codex has no frontmatter switch: manual-only skills carry agents/openai.yaml next to SKILL.md.
export function renderCodexPolicy(practice) {
  return isManualProcedure(practice) ? 'policy:\n  allow_implicit_invocation: false\n' : null;
}

export function renderInstructionBlock(practice, local) {
  const { meta } = practice;
  return [
    openMarker(meta),
    `## ${meta.title}`,
    '',
    canonicalBody(practice, 3),
    closeMarker(meta),
    '',
    `### ${LOCAL_HEADING}`,
    localText(local),
    '',
  ].join('\n');
}
