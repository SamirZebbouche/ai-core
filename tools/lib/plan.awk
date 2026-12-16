# Install plans (decided by the human with kb-apply) turned into exact file changes, and the update
# states of installed practices (ADR-0006 §5, §8). Base practices are loaded under handles "b:<id>",
# origins (a practice at an older version, from git history) under "o:<id>@<version>".

# Plan text format (APPLY.md, A7):
#   agents: claude codex
#   practice: <id>          starts an entry
#   local:                  the whole "In this project" section, up to a line holding only "."
#   resolve: take-base
# A section line holding only "." is written "..". Blank lines between entries are ignored.
function parse_plan(text, PL,   L, n, i, line, e, inLocal, buf, started) {
  PL["n"] = 0; PL["agents"] = ""; PL["hasagents"] = 0
  e = 0; inLocal = 0
  text = normalize_eol(text)
  sub(/\n$/, "", text)
  n = split(text, L, "\n")
  for (i = 1; i <= n; i++) {
    line = L[i]
    if (inLocal) {
      if (line == ".") { PL[e, "local"] = buf; inLocal = 0; continue }
      if (line == "..") line = "."
      buf = started ? buf "\n" line : line
      started = 1
      continue
    }
    if (trim(line) == "") continue
    if (match(line, /^agents:/)) { PL["agents"] = trim(substr(line, RLENGTH + 1)); PL["hasagents"] = 1; continue }
    if (match(line, /^practice:/)) { e = ++PL["n"]; PL[e, "id"] = trim(substr(line, RLENGTH + 1)); continue }
    if (e && trim(line) == "local:") { PL[e, "haslocal"] = 1; inLocal = 1; buf = ""; started = 0; continue }
    if (e && match(line, /^resolve:/)) { PL[e, "resolve"] = trim(substr(line, RLENGTH + 1)); continue }
    PLAN_ERR = "plan line " i ": expected agents:, practice:, local: or resolve: — got \"" line "\""
    return 0
  }
  if (inLocal) { PLAN_ERR = "plan: the local section of " PL[e, "id"] " is not closed by a line holding only \".\""; return 0 }
  return 1
}

function is_agent(a) { return a == "claude" || a == "copilot" || a == "codex" || a == "cursor" || a == "gemini" }
function skill_dir_of(a) { return a == "claude" ? ".claude/skills" : (a == "codex" || a == "cursor" || a == "gemini") ? ".agents/skills" : "" }
function instruction_file_of(a) {
  return a == "claude" ? "CLAUDE.md" : a == "copilot" ? ".github/copilot-instructions.md" : (a == "codex" || a == "cursor") ? "AGENTS.md" : "GEMINI.md"
}

# ADR-0006 §6: the minimal set of locations covering every target. Fills SD[1..] and IF[1..] (sorted),
# sets NSD and NIF; returns 0 with TARGET_ERR on an unknown agent.
function targets_for(agents,   A, na, i, d, seenD, seenF, copilot) {
  NSD = 0; NIF = 0; copilot = 0
  na = split(agents, A, " ")
  for (i = 1; i <= na; i++) {
    if (!is_agent(A[i])) { TARGET_ERR = "unknown agent \"" A[i] "\" (expected claude, copilot, codex, cursor, gemini)"; return 0 }
    if (A[i] == "copilot") copilot = 1
    d = skill_dir_of(A[i])
    if (d != "" && !(d in seenD)) { seenD[d] = 1; SD[++NSD] = d }
    d = instruction_file_of(A[i])
    if (!(d in seenF)) { seenF[d] = 1; IF[++NIF] = d }
  }
  # Copilot reads .claude/skills and .agents/skills: reuse one if written, else its own folder.
  if (copilot && !NSD) SD[++NSD] = ".github/skills"
  sort_list(SD, NSD, "bytes")
  sort_list(IF, NIF, "bytes")
  return 1
}

function has_agent(agents, a) { return index(" " agents " ", " " a " ") > 0 }

# Loads origin <id>@<version> from the origins folder; returns its handle or "".
function origin_of(id, version,   h, e) {
  h = "o:" id "@" version
  if ((h, "parsed") in PR) return h
  if ((h, "missing") in PR) return ""
  if (ORIGINS == "") return ""
  e = load_practice(ORIGINS "/" id "@" version ".md", h)
  if (e != "" || !((h, "parsed") in PR)) { PR[h, "missing"] = 1; return "" }
  return h
}

# Was the installed canonical part edited in the project since version `origin` was installed?
function is_project_modified(installed, origin, local, type,   id, a, b) {
  id = meta(origin, "id")
  a = canonical_of(installed, id, type)
  b = canonical_of(render_as(type, origin, local), id, type)
  return a != b
}

# Three-way check of an installed block before touching it. Returns 1 when it may be written (KEPT_LOCAL
# holds its current local text); 0 after recording why not. Only "take-base" overrides a project edit.
function check_installed(i, B, k, p, installed, type, path, takeBase,   id, base, origin) {
  id = meta(p, "id")
  base = meta(p, "version") + 0
  KEPT_LOCAL = B[k, "local"]
  if (B[k, "version"] == base) {
    if (takeBase || !is_project_modified(installed, p, B[k, "local"], type)) return 1
    PLAN_ERRS = PLAN_ERRS path ": " id "@v" base " was amended in the project — harvest it, or resolve with \"take-base\"\n"
    return 0
  }
  # Already the base's text under an older stamp (typically a harvested amendment): just restamp.
  if (!is_project_modified(installed, p, B[k, "local"], type)) return 1
  origin = origin_of(id, B[k, "version"])
  if (origin == "") {
    if (takeBase) return 1
    PLAN_ERRS = PLAN_ERRS path ": " id " installed v" B[k, "version"] ", base v" base " — v" B[k, "version"] " not found in the base history (unknown origin); resolve with \"take-base\"\n"
    return 0
  }
  if (takeBase || !is_project_modified(installed, origin, B[k, "local"], type)) return 1
  PLAN_ERRS = PLAN_ERRS path ": " id " conflict — edited in the project (v" B[k, "version"] ") and changed in the base (v" base "); keep the project version and harvest it, or resolve with \"take-base\"\n"
  return 0
}

# Project text of a path (normalised), read once; CUR_NULL says the file does not exist.
function cur_read(path,   raw) {
  if (!(path in CUR_SEEN)) {
    CUR_SEEN[path] = 1
    CUR_PATHS[++NCUR] = path
    raw = read_file(PROJECT "/" path)
    ORIG_EXISTS[path] = READ_OK
    ORIG[path] = raw
    CUR_EXISTS[path] = READ_OK
    CUR[path] = READ_OK ? normalize_eol(raw) : ""
  }
  return CUR[path]
}
function cur_set(path, text) { cur_read(path); CUR[path] = text; CUR_EXISTS[path] = 1 }

# Computes the plan's changes: CHG[1..NCHG,"path"|"before_exists"|"after"], sorted by path.
# Returns 0 with PLAN_ERRS set when the plan cannot be written.
function plan_changes(PL,   e, id, p, i, path, text, B, nb, k, found, local, haslocal, takeBase, rendered, at, policy, ppath, P, np, crlf, after) {
  PLAN_ERRS = ""
  if (!targets_for(PL["agents"])) { PLAN_ERRS = TARGET_ERR "\n"; return 0 }
  for (e = 1; e <= PL["n"]; e++) {
    id = PL[e, "id"]
    p = "b:" id
    if (!((p, "parsed") in PR)) { PLAN_ERRS = PLAN_ERRS "unknown practice \"" id "\"\n"; continue }
    takeBase = PL[e, "resolve"] == "take-base"
    haslocal = (e, "haslocal") in PL
    if (meta(p, "delivery") == "always") {
      for (i = 1; i <= NIF; i++) {
        path = IF[i]
        text = cur_read(path)
        split("", B)
        nb = find_blocks(text, B)
        if (nb < 0) { PLAN_ERRS = PLAN_ERRS path ": " BLOCK_ERR "\n"; continue }
        found = 0
        for (k = 1; k <= nb; k++) if (B[k, "id"] == id) { found = k; break }
        local = PL[e, "local"]
        if (found) {
          if (!check_installed(e, B, found, p, substr(text, B[found, "start"] + 1, B[found, "end"] - B[found, "start"]), "instructions", path, takeBase)) continue
          if (!haslocal) local = KEPT_LOCAL
          cur_set(path, substr(text, 1, B[found, "start"]) render_instruction_block(p, local) substr(text, B[found, "end"] + 1))
          continue
        }
        rendered = render_instruction_block(p, local)
        if (nb) {
          at = B[nb, "end"]
          cur_set(path, substr(text, 1, at) "\n" rendered substr(text, at + 1))
        } else {
          cur_set(path, trim(text) != "" ? trim_end(text) "\n\n" rendered : rendered)
        }
      }
      continue
    }
    for (i = 1; i <= NSD; i++) {
      path = SD[i] "/" id "/SKILL.md"
      text = cur_read(path)
      local = PL[e, "local"]
      if (CUR_EXISTS[path]) {
        split("", B)
        nb = find_blocks(text, B)
        if (nb < 0) { PLAN_ERRS = PLAN_ERRS path ": " BLOCK_ERR "\n"; continue }
        found = 0
        for (k = 1; k <= nb; k++) if (B[k, "id"] == id) { found = k; break }
        if (!found) { PLAN_ERRS = PLAN_ERRS path ": a local skill with this name exists — resolve the conflict first\n"; continue }
        if (!check_installed(e, B, found, p, text, "skill", path, takeBase)) continue
        if (!haslocal) local = KEPT_LOCAL
      }
      cur_set(path, render_skill(p, local))
      policy = render_codex_policy(p)
      if (policy != "" && SD[i] == ".agents/skills" && has_agent(PL["agents"], "codex")) {
        ppath = SD[i] "/" id "/agents/openai.yaml"
        cur_read(ppath)
        cur_set(ppath, policy)
      }
    }
  }
  if (PLAN_ERRS != "") return 0
  np = 0
  for (i = 1; i <= NCUR; i++) {
    path = CUR_PATHS[i]
    if (!CUR_EXISTS[path]) continue
    if (ORIG_EXISTS[path] && normalize_eol(ORIG[path]) == CUR[path]) continue
    P[++np] = path
  }
  sort_list(P, np, "locale")
  NCHG = 0
  for (i = 1; i <= np; i++) {
    path = P[i]
    after = CUR[path]
    if (ORIG_EXISTS[path] && index(ORIG[path], "\r\n")) after = replace_all(after, "\n", "\r\n")
    NCHG++
    CHG[NCHG, "path"] = path
    CHG[NCHG, "before_exists"] = ORIG_EXISTS[path]
    CHG[NCHG, "after"] = after
  }
  return 1
}

# A practice with Options is a decision: the project's choice must be declared in its local section.
# INSTALLED_LOCAL[id] holds the local text already installed in the project.
function choice_reminders(PL, R, n,   e, id, local) {
  for (e = 1; e <= PL["n"]; e++) {
    id = PL[e, "id"]
    if (!(("b:" id, "parsed") in PR) || !has_section("b:" id, "Options")) continue
    local = ((e, "haslocal") in PL) ? PL[e, "local"] : (id in INSTALLED_LOCAL) ? INSTALLED_LOCAL[id] : ""
    local = trim(local)
    if (local == "" || local == NO_LOCAL_NOTES) R[++n] = id " offers options: ask the human and declare the choice in its \"In this project\" section"
  }
  return n
}

# A sentinel is a set-up procedure: installing it protects nothing until someone runs it in the project.
function activation_reminders(PL, R, n,   e, id) {
  for (e = 1; e <= PL["n"]; e++) {
    id = PL[e, "id"]
    if ((("b:" id, "parsed") in PR) && meta("b:" id, "kind") == "sentinel")
      R[++n] = "sentinel " id " is installed but NOT active: run /" id " in the project to set up the guard"
  }
  return n
}

function classify(projectModified, baseModified) {
  if (projectModified) return baseModified ? "conflict" : "amended"
  return baseModified ? "update" : "up-to-date"
}

# Update state of each stamped block of the rule files: ST[1..,"id"|"path"|"installed"|"base"|"state"].
function status_of(RF, n, ST,   i, type, t, B, nb, k, id, p, base, installed, origin, m, pm) {
  m = 0
  for (i = 1; i <= n; i++) {
    type = type_of(RF[i, "path"])
    t = normalize_eol(RF[i, "text"])
    split("", B)
    nb = find_blocks(t, B)
    if (nb < 0) { err(RF[i, "path"] ": " BLOCK_ERR); exit 1 }
    for (k = 1; k <= nb; k++) {
      id = B[k, "id"]
      p = "b:" id
      m++
      ST[m, "id"] = id; ST[m, "path"] = RF[i, "path"]; ST[m, "installed"] = B[k, "version"]
      if (!((p, "parsed") in PR)) { ST[m, "base"] = ""; ST[m, "state"] = "orphan"; continue }
      base = meta(p, "version") + 0
      ST[m, "base"] = base
      installed = type == "skill" ? t : substr(t, B[k, "start"] + 1, B[k, "end"] - B[k, "start"])
      if (base != B[k, "version"] && !is_project_modified(installed, p, B[k, "local"], type)) { ST[m, "state"] = "update"; continue }
      origin = base == B[k, "version"] ? p : origin_of(id, B[k, "version"])
      if (origin == "") { ST[m, "state"] = "unknown-origin"; continue }
      pm = is_project_modified(installed, origin, B[k, "local"], type)
      ST[m, "state"] = classify(pm, base != B[k, "version"])
    }
  }
  return m
}
