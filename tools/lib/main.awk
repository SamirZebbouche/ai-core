# Entry point of the awk side: ARGV[1] names the operation, the other arguments are file paths prepared
# by tools/kb. Everything runs in BEGIN; the exit status is the operation's.
# Operations starting with "_" expose one function to the tests (tests/helpers/kb.mjs).

BEGIN {
  kb_init()
  leak_init()
  op = ARGV[1]
  status = run(op)
  exit status
}

function arg(i) { return i < ARGC ? ARGV[i] : "" }

# Loads every practice file listed in listfile under "b:<id>"; returns their count.
function load_base(listfile,   L, n, i, e, h) {
  n = read_lines(listfile, L)
  for (i = 1; i <= n; i++) {
    h = "f:" i
    e = load_practice(L[i], h)
    if (e != "") { err(L[i] ": " e); exit 1 }
    copy_practice(h, "b:" meta(h, "id"))
    BASE_IDS[++NBASE] = meta(h, "id")
  }
  return n
}

function copy_practice(from, to,   key, parts, n, rest) {
  for (key in PR) {
    n = split(key, parts, SUBSEP)
    if (parts[1] != from) continue
    rest = substr(key, length(from) + 1)
    PR[to rest] = PR[key]
  }
}

function run(op,   n, i, e, E, ne, out, RF, ST, CH, T, nt, R, nr, PL, text, p, f, k, B, nb, h, F, t) {
  ORIGINS = ""
  if (op == "validate") return op_validate()
  if (op == "catalog") return op_catalog()
  if (op == "leak") return op_leak()
  if (op == "inventory") { n = load_rule_files(arg(2), arg(3), RF); print (arg(4) == "json" ? inventory_json(RF, n) : inventory_text(RF, n)); return 0 }
  if (op == "stamps") return op_stamps()
  if (op == "apply") return op_apply()
  if (op == "status") return op_status(arg(2), arg(3), arg(4), arg(5), arg(6))
  if (op == "diff") return op_diff()
  if (op == "choices") return op_choices(arg(2), arg(3), arg(4), arg(5))
  if (op == "check-versions") return op_check_versions()
  if (op == "upstream" || op == "_upstream-rows") return op_upstream()
  if (op == "imports-of") {
    n = imports_of(read_file(arg(2) "/" arg(3)), T)
    for (i = 1; i <= n; i++) { f = resolve_import(arg(3), T[i]); if (f != "") print f }
    return 0
  }
  if (op == "with-kind") {
    n = read_lines(arg(2), T)
    for (i = 1; i <= n; i++) if (rule_file_kind(T[i])) print T[i]
    return 0
  }
  if (op == "version-of") { e = load_practice(arg(2), "v"); if (e == "") print meta("v", "version") + 0; return 0 }

  if (op == "_parse") {
    e = load_practice(arg(2), "p")
    if (e != "") { err(e); return 1 }
    print practice_json("p"); return 0
  }
  if (op == "_validate") {
    e = load_practice(arg(2), "p")
    if (e != "") { err(e); return 1 }
    ne = validate_practice("p", arg(3), E)
    out = "["
    for (i = 1; i <= ne; i++) out = out (i > 1 ? "," : "") json_str(E[i])
    print out "]"; return 0
  }
  if (op == "_render") {
    e = load_practice(arg(3), "p")
    if (e != "") { err(e); return 1 }
    text = arg(4) == "" ? "" : read_file(arg(4))
    out = arg(2) == "skill" ? render_skill("p", text) : arg(2) == "codex" ? render_codex_policy("p") : render_instruction_block("p", text)
    if (arg(2) == "codex" && out == "") { print "null"; return 0 }
    printf "%s", (arg(2) == "codex" ? json_str(out) : out); return 0
  }
  if (op == "_blocks") {
    t = normalize_eol(read_file(arg(2)))
    nb = find_blocks(t, B)
    if (nb < 0) { err(BLOCK_ERR); return 1 }
    out = "["
    for (i = 1; i <= nb; i++)
      out = out (i > 1 ? "," : "") "{\"id\":" json_str(B[i, "id"]) ",\"version\":" B[i, "version"] ",\"canonical\":" json_str(B[i, "canonical"]) ",\"local\":" json_str(B[i, "local"]) ",\"start\":" u16len(substr(t, 1, B[i, "start"])) ",\"end\":" u16len(substr(t, 1, B[i, "end"])) "}"
    print out "]"; return 0
  }
  if (op == "_canonical") {
    out = canonical_of(read_file(arg(2)), arg(3), arg(4))
    print (CANON_FOUND ? json_str(out) : "null"); return 0
  }
  if (op == "_kind") {
    if (!rule_file_kind(arg(2))) { print "null"; return 0 }
    print "{\"type\":" json_str(KIND_TYPE) ",\"agents\":" json_list(KIND_AGENTS) "}"; return 0
  }
  if (op == "_imports") {
    n = imports_of(read_file(arg(2)), T)
    out = "["
    for (i = 1; i <= n; i++) out = out (i > 1 ? "," : "") json_str(T[i])
    print out "]"; return 0
  }
  if (op == "_resolve-import") { print resolve_import(arg(2), arg(3)); return 0 }
  if (op == "_classify") { print json_str(classify(arg(2) == "true", arg(3) == "true")); return 0 }
  if (op == "_bump") {
    e = load_practice(arg(2), "x"); if (e != "") { err(e); return 1 }
    e = load_practice(arg(3), "y"); if (e != "") { err(e); return 1 }
    ne = version_bump_errors("x", "y", E)
    out = "["
    for (i = 1; i <= ne; i++) out = out (i > 1 ? "," : "") json_str(E[i])
    print out "]"; return 0
  }
  if (op == "_targets") {
    if (!targets_for(arg(2))) { err(TARGET_ERR); return 1 }
    out = "{\"skillDirs\":["
    for (i = 1; i <= NSD; i++) out = out (i > 1 ? "," : "") json_str(SD[i])
    out = out "],\"instructionFiles\":["
    for (i = 1; i <= NIF; i++) out = out (i > 1 ? "," : "") json_str(IF[i])
    print out "]}"; return 0
  }
  if (op == "_plan") {
    load_base(arg(3))
    PROJECT = arg(4); ORIGINS = arg(5)
    if (!parse_plan(read_file(arg(2)), PL)) { err(PLAN_ERR); return 1 }
    if (!plan_changes(PL)) { printf "%s", PLAN_ERRS | "cat 1>&2"; return 1 }
    out = "["
    for (i = 1; i <= NCHG; i++)
      out = out (i > 1 ? "," : "") "{\"path\":" json_str(CHG[i, "path"]) ",\"before\":" (CHG[i, "before_exists"] ? json_str(ORIG[CHG[i, "path"]]) : "null") ",\"after\":" json_str(CHG[i, "after"]) "}"
    print out "]"; return 0
  }
  if (op == "_reminders") {
    load_base(arg(4))
    if (!parse_plan(read_file(arg(3)), PL)) { err(PLAN_ERR); return 1 }
    read_installed_locals(arg(5))
    nr = arg(2) == "choice" ? choice_reminders(PL, R, 0) : activation_reminders(PL, R, 0)
    out = "["
    for (i = 1; i <= nr; i++) out = out (i > 1 ? "," : "") json_str(R[i])
    print out "]"; return 0
  }
  if (op == "_scan") {
    nt = arg(3) == "" ? 0 : parse_terms(read_file(arg(3)), T)
    scan_text(read_file(arg(2)), T, nt)
    out = "["
    for (i = 1; i <= NFD; i++)
      out = out (i > 1 ? "," : "") "{\"rule\":" json_str(FDS[i, "rule"]) ",\"line\":" FDS[i, "line"] ",\"column\":" FDS[i, "column"] ",\"match\":" json_str(FDS[i, "match"]) "}"
    print out "]"; return 0
  }
  if (op == "_terms") {
    nt = parse_terms(read_file(arg(2)), T)
    out = "["
    for (i = 1; i <= nt; i++) out = out (i > 1 ? "," : "") json_str(T[i])
    print out "]"; return 0
  }
  if (op == "_catalog") {
    n = load_catalog_practices(2)
    printf "%s", render_catalog(n); return 0
  }
  err("unknown operation " op)
  return 2
}

function json_list(words,   W, n, i, out) {
  n = split(words, W, " ")
  out = "["
  for (i = 1; i <= n; i++) out = out (i > 1 ? "," : "") json_str(W[i])
  return out "]"
}

# installed-locals file: blocks of "id" line, then local text lines, then a line holding only ".".
function read_installed_locals(path,   L, n, i, id, buf, started) {
  if (path == "") return
  n = read_lines(path, L)
  id = ""
  for (i = 1; i <= n; i++) {
    if (id == "") { id = L[i]; buf = ""; started = 0; continue }
    if (L[i] == ".") { INSTALLED_LOCAL[id] = buf; id = ""; continue }
    if (L[i] == "..") L[i] = "."
    buf = started ? buf "\n" L[i] : L[i]
    started = 1
  }
}

# validate <file>...: each practice against the format.
function op_validate(   i, n, f, name, e, E, ne, j, failures) {
  failures = 0; n = 0
  for (i = 2; i < ARGC; i++) {
    n++
    f = ARGV[i]
    name = f
    sub(/^.*\//, "", name)
    split("", E)
    e = load_practice(f, "v" i)
    if (e != "") { ne = 1; E[1] = e }
    else ne = validate_practice("v" i, name, E)
    for (j = 1; j <= ne; j++) err(name ": " E[j])
    if (ne) failures++
  }
  if (failures) { err(failures " of " n " practices invalid"); return 1 }
  print n " practice" (n == 1 ? "" : "s") " valid"
  return 0
}

# catalog <write|check> <out> <file>...
function op_catalog(   n, content, current, out) {
  out = arg(3)
  n = load_catalog_practices(4)
  if (n < 0) return 1
  content = render_catalog(n)
  if (arg(2) == "check") {
    current = normalize_eol(read_file(out))
    if (current != content) { err(out " is out of date: run bash tools/kb catalog"); return 1 }
    print out " is up to date"
    return 0
  }
  write_file(out, content)
  print out " written (" n " practices)"
  return 0
}

function load_catalog_practices(from,   i, n, e) {
  n = 0
  for (i = from; i < ARGC; i++) {
    n++
    e = load_practice(ARGV[i], "c" n)
    if (e != "") { err("cannot read practices (" e "): run validate first"); return -1 }
  }
  return n
}

# leak <terms-file or ""> <file>...
function op_leak(   T, nt, i, f, count, text, files) {
  nt = arg(2) == "" ? 0 : parse_terms(read_file(arg(2)), T)
  count = 0; files = 0
  for (i = 3; i < ARGC; i++) {
    f = ARGV[i]
    files++
    text = read_file(f)
    if (!READ_OK) { err("cannot read " f); return 2 }
    scan_text(text, T, nt)
    for (k = 1; k <= NFD; k++) { err(f ":" FDS[k, "line"] ":" FDS[k, "column"] " " FDS[k, "rule"] " \"" FDS[k, "match"] "\""); count++ }
  }
  if (count) { err(count " finding" (count == 1 ? "" : "s") ": stop, rewrite, check again"); return 1 }
  print "no leak found in " files " file" (files == 1 ? "" : "s")
  return 0
}

function inventory_text(RF, n,   i, t, B, nb, k, A, na, a, agents, na2, ev, out, F, outside, cursor, L, nl, j, heads) {
  na2 = 0
  out = "Agents (evidence — a suggestion, the targets are chosen explicitly):"
  for (i = 1; i <= n; i++) {
    if (RF[i, "kind"] == "") continue
    na = split(RF[i, "agents"], A, " ")
    for (a = 1; a <= na; a++) {
      if (!(A[a] in ev)) { agents[++na2] = A[a]; ev[A[a]] = "" }
      ev[A[a]] = ev[A[a]] (ev[A[a]] == "" ? "" : ", ") RF[i, "path"]
    }
  }
  sort_list(agents, na2, "bytes")
  for (a = 1; a <= na2; a++) out = out "\n  " agents[a] "  " ev[agents[a]]
  out = out "\nStamped practices:"
  for (i = 1; i <= n; i++) {
    if (RF[i, "kind"] == "") continue
    split("", B)
    nb = find_blocks(normalize_eol(RF[i, "text"]), B)
    for (k = 1; k <= nb; k++) out = out "\n  " B[k, "id"] "@v" B[k, "version"] "  " RF[i, "path"]
  }
  out = out "\nLocal rules (unstamped):"
  for (i = 1; i <= n; i++) {
    if (RF[i, "kind"] == "") continue
    t = normalize_eol(RF[i, "text"])
    split("", B)
    nb = find_blocks(t, B)
    if (RF[i, "kind"] == "skill") {
      if (!nb) { split("", F); frontmatter_of(t, F); out = out "\n  skill " F["name", "value"] "  " RF[i, "path"] " — " F["description", "value"] }
      continue
    }
    outside = ""; cursor = 0
    for (k = 1; k <= nb; k++) { outside = outside substr(t, cursor + 1, B[k, "start"] - cursor); cursor = B[k, "end"] }
    outside = outside substr(t, cursor + 1)
    if (trim(outside) == "") continue
    heads = ""
    nl = split(outside, L, "\n")
    for (j = 1; j <= nl; j++)
      if (match(L[j], /^#+ /) && RLENGTH - 1 <= 6 && length(L[j]) > RLENGTH) heads = heads (heads == "" ? "" : " · ") "# " trim(substr(L[j], RLENGTH + 1))
    out = out "\n  " RF[i, "path"] "  " heads
  }
  return out
}

# stamps <manifest> <project> <practice-list>: "id version" of each installed block whose version is
# not the base's, so tools/kb can look its origin up in the history.
function op_stamps(   RF, n, i, B, nb, k, id, seen) {
  load_base(arg(4))
  n = load_rule_files(arg(2), arg(3), RF)
  for (i = 1; i <= n; i++) {
    split("", B)
    nb = find_blocks(normalize_eol(RF[i, "text"]), B)
    for (k = 1; k <= nb; k++) {
      id = B[k, "id"]
      if (!(("b:" id, "parsed") in PR) || meta("b:" id, "version") + 0 == B[k, "version"]) continue
      if ((id, B[k, "version"]) in seen) continue
      seen[id, B[k, "version"]] = 1
      print id " " B[k, "version"]
    }
  }
  return 0
}

# apply <plan> <project> <practice-list> <origins> <manifest> <out>: writes <out>/changes (lines
# "n<TAB>path<TAB>existed"), <out>/<n>.after and <out>/reminders.
function op_apply(   PL, RF, n, i, B, nb, k, R, nr, out, manifest) {
  load_base(arg(4))
  PROJECT = arg(3); ORIGINS = arg(5); out = arg(7)
  if (!parse_plan(read_file(arg(2)), PL)) { err(PLAN_ERR); return 1 }
  if (!plan_changes(PL)) { printf "%s", PLAN_ERRS | "cat 1>&2"; return 1 }
  n = load_rule_files(arg(6), arg(3), RF)
  for (i = 1; i <= n; i++) {
    split("", B)
    nb = find_blocks(normalize_eol(RF[i, "text"]), B)
    for (k = 1; k <= nb; k++) if (B[k, "local"] != "") INSTALLED_LOCAL[B[k, "id"]] = B[k, "local"]
  }
  nr = choice_reminders(PL, R, 0)
  nr = activation_reminders(PL, R, nr)
  manifest = ""
  for (i = 1; i <= NCHG; i++) {
    write_file(out "/" i ".after", CHG[i, "after"])
    manifest = manifest i "\t" CHG[i, "path"] "\t" CHG[i, "before_exists"] "\n"
  }
  write_file(out "/changes", manifest)
  manifest = ""
  for (i = 1; i <= nr; i++) manifest = manifest R[i] "\n"
  write_file(out "/reminders", manifest)
  return 0
}

function op_status(manifest, project, list, origins, mode,   RF, n, ST, m, i, out) {
  load_base(list)
  ORIGINS = origins
  n = load_rule_files(manifest, project, RF)
  m = status_of(RF, n, ST)
  if (mode == "json") {
    out = "["
    for (i = 1; i <= m; i++)
      out = out (i > 1 ? "," : "") "\n  {\"id\":" json_str(ST[i, "id"]) ",\"path\":" json_str(ST[i, "path"]) ",\"installed\":" ST[i, "installed"] ",\"base\":" json_num_or_null(ST[i, "base"]) ",\"state\":" json_str(ST[i, "state"]) "}"
    print out (m ? "\n" : "") "]"
    return 0
  }
  if (!m) print "no stamped practice in this project"
  for (i = 1; i <= m; i++)
    print pad_end(ST[i, "state"], 15) " " ST[i, "id"] "  v" ST[i, "installed"] " → base " (ST[i, "base"] == "" ? "—" : "v" ST[i, "base"]) "  " ST[i, "path"]
  return 0
}

# diff <manifest> <project> <practice-list> <origins> <id> <out>: for each file holding the block,
# <out>/<n>.origin, <n>.project and <n>.base, listed in <out>/diffs ("n<TAB>path<TAB>version<TAB>base").
function op_diff(   RF, n, i, id, p, t, B, nb, k, found, type, origin, list, m, out) {
  load_base(arg(4))
  ORIGINS = arg(5); id = arg(6); out = arg(7)
  p = "b:" id
  n = load_rule_files(arg(2), arg(3), RF)
  list = ""; m = 0
  for (i = 1; i <= n; i++) {
    t = normalize_eol(RF[i, "text"])
    split("", B)
    nb = find_blocks(t, B)
    found = 0
    for (k = 1; k <= nb; k++) if (B[k, "id"] == id) { found = k; break }
    if (!found) continue
    type = type_of(RF[i, "path"])
    origin = ((p, "parsed") in PR) && meta(p, "version") + 0 == B[found, "version"] ? p : origin_of(id, B[found, "version"])
    m++
    if (origin == "") { list = list m "\t" RF[i, "path"] "\t" B[found, "version"] "\tmissing\n"; continue }
    write_file(out "/" m ".origin", render_as(type, origin, B[found, "local"]))
    write_file(out "/" m ".project", type == "skill" ? t : substr(t, B[found, "start"] + 1, B[found, "end"] - B[found, "start"]))
    if ((p, "parsed") in PR) write_file(out "/" m ".base", render_as(type, p, B[found, "local"]))
    list = list m "\t" RF[i, "path"] "\t" B[found, "version"] "\t" (((p, "parsed") in PR) ? meta(p, "version") : "removed") "\n"
  }
  write_file(out "/diffs", list)
  return 0
}

function op_choices(manifest, project, list, mode,   RF, n, CH, m, i, id, f, out, files, line) {
  load_base(list)
  n = load_rule_files(manifest, project, RF)
  m = project_choices(RF, n, CH)
  if (mode == "json") {
    out = "["
    for (i = 1; i <= m; i++) {
      id = CH[i, "id"]
      files = ""
      for (f = 1; f <= CH[id, "nf"]; f++)
        files = files (f > 1 ? "," : "") "{\"path\":" json_str(CH[id, "path", f]) ",\"version\":" CH[id, "version", f] ",\"local\":" json_str(CH[id, "local", f]) "}"
      out = out (i > 1 ? "," : "") "\n  {\"id\":" json_str(id) ",\"title\":" json_str(meta("b:" id, "title")) ",\"state\":" json_str(CH[i, "state"]) ",\"files\":[" files "],\"options\":" json_str(section_body("b:" id, "Options")) "}"
    }
    print out (m ? "\n" : "") "]"
    return 0
  }
  if (!m) print "no choice practice installed in this project"
  for (i = 1; i <= m; i++) {
    id = CH[i, "id"]
    print pad_end(CH[i, "state"], 13) id
    for (f = 1; f <= CH[id, "nf"]; f++) {
      line = CH[id, "local", f]
      print "  " CH[id, "path", f] ": " (line != "" && line != NO_LOCAL_NOTES ? replace_all(line, "\n", " / ") : "—")
    }
  }
  return 0
}

# check-versions <pairs>: lines "before<TAB>after" (the practice at the ref, and now).
function op_check_versions(   L, n, i, tab, E, ne, j, total) {
  n = read_lines(arg(2), L)
  total = 0
  for (i = 1; i <= n; i++) {
    tab = index(L[i], "\t")
    if (load_practice(substr(L[i], 1, tab - 1), "x" i) != "") continue
    if (load_practice(substr(L[i], tab + 1), "y" i) != "") { err(substr(L[i], tab + 1) ": cannot parse"); total++; continue }
    split("", E)
    ne = version_bump_errors("x" i, "y" i, E)
    for (j = 1; j <= ne; j++) { err(E[j]); total++ }
  }
  if (total) return 1
  print "versions consistent with " arg(3)
  return 0
}

# upstream <local> <official> <same> <versions> <branch> <ref> <ahead> <behind> <merge-base> <json|text>
# local/official: lines "letter<TAB>path"; same: paths; versions: "path<TAB>base<TAB>local<TAB>official".
function op_upstream(   LO, OF, SA, VE, L, n, i, tab, P, np, path, side, l, o, id, vb, vl, vo, merged, out, row, V, mine, theirs, first) {
  n = read_lines(arg(2), L)
  for (i = 1; i <= n; i++) { tab = index(L[i], "\t"); LO[substr(L[i], tab + 1)] = substr(L[i], 1, tab - 1) }
  split("", L); n = read_lines(arg(3), L)
  for (i = 1; i <= n; i++) { tab = index(L[i], "\t"); OF[substr(L[i], tab + 1)] = substr(L[i], 1, tab - 1) }
  split("", L); n = read_lines(arg(4), L)
  for (i = 1; i <= n; i++) SA[L[i]] = 1
  split("", L); n = read_lines(arg(5), L)
  for (i = 1; i <= n; i++) { split(L[i], V, "\t"); VE[V[1]] = 1; VE[V[1], "b"] = V[2]; VE[V[1], "l"] = V[3]; VE[V[1], "o"] = V[4] }
  np = 0
  for (path in LO) P[++np] = path
  for (path in OF) if (!(path in LO)) P[++np] = path
  sort_list(P, np, "bytes")
  if (arg(11) == "json") {
    out = "{\n  \"branch\": " json_str(arg(6)) ",\n  \"ref\": " json_str(arg(7)) ",\n  \"ahead\": " (arg(8) + 0) ",\n  \"behind\": " (arg(9) + 0) ",\n  \"mergeBase\": " json_str(arg(10)) ",\n  \"rows\": ["
  } else {
    out = arg(6) ": " (arg(8) + 0) " ahead, " (arg(9) + 0) " behind " arg(7) " (merge base " substr(arg(10), 1, 7) ")"
  }
  first = 1
  for (i = 1; i <= np; i++) {
    path = P[i]
    l = (path in LO) ? LO[path] : ""
    o = (path in OF) ? OF[path] : ""
    side = l == "" ? "official" : o == "" ? "local" : (path in SA) ? "same" : "both"
    id = ""
    if (path ~ /^practices\/[^\/]+\.md$/ && (path in VE)) { id = substr(path, 11); sub(/\.md$/, "", id) }
    vb = VE[path, "b"]; vl = VE[path, "l"]; vo = VE[path, "o"]
    merged = ""
    if (id != "" && side == "both") { mine = vl == "" ? 0 : vl + 0; theirs = vo == "" ? 0 : vo + 0; merged = (mine > theirs ? mine : theirs) + 1 }
    if (arg(11) == "json") {
      row = "{\"path\":" json_str(path) ",\"side\":" json_str(side) ",\"local\":" (l == "" ? "null" : json_str(l)) ",\"official\":" (o == "" ? "null" : json_str(o))
      if (id != "") {
        row = row ",\"id\":" json_str(id) ",\"versions\":{\"base\":" json_num_or_null(vb) ",\"local\":" json_num_or_null(vl) ",\"official\":" json_num_or_null(vo)
        if (merged != "") row = row ",\"merged\":" merged
        row = row "}"
      }
      out = out (first ? "" : ",") "\n    " row "}"
      first = 0
    } else {
      row = pad_end(side, 9) " " path
      if (id != "") row = row "  " v_or_dash(vb) " → local " v_or_dash(vl) ", official " v_or_dash(vo) (side == "both" ? "; merged v" merged : "")
      out = out "\n" row
    }
  }
  if (arg(11) == "json") out = out (first ? "" : "\n  ") "]\n}"
  print out
  return 0
}

function v_or_dash(v) { return v == "" ? "—" : "v" v }
