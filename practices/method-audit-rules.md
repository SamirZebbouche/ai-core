---
id: method-audit-rules
title: Audit a project's agent rules
version: 2
kind: command
invocation: manual
delivery: on-demand
origin: personal practice, distilled from maintaining agent instruction files
description: Use only when the human asks to audit the agent rules of a project — prune dead rules, weigh contradictions, find misplaced, duplicated or drifting rules, flag rules a machine could enforce, and report without editing.
---

## Rule
Audit the project's agent rules and report for a human decision: prune what is dead, weigh what
contradicts, flag what is misplaced or drifting. Modify nothing on your own authority.

## Steps
0. **Guard.** If the human did not explicitly ask for an audit, stop.
1. **Inventory** every rule source the project's agents read:
   - instruction files: `CLAUDE.md`, `CLAUDE.local.md`, `.claude/CLAUDE.md`, `AGENTS.md`,
     `AGENTS.override.md`, `GEMINI.md`, `.github/copilot-instructions.md`,
     `.github/instructions/*.instructions.md`, `.cursor/rules/`, and nested ones in subdirectories;
   - skills: `.claude/skills/`, `.agents/skills/`, `.github/skills/`, `.gemini/skills/`, `.cursor/skills/`.
2. **Prune** (pure hygiene): a rule that never triggers, or an exact duplicate → propose its deletion.
3. **Weigh** (never delete): two rules that contradict → keep both; state which one wins and why (the more
   fundamental one, modulated by the context).
4. **Misplaced rules**:
   - project-specific content inside a stamped shared block (`<!-- ai-core:<id>@vN -->`) → move it to the
     block's "In this project" section; never edit inside the markers (that is an amendment);
   - a generic lesson kept as a local rule → candidate for the shared practice base;
   - a stack- or task-specific rule in an always-loaded file → better as an on-demand skill.
5. **Dead references**: a rule that points to a file or section that no longer exists.
6. **Drift**: a rule that copies a volatile document (glossary, decision record, spec) instead of linking it.
7. **Cross-agent divergence**: the same rule in several agents' files with different wording or meaning.
8. **Mechanical or judgement**: a rule a machine could check (a forbidden dependency, a naming pattern, a
   banned call) → propose turning it into a guardrail (a test, a lint rule, a hook) and keeping the prose as
   its explanation; a rule that needs judgement stays a rule, or becomes a lens of the code review.
9. **Rules that will not load or will not be followed**: a skill description that summarises the procedure
   instead of saying when to use it; a step with no completion criterion; a prohibition with no stated
   alternative.
10. **Report** findings grouped by operation, each with its location and a proposed action. The human decides.

## Why
Rule sets rot: dead rules dilute attention, contradictions make agents inconsistent, copies drift from their
source. Pruning and weighing are different operations; deleting one side of a real tension loses its value
where it applies. A rule a machine could check but that lives only in prose gets broken quietly.

## When to apply
On demand, periodically, or when agents start behaving inconsistently. Not as an automatic step of another
command.

## References
- Matt Pocock, "Skills for Real Engineers" (retro: mechanical rules become checks, judgement goes to review).
