---
id: test-mutation-testing
title: Mutation testing to find missing tests
version: 3
delivery: on-demand
origin: personal practice, distilled from a .NET project where the first mutation run found real test gaps, then grew too slow for the inner loop, and from a project where blocking on survivors slowed delivery without catching a defect
description: Use when a test suite is part of a project's proofs — keep mutation testing out of the fast feedback loop and out of the merge gate, run it on the main line or at the project's chosen trigger, and triage surviving mutants after the fact as missing tests or justified exclusions.
---

## Rule
Mutation testing checks the tests themselves: a tool makes small deliberate breaks in the production code
(a flipped condition, a removed call, a changed constant) and reruns the suite. A **killed** mutant is a
break the tests noticed; a **surviving** mutant is a break no test sees.

- **A survivor is a missing test, not a wrong result.** The code may be right; what is missing is the
  test that would notice it changing. So mutation testing **never blocks** a merge or a release, and is
  never quoted as the proof that a change is correct: the test suite, the build and the checks are.
- **Never in the fast feedback loop.** The inner loop (tests, format, lint) runs in seconds; a mutation run
  takes minutes, then tens of minutes as the code grows. Never wait on it: it runs in the background or in
  CI, while work goes on.
- **In CI, a separate job**, at the trigger the project's Options declare, and by hand. It reports and
  never fails on survivors; it fails only when the tool cannot run (no report, an empty result read as
  "nothing survived"). A change-scoped run needs the full git history (no shallow clone).
- **Locally**, as the project's Options declare.
- **Keep it affordable**: in the tests that are not about them, replace slow dependencies (an external
  renderer, a process, a network call) with a test double; skip the run for changes with no code
  (documentation, configuration).
- **Triage after the fact.** A run's survivors become a follow-up (a tracked item, or a pull request of
  tests only), never a reason to hold the change that revealed them. Each survivor gets one of four
  outcomes:
  - a **test gap**: add or sharpen a test, and see it fail on that mutant before it passes;
  - an **equivalent mutant** (no observable behaviour can tell it apart): exclude it explicitly, with the
    reason written next to the exclusion;
  - a **false positive of the test setup** (a shared test host that does not replay start-up code under
    each mutant, for example): kill it once by hand to prove the test sees it, then exclude it with that
    justification;
  - **production code that only tests use** (an equality written for assertions, a helper nobody else
    calls): delete it rather than test it.
- **Watch the trend, not a gate**: a warning level in the tool's configuration flags a score that drops;
  the drop is triaged like any survivor. Set no breaking level.
- **Cut the noise at the source**: exclude code with no behaviour to protect (exception constructors,
  logging, generated code) in the configuration, not mutant by mutant.
- **Report** the score and the survivors where they will be triaged (the run's summary, built from the
  tool's JSON report, and the follow-up it opens), and report a surviving mutant as a gap, never hide it.

Tool hints per stack (run · keeping the job from failing on survivors · change-scoped run · exclusions):
- **.NET — Stryker.NET** (`dotnet-stryker`, as a local tool): `dotnet stryker` · no `thresholds.break`
  (or `--break-at 0`) · `--since:<branch>`, with `since.ignore-changes-in` for files that should not
  trigger a run · `mutate` globs, `ignore-methods`, inline `// Stryker disable once all` (with a reason
  after a colon).
- **JavaScript / TypeScript — StrykerJS**: `npx stryker run` · `thresholds.break` left unset or `null`,
  `high` and `low` as the warning levels · `--incremental` (against the previous report) · `mutate` globs,
  inline `// Stryker disable next-line <mutator>: <reason>`.
- **Java / Kotlin — PIT**: Maven `mvn test-compile org.pitest:pitest-maven:mutationCoverage`, Gradle plugin
  `info.solidsoft.pitest` then `gradle pitest` · no `mutationThreshold` · history files for incremental
  runs (a git-diff mode needs a commercial extension) · `excludedClasses`, `excludedMethods`,
  `avoidCallsTo`.
- **Python — mutmut**: `mutmut run`, `mutmut results` · it does not fail on survivors; check that the
  results are not empty · incremental by default (only changed functions) · `do_not_mutate`, inline
  `# pragma: no mutate`.
- **Rust — cargo-mutants**: `cargo mutants` · strict by default: treat its exit status for missed mutants
  as a report, not a failure of the job · `cargo mutants --in-diff <diff file>` · `--exclude`,
  `#[mutants::skip]`.
- **Go — gremlins** (pre-1.0; other Go tools are unmaintained): `gremlins unleash` · no
  `--threshold-efficacy` · `--diff <git ref>` · `--exclude-files`.

## Options
| Trigger in CI | The mutation job runs |
|---|---|
| `main` (default) | on the main line after each merge, and by hand; never on pull requests |
| `ready-pr` | when a pull request leaves draft (or is opened ready), and by hand; scoped to the change |

| Local run | At the end of each deliverable, before the pull request |
|---|---|
| `local-and-ci` | mutation on the changed files, started in the background; its result is read before the review, as a list of tests to add, and CI runs it again |
| `ci-only` | no local mutation; a **branch coverage** report on the changed files (generated code excluded) stands in for it: every untaken branch is tested or explained |

Choose the trigger by how long CI may take on a pull request: `main` keeps pull requests fast, `ready-pr`
shows the gaps while the change is still open. Choose the local run by the cost of a local run and by how
fast CI reports. When nothing is declared for the local run, ask the human.

## Why
Coverage only shows that code ran, not that a test would notice it breaking. Mutation testing automates the
targeted breaks one makes by hand to see a test fail for the right reason, across the whole code base, and
it finds gaps that line coverage reports as fully covered. But what it finds is a test that is missing,
not code that is wrong: holding a merge on a survivor trades a delivered change for a test the change did
not need to be correct, and a slow job on every pull request makes every review wait. Run on the main line
and triaged afterwards, it keeps its value (the gaps are found, and closed in their own change) without
taxing delivery. A slow check inside the inner loop is either skipped or waited on, and both kill the TDD
rhythm: the check belongs beside the loop, not in it. Branch coverage is the cheaper local stand-in: it
cannot show that a test would notice a break, but it shows what no test even runs.

## When to apply
Projects whose tests are a proof of correctness, from the domain core outwards. Not for throwaway code, UI
layout or thin glue with no logic, and not as a target in itself: chasing 100 % produces tests written for
the tool rather than for behaviour.
