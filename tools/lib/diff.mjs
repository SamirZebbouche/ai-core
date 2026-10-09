// Minimal unified diff (LCS on lines, 3 lines of context). Enough to show the human exactly what will
// be written; rule files are small, so the quadratic table is fine.
const CONTEXT = 3;
const linesOf = text => (text ? text.replace(/\n$/, '').split('\n') : []);

function operations(a, b) {
  const lcs = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const ops = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { ops.push({ t: ' ', line: a[i] }); i++; j++; }
    else if (i < a.length && (j === b.length || lcs[i + 1][j] >= lcs[i][j + 1])) { ops.push({ t: '-', line: a[i] }); i++; }
    else { ops.push({ t: '+', line: b[j] }); j++; }
  }
  return ops;
}

export function unifiedDiff(path, before, after) {
  const ops = operations(linesOf(before), linesOf(after));
  const changed = ops.map((op, k) => (op.t === ' ' ? -1 : k)).filter(k => k >= 0);
  if (!changed.length) return '';

  const ranges = [];
  for (const k of changed) {
    const from = Math.max(0, k - CONTEXT);
    const to = Math.min(ops.length, k + CONTEXT + 1);
    const last = ranges[ranges.length - 1];
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else ranges.push([from, to]);
  }

  const out = [before === null ? '--- /dev/null' : `--- a/${path}`, `+++ b/${path}`];
  for (const [from, to] of ranges) {
    const prefix = ops.slice(0, from);
    const slice = ops.slice(from, to);
    const oldBefore = prefix.filter(o => o.t !== '+').length;
    const newBefore = prefix.filter(o => o.t !== '-').length;
    const oldLen = slice.filter(o => o.t !== '+').length;
    const newLen = slice.filter(o => o.t !== '-').length;
    out.push(`@@ -${oldLen ? oldBefore + 1 : oldBefore},${oldLen} +${newLen ? newBefore + 1 : newBefore},${newLen} @@`);
    for (const o of slice) out.push(`${o.t}${o.line}`);
  }
  return `${out.join('\n')}\n`;
}
