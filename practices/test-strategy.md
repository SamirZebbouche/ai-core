---
id: test-strategy
title: Test strategy
version: 2
delivery: on-demand
origin: personal practice, distilled from several projects
description: Use when deciding what to test, at which level, with which doubles, and where test files go.
---

## Rule
- **Levels**: unit tests for domain logic and application services (fast, isolated, exhaustive on
  invariants and edge cases); integration tests for adapters and HTTP endpoints; end-to-end tests sparingly,
  for critical user journeys.
- **An acceptance scenario never replaces unit tests**: every class with logic (a rule, a handler, a
  service) has its own unit tests, even when a scenario already goes through it.
- **Doubles only at architecture boundaries** (ports): never mock domain objects, use real instances.
  Prefer hand-written fakes (in-memory implementations) over mocking libraries; verify behaviour, not
  implementation details.
- **A fake passes the same contract suite as the real adapters**: one suite of tests for the port, run
  against every implementation. A fake kinder than the real thing (one that keeps a change never saved,
  for example) hides the bugs the real adapter would show.
- **A persisted format has reference files**: a stored sample per format version, read back by a test. A
  round trip writes and reads with the same code, so it never notices a renamed field.
- **The suite's duration is a budget**: the fast loop runs in seconds. In the tests that are not about
  them, replace slow dependencies (a renderer, an external process) with a fake; when the suite slows down,
  say so.
- **One concept per test**, a single act.
- **Layout mirrors production**: unit tests in a folder tree matching the production code, endpoint tests
  apart, shared helpers apart, test namespaces matching their folder. When production code moves, its tests
  move with it. Never organise tests by chronology (step 1, step 2…). Front-end tests sit next to the
  component they test.
- **Do not test**: private methods (go through the public API), framework or third-party behaviour, trivial
  accessors.

## Why
The right level keeps the suite fast and the failures precise. A scenario checks the assembled flow; when
it fails it does not point at the class at fault, and it leaves each class's edge cases untested. Mocks of
domain objects test the mock setup and break on every refactor; fakes at the ports test real behaviour, as
long as a shared contract keeps them honest. Reference files catch the format drift that round trips cannot
see. A slow suite gets run less often, and the TDD rhythm goes with it. A layout that mirrors production
makes the test for a given piece of code findable without searching, and keeps it moving with that code.

## When to apply
Every project with an automated test suite. Stack-specific conventions (framework, naming) complement it.
