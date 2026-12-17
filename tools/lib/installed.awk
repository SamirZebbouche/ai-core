# What is installed in a target project: stamped blocks, agents' rule files, local rules, choices.
# Offsets are 0-based and refer to the LF-normalised text, like JavaScript's String.slice.

# Finds the stamped blocks of t (already LF-normalised) into B[i,"id"|"version"|"canonical"|"local"|
# "start"|"end"]; returns their count, or -1 with BLOCK_ERR set when a closing marker is missing.
function find_blocks(t, B,   n, L, nl, k, pos, line, id, ver, closeM, idx, closeAt, a0, afterClose, rest, lvl, bodyStart, rest2, stop, M, nm, j, off, raw, endp) {
  n = 0
  nl = split(t, L, "\n")
  pos = 0
  for (k = 1; k <= nl; k++) {
    line = L[k]
    if (line ~ /^<!-- ai-core:[a-z0-9-]+@v[0-9]+ -->$/) {
      id = substr(line, 14)
      sub(/@v.*/, "", id)
      ver = substr(line, 14 + length(id) + 2)
      sub(/ -->$/, "", ver)
      closeM = close_marker(id)
      idx = index(substr(t, pos + 1), "\n" closeM)
      if (!idx) { BLOCK_ERR = "stamped block " id " has no closing marker"; return -1 }
      closeAt = pos + idx - 1
      a0 = pos + length(line) + 1
      n++
      B[n, "id"] = id
      B[n, "version"] = ver + 0
      B[n, "canonical"] = closeAt > a0 ? substr(t, a0 + 1, closeAt - a0) : ""
      B[n, "start"] = pos
      afterClose = closeAt + 1 + length(closeM)
      rest = substr(t, afterClose + 1)
      B[n, "local"] = ""
      endp = afterClose
      if (match(rest, /^\n+###? In this project\n/)) {
        lvl = index(substr(rest, 1, RLENGTH), "### ") ? 3 : 2
        bodyStart = afterClose + RLENGTH
        rest2 = substr(t, bodyStart + 1)
        nm = split(rest2, M, "\n")
        stop = -1
        off = 0
        for (j = 1; j <= nm; j++) {
          if (starts_with(M[j], "<!-- ai-core:") || (lvl == 3 && M[j] ~ /^##? [^ \t\n\r]/)) { stop = off; break }
          off += length(M[j]) + 1
        }
        raw = stop == -1 ? rest2 : substr(rest2, 1, stop)
        B[n, "local"] = trim(raw)
        endp = bodyStart + length(trim_end(raw))
      }
      if (substr(t, endp + 1, 1) == "\n") endp++
      B[n, "end"] = endp
    }
    pos += length(line) + 1
  }
  return n
}

# Frontmatter fields of an installed file: F[key,"raw"] (the whole line) and F[key,"value"].
function frontmatter_of(t, F,   rest, i, fm, L, n, k, key, val) {
  if (substr(t, 1, 4) != "---\n") return 0
  rest = substr(t, 5)
  i = index(rest, "\n---\n")
  if (!i) return 0
  fm = substr(rest, 1, i - 1)
  n = split(fm, L, "\n")
  for (k = 1; k <= n; k++) {
    if (match(L[k], /^[A-Za-z0-9_-]+:/)) {
      key = substr(L[k], 1, RLENGTH - 1)
      val = substr(L[k], RLENGTH + 1)
      sub(/^[ \t]/, "", val)
      F[key, "raw"] = L[k]
      F[key, "value"] = substr(val, 1, 1) == "\"" ? json_unquote(val) : trim(val)
      F[key, "has"] = 1
    }
  }
  return 1
}

# The canonical part as installed: the text between the markers, plus a skill's description line.
# CANON_FOUND says whether the block exists.
function canonical_of(text, id, type,   t, B, n, i, F, desc) {
  t = normalize_eol(text)
  n = find_blocks(t, B)
  CANON_FOUND = 0
  for (i = 1; i <= n; i++) {
    if (B[i, "id"] != id) continue
    CANON_FOUND = 1
    desc = ""
    if (type == "skill" && frontmatter_of(t, F) && ((("description", "has") in F))) desc = F["description", "raw"]
    return desc != "" ? desc "\n" B[i, "canonical"] : B[i, "canonical"]
  }
  return ""
}

# Kind of a rule file from its path: sets KIND_TYPE and KIND_AGENTS (space-separated); 0 when unknown.
function rule_file_kind(path,   p, dir) {
  p = replace_all(path, "\\", "/")
  KIND_TYPE = "instructions"
  if (p == "CLAUDE.md" || p == "CLAUDE.local.md" || p == ".claude/CLAUDE.md") { KIND_AGENTS = "claude"; return 1 }
  if (p == "AGENTS.md") { KIND_AGENTS = "codex cursor"; return 1 }
  if (p == "AGENTS.override.md") { KIND_AGENTS = "codex"; return 1 }
  if (p == "GEMINI.md") { KIND_AGENTS = "gemini"; return 1 }
  if (p == ".github/copilot-instructions.md") { KIND_AGENTS = "copilot"; return 1 }
  # Claude Code path-scoped rules (`paths:` frontmatter), loaded when a matching file is touched.
  if (p ~ /^\.claude\/rules\/.+\.md$/) { KIND_AGENTS = "claude"; return 1 }
  if (p ~ /^\.github\/instructions\/.+\.instructions\.md$/) { KIND_AGENTS = "copilot"; return 1 }
  if (p ~ /^\.cursor\/rules\/.+/) { KIND_AGENTS = "cursor"; return 1 }
  if (p ~ /.\/[^\/]+\/SKILL\.md$/) {
    dir = substr(p, 1, length(p) - length("/SKILL.md"))
    sub(/\/[^\/]+$/, "", dir)
    KIND_TYPE = "skill"
    if (dir == ".claude/skills") { KIND_AGENTS = "claude"; return 1 }
    if (dir == ".agents/skills") { KIND_AGENTS = "codex cursor gemini"; return 1 }
    if (dir == ".github/skills") { KIND_AGENTS = "copilot"; return 1 }
    if (dir == ".gemini/skills") { KIND_AGENTS = "gemini"; return 1 }
    if (dir == ".cursor/skills") { KIND_AGENTS = "cursor"; return 1 }
  }
  KIND_TYPE = ""; KIND_AGENTS = ""
  return 0
}

function type_of(path) { return rule_file_kind(path) ? KIND_TYPE : "instructions" }

# Claude Code `@path` imports (markdown targets only, so e-mail-like text is not one), deduplicated.
function imports_of(text, I,   t, L, nl, k, line, len, i, j, c, r, nxt, cand, n, seen) {
  t = normalize_eol(text)
  n = 0
  nl = split(t, L, "\n")
  for (k = 1; k <= nl; k++) {
    line = L[k]
    len = length(line)
    for (i = 1; i <= len; i++) {
      if (substr(line, i, 1) != "@") continue
      if (i > 1 && substr(line, i - 1, 1) !~ /[ \t]/) continue
      j = i + 1
      while (j <= len && substr(line, j, 1) ~ /[A-Za-z0-9_.\/-]/) j++
      r = substr(line, i + 1, j - i - 1)
      nxt = j <= len ? substr(line, j, 1) : ""
      cand = ""
      if (ends_with(r, ".md") && length(r) > 3 && (nxt == "" || nxt ~ /[ \t,;:)]/)) cand = r
      else if (ends_with(r, ".md.") && length(r) > 4 && (nxt == "" || nxt ~ /[ \t]/)) cand = substr(r, 1, length(r) - 1)
      if (cand != "" && !(cand in seen)) { seen[cand] = 1; I[++n] = cand }
    }
  }
  return n
}

# Resolves an import target against the importing file's folder, inside the project; "" when outside.
function resolve_import(from, target,   dir, parts, n, S, m, i) {
  if (substr(target, 1, 1) == "/") return ""
  dir = from
  if (index(dir, "/")) sub(/\/[^\/]*$/, "", dir); else dir = ""
  n = split((dir == "" ? "" : dir "/") target, parts, "/")
  m = 0
  for (i = 1; i <= n; i++) {
    if (parts[i] == "" || parts[i] == ".") continue
    if (parts[i] == "..") { if (m == 0) return ""; m--; continue }
    S[++m] = parts[i]
  }
  if (m == 0) return ""
  target = S[1]
  for (i = 2; i <= m; i++) target = target "/" S[i]
  return target
}

# Reads a rule-file manifest (lines "path" or "path<TAB>instructions:claude" for an import) under a
# project folder into RF[i,"path"|"text"|"kind"|"agents"]; returns the count.
function load_rule_files(manifest, project, RF,   L, n, i, path, tab, text) {
  n = read_lines(manifest, L)
  for (i = 1; i <= n; i++) {
    path = L[i]
    tab = index(path, "\t")
    if (tab) {
      RF[i, "kind"] = "instructions"
      RF[i, "agents"] = "claude"
      path = substr(path, 1, tab - 1)
    } else if (rule_file_kind(path)) {
      RF[i, "kind"] = KIND_TYPE
      RF[i, "agents"] = KIND_AGENTS
    } else {
      RF[i, "kind"] = ""
    }
    RF[i, "path"] = path
    RF[i, "text"] = read_file(project "/" path)
  }
  return n
}

function inventory_json(RF, n,   i, t, B, nb, k, A, na, a, agents, na2, ev, out, first, outside, cursor, L, nl, j, heads, F, stampedOut, localOut, hl) {
  stampedOut = ""; localOut = ""; na2 = 0
  for (i = 1; i <= n; i++) {
    if (RF[i, "kind"] == "") continue
    na = split(RF[i, "agents"], A, " ")
    for (a = 1; a <= na; a++) {
      if (!(A[a] in ev)) { agents[++na2] = A[a]; ev[A[a]] = "" }
      ev[A[a]] = ev[A[a]] (ev[A[a]] == "" ? "" : ",") json_str(RF[i, "path"])
    }
    t = normalize_eol(RF[i, "text"])
    split("", B)
    nb = find_blocks(t, B)
    if (nb < 0) { err(RF[i, "path"] ": " BLOCK_ERR); exit 1 }
    for (k = 1; k <= nb; k++)
      stampedOut = stampedOut (stampedOut == "" ? "" : ",\n    ") "{\"id\":" json_str(B[k, "id"]) ",\"version\":" B[k, "version"] ",\"path\":" json_str(RF[i, "path"]) "}"
    if (RF[i, "kind"] == "skill") {
      if (!nb) {
        split("", F)
        frontmatter_of(t, F)
        localOut = localOut (localOut == "" ? "" : ",\n    ") "{\"path\":" json_str(RF[i, "path"]) ",\"type\":\"skill\",\"name\":" json_str(F["name", "value"]) ",\"description\":" json_str(F["description", "value"]) "}"
      }
      continue
    }
    outside = ""; cursor = 0
    for (k = 1; k <= nb; k++) { outside = outside substr(t, cursor + 1, B[k, "start"] - cursor); cursor = B[k, "end"] }
    outside = outside substr(t, cursor + 1)
    if (trim(outside) == "") continue
    heads = ""
    nl = split(outside, L, "\n")
    for (j = 1; j <= nl; j++) {
      if (match(L[j], /^#+ /) && RLENGTH - 1 <= 6 && length(L[j]) > RLENGTH) {
        hl = trim(substr(L[j], RLENGTH + 1))
        heads = heads (heads == "" ? "" : ",") json_str(hl)
      }
    }
    localOut = localOut (localOut == "" ? "" : ",\n    ") "{\"path\":" json_str(RF[i, "path"]) ",\"type\":\"instructions\",\"headings\":[" heads "]}"
  }
  sort_list(agents, na2, "bytes")
  out = "{\n  \"agents\": ["
  for (a = 1; a <= na2; a++) out = out (a > 1 ? "," : "") "\n    {\"agent\":" json_str(agents[a]) ",\"evidence\":[" ev[agents[a]] "]}"
  out = out (na2 ? "\n  " : "") "],\n  \"stamped\": [" (stampedOut == "" ? "" : "\n    " stampedOut "\n  ") "],\n"
  out = out "  \"local\": [" (localOut == "" ? "" : "\n    " localOut "\n  ") "]\n}"
  return out
}

# The project's choices: each installed practice whose base version has Options (kb-choices).
# Writes rows into CH[i,...] sorted by id; returns the count.
function project_choices(RF, n, CH,   i, t, B, nb, k, id, ids, nid, row, f, d, nd, same, first, j, v) {
  nid = 0
  for (i = 1; i <= n; i++) {
    t = normalize_eol(RF[i, "text"])
    split("", B)
    nb = find_blocks(t, B)
    if (nb < 0) { err(RF[i, "path"] ": " BLOCK_ERR); exit 1 }
    for (k = 1; k <= nb; k++) {
      id = B[k, "id"]
      if (!(("b:" id, "parsed") in PR) || !has_section("b:" id, "Options")) continue
      if (!((id, "nf") in CH)) { ids[++nid] = id; CH[id, "nf"] = 0 }
      f = ++CH[id, "nf"]
      CH[id, "path", f] = RF[i, "path"]
      CH[id, "version", f] = B[k, "version"]
      CH[id, "local", f] = B[k, "local"]
    }
  }
  sort_list(ids, nid, "locale")
  for (i = 1; i <= nid; i++) {
    id = ids[i]
    CH[i, "id"] = id
    nd = 0; same = 1; first = ""
    for (f = 1; f <= CH[id, "nf"]; f++) {
      v = CH[id, "local", f]
      if (v == "" || v == NO_LOCAL_NOTES) continue
      nd++
      if (nd == 1) first = v
      else if (v != first) same = 0
    }
    CH[i, "state"] = !nd ? "undeclared" : (nd == CH[id, "nf"] && same) ? "declared" : "inconsistent"
  }
  return nid
}
