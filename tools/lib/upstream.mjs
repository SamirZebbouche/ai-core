// What a local branch of the base must do to integrate an official ref (ADR-0007 §6). Pure: callers pass
// the changed paths of each side since the merge base (git name-status letters), the paths whose content is
// identical on both sides, and the versions of a practice at the merge base, HEAD and the ref.
// side: official (only the ref changed it: take it), local (only HEAD: keep it), same (identical change),
// both (merge on substance). A practice changed on both sides gets max(local, official) + 1, so that no
// version exists twice on the local branch's first-parent line.
const PRACTICE = /^practices\/([^/]+)\.md$/;

export function upstreamRows({ local, official, same, versionsOf }) {
  const paths = [...new Set([...local.keys(), ...official.keys()])].sort();
  return paths.map(path => {
    const [l, o] = [local.get(path) ?? null, official.get(path) ?? null];
    const side = !l ? 'official' : !o ? 'local' : same.has(path) ? 'same' : 'both';
    const row = { path, side, local: l, official: o };
    const id = PRACTICE.exec(path)?.[1];
    const versions = id ? versionsOf(path) : null;
    if (!versions) return row;
    row.id = id;
    const { local: mine, official: theirs } = versions;
    row.versions = side === 'both' ? { ...versions, merged: Math.max(mine ?? 0, theirs ?? 0) + 1 } : versions;
    return row;
  });
}
