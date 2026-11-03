---
id: docs-decision-record-hygiene
title: Decision record hygiene
version: 4
delivery: on-demand
origin: personal practice, distilled from maintaining decision logs across projects
description: Use when writing, amending or relying on architecture decision records — immutable numbers, amendments on top, forbidden shortcuts and reopening triggers written down, a clear precedence between sources.
---

## Rule
- A decision record is a **structural choice with weighed alternatives and lasting consequences**; anything
  else (feature notes, fix write-ups) goes to design notes.
- **Numbers are immutable identifiers**: never renumbered, never reused, even when a record is withdrawn.
- **Amend on top**: an amendment is dated and placed at the head or right beside the text it amends; the
  original text stays, so the history of the reasoning survives.
- Each record states its **forbidden shortcuts** (what the decision rules out) and its **reopening
  triggers** (what would justify revisiting it).
- Define a **precedence** between sources: code and executable guardrails first, then the always-loaded
  instructions, then amendments, then record bodies, then other documents. When a **descriptive** document
  disagrees with the code, the stale document is fixed, not the code.
- A **normative reference** the project declares frozen (a specification, a design reference) is the
  exception: code that diverges from it is a bug or an open question, never a reason to rewrite the
  reference, which changes only through an explicit decision.
- A decision the human **delegated** (taken by the agent, with its refuters, while the human was away) is
  recorded as **accepted by delegation, to be reread** by the human, and stays listed as such in the index
  until the human has reread it and confirmed, amended or reopened it.

## Why
A decision log is trusted only if its identifiers and history are stable: a reused number or a silently
rewritten record breaks every reference to it. Writing the forbidden shortcuts down stops them from coming
back as "new ideas"; writing the reopening triggers prevents both endless relitigation and decisions that
outlive their reasons. A delegated decision marked as such lets work go on without passing an agent's
choice off as the owner's.

## When to apply
Any project that keeps decision records, especially when agents read them as context.
