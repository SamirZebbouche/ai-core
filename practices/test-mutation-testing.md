---
id: test-mutation-testing
title: Mutation testing as a proof
version: 1
delivery: on-demand
origin: personal practice, distilled from a .NET project where the first mutation run found real test gaps
description: Use when a test suite is part of a project's proofs — run mutation testing at the end of a batch and in CI with a blocking threshold, and treat every surviving mutant as a test gap or a justified exclusion.
---

## Rule
Mutation testing checks the tests themselves: a tool makes small deliberate breaks in the production code
(a flipped condition, a removed call, a changed constant) and reruns the suite. A **killed** mutant is a
break the tests noticed; a **surviving** mutant is a break no test sees.

- **Run it as a proof**, at the end of each batch and in CI, not on every save: it is slow.
- **Block below a threshold.** Set a warning level and a **breaking** level in the tool's configuration;
  CI fails under the breaking level. Never lower the threshold to make a run pass.
- **Triage every surviving mutant**, one of two outcomes:
  - a **test gap**: add or sharpen a test, and see it fail on that mutant before it passes;
  - an **equivalent mutant** (no observable behaviour can tell it apart): exclude it explicitly, with the
    reason written next to the exclusion.
- **Cut the noise at the source**: exclude code with no behaviour to protect (exception constructors,
  logging, generated code) in the configuration, not mutant by mutant.
- **Scope pull-request runs to the change** (a diff or "since" mode) when the full run is too slow; run the
  full analysis on the main line.
- Report the score and the survivors where reviewers look (the pull request summary, built from the tool's
  JSON report), and report a surviving mutant as a gap, never hide it.

Tool hints per stack (run · blocking threshold · change-scoped run · exclusions):
- **.NET — Stryker.NET** (`dotnet-stryker`, as a local tool): `dotnet stryker` · `thresholds.break` in
  `stryker-config.json` or `--break-at` · `--since:<branch>` · `mutate` globs, `ignore-methods`, inline
  `// Stryker disable once all` (with a reason after a colon).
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

## Why
Coverage only shows that code ran, not that a test would notice it breaking. Mutation testing automates the
targeted breaks one makes by hand to see a test fail for the right reason, across the whole code base, and
it finds gaps that line coverage reports as fully covered. A blocking threshold keeps the gain: without it,
the score erodes one untested branch at a time.

## When to apply
Projects whose tests are a proof of correctness, from the domain core outwards, once the suite is fast
enough to be run many times. Not for throwaway code, UI layout or thin glue with no logic, and not as a
target in itself: chasing 100 % produces tests written for the tool rather than for behaviour.
