---
id: docs-decision-record-hygiene
title: Decision record hygiene
version: 6
delivery: on-demand
origin: personal practice, distilled from maintaining decision logs across projects
description: Use when writing, amending or relying on architecture decision records, or deciding whether a choice deserves one — immutable numbers, forbidden shortcuts and reopening triggers written down, a clear precedence between sources, and the project's chosen style for how a record changes (amended on top, or decisions only with the detail in specifications).
---

## Rule
- **What deserves a record**: a decision about the product's architecture that answers yes to three
  questions. Does it change what is delivered (its code, data, contracts, or installation where it runs)? Is
  it hard to undo (going back means migrating data, breaking a contract, rewriting a context or reinstalling)?
  Was a real option set aside, for a reason worth keeping? Tooling, CI, the development environment and
  procedures get no record: they go to a tracked work item, a design note or specification, or the agent's
  instructions. In doubt, write the note; a one-way door found in it later gets its record then. A record
  that fails the test stays in force until its own cleanup item; whoever relies on it does not rewrite it in
  passing.
- **Numbers are immutable identifiers**: never renumbered, never reused, even when a record is withdrawn.
- **A record changes in the style the project chose** (see Options).
- Each record states its **forbidden shortcuts** (what the decision rules out) and its **reopening
  triggers** (what would justify revisiting it).
- Define a **precedence** between sources: code and executable guardrails first, then the always-loaded
  instructions, then amendments, then record bodies, then other documents. When a **descriptive** document
  disagrees with the code, the stale document is fixed, not the code.
- A **normative reference** the project declares frozen (a specification, a design reference) is the
  exception: code that diverges from it is a bug or an open question, never a reason to rewrite the
  reference, which changes only through an explicit decision.
- **Ratification is marked.** A decision the human **delegated** (taken by the agent, with its refuters,
  while the human was away) is recorded as **accepted by delegation, to be reread**; a note neither ratified
  nor delegated is marked **to ratify**. Each marker stays, in the record and its index, until the human has
  read the note and confirmed, amended or reopened it; a note without a marker is ratified.
- A **security bound** is protected wherever it is written: outside a record (a specification, an
  instruction file) it is relaxed only by the human's ratification, dated beside it.

## Options
- **`amend-on-top`** (default): an amendment is dated and placed at the head of the record or right beside
  the text it amends; the original text stays, so the history of the reasoning survives in the record.
- **`decisions-and-specs`**: a record holds only the decision: what is decided, the options set aside and
  why, the one-way door, the **security bounds**, the forbidden shortcuts, the reopening triggers, and a link
  to its specification.
  - Behaviour, settings (sizes, timeouts, thresholds that are not security bounds), formats, user-facing
    texts and definitions of done go to a **specification**, which is completed as the work goes, never
    amended.
  - A **setting** is the agent's to choose, record in the specification and report; it is never a question
    to the human, even when an older record happens to state it.
  - A **security bound** is a decision: its value stays in the record, and it is relaxed only by an
    amendment the human ratifies. A specification may tighten it, never relax it. When moving existing text
    out of a record, compare the values with units before and after: one that bounds or refuses stays. A
    bound leaves a record only through a ratified amendment that names its new place, where it arrives
    intact, and only once an executable guard that checks its arrival has been built and seen failing.
  - Emptying a record **cuts** text; it never rephrases what stays.
  - When a later decision makes a sentence of a record false, cut the sentence to its shortest true form
    instead of adding a note; version control keeps the history.
  - An **architecture test** holds the line: it fails when a record grows past its size ceiling, when a new
    record carries a definition of done or links to no existing specification, and when a reference names a
    section its specification does not have. A ceiling goes down as records are emptied, and goes up only in
    the change of a ratified amendment.

Choose `amend-on-top` when records are few and their reasoning is read as history. Choose
`decisions-and-specs` when agents load the records as context every session, or when detail keeps reopening
decisions and asking the human to ratify settings. Ask the human; never infer the style from the records.

## Why
A decision log is trusted only if its identifiers and history are stable: a reused number or a silently
rewritten record breaks every reference to it. Writing the forbidden shortcuts down stops them from coming
back as "new ideas"; writing the reopening triggers prevents both endless relitigation and decisions that
outlive their reasons. A record kept for tooling or procedures dilutes the log and puts housekeeping on the
same footing as product decisions. Detail kept inside a record makes it change at every lot and turns
settings into questions for the human; moving it to a specification keeps the decision short, stable and
cheap to load, while the bounds that protect people stay where only a ratified amendment can move them. A
delegated decision marked as such lets work go on without passing an agent's choice off as the owner's; a
lost marker silently turns it into one. A bound moved by hand without a guard is the one that arrives
relaxed.

## When to apply
Any project that keeps decision records, especially when agents read them as context.
