// Reads what is installed in a target project: stamped blocks, agents' rule files, local rules.
// Pure: callers pass file contents. Offsets refer to the LF-normalised text.
import { normalizeEol } from './practice.mjs';
import { LOCAL_HEADING } from './render.mjs';

const OPEN = /^<!-- ai-core:([a-z0-9-]+)@v(\d+) -->$/gm;

export function findStampedBlocks(text) {
  const t = normalizeEol(text);
  const blocks = [];
  for (const m of t.matchAll(OPEN)) {
    const [line, id, version] = m;
    const close = `<!-- /ai-core:${id} -->`;
    const closeAt = t.indexOf(`\n${close}`, m.index);
    if (closeAt === -1) throw new Error(`stamped block ${id} has no closing marker`);
    const canonical = t.slice(m.index + line.length + 1, closeAt);
    const afterClose = closeAt + 1 + close.length;

    const heading = t.slice(afterClose).match(new RegExp(`^\\n+(#{2,3}) ${LOCAL_HEADING}\\n`));
    let local = '';
    let end = afterClose;
    if (heading) {
      const bodyStart = afterClose + heading[0].length;
      const rest = t.slice(bodyStart);
      // A level-3 local section (instruction file) stops at the next block or the next project heading;
      // a level-2 one (skill file) runs to the end of the file.
      const stop = rest.search(heading[1].length === 3 ? /^(?:<!-- ai-core:|#{1,2} \S)/m : /^<!-- ai-core:/m);
      const raw = stop === -1 ? rest : rest.slice(0, stop);
      local = raw.trim();
      end = bodyStart + raw.trimEnd().length;
    }
    if (t[end] === '\n') end++;
    blocks.push({ id, version: Number(version), canonical, local, start: m.index, end });
  }
  return blocks;
}

function frontmatterOf(text) {
  const m = normalizeEol(text).match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const fields = {};
  for (const line of m[1].split('\n')) {
    const f = line.match(/^([\w-]+):\s?(.*)$/);
    if (f) fields[f[1]] = { raw: line, value: f[2].startsWith('"') ? JSON.parse(f[2]) : f[2].trim() };
  }
  return fields;
}

// The canonical part as installed: the text between the markers, plus a skill's description
// (it comes from the base too). Line endings never count.
export function canonicalOf(text, id, type = 'skill') {
  const block = findStampedBlocks(text).find(b => b.id === id);
  if (!block) return null;
  const description = type === 'skill' ? frontmatterOf(text)?.description?.raw : undefined;
  return description ? `${description}\n${block.canonical}` : block.canonical;
}

const INSTRUCTION_FILES = {
  'CLAUDE.md': ['claude'],
  'CLAUDE.local.md': ['claude'],
  '.claude/CLAUDE.md': ['claude'],
  'AGENTS.md': ['codex', 'cursor'],
  'AGENTS.override.md': ['codex'],
  'GEMINI.md': ['gemini'],
  '.github/copilot-instructions.md': ['copilot'],
};
export const SKILL_DIRS = {
  '.claude/skills': ['claude'],
  '.agents/skills': ['codex', 'cursor', 'gemini'],
  '.github/skills': ['copilot'],
  '.gemini/skills': ['gemini'],
  '.cursor/skills': ['cursor'],
};
export const RULE_LOCATIONS = { files: Object.keys(INSTRUCTION_FILES), skillDirs: Object.keys(SKILL_DIRS), ruleDirs: ['.claude/rules', '.github/instructions', '.cursor/rules'] };

export function ruleFileKind(path) {
  const p = path.replace(/\\/g, '/');
  if (INSTRUCTION_FILES[p]) return { type: 'instructions', agents: INSTRUCTION_FILES[p] };
  // Claude Code path-scoped rules (`paths:` frontmatter), loaded when a matching file is touched.
  if (/^\.claude\/rules\/.+\.md$/.test(p)) return { type: 'instructions', agents: ['claude'] };
  if (/^\.github\/instructions\/.+\.instructions\.md$/.test(p)) return { type: 'instructions', agents: ['copilot'] };
  if (/^\.cursor\/rules\/.+/.test(p)) return { type: 'instructions', agents: ['cursor'] };
  const skill = p.match(/^(.+)\/[^/]+\/SKILL\.md$/);
  if (skill && SKILL_DIRS[skill[1]]) return { type: 'skill', agents: SKILL_DIRS[skill[1]] };
  return null;
}

// Claude Code's `@path` imports in instruction files (markdown targets only, to avoid e-mail-like text).
export function importsOf(text) {
  const found = [...normalizeEol(text).matchAll(/(?:^|\s)@([\w./-]+\.md)(?=$|[\s,;:)]|\.(?:\s|$))/gm)].map(m => m[1]);
  return [...new Set(found)];
}

// Files may carry an explicit kind (e.g. reached through an import) instead of a known location.
export function inventory(files) {
  const evidence = new Map();
  const stamped = [];
  const local = [];
  for (const { path, text, kind: given } of files) {
    const kind = given ?? ruleFileKind(path);
    if (!kind) continue;
    for (const agent of kind.agents) evidence.set(agent, [...(evidence.get(agent) ?? []), path]);

    const t = normalizeEol(text);
    const blocks = findStampedBlocks(t);
    for (const b of blocks) stamped.push({ id: b.id, version: b.version, path });

    if (kind.type === 'skill') {
      if (!blocks.length) {
        const fm = frontmatterOf(t) ?? {};
        local.push({ path, type: 'skill', name: fm.name?.value ?? '', description: fm.description?.value ?? '' });
      }
      continue;
    }
    let outside = '';
    let cursor = 0;
    for (const b of blocks) {
      outside += t.slice(cursor, b.start);
      cursor = b.end;
    }
    outside += t.slice(cursor);
    if (outside.trim()) {
      const headings = [...outside.matchAll(/^#{1,6} (.+)$/gm)].map(m => m[1].trim());
      local.push({ path, type: 'instructions', headings });
    }
  }
  const agents = [...evidence.keys()].sort().map(agent => ({ agent, evidence: evidence.get(agent) }));
  return { agents, stamped, local };
}
