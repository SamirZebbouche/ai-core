---
id: test-mutation-testing
title: Mutation testing as a proof
version: 2
delivery: on-demand
origin: personal practice, distilled from a .NET project where the first mutation run found real test gaps, then grew too slow for the inner loop
description: Use when a test suite is part of a project's proofs — keep mutation testing out of the fast feedback loop, run it per deliverable or in CI with a blocking threshold, and treat every surviving mutant as a test gap or a justified exclusion.
---

## Rule
Mutation testing checks the tests themselves: a tool makes small deliberate breaks in the production code
(a flipped condition, a removed call, a changed constant) and reruns the suite. A **killed** mutant is a
break the tests noticed; a **surviving** mutant is a break no test sees.

- **Never in the fast feedback loop.** The inner loop (tests, format, lint) runs in seconds; a mutation run
  takes minutes, then tens of minutes as the code grows. Never wait on it: it runs in the background or in
  CI, while work goes on.
- **In CI, a separate job** beside the fast one: scoped to the change on pull requests, complete on the main
  line. A change-scoped run needs the full git history (no shallow clone).
- **Locally**, as the project's Options declare.
- **Block below a threshold.** Set a warning level and a **breaking** level in the tool's configuration;
  CI fails under the breaking level. Never lower the threshold to make a run pass.
- **Keep it affordable**: in the tests that are not about them, replace slow dependencies (an external
  renderer, a process, a network call) with a test double; skip the run for changes with no code
  (documentation, configuration).
- **Triage every surviving mutant**, one of four outcomes:
  - a **test gap**: add or sharpen a test, and see it fail on that mutant before it passes;
  - an **equivalent mutant** (no observable behaviour can tell it apart): exclude it explicitly, with the
    reason written next to the exclusion;
  - a **false positive of the test setup** (a shared test host that does not replay start-up code under
    each mutant, for example): kill it once by hand to prove the test sees it, then exclude it with that
    justification;
  - **production code that only tests use** (an equality written for assertions, a helper nobody else
    calls): delete it rather than test it.
- **Survivors in touched files are handled in passing**: a change that touches a file leaves that file's
  survivors triaged.
- **Cut the noise at the source**: exclude code with no behaviour to protect (exception constructors,
  logging, generated code) in the configuration, not mutant by mutant.
- **Report** the score and the survivors where reviewers look (the pull request summary, built from the
  tool's JSON report), and report a surviving mutant as a gap, never hide it.

Tool hints per stack (run · blocking threshold · change-scoped run · exclusions):
- **.NET — Stryker.NET** (`dotnet-stryker`, as a local tool): `dotnet stryker` · `thresholds.break` in
  `stryker-config.json` or `--break-at` · `--since:<branch>`, with `since.ignore-changes-in` for files that
  should not trigger a run · `mutate` globs, `ignore-methods`, inline `// Stryker disable once all` (with a
  reason after a colon).
- **JavaScript / TypeScript — StrykerJS**: `npx stryker run` · `thresholds.break` (set high, low and break
  together) · `--incremental` (against the previous report) · `mutate` globs, inline
  `// Stryker disable next-line <mutator>: <reason>`.
- **Java / Kotlin — PIT**: Maven `mvn test-compile org.pitest:pitest-maven:mutationCoverage`, Gradle plugin
  `info.solidsoft.pitest` then `gradle pitest` · `mutationThreshold` · history files for incremental runs
  (a git-diff mode needs a commercial extension) · `excludedClasses`, `excludedMethods`, `avoidCallsTo`.
- **Python — mutmut**: `mutmut run`, `mutmut browse` · no documented threshold: enforce the score in CI from
  its exported stats · incremental by default (only changed functions) · `do_not_mutate`, inline
  `# pragma: no mutate`.
- **Rust — cargo-mutants**: `cargo mutants` · strict by default (any missed mutant fails the run) ·
  `cargo mutants --in-diff <diff file>` · `--exclude`, `#[mutants::skip]`.
- **Go — gremlins** (pre-1.0; other Go tools lack a threshold or are unmaintained): `gremlins unleash` ·
  `--threshold-efficacy` · `--diff <git ref>` · `--exclude-files`.

## Options
| Local run | At the end of each deliverable, before the pull request |
|---|---|
| `local-and-ci` | mutation on the changed files, started in the background; its result is in hand before the review, and CI runs it again |
| `ci-only` | no local mutation; a **branch coverage** report on the changed files (generated code excluded) stands in for it: every untaken branch is tested or explained |

Choose by the cost of a local run and by how fast CI reports. When nothing is declared, ask the human.

## Why
Coverage only shows that code ran, not that a test would notice it breaking. Mutation testing automates the
targeted breaks one makes by hand to see a test fail for the right reason, across the whole code base, and
it finds gaps that line coverage reports as fully covered. A blocking threshold keeps the gain: without it,
the score erodes one untested branch at a time. But a slow check inside the inner loop is either skipped or
waited on, and both kill the TDD rhythm: the proof belongs beside the loop, not in it. Branch coverage is
the cheaper local stand-in: it cannot show that a test would notice a break, but it shows what no test even
runs.

## When to apply
Projects whose tests are a proof of correctness, from the domain core outwards. Not for throwaway code, UI
layout or thin glue with no logic, and not as a target in itself: chasing 100 % produces tests written for
the tool rather than for behaviour.
