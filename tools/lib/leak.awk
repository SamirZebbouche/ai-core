# Deterministic leak check (ADR-0006 §10). A finding means stop, rewrite, check again — never an
# allowlist. POSIX regular expressions have no lookaround nor \b: each pattern finds a candidate with
# match() and checks its edges by hand. Columns count UTF-16 units, like the JavaScript version did.

function leak_init(   octet, hex4, hex8, hex12, i) {
  octet = "(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])"
  RE_IPV4 = "^" octet "\\." octet "\\." octet "\\." octet "$"
  hex4 = "[0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]"
  hex8 = hex4 hex4
  hex12 = hex8 hex4
  RE_GUID = hex8 "-" hex4 "-" hex4 "-" hex4 "-" hex12
  RE_SECRET_PREFIX = "(ghp_|gho_|ghs_|ghu_|github_pat_|glpat-|sk-|sk_live_|pk_live_|xox[abprs]-|AIza|AKIA|ASIA)"
  for (i = 0; i < 8; i++) RE_SECRET_PREFIX = RE_SECRET_PREFIX "[A-Za-z0-9_-]"
  RE_SECRET_PREFIX = RE_SECRET_PREFIX "[A-Za-z0-9_-]*"
  TLDS = "|com|org|net|io|fr|eu|dev|app|cloud|ai|co|local|internal|corp|lan|"
  RULES = "email ipv4 url hostname guid secret-prefix secret-assignment private-key long-token absolute-path"
  # Upper and lower case of the accented letters a term may hold (French and other Latin scripts).
  fold_pairs("ÀàÁáÂâÃãÄäÅåÆæÇçÈèÉéÊêËëÌìÍíÎîÏïÐðÑñÒòÓóÔôÕõÖöØøÙùÚúÛûÜüÝýÞþŒœŠšŽžŸÿ")
  # Non-ASCII characters that are not letters: they end a word like a space does.
  split("  « » — – ‘ ’ “ ” … · § ° → ← × € • ✓ ⚠ ➕ ➖", NL, " ")
  for (i in NL) if (NL[i] != "") NOT_LETTER[NL[i]] = 1
  NOT_LETTER[" "] = 1
}

function fold_pairs(s,   C, n, i) {
  n = chars(s, C)
  for (i = 1; i < n; i += 2) { LOWER_OF[C[i]] = C[i + 1]; UPPER_SET[C[i]] = 1; LOWER_SET[C[i + 1]] = 1; LOWER_OF[C[i + 1]] = C[i + 1] }
}

function is_word_byte(c) { return c ~ /^[A-Za-z0-9_]$/ }
function is_ascii(c) { return c ~ /^[\001-\177]$/ }
function is_letter_or_number(c) { return c != "" && (c ~ /^[A-Za-z0-9]$/ || (!is_ascii(c) && !(c in NOT_LETTER))) }
function is_upper(c) { return c ~ /^[A-Z]$/ || (c in UPPER_SET) }
function is_lower(c) { return c ~ /^[a-z]$/ || (c in LOWER_SET) }
function fold(c) { return is_ascii(c) ? tolower(c) : ((c in LOWER_OF) ? LOWER_OF[c] : c) }
# A JavaScript \b between two characters ("" outside the line).
function word_edge(prev, cur) { return is_word_byte(prev) != is_word_byte(cur) }

function parse_terms(text, T,   L, n, i, line, m) {
  m = 0
  n = split(normalize_eol(text), L, "\n")
  for (i = 1; i <= n; i++) {
    line = trim(L[i])
    if (line != "" && substr(line, 1, 1) != "#") T[++m] = line
  }
  return m
}

function add_finding(rule, start, len,   line) {
  line = SCAN_LINE
  NF_ += 1
  FD[NF_, "rule"] = rule
  FD[NF_, "col"] = u16len(substr(line, 1, start - 1)) + 1
  FD[NF_, "match"] = substr(line, start, len)
}

# Scans text: findings land in FD[1..NFD,"rule"|"line"|"column"|"match"], sorted by line then column.
function scan_text(text, T, nt,   L, nl, k, i, j, v, base) {
  NFD = 0
  sub(/\r$/, "", text)
  nl = split(text, L, "\n")
  for (k = 1; k <= nl; k++) {
    SCAN_LINE = L[k]
    sub(/\r$/, "", SCAN_LINE)
    NF_ = 0
    scan_email(); scan_ipv4(); scan_url(); scan_hostname(); scan_guid(); scan_secret_prefix()
    scan_secret_assignment(); scan_private_key(); scan_long_token(); scan_absolute_path()
    for (i = 1; i <= nt; i++) scan_term(T[i])
    for (i = 2; i <= NF_; i++)            # stable insertion sort by column
      for (j = i; j > 1 && FD[j - 1, "col"] > FD[j, "col"]; j--) swap_finding(j, j - 1)
    for (i = 1; i <= NF_; i++) {
      NFD++
      FDS[NFD, "rule"] = FD[i, "rule"]; FDS[NFD, "line"] = k
      FDS[NFD, "column"] = FD[i, "col"]; FDS[NFD, "match"] = FD[i, "match"]
    }
  }
}

function swap_finding(a, b,   r, c, m) {
  r = FD[a, "rule"]; c = FD[a, "col"]; m = FD[a, "match"]
  FD[a, "rule"] = FD[b, "rule"]; FD[a, "col"] = FD[b, "col"]; FD[a, "match"] = FD[b, "match"]
  FD[b, "rule"] = r; FD[b, "col"] = c; FD[b, "match"] = m
}

function ch(i) { return i >= 1 && i <= length(SCAN_LINE) ? substr(SCAN_LINE, i, 1) : "" }

# Every non-overlapping match of re, left to right, with no edge condition.
function scan_plain(rule, re,   pos, s) {
  pos = 1
  while (pos <= length(SCAN_LINE) && match(substr(SCAN_LINE, pos), re)) {
    s = pos + RSTART - 1
    add_finding(rule, s, RLENGTH)
    pos = s + (RLENGTH > 0 ? RLENGTH : 1)
  }
}

function scan_email() { scan_plain("email", "[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+") }
function scan_private_key() { scan_plain("private-key", "-----BEGIN [A-Z ]*PRIVATE KEY-----") }

# A match must be a whole seq of digits and dots (nothing of [0-9.] on either side).
function scan_ipv4(   pos, s, seq) {
  pos = 1
  while (pos <= length(SCAN_LINE) && match(substr(SCAN_LINE, pos), /[0-9.]+/)) {
    s = pos + RSTART - 1
    seq = substr(SCAN_LINE, s, RLENGTH)
    if (seq ~ RE_IPV4) add_finding("ipv4", s, RLENGTH)
    pos = s + RLENGTH
  }
}

# Matches of re starting on a word edge (\b before the first character); retries one character on.
function scan_word_start(rule, re,   pos, s) {
  pos = 1
  while (pos <= length(SCAN_LINE) && match(substr(SCAN_LINE, pos), re)) {
    s = pos + RSTART - 1
    if (word_edge(ch(s - 1), ch(s))) { add_finding(rule, s, RLENGTH); pos = s + RLENGTH }
    else pos = s + 1
  }
}

function scan_url() { scan_word_start("url", "(https?|ftp|ssh|git)://[^ \t]+|www\\.[^ \t]+|git@[A-Za-z0-9_.-]+:[^ \t]+") }
function scan_secret_prefix() { scan_word_start("secret-prefix", RE_SECRET_PREFIX) }

function scan_guid(   pos, s) {
  pos = 1
  while (pos <= length(SCAN_LINE) && match(substr(SCAN_LINE, pos), RE_GUID)) {
    s = pos + RSTART - 1
    if (word_edge(ch(s - 1), ch(s)) && word_edge(ch(s + RLENGTH - 1), ch(s + RLENGTH))) { add_finding("guid", s, RLENGTH); pos = s + RLENGTH }
    else pos = s + 1
  }
}

# Lowercase host names ending in a known top-level domain, with a word edge on both sides.
function scan_hostname(   len, s, e, seq, cand, last, tld, found) {
  len = length(SCAN_LINE)
  s = 1
  while (s <= len) {
    if (ch(s) !~ /[a-z0-9-]/ || !word_edge(ch(s - 1), ch(s))) { s++; continue }
    e = s
    while (e <= len && ch(e) ~ /[a-z0-9.-]/) e++
    seq = substr(SCAN_LINE, s, e - s)
    found = 0
    for (last = length(seq); last >= 1; last--) {
      cand = substr(seq, 1, last)
      if (cand !~ /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]+$/) continue
      tld = cand
      sub(/^.*\./, "", tld)
      if (!index(TLDS, "|" tld "|")) continue
      if (!word_edge(ch(s + last - 1), ch(s + last))) continue
      add_finding("hostname", s, last)
      s += last
      found = 1
      break
    }
    if (!found) s++
  }
}

# A secret-looking key followed by ":" or "=" and a value. Keys are matched case-insensitively.
function scan_secret_assignment(   lower, pos, k, kl, rest, r, s, vlen) {
  lower = tolower(SCAN_LINE)
  pos = 1
  while (pos <= length(lower) && match(substr(lower, pos), /api[_-]?key|secret|token|passw(or)?d|pwd/)) {
    k = pos + RSTART - 1
    kl = RLENGTH
    rest = substr(SCAN_LINE, k + kl)
    if (!is_word_byte(ch(k + kl)) && match(rest, /^[ \t]*[:=][ \t]*[^ \t]+/)) {
      vlen = RLENGTH
      r = k
      while (r > 1 && ch(r - 1) ~ /[A-Za-z0-9_-]/) r--
      for (s = r; s <= k; s++) if (word_edge(ch(s - 1), ch(s))) break
      add_finding("secret-assignment", s, k + kl + vlen - s)
      pos = k + kl + vlen
    } else pos = k + 1
  }
}

# Opaque strings: an alphanumeric seq of 24+ characters mixing letters and digits, between word edges.
function scan_long_token(   pos, s, seq) {
  pos = 1
  while (pos <= length(SCAN_LINE) && match(substr(SCAN_LINE, pos), /[A-Za-z0-9]+/)) {
    s = pos + RSTART - 1
    seq = substr(SCAN_LINE, s, RLENGTH)
    if (RLENGTH >= 24 && seq ~ /[0-9]/ && seq ~ /[A-Za-z]/ && !is_word_byte(ch(s - 1)) && !is_word_byte(ch(s + RLENGTH)))
      add_finding("long-token", s, RLENGTH)
    pos = s + RLENGTH
  }
}

# The first absolute-path candidate at or after pos: sets AP_START and AP_LEN (0 when none).
function find_absolute_path(pos,   best, blen, p, s, alt, re, prevok) {
  best = 0
  for (alt = 1; alt <= 4; alt++) {
    re = alt == 1 ? "[A-Za-z]:[\\\\/][^ \t`'\"]*" : alt == 2 ? "(/home/|/Users/|/root/)[^ \t]*" : alt == 3 ? "~/[^ \t]*" : "\\\\\\\\[A-Za-z0-9][A-Za-z0-9_.$-]*\\\\[^ \t]*"
    p = pos
    while (p <= length(SCAN_LINE) && match(substr(SCAN_LINE, p), re)) {
      s = p + RSTART - 1
      prevok = (alt == 2 || alt == 4) || ch(s - 1) !~ /[A-Za-z0-9_\/]/
      if (prevok) {
        if (!best || s < best) { best = s; blen = RLENGTH }
        break
      }
      p = s + 1
    }
  }
  AP_START = best
  AP_LEN = best ? blen : 0
}

function scan_absolute_path(   pos) {
  pos = 1
  while (pos <= length(SCAN_LINE)) {
    find_absolute_path(pos)
    if (!AP_START) break
    add_finding("absolute-path", AP_START, AP_LEN)
    pos = AP_START + (AP_LEN > 0 ? AP_LEN : 1)
  }
}

# A term matches whole words only ("art" never fires inside "start"); a camelCase hump is a word edge
# too ("ArtClient"), and separators may sit between its letters ("demo-shop", "DemoShop", "A-R-T").
function scan_term(term,   TC, nt, letters, nl, i, C, n, s, p, k, ok, prev, cur, nxt, nxt2, len, start, off) {
  nt = chars(term, TC)
  nl = 0
  for (i = 1; i <= nt; i++) if (TC[i] !~ /^[-_. ]$/) letters[++nl] = fold(TC[i])
  if (!nl) return
  n = chars(SCAN_LINE, C)
  s = 1
  while (s <= n) {
    prev = s > 1 ? C[s - 1] : ""
    cur = C[s]
    if (!(!is_letter_or_number(prev) || (is_lower(prev) && is_upper(cur)))) { s++; continue }
    p = s
    ok = 1
    for (k = 1; k <= nl; k++) {
      if (k > 1 && p <= n && C[p] ~ /^[-_. ]$/) p++
      if (p > n || fold(C[p]) != letters[k]) { ok = 0; break }
      p++
    }
    if (ok) {
      nxt = p <= n ? C[p] : ""
      nxt2 = p + 1 <= n ? C[p + 1] : ""
      ok = !is_letter_or_number(nxt) || (is_lower(C[p - 1]) && is_upper(nxt)) || (is_upper(nxt) && is_lower(nxt2))
    }
    if (!ok) { s++; continue }
    off = 0
    for (i = 1; i < s; i++) off += length(C[i])
    len = 0
    for (i = s; i < p; i++) len += length(C[i])
    add_finding("term", off + 1, len)
    s = p
  }
}
