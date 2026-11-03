---
id: method-conventional-comments
title: Review remarks as conventional comments
version: 1
delivery: on-demand
origin: personal practice, adopted for pull request reviews written with coding agents
description: Use when writing a review remark for someone (on a pull request, a diff, a design, a document, or in reply to a review) — say its kind and its weight up front with a label and decorations, then its subject and its why.
---

## Rule
Write every review remark in the shape:

```
<label> [(decorations)]: <subject>

[discussion]
```

- **The label says the kind**, lowercase and in English whatever the language of the rest, so remarks stay
  sortable:
  - `praise`: something done well, specific and sincere; never filler, and absent when nothing deserves it;
  - `nitpick`: a trivial preference, never blocking;
  - `suggestion`: an improvement, with what to change and why it is better;
  - `issue`: a problem, with the concrete scenario that shows it; pair it with a `suggestion` when a fix is
    known;
  - `todo`: a small necessary change that is not a defect (a missing entry, a forgotten update);
  - `question`: a doubt; anything not verified is asked, not asserted;
  - `thought`: an idea the change brings to mind, not a request;
  - `chore`: a process step before acceptance (run a check, update a record);
  - `note`: something to know, with nothing to do;
  - optionally `typo`, `polish` (quality without a defect), `quibble` (a wording nitpick).
- **Decorations say the weight**, in parentheses after the label: `blocking`, `non-blocking`, `if-minor`
  (only if the fix is small), and a domain when it helps sorting (`security`, `test`, `docs`, `ux`,
  `perf`). An `issue` or a `todo` always says whether it blocks. `blocking` is kept for what the project's
  rules or a proven defect make blocking; a preference never blocks.
- **The subject** is one self-standing line, with its place (`path/file:42`).
- **The discussion** gives the why (the failure scenario, the rule or fact it rests on, its source) and what
  would resolve it. A remark without a why is not a review remark.

## Why
A bare remark leaves the author guessing whether it is a must, a taste or a doubt. Saying it up front tells
the author what blocks and what does not, and keeps the reviewer from passing a preference off as a defect.
Asking a question instead of asserting an unverified issue keeps the review honest; a specific praise says
what to keep.

## When to apply
Every review remark written for someone: a pull request review, a review of a diff, a design or a document,
an answer to a review. Not for reports whose format another practice sets (refuter agents, for example).

## References
- Paul Slaughter, "Conventional Comments".
