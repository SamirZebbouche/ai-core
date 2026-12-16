# Practices (format: ADR-0006 §3): parsing, validation, rendering and version fingerprint.
# A parsed practice lives in the global array PR under a handle p:
#   PR[p,"m",key] meta value, PR[p,"has",key] presence, PR[p,"n"] section count,
#   PR[p,"h",i] / PR[p,"b",i] heading and trimmed body of section i.

function is_canonical(h) { return h == "Rule" || h == "Options" || h == "Steps" || h == "Why" || h == "When to apply" }
function is_catalogue(h) { return h == "Examples" || h == "References" }
function section_rank(h) {
  return h == "Rule" ? 1 : h == "Options" ? 2 : h == "Steps" ? 3 : h == "Why" ? 4 : h == "When to apply" ? 5 : h == "Examples" ? 6 : h == "References" ? 7 : 0
}

# Fills PR[p,...]; returns "" or the parse error.
function parse_practice(text, p,   t, rest, i, fm, body, L, n, k, line, key, nsec, buf, started) {
  t = normalize_eol(text)
  if (substr(t, 1, 4) != "---\n") return "missing frontmatter (--- … ---)"
  rest = substr(t, 5)
  i = index(rest, "\n---\n")
  if (!i) return "missing frontmatter (--- … ---)"
  fm = substr(rest, 1, i - 1)
  body = substr(rest, i + 5)
  PR[p, "parsed"] = 1
  n = split(fm, L, "\n")
  for (k = 1; k <= n; k++) {
    line = L[k]
    if (match(line, /^[A-Za-z][A-Za-z0-9_-]*:/)) {
      key = substr(line, 1, RLENGTH - 1)
      if (!((p, "has", key) in PR)) PR[p, "k", ++PR[p, "nk"]] = key
      PR[p, "m", key] = trim(substr(line, RLENGTH + 1))
      PR[p, "has", key] = 1
    }
  }
  nsec = 0
  n = split(body, L, "\n")
  for (k = 1; k <= n; k++) {
    line = L[k]
    if (substr(line, 1, 3) == "## ") {
      if (nsec) PR[p, "b", nsec] = trim(buf)
      nsec++
      PR[p, "h", nsec] = trim(substr(line, 4))
      buf = ""; started = 0
    } else if (nsec) {
      buf = started ? buf "\n" line : line
      started = 1
    }
  }
  if (nsec) PR[p, "b", nsec] = trim(buf)
  PR[p, "n"] = nsec
  return ""
}

function meta(p, key) { return ((p, "has", key) in PR) ? PR[p, "m", key] : "" }
function has_meta(p, key) { return (p, "has", key) in PR }
function kind_of(p) { return has_meta(p, "kind") ? meta(p, "kind") : "rule" }
function has_section(p, h,   i) {
  for (i = 1; i <= PR[p, "n"]; i++) if (PR[p, "h", i] == h) return 1
  return 0
}
function section_body(p, h,   i) {
  for (i = 1; i <= PR[p, "n"]; i++) if (PR[p, "h", i] == h) return PR[p, "b", i]
  return ""
}

# Loads a practice file under handle p; returns "" or the error.
function load_practice(path, p,   text) {
  text = read_file(path)
  if (!READ_OK) return "cannot read " path
  return parse_practice(text, p)
}

# Appends the practice's errors to E[1..]; returns their count.
function validate_practice(p, file_name, E,   n, kind, id, fields, f, i, proc, headings, h, req, nreq, known, nk, j, ordered, v) {
  n = 0
  kind = kind_of(p)
  split("id title version delivery origin description", fields, " ")
  for (f = 1; f <= 6; f++) if (meta(p, fields[f]) == "") E[++n] = "missing frontmatter field: " fields[f]

  id = meta(p, "id")
  if (id != "") {
    if (id !~ /^[a-z0-9]+(-[a-z0-9]+)*$/ || length(id) > 64)
      E[++n] = "invalid id \"" id "\": kebab-case [a-z0-9-], at most 64 characters"
    if (file_name != "" && file_name != id ".md")
      E[++n] = "id \"" id "\" does not match file name \"" file_name "\""
  }
  v = meta(p, "version")
  if (v != "" && v !~ /^[1-9][0-9]*$/) E[++n] = "invalid version \"" v "\": positive integer expected"
  v = meta(p, "delivery")
  if (v != "" && v != "on-demand" && v != "always") E[++n] = "invalid delivery \"" v "\": expected on-demand | always"
  v = meta(p, "description")
  if (v != "" && u16len(v) > 1024) E[++n] = "description longer than 1024 characters"

  if (kind != "rule" && kind != "command" && kind != "sentinel")
    E[++n] = "invalid kind \"" kind "\": expected rule | command | sentinel"
  proc = (kind == "command" || kind == "sentinel")

  if (has_meta(p, "invocation")) {
    v = meta(p, "invocation")
    if (!proc) E[++n] = "invocation is only allowed when kind is command or sentinel"
    else if (v != "auto" && v != "manual") E[++n] = "invalid invocation \"" v "\": expected auto | manual"
  }
  if (kind == "sentinel" && meta(p, "invocation") != "manual") E[++n] = "a sentinel requires invocation: manual"
  if (proc && meta(p, "delivery") == "always") E[++n] = "a " kind " must use delivery on-demand"

  nreq = split(proc ? "Rule|Steps|Why|When to apply" : "Rule|Why|When to apply", req, "|")
  for (i = 1; i <= nreq; i++) if (!has_section(p, req[i])) E[++n] = "missing section: ## " req[i]
  if (!proc && has_section(p, "Steps")) E[++n] = "section ## Steps is only allowed when kind is command or sentinel"
  nk = 0
  for (i = 1; i <= PR[p, "n"]; i++) {
    h = PR[p, "h", i]
    if (!section_rank(h)) E[++n] = "unknown section: ## " h
    else known[++nk] = section_rank(h)
  }
  ordered = 1
  for (j = 2; j <= nk; j++) if (known[j] < known[j - 1]) ordered = 0
  if (!ordered) E[++n] = "sections out of order: expected Rule, Options, Steps, Why, When to apply, Examples, References"
  return n
}

# --- Rendering (ADR-0006 §6–7). Byte-exact: the three-way check compares these bytes. ---

function open_marker(id, v) { return "<!-- ai-core:" id "@v" v " -->" }
function close_marker(id) { return "<!-- /ai-core:" id " -->" }
function is_manual_procedure(p,   k) { k = meta(p, "kind"); return (k == "command" || k == "sentinel") && meta(p, "invocation") == "manual" }
function local_text(local) { local = trim(local); return local == "" ? NO_LOCAL_NOTES : local }

function canonical_body(p, level,   hashes, out, i, first) {
  hashes = level == 2 ? "##" : "###"
  out = ""; first = 1
  for (i = 1; i <= PR[p, "n"]; i++) {
    if (!is_canonical(PR[p, "h", i])) continue
    out = out (first ? "" : "\n\n") hashes " " PR[p, "h", i] "\n" PR[p, "b", i]
    first = 0
  }
  return out
}

function render_skill(p, local,   id, out) {
  id = meta(p, "id")
  out = "---\nname: " id "\ndescription: " json_str(meta(p, "description")) "\n"
  if (is_manual_procedure(p)) out = out "disable-model-invocation: true\n"
  out = out "---\n\n" open_marker(id, meta(p, "version")) "\n" canonical_body(p, 2) "\n" close_marker(id) "\n\n"
  return out "## " LOCAL_HEADING "\n" local_text(local) "\n"
}

# Codex has no frontmatter switch: manual-only skills carry agents/openai.yaml next to SKILL.md.
function render_codex_policy(p) { return is_manual_procedure(p) ? "policy:\n  allow_implicit_invocation: false\n" : "" }

function render_instruction_block(p, local,   id) {
  id = meta(p, "id")
  return open_marker(id, meta(p, "version")) "\n## " meta(p, "title") "\n\n" canonical_body(p, 3) "\n" close_marker(id) "\n\n### " LOCAL_HEADING "\n" local_text(local) "\n"
}

function render_as(type, p, local) { return type == "skill" ? render_skill(p, local) : render_instruction_block(p, local) }

# What a version number vouches for: everything installed or changing the installed form.
function present(p, key) { return has_meta(p, key) ? "1" meta(p, key) : "0" }
function fingerprint(p,   out, i) {
  out = present(p, "title") "\001" present(p, "description") "\001" present(p, "kind") "\001" present(p, "invocation")
  for (i = 1; i <= PR[p, "n"]; i++) if (is_canonical(PR[p, "h", i])) out = out "\001" PR[p, "h", i] "\002" PR[p, "b", i]
  return out
}

# Appends the version errors between two parses of a practice to E; returns their count.
function version_bump_errors(before, after, E,   n, id, was, now) {
  n = 0
  id = meta(after, "id")
  was = meta(before, "version") + 0
  now = meta(after, "version") + 0
  if (now < was) { E[++n] = id ": version decrease (v" was " → v" now ")"; return n }
  if (now == was && fingerprint(before) != fingerprint(after)) E[++n] = id ": canonical part changed without a version bump (still v" now ")"
  return n
}

function practice_json(p,   out, i, key) {
  out = "{\"meta\":{"
  for (i = 1; i <= PR[p, "nk"]; i++) {
    key = PR[p, "k", i]
    out = out (i > 1 ? "," : "") json_str(key) ":" json_str(meta(p, key))
  }
  out = out "},\"sections\":["
  for (i = 1; i <= PR[p, "n"]; i++)
    out = out (i > 1 ? "," : "") "{\"heading\":" json_str(PR[p, "h", i]) ",\"body\":" json_str(PR[p, "b", i]) "}"
  return out "]}"
}
