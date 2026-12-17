# Shared helpers for the kb tooling: file reading, strings, UTF-8 and JSON. POSIX awk only (gawk, mawk,
# BSD awk): no gensub, no arrays of arrays, no interval expressions, no gsub on untrusted replacements.
# Texts are byte strings under LC_ALL=C; a UTF-8 aware awk works on characters instead (UTF8MODE).

function kb_init(   i, c) {
  RS = "\001"            # one record per file: getline reads a whole file, trailing newline included
  UTF8MODE = (length("é") == 1)
  for (i = 1; i < 128; i++) { c = sprintf("%c", i); ORD[c] = i }
  if (!UTF8MODE) {
    for (i = 128; i < 192; i++) CONT[sprintf("%c", i)] = 1       # UTF-8 continuation bytes
    for (i = 240; i < 248; i++) LEAD4[sprintf("%c", i)] = 1      # four-byte sequences: two UTF-16 units
  }
  NO_LOCAL_NOTES = "No project-specific notes."
  LOCAL_HEADING = "In this project"
}

# Whole file as one string; READ_OK says whether it could be opened (an empty file is still read).
function read_file(path,   text, chunk, r) {
  text = ""
  r = (getline chunk < path)
  if (r < 0) { READ_OK = 0; return "" }
  READ_OK = 1
  while (r > 0) { text = text chunk; r = (getline chunk < path) }
  close(path)
  return text
}

function write_file(path, text) {
  printf "%s", text > path
  close(path)
}

function err(msg) { print msg | "cat 1>&2" }

function normalize_eol(t) {
  gsub(/\r\n/, "\n", t)
  gsub(/\r/, "\n", t)
  return t
}

function trim(s) { sub(/^[ \t\n\r]+/, "", s); sub(/[ \t\n\r]+$/, "", s); return s }
function trim_end(s) { sub(/[ \t\n\r]+$/, "", s); return s }
function starts_with(s, p) { return substr(s, 1, length(p)) == p }
function ends_with(s, p) { return length(s) >= length(p) && substr(s, length(s) - length(p) + 1) == p }

function pad_end(s, n) { while (length(s) < n) s = s " "; return s }

# Replaces every occurrence of a literal string (gsub would interpret & and \ in the replacement).
function replace_all(s, from, to,   out, i) {
  out = ""
  while ((i = index(s, from)) > 0) { out = out substr(s, 1, i - 1) to; s = substr(s, i + length(from)) }
  return out s
}

# Length in UTF-16 code units, as a JavaScript string would count it (columns, offsets).
function u16len(s,   n, i, c, len) {
  if (UTF8MODE) return length(s)
  n = 0
  len = length(s)
  for (i = 1; i <= len; i++) {
    c = substr(s, i, 1)
    if (!(c in CONT)) n++
    if (c in LEAD4) n++
  }
  return n
}

# Splits a string into characters (a UTF-8 sequence counts as one); returns their number.
function chars(s, A,   n, i, c, len) {
  n = 0
  len = length(s)
  for (i = 1; i <= len; i++) {
    c = substr(s, i, 1)
    if (!UTF8MODE && (c in CONT) && n > 0) A[n] = A[n] c
    else A[++n] = c
  }
  return n
}

function json_str(s,   out, i, n, c) {
  if (s !~ /["\\\001-\037]/) return "\"" s "\""
  out = ""
  n = length(s)
  for (i = 1; i <= n; i++) {
    c = substr(s, i, 1)
    if (c == "\"") out = out "\\\""
    else if (c == "\\") out = out "\\\\"
    else if (c == "\n") out = out "\\n"
    else if (c == "\r") out = out "\\r"
    else if (c == "\t") out = out "\\t"
    else if ((c in ORD) && ORD[c] < 32) out = out sprintf("\\u%04x", ORD[c])
    else out = out c
  }
  return "\"" out "\""
}

function json_num_or_null(v) { return v == "" ? "null" : (v + 0) "" }
function json_str_or_null(v, isset) { return isset ? json_str(v) : "null" }

# Decodes a JSON string literal (a quoted frontmatter value); malformed input is returned unquoted.
function json_unquote(s,   out, i, n, c, h, cp) {
  s = trim(s)
  if (substr(s, 1, 1) != "\"" || substr(s, length(s), 1) != "\"") return s
  s = substr(s, 2, length(s) - 2)
  out = ""
  n = length(s)
  for (i = 1; i <= n; i++) {
    c = substr(s, i, 1)
    if (c != "\\") { out = out c; continue }
    c = substr(s, ++i, 1)
    if (c == "n") out = out "\n"
    else if (c == "t") out = out "\t"
    else if (c == "r") out = out "\r"
    else if (c == "b") out = out "\b"
    else if (c == "f") out = out "\f"
    else if (c == "u") { h = substr(s, i + 1, 4); i += 4; cp = hex(h); out = out utf8(cp) }
    else out = out c
  }
  return out
}

function hex(h,   i, v, d) {
  v = 0
  h = tolower(h)
  for (i = 1; i <= length(h); i++) { d = index("0123456789abcdef", substr(h, i, 1)) - 1; v = v * 16 + d }
  return v
}

function utf8(cp) {
  if (UTF8MODE || cp < 128) return sprintf("%c", cp)
  if (cp < 2048) return sprintf("%c%c", 192 + int(cp / 64), 128 + cp % 64)
  return sprintf("%c%c%c", 224 + int(cp / 4096), 128 + int(cp / 64) % 64, 128 + cp % 64)
}

# Collation close to JavaScript's localeCompare for paths: punctuation before digits before letters,
# letters compared without case first, lowercase first on a tie.
function coll_key(s,   out, i, n, c) {
  out = ""
  n = length(s)
  for (i = 1; i <= n; i++) {
    c = substr(s, i, 1)
    if (c == "_") c = "\037"
    out = out tolower(c)
  }
  return out
}
function locale_cmp(a, b,   ka, kb) {
  ka = coll_key(a); kb = coll_key(b)
  if (ka < kb) return -1
  if (ka > kb) return 1
  if (a == b) return 0
  return a > b ? -1 : 1
}

# Sorts A[1..n] in place (insertion sort: lists here are short). mode "locale" or "bytes".
function sort_list(A, n, mode,   i, j, v) {
  for (i = 2; i <= n; i++) {
    v = A[i]
    j = i - 1
    while (j >= 1 && (mode == "locale" ? locale_cmp(A[j], v) > 0 : A[j] > v)) { A[j + 1] = A[j]; j-- }
    A[j + 1] = v
  }
}

# Reads a list file (one entry per line) into A; returns the count.
function read_lines(path, A,   text, n, i, L, m) {
  text = read_file(path)
  if (text == "") return 0
  sub(/\n$/, "", text)
  m = split(text, L, "\n")
  n = 0
  for (i = 1; i <= m; i++) A[++n] = L[i]
  return n
}
