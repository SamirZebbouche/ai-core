---
id: method-receive-review
title: Receive review feedback with evidence, not deference
version: 1
delivery: on-demand
origin: personal practice, informed by published skill libraries for coding agents
description: Use when acting on review feedback from a person, a reviewer agent or a tool — check each point against the code, push back with evidence when it is wrong, and change only what the findings name.
---

## Rule
- Treat each review point as a **claim to check**, not an order: read the code it refers to and confirm the
  problem exists before changing anything.
- **No performative agreement**: no reflex thanks, praise or concession. Say what you checked and what you
  will do.
- **Push back with evidence** when a point is wrong or would break something: the line, the test or the
  requirement it contradicts. The human arbitrates.
- A request to add a feature or an abstraction "for later": search for a real caller or a stated
  requirement before building it; without one, propose to drop it.
- **Change only what the findings name**, one finding at a time, with its test when behaviour changes;
  leave the parts already approved alone. An unclear point → ask before guessing.
- **Answer per point**: done (with its evidence), declined (with the reason), or a question.

## Why
An agent that agrees with every comment turns review into a source of regressions and gold-plating, and
hides the cases where the reviewer was wrong. Checking first and answering per point keeps the exchange
about the code. Touching only what was named keeps the next review small.

## When to apply
Any review feedback, from people or from tools. Not for a design decision the human has already taken:
that is an instruction, not a review point.

## References
- Jesse Vincent, "Superpowers" (receiving code review).
- Sébastien Degodez, "SKRAFT" (rework that changes only what the findings name).
