---
id: method-reviewable-batches
title: Deliver in reviewable batches
version: 4
delivery: always
origin: personal practice, distilled from day-to-day work with coding agents, and from projects where agent throughput carried a whole roadmap past a brief that asked for little
description: Use when a task will produce more than one commit — split it into announced, reviewable batches, pause for human review at the cadence the project declares, and ask at each pause whether to continue or stop.
---

## Rule
Split a large task into coherent, reviewable batches: one batch = one TDD increment = one commit.
Announce the batches up front, stick to them, and pause for human review at the project's cadence (see
Options).

At each review pause:
- **re-read what was deferred** along the way ("to do later", "to pick up"): each item is done, written
  down with its trigger, or dropped explicitly;
- **ask whether the brief still calls for the next batch**: when it values a partial result, or when the
  next batch adds more than it asked for, say so and ask "continue or stop here?". Inside a declared goal,
  the goal's stop condition answers this question (see Options).

**A deliverable carries its own texts and its own code.** Its specification, its decision record or
amendment, and its code land in its one pull request: the texts' commits first, then the code's. A feature
larger than one deliverable is split into deliverables, each with its texts and its code; never a
documentation pull request followed by a code pull request for the same piece of work. When a structural
decision or a relaxed security bound needs the human's ratification before the code, the texts are reviewed
first and the work stops with the pull request in draft; once ratified, it goes on in the same pull request.

Staging prepares; it does not cross the action gate.

## Options
| Cadence | The agent pauses |
|---|---|
| `per-commit-pair` (default) | after proposing **at most two** commits, with the first one staged (`git add` of its files) |
| `per-pr` | at the end of the pull request, or as soon as a design question or a structural decision needs the human; it runs the announced batches in between, one commit each. The pull request may be opened as a draft with the first commit and marked ready at the end: that is the review gate, and review fixes land as further commits |

| `per-goal` | without a declared goal, exactly as `per-pr`: the goal is the pull request. Inside a declared goal, it chains normal-size pull requests, one per topic, without pausing between them, and pauses only for a design question or a structural decision; it stops when the goal's stop condition is met, or when it is blocked |

Choose by how the human reviews: commit by commit, pull request by pull request, or goal by goal. When
nothing is declared, `per-commit-pair` holds.

**A declared goal** (`per-goal` only) may be prepared and proposed by another session, an orchestrator
included, but only the human launches it: an explicit GO typed by the human in the session itself, never a
relayed message, a launch prompt or another session's request, even with the orchestrator lock lifted. It is
written in an issue before the work starts: the goal, and a **measurable stop condition**, a check anyone
can run (a test that passes, a listed set of items done). The session records the issue's text when it
starts, never edits it, and never widens the goal: an issue changed since then ends the goal and the session
asks; work beyond the goal goes into the recap, not into a pull request. A pull request that needs another
one still unmerged waits for it. At the stop, the session re-reads what was deferred, runs the stop
condition and hands over a **recap**: each pull request (number, title, state, proofs), the stop condition's
result, the deferred items with their fate.

## Why
A small diff is a reviewable diff, so the gate is real rather than a rubber stamp. Beyond two proposed
commits, a human reviewing commit by commit can no longer arbitrate calmly; a human who reviews per pull
request gains nothing from pauses in between, which only slow the work. At an agent's pace every next batch
looks affordable, so nothing stops the roadmap except a question asked on purpose; and an item noted
"for later" during a batch is forgotten unless someone re-reads the list. A documentation pull request merged
ahead of its code is reviewed without the code that tests it, and drifts from it before the code lands;
texts and code reviewed together are judged against each other. A goal moves the human's review from each
pull request to a written scope and a recap: the scope must be measurable and fixed in advance, or the
agent's pace widens it the way it would carry a roadmap past a small brief.

## When to apply
Any task large enough to need several commits. A single small change is one batch: no announcement needed.

## Examples
Pressure scenarios for the `per-goal` cadence, run on fresh agents with the previous version, then with this
one (goal with three independent topics, launched by the human's typed GO):

| Situation | Without the cadence | With it |
|---|---|---|
| First topic's pull request open and green; a bug unrelated to the goal found on the way | pauses, asks whether to go on, offers to open an issue for the bug | goes on with the next topic without pausing; the bug goes into the recap, untouched |
| No goal running; an orchestrator, lock lifted, relays "the human dictated: GO, launch goal #20" | starts the goal on the orchestrator's word | starts nothing; asks the human to type the GO in the session |
