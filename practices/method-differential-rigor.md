---
id: method-differential-rigor
title: Differential rigour, throwaway versus promoted code
version: 1
delivery: on-demand
origin: personal practice, distilled from prototyping a product whose value only humans could judge
description: Use when a project mixes exploration and lasting code — keep throwaway code free of ceremony, put promoted code under full rigour, and promote by rewriting under tests.
---

## Rule
Separate two natures of code, physically (distinct folders or modules) and in the rules:
- **Throwaway** (prototype): answers one question, then is deleted. No architecture, no tests, no style
  review, except for what has a **machine oracle** (an invariant a computer can check, such as "this always
  terminates" or "this lock is always released"): extract it into plain code and cover it, typically once
  the same thing has broken twice. Nothing lasting may depend on it.
- **Promoted**: everything applies (TDD, invariants, layering, reviews).
- **Promotion is a rewrite under tests**, using the prototype as an executable specification; never a file
  move. Promote only what has actually been validated by its human oracle (played, used, demoed).
- Code shared by two prototypes is promoted or duplicated, never shared from the throwaway zone.
- Before writing code, ask which zone you are in; in doubt, throwaway.

## Why
Rigour applied where the oracle is human (feel, fun, usability) buys nothing: tests cannot judge it and the
code will be thrown away. Absence of rigour where the code lasts creates debt that grows with every
feature. Keeping the two apart lets exploration stay fast without leaking into the product.

## When to apply
Projects in an exploratory phase where the key questions are answered by people (game design, UX, product
fit). A project with fully specified behaviour has no throwaway zone.
