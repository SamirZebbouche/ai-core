---
id: test-tdd-cycle
title: Test-driven development cycle
version: 4
delivery: always
origin: personal practice, distilled from day-to-day work with coding agents
description: Use whenever writing or changing production code — every test seen failing, minimum code to green, the whole suite run, bugs reproduced by a failing test first.
---

## Rule
No production code without a test that has been **seen failing**: **RED → GREEN → REFACTOR**.

- **RED**: write the test first, run it, and confirm it fails for the expected reason. A test written after
  the code is only accepted once it has been seen failing by temporarily breaking that code. The break is
  **targeted** (it fails this test, not a dozen) and **builds** (a run where no test executed proves
  nothing); after restoring the code, rebuild in full before trusting green.
- **GREEN**: write the minimum code that makes it pass, then run the whole suite.
- **REFACTOR**: only on green, in small safe steps.
- A bug is always reproduced by a failing test first, then fixed.
- One behaviour at a time; Arrange-Act-Assert; test names describe behaviour, not implementation
  (e.g. `Should_X_When_Y`).
- No step is skipped because a change looks trivial.

## Why
The test suite is the oracle that makes bold changes safe and gives an agent an objective "done". A test
never seen failing may pass for the wrong reason and guard nothing; a break that fails many tests says
nothing about the one under scrutiny. Running the whole suite catches what the new test does not cover.
Behaviour-named tests survive refactors; implementation-named ones break with them.

## When to apply
All production code, in every stack. Changes with no production behaviour (documentation, prose,
formatting) have nothing to test. Throwaway zones a project declares under differential rigour follow that
regime: only what has a machine oracle is tested there.
