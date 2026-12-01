---
id: docs-product-state
title: Product state, proven or not yet proven
version: 1
delivery: on-demand
origin: personal practice, product built in lots by agents and measured on the real system after each milestone
description: Use when a change builds a product function, changes a path that was measured, or records a measurement — keep one document that lists only what exists, one line per function, each either proven by a cited measurement or not yet proven with its planned proof.
---

## Rule
Keep one **product state** document. It describes only what exists; what remains to build stays in the
roadmap, never here.

- A function enters the document **in the change that builds it**.
- Each line holds one built function and exactly **one of two states**:
  - **Proven**: a measurement or a trial saw it work on the real system. The line cites where the
    measurement is recorded, what it measured, and its limits (one run, one machine, synthetic data).
  - **Not yet proven**: built and guarded by its tests, not measured yet. The line names the planned proof,
    and that proof has a place in the roadmap.
- **A test under doubles never makes a line proven**: it guards the behaviour, not the system.
- A function proven only in part is **split into two lines**, each with its own state; there is no third
  state.
- A change to a measured path **sends its line back to not yet proven**, with the proof to run again.
- The document states facts about the product, not promises: no commitment, no hypothesis, no gap with a
  contract. A behaviour worth knowing that is not a function of its own goes to a "known limits" section.
- A reference to another document names its section, never a line number.

## Why
Readers of a status page want to know what has been seen working and what only tests vouch for. Mixing the
two, or writing "done" because the tests are green, is the unverified claim of success that verifying before
claiming forbids, published for everyone. Two states keep the page honest; tying the proven state to a cited
measurement makes each line checkable; sending a line back when its path changes stops an old measurement
from vouching for new code.

## When to apply
Products whose real behaviour depends on more than the code under test (models, hardware, networks, real
users) and that are measured over time. Update it in the change that builds a function, alters a measured
path, or records a measurement. Not needed when the test suite runs against the real system end to end.
