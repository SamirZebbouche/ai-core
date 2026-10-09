// Turns an install plan (decided by the human with kb-apply) into exact file changes. Pure:
// readFile(path) returns the project's current text or null. Nothing else is ever written (E1).
import { normalizeEol } from './practice.mjs';
import { renderSkill, renderInstructionBlock, renderCodexPolicy, NO_LOCAL_NOTES } from './render.mjs';
import { findStampedBlocks } from './installed.mjs';
import { isProjectModified } from './versions.mjs';

const SKILL_DIR = { claude: '.claude/skills', codex: '.agents/skills', cursor: '.agents/skills', gemini: '.agents/skills' };
const INSTRUCTION_FILE = {
  claude: 'CLAUDE.md',
  copilot: '.github/copilot-instructions.md',
  codex: 'AGENTS.md',
  cursor: 'AGENTS.md',
  gemini: 'GEMINI.md',
};
export const AGENTS = Object.keys(INSTRUCTION_FILE);

// A practice with Options is a decision: the project's choice must be declared in its local section.
// installedLocals: id → local text already installed in the project (when the plan keeps it).
export function choiceReminders(plan, practices, installedLocals = new Map()) {
  return (plan.practices ?? [])
    .filter(entry => practices.get(entry.id)?.sections.some(s => s.heading === 'Options'))
    .filter(entry => {
      const local = (entry.local ?? installedLocals.get(entry.id) ?? '').trim();
      return !local || local === NO_LOCAL_NOTES;
    })
    .map(entry => `${entry.id} offers options: ask the human and declare the choice in its "In this project" section`);
}

// A sentinel is a set-up procedure: installing it protects nothing until someone runs it in the project.
export function activationReminders(plan, practices) {
  return (plan.practices ?? [])
    .map(entry => practices.get(entry.id))
    .filter(practice => practice?.meta.kind === 'sentinel')
    .map(({ meta }) => `sentinel ${meta.id} is installed but NOT active: run /${meta.id} in the project to set up the guard`);
}

// ADR-0006 §6: the minimal set of locations covering every target, without duplicates.
export function targetsFor(agents) {
  for (const agent of agents) if (!AGENTS.includes(agent)) throw new Error(`unknown agent "${agent}" (expected ${AGENTS.join(', ')})`);
  const skillDirs = [...new Set(agents.map(a => SKILL_DIR[a]).filter(Boolean))];
  // Copilot reads .claude/skills and .agents/skills: reuse one if written, else its own folder.
  if (agents.includes('copilot') && !skillDirs.length) skillDirs.push('.github/skills');
  const instructionFiles = [...new Set(agents.map(a => INSTRUCTION_FILE[a]))];
  return { skillDirs: skillDirs.sort(), instructionFiles: instructionFiles.sort() };
}

const withEolOf = (before, text) => (before?.includes('\r\n') ? text.replace(/\n/g, '\r\n') : text);

// Three-way check of an installed block (ADR-0006 §8) before touching it. Returns the local text to
// keep, or null after recording why it cannot be written. Only "take-base" overrides a project edit.
function checkInstalled({ block, practice, installedText, type, path, entry, originOf, errors }) {
  const { id } = practice.meta;
  const base = Number(practice.meta.version);
  const takeBase = entry.resolve === 'take-base';
  if (block.version === base) {
    if (takeBase || !isProjectModified(installedText, practice, block, type)) return block.local;
    errors.push(`${path}: ${id}@v${base} was amended in the project — harvest it, or resolve with "take-base"`);
    return null;
  }
  // Already the base's text under an older stamp (typically a harvested amendment): just restamp.
  if (!isProjectModified(installedText, practice, block, type)) return block.local;
  const origin = originOf?.(id, block.version);
  if (!origin) {
    if (takeBase) return block.local;
    errors.push(`${path}: ${id} installed v${block.version}, base v${base} — v${block.version} not found in the base history (unknown origin); resolve with "take-base"`);
    return null;
  }
  if (takeBase || !isProjectModified(installedText, origin, block, type)) return block.local;
  errors.push(`${path}: ${id} conflict — edited in the project (v${block.version}) and changed in the base (v${base}); keep the project version and harvest it, or resolve with "take-base"`);
  return null;
}

export function planChanges({ plan, practices, readFile, originOf }) {
  const { skillDirs, instructionFiles } = targetsFor(plan.agents ?? []);
  const errors = [];
  const originals = new Map();
  const current = new Map();
  const read = path => {
    if (!current.has(path)) {
      const text = readFile(path);
      originals.set(path, text);
      current.set(path, text === null ? null : normalizeEol(text));
    }
    return current.get(path);
  };

  for (const entry of plan.practices ?? []) {
    const practice = practices.get(entry.id);
    if (!practice) {
      errors.push(`unknown practice "${entry.id}"`);
      continue;
    }
    const { id } = practice.meta;

    if (practice.meta.delivery === 'always') {
      for (const path of instructionFiles) {
        const text = read(path) ?? '';
        const block = findStampedBlocks(text).find(b => b.id === id);
        let local = entry.local;
        if (block) {
          const kept = checkInstalled({ block, practice, installedText: text.slice(block.start, block.end), type: 'instructions', path, entry, originOf, errors });
          if (kept === null) continue;
          local ??= kept;
          current.set(path, text.slice(0, block.start) + renderInstructionBlock(practice, local) + text.slice(block.end));
          continue;
        }
        const rendered = renderInstructionBlock(practice, local);
        const blocks = findStampedBlocks(text);
        if (blocks.length) {
          const at = blocks[blocks.length - 1].end;
          current.set(path, `${text.slice(0, at)}\n${rendered}${text.slice(at)}`);
        } else {
          current.set(path, text.trim() ? `${text.trimEnd()}\n\n${rendered}` : rendered);
        }
      }
      continue;
    }

    for (const dir of skillDirs) {
      const path = `${dir}/${id}/SKILL.md`;
      const text = read(path);
      let local = entry.local;
      if (text !== null) {
        const block = findStampedBlocks(text).find(b => b.id === id);
        if (!block) {
          errors.push(`${path}: a local skill with this name exists — resolve the conflict first`);
          continue;
        }
        const kept = checkInstalled({ block, practice, installedText: text, type: 'skill', path, entry, originOf, errors });
        if (kept === null) continue;
        local ??= kept;
      }
      current.set(path, renderSkill(practice, local));
      const policy = renderCodexPolicy(practice);
      if (policy && dir === '.agents/skills' && plan.agents.includes('codex')) {
        const policyPath = `${dir}/${id}/agents/openai.yaml`;
        read(policyPath);
        current.set(policyPath, policy);
      }
    }
  }

  if (errors.length) throw new Error(errors.join('\n'));
  const changes = [];
  for (const [path, text] of current) {
    const before = originals.get(path);
    if (text === null || (before !== null && normalizeEol(before) === text)) continue;
    changes.push({ path, before, after: withEolOf(before, text) });
  }
  return changes.sort((a, b) => a.path.localeCompare(b.path));
}
