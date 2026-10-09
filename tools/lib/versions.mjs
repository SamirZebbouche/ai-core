// Versions and update states (ADR-0006 §5, §8). Pure: the caller provides practices and the
// origin lookup (git history), so this stays testable without a repository.
import { canonicalSections, normalizeEol } from './practice.mjs';
import { renderSkill, renderInstructionBlock } from './render.mjs';
import { findStampedBlocks, canonicalOf, ruleFileKind } from './installed.mjs';

// What a version number vouches for: everything that gets installed or changes the installed form.
function fingerprint({ meta, ...practice }) {
  const { title, description, kind, invocation } = meta;
  return JSON.stringify({ title, description, kind, invocation, sections: canonicalSections({ meta, ...practice }) });
}

export function versionBumpErrors(before, after) {
  const id = after.meta.id;
  const was = Number(before.meta.version);
  const now = Number(after.meta.version);
  if (now < was) return [`${id}: version decrease (v${was} → v${now})`];
  if (now === was && fingerprint(before) !== fingerprint(after)) {
    return [`${id}: canonical part changed without a version bump (still v${now})`];
  }
  return [];
}

export function classify({ projectModified, baseModified }) {
  if (projectModified) return baseModified ? 'conflict' : 'amended';
  return baseModified ? 'update' : 'up-to-date';
}

export const renderAs = (type, practice, local) =>
  type === 'skill' ? renderSkill(practice, local) : renderInstructionBlock(practice, local);

export const typeOf = path => ruleFileKind(path)?.type ?? 'instructions';

// Was the installed canonical part edited in the project since version `origin` was installed?
export function isProjectModified(installedText, origin, block, type) {
  const id = origin.meta.id;
  return canonicalOf(installedText, id, type) !== canonicalOf(renderAs(type, origin, block.local), id, type);
}

export function statusOf({ files, practices, originOf }) {
  const result = [];
  for (const { path, text: raw } of files) {
    const type = typeOf(path);
    const text = normalizeEol(raw);
    for (const block of findStampedBlocks(text)) {
      const base = practices.get(block.id);
      const row = { id: block.id, path, installed: block.version, base: base ? Number(base.meta.version) : null };
      if (!base) {
        result.push({ ...row, state: 'orphan' });
        continue;
      }
      const installedText = type === 'skill' ? text : text.slice(block.start, block.end);
      // Already the base's text under an older stamp (typically a harvested amendment): just restamp.
      if (row.base !== block.version && !isProjectModified(installedText, base, block, type)) {
        result.push({ ...row, state: 'update' });
        continue;
      }
      const origin = row.base === block.version ? base : originOf(block.id, block.version);
      if (!origin) {
        result.push({ ...row, state: 'unknown-origin' });
        continue;
      }
      const projectModified = isProjectModified(installedText, origin, block, type);
      result.push({ ...row, state: classify({ projectModified, baseModified: row.base !== block.version }) });
    }
  }
  return result;
}
