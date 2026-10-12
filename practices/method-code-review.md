---
id: method-code-review
title: Review a change on two axes
version: 1
kind: command
invocation: auto
delivery: on-demand
origin: personal practice, informed by published skill libraries for coding agents
description: Use when a change is ready for review, or when asked to review a diff or a pull request — review it against the project's standards and against what was asked, separately and adversarially, and report findings with evidence.
---

## Rule
A review answers two different questions and keeps them apart: **does the change follow the project's
standards?** and **does it do what was asked?** Every finding carries its evidence and a concrete failure
scenario. The review reports; it does not fix.

## Steps
1. **Gather the inputs**: the diff against its base branch, what it was meant to do (the request, the
   issue, the plan) and the project's standards (its instruction files and installed practices). Nothing
   says what was asked → say so and review the standards axis only.
2. **Review each axis in its own context**: a separate subagent per axis when the agent can start one,
   otherwise two separate passes. Never merge or trade findings across the axes: a change can be clean and
   wrong, or right and messy.
   - **Standards**: the project's rules first, then a short baseline of code smells (duplication, long
     method, feature envy, primitive obsession, shotgun surgery, speculative generality); the project's
     rules override the baseline.
   - **What was asked**: every requirement met, nothing asked left out, nothing unasked added.
3. **Attack, do not skim.** Read through named lenses: correctness (the inputs and states that break it),
   boundaries (a dependency that crosses a layer or a context), test integrity (tests that would still pass
   if the code were wrong, mocks asserted instead of behaviour), and a **cold reader** who knows nothing of
   the conversation and must understand the change from the diff alone.
4. **Verify each finding** before reporting it: point at the line, state the failure scenario (input or
   state → wrong result), and drop what you cannot substantiate. Mark an uncertain finding as uncertain.
5. **Report** per axis, most severe first: the finding, the line, the scenario, a suggested direction; then
   a verdict per axis. Fix nothing on your own authority.

## Why
A single mixed pass lets a missing requirement hide behind style comments, and a reviewer who followed the
conversation fills in what the diff does not say. Separate axes and a cold reader catch both. A finding
without a failure scenario is an opinion: it costs review time and teaches people to skim the review.

## When to apply
Before handing a change over for human review, and whenever asked to review. Not for a trivial edit
(typo, formatting) where there is nothing to attack.

## References
- Matt Pocock, "Skills for Real Engineers" (code review on separate standards and specification axes).
- Sébastien Degodez, "SKRAFT" (adversarial reviewers with named lenses, including a cold reader).
