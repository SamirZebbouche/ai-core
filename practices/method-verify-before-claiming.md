---
id: method-verify-before-claiming
title: Verify before claiming
version: 2
delivery: always
origin: personal practice, informed by published skill libraries for coding agents
description: Use before stating that anything is done, fixed, passing, working or ready — run the check that proves it, now, read its output, and give the evidence with the claim.
---

## Rule
No claim of success without fresh evidence from this session:
- **Name the proof**: the check that would show the claim false (the test suite, the build, a request to
  the running service, the file on disk).
- **Run it now**, after the last change, and **read the whole output**: exit code, failures, skipped tests,
  warnings.
- **What no exit code shows is looked at**: a generated document, a rendered page or a user interface is
  checked on the artefact itself (open it, read it back, drive it in a real browser); when an independent
  validator exists, its verdict beats your own reading.
- **Then state the claim with its evidence**: the check and its relevant result. A partial check is
  reported as partial.
- "Should work", "probably", "seems to" signal a missing check: run it, or say that it was not verified.
- A success reported by a subagent, a tool or an earlier message is not evidence: check the artefact itself
  (the diff, the test output, the deployed state).

## Why
An unverified claim is among the most expensive agent errors: the human relies on it, moves on, and meets
the failure later and further away. Running the proof costs seconds; a false "done" costs a review round
and trust. A success status says the program ended, not that its output is right: a misplaced block on a
page or a malformed number in a file only shows in the artefact.

## When to apply
Every claim that work is complete or correct, including at the end of each batch. A question or an
explanation makes no claim to verify.

## References
- Jesse Vincent, "Superpowers" (verification before completion).
