---
id: docs-living-documentation
title: Living documentation
version: 1
delivery: on-demand
origin: personal practice, distilled from several projects
description: Use when deciding whether and where to document something — the code and tests are the documentation, nothing that needs manual syncing, decision records for structural choices, a guided tour that points to the code.
---

## Rule
- **Code and tests are the documentation**: expressive names, rich types and readable tests describe the
  behaviour; tests read as specifications.
- **No documentation that needs manual effort to stay in sync with the code.** Prefer generated or
  code-embedded documentation.
- **Structural decisions** go to decision records (context, decision, alternatives, consequences); feature
  notes and fix write-ups that are not structural decisions go elsewhere (design notes), not into the
  decision log.
- **A guided tour, not a copy**: the README and the architecture overview point readers to the code.
- **Types, attributes and names over comments** to convey intent.

## Why
Prose that restates the code drifts the moment the code changes, and stale documentation is worse than
none: it is trusted and wrong. Documentation that lives in the code changes with it, by construction.

## When to apply
Every project. Public APIs and onboarding guides still deserve prose, kept short and pointing to the code.
