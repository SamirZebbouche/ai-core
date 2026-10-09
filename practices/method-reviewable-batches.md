---
id: method-reviewable-batches
title: Deliver in reviewable batches
version: 1
delivery: always
origin: personal practice, distilled from day-to-day work with coding agents
description: Use when a task will produce more than one commit — split it into announced, reviewable batches with a human review pause between them.
---

## Rule
Split a large task into coherent, reviewable batches: one batch = one TDD increment = one commit.
Announce the batches up front, stick to them, and pause for human review between batches.

When proposing commits for the human to validate:
- propose **at most two** commits at a time;
- **stage the first one** (`git add` of its files). Staging prepares; it does not cross the action gate.

## Why
A small diff is a reviewable diff, so the gate is real rather than a rubber stamp. Beyond two proposed
commits, the human can no longer review or arbitrate calmly. Staging the first commit spares the human
from sorting files into commits after the fact.

## When to apply
Any task large enough to need several commits. A single small change is one batch: no announcement needed.
