// Bridge between the node:test suites and the bash tooling (tools/kb). Each function keeps the signature
// the tests were written against, and runs the bash side: inputs become temporary files, outputs come back
// as JSON. Nothing here computes a result itself: it only moves data in and out.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const KB = join(ROOT, 'tools', 'kb');
export const BASH = process.env.KB_BASH || 'bash';
export const NO_LOCAL_NOTES = 'No project-specific notes.';

// Runs the CLI like a user would: bash tools/kb <args>.
export const runKb = (args, options = {}) => spawnSync(BASH, [KB, ...args], { encoding: 'utf8', ...options });

function call(args) {
  const r = runKb(args);
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(r.stderr.trim() || `kb ${args[0]} exited ${r.status}`);
  return r.stdout;
}
const json = args => JSON.parse(call(args));

function withTemp(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'kb-bridge-'));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
function put(dir, rel, text) {
  const path = join(dir, rel);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  return path;
}

// A practice object (as parsePractice returns it, possibly edited by a test) written back as a file.
function practiceText({ meta, sections }) {
  const fm = Object.entries(meta).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}: ${v}`).join('\n');
  return `---\n${fm}\n---\n\n${sections.map(s => `## ${s.heading}\n${s.body}\n`).join('\n')}`;
}
function putPractices(dir, practices) {
  const list = [...practices.values()].map((p, i) => put(dir, `practices/${i}.md`, practiceText(p)));
  return put(dir, 'practices.list', list.map(p => `${p}\n`).join(''));
}
const stampsOf = text => [...text.matchAll(/^<!-- ai-core:([a-z0-9-]+)@v(\d+) -->\r?$/gm)].map(m => [m[1], Number(m[2])]);
function putOrigins(dir, texts, originOf) {
  const origins = join(dir, 'origins');
  mkdirSync(origins, { recursive: true });
  for (const text of texts) {
    for (const [id, version] of stampsOf(text)) {
      const origin = originOf?.(id, version);
      if (origin) put(origins, `${id}@${version}.md`, practiceText(origin));
    }
  }
  return origins;
}
function putFiles(dir, files) {
  const project = join(dir, 'project');
  mkdirSync(project, { recursive: true });
  const manifest = files.map(({ path, text, kind }) => {
    put(project, path, text);
    return kind ? `${path}\tinstructions:claude\n` : `${path}\n`;
  }).join('');
  return { project, manifest: put(dir, 'rules.list', manifest) };
}
export function planText(plan) {
  const lines = [];
  if (plan.agents) lines.push(`agents: ${plan.agents.join(' ')}`);
  for (const entry of plan.practices ?? []) {
    lines.push(`practice: ${entry.id}`);
    if (entry.local !== undefined) lines.push('local:', ...entry.local.split('\n').map(l => (l === '.' ? '..' : l)), '.');
    if (entry.resolve) lines.push(`resolve: ${entry.resolve}`);
  }
  return `${lines.join('\n')}\n`;
}

export const parsePractice = text => withTemp(dir => json(['_parse', put(dir, 'p.md', text)]));
export const canonicalSections = practice => {
  const canonical = ['Rule', 'Options', 'Steps', 'Why', 'When to apply'];
  const parsed = parsePractice(practiceText(practice));
  return parsed.sections.filter(s => canonical.includes(s.heading));
};
export const validatePractice = (practice, fileName = '') =>
  withTemp(dir => json(['_validate', put(dir, 'p.md', practiceText(practice)), fileName]));

const render = (type, practice, local) => withTemp(dir => {
  const args = ['_render', type, put(dir, 'p.md', practiceText(practice))];
  if (local !== undefined && local !== null) args.push(put(dir, 'local.txt', local));
  return call(args);
});
export const renderSkill = (practice, local) => render('skill', practice, local);
export const renderInstructionBlock = (practice, local) => render('instructions', practice, local);
export const renderCodexPolicy = practice => JSON.parse(render('codex', practice));

export const findStampedBlocks = text => withTemp(dir => json(['_blocks', put(dir, 'f.md', text)]));
export const canonicalOf = (text, id, type = 'skill') => withTemp(dir => json(['_canonical', put(dir, 'f.md', text), id, type]));
export const ruleFileKind = path => json(['_kind', path]);
export const importsOf = text => withTemp(dir => json(['_imports', put(dir, 'f.md', text)]));
export const inventory = files => withTemp(dir => {
  const { project, manifest } = putFiles(dir, files);
  return json(['_inventory', manifest, project, 'json']);
});

export const classify = ({ projectModified, baseModified }) => json(['_classify', String(projectModified), String(baseModified)]);
export const versionBumpErrors = (before, after) =>
  withTemp(dir => json(['_bump', put(dir, 'before.md', practiceText(before)), put(dir, 'after.md', practiceText(after))]));
export const statusOf = ({ files, practices, originOf }) => withTemp(dir => {
  const { project, manifest } = putFiles(dir, files);
  const origins = putOrigins(dir, files.map(f => f.text), originOf);
  return json(['_status', manifest, project, putPractices(dir, practices), origins, 'json']);
});

export const targetsFor = agents => json(['_targets', agents.join(' ')]);

// readFile is probed on every path a plan may read; the files it knows are written to a project folder.
export const planChanges = ({ plan, practices, readFile, originOf }) => withTemp(dir => {
  const ids = (plan.practices ?? []).map(e => e.id);
  const candidates = ['CLAUDE.md', 'AGENTS.md', 'GEMINI.md', '.github/copilot-instructions.md'];
  for (const skills of ['.claude/skills', '.agents/skills', '.github/skills']) {
    for (const id of ids) candidates.push(`${skills}/${id}/SKILL.md`, `${skills}/${id}/agents/openai.yaml`);
  }
  const project = join(dir, 'project');
  mkdirSync(project, { recursive: true });
  const texts = [];
  for (const path of candidates) {
    const text = readFile(path);
    if (text !== null && text !== undefined) {
      put(project, path, text);
      texts.push(text);
    }
  }
  const origins = putOrigins(dir, texts, originOf);
  return json(['_plan', put(dir, 'plan.txt', planText(plan)), putPractices(dir, practices), project, origins]);
});
const reminders = (kind, plan, practices, installedLocals = new Map()) => withTemp(dir => {
  const locals = [...installedLocals].map(([id, local]) => `${id}\n${local.split('\n').map(l => (l === '.' ? '..' : l)).join('\n')}\n.\n`).join('');
  return json(['_reminders', kind, put(dir, 'plan.txt', planText(plan)), putPractices(dir, practices), put(dir, 'locals.txt', locals)]);
});
export const activationReminders = (plan, practices) => reminders('activation', plan, practices);
export const choiceReminders = (plan, practices, installedLocals) => reminders('choice', plan, practices, installedLocals);

export const unifiedDiff = (path, before, after) => withTemp(dir =>
  call(['_diff', path, before === null ? 'null' : put(dir, 'before', before), put(dir, 'after', after)]));

export const renderCatalog = practices => withTemp(dir =>
  call(['_catalog', ...practices.map((p, i) => put(dir, `c${i}.md`, practiceText(p)))]));

export const projectChoices = ({ files, practices }) => withTemp(dir => {
  const { project, manifest } = putFiles(dir, files);
  return json(['_choices', manifest, project, putPractices(dir, practices), 'json']);
});

export const scanText = (text, { terms = [] } = {}) => withTemp(dir =>
  json(['_scan', put(dir, 'text.txt', text), put(dir, 'terms.txt', terms.join('\n'))]));
export const parseTerms = text => withTemp(dir => json(['_terms', put(dir, 'terms.txt', text)]));

export const upstreamRows = ({ local, official, same, versionsOf }) => withTemp(dir => {
  const lines = map => [...map].map(([path, letter]) => `${letter}\t${path}\n`).join('');
  const paths = [...new Set([...local.keys(), ...official.keys()])];
  const versions = paths.filter(p => /^practices\/[^/]+\.md$/.test(p)).map(p => [p, versionsOf(p)]).filter(([, v]) => v)
    .map(([p, v]) => `${p}\t${v.base ?? ''}\t${v.local ?? ''}\t${v.official ?? ''}\n`).join('');
  const report = json(['_upstream-rows', put(dir, 'local', lines(local)), put(dir, 'official', lines(official)),
    put(dir, 'same', [...same].map(p => `${p}\n`).join('')), put(dir, 'versions', versions), 'branch', 'ref', '0', '0', 'base', 'json']);
  return report.rows;
});
