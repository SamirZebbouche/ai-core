---
id: test-tdd-cycle
title: Test-driven development cycle
version: 1
delivery: always
origin: personal practice, distilled from day-to-day work with coding agents
description: Use whenever writing or changing production code — red, green, refactor, with bugs reproduced by a failing test first.
---

## Rule
No production code without a failing test first: **RED → GREEN → REFACTOR**, refactoring only on green.

- Small increments, one behaviour at a time.
- A bug is first reproduced by a failing test, then fixed.
- Test names describe behaviour, not implementation (e.g. `Should_X_When_Y`).

## Why
The test suite is the oracle that makes bold changes safe: it lets you refactor without trembling and
gives an agent an objective "done". A test written first proves it can fail, so it actually guards the
behaviour. Behaviour-named tests survive refactors; implementation-named ones break with them.

## When to apply
All production code, in every stack. Changes with no production behaviour (documentation, prose,
formatting) have nothing to test.
