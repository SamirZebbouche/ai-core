// The project's choices, for kb-choices to review one by one. Pure: callers pass file contents.
// A choice practice has an Options section in the base; its choice lives in "In this project".
import { findStampedBlocks } from './installed.mjs';
import { NO_LOCAL_NOTES } from './render.mjs';

const isDeclared = local => Boolean(local) && local !== NO_LOCAL_NOTES;

// state: declared (every file states the same choice), undeclared (no file states one),
// inconsistent (files state different choices, or only some of them state one).
export function projectChoices({ files, practices }) {
  const byId = new Map();
  for (const { path, text } of files) {
    for (const { id, version, local } of findStampedBlocks(text)) {
      const options = practices.get(id)?.sections.find(s => s.heading === 'Options');
      if (!options) continue;
      if (!byId.has(id)) byId.set(id, { id, title: practices.get(id).meta.title, options: options.body, files: [] });
      byId.get(id).files.push({ path, version, local });
    }
  }
  return [...byId.values()]
    .map(row => {
      const declared = row.files.map(({ local }) => local).filter(isDeclared);
      const state = !declared.length ? 'undeclared'
        : declared.length === row.files.length && new Set(declared).size === 1 ? 'declared'
          : 'inconsistent';
      return { id: row.id, title: row.title, state, files: row.files, options: row.options };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}
