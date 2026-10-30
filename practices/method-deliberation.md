---
id: method-deliberation
title: Deliberate before proposing
version: 3
delivery: always
origin: personal practice, distilled from day-to-day work with coding agents
description: Use before proposing any feature, fix or refactor — classify the decision's reversibility, run a proposer/refuter loop sized to it, then present the surviving approach and the killed branches.
---

## Rule
Never go straight from "go" to code. Classify the decision, then deliberate in proportion:

- **Classify the door.** Two-way door (rename, small internal fix, anything cheap to undo): just do it.
  One-way door (bounded-context boundary, persistence choice, public contract, data migration):
  deliberate in depth.
- **Proposer.** Draft a few concrete approaches.
- **Refuter.** Attack each approach against the project's rules. Does it apply a pattern uniformly where
  it belonged locally? Does it break or ignore a bounded context? Does it create an unnecessary one-way
  door? Is it the simplest thing that works? Does it violate TDD, SOLID, hexagonal boundaries or the
  domain language? Drop a branch on a proven violation; keep digging into the promising ones. When the
  project has refuter agents, the refuter step is theirs: brief them with the options and the rules, never
  with your rationale.
- **Present**, instead of "here is the code": the recommended approach, and each killed branch with the
  rule it broke.
- **Name structural decisions before building them**: interface placement, a new project or module, a new
  namespace, a new architectural concept or context name, a new layer, a dependency direction. Propose each
  one explicitly; it is ratified before implementation and never buried inside a larger batch.
- **The human decides** design questions. Implementation then runs under a real oracle (tests, build,
  types, lint).

## Why
An agent that jumps to code commits to its first idea and hides its reasoning. Design has no objective
oracle: the refuter judges judgement, not truth. It never certifies an architecture; it shows that the
proposal survived a rigorous critique. The tree of killed branches is the collaboration artifact: it lets
the human steer at design level with full visibility. A structural choice slipped into a large change is
the silent drift between the owner's intent and the code that this loop exists to prevent. Sizing the
effort to the door avoids the opposite failure: deliberating a typo is waste.

## When to apply
Every feature, fix or refactor request. Depth scales with risk × irreversibility. Implementation tasks
have an oracle, so the loop is short and the tests decide. Design decisions have none, so the human gate
is mandatory. For trivial, reversible edits, stop after the classification step.

## Examples
> "I considered three approaches. I killed A (it crosses the `billing` boundary) and B (CQRS on a CRUD
> domain). I recommend C, because…"

| Mode | Tasks | Who leads |
|---|---|---|
| Discovery | understand, diagnose, explore, decide/design | human (the agent assists) |
| Production | specify (test), implement, refactor, verify | agent, guarded by the oracle |
| Boundary | review, audit, document, integrate/ship | gate (automated + human) |
