---
id: arch-weighted-principles
title: Weigh conflicting principles
version: 1
delivery: on-demand
origin: personal practice, distilled from architecture work across several projects
description: Use when design principles conflict (YAGNI vs SOLID, KISS vs design patterns, consistency vs boy-scout) or when a rule set needs cleaning — prune dead rules, weigh contradictory ones.
---

## Rule
Two distinct operations:
- **Prune** a dead or redundant rule (never triggers, exact duplicate): pure hygiene.
- **Weigh** two rules that contradict each other: keep both; in a conflict, the heavier (more fundamental)
  one wins that round.

Base weights, from heaviest to lightest:

```
make it work → YAGNI → least surprise → KISS → consistency → DRY →
clean code → SOLID → design patterns → agile → boy-scout → make it fast
```

Never undermine a lower (heavier) layer for the sake of a higher one. Context re-orders locally: in a
context where history is the value, event sourcing rises above KISS; elsewhere it stays at the bottom.
No numeric weights: the order is qualitative.

Reject any proposal that lets a light principle override a heavy one in its context.

## Why
Principles contradict each other permanently; a contradiction is a tension to weigh, not a bug to delete.
Deleting one side loses its value where it does apply. Numeric weights would be false precision.
"Value objects or event sourcing everywhere" is design patterns (light) crushing YAGNI and KISS (heavy).

## When to apply
Design arbitration, reviews, and periodic audits of a rule set. The exact order of the rungs is debatable;
the value is the meta-rule.

## References
- Bartosz Krajka, "Principle of Software Development Principles".
