---
id: docs-open-questions-with-triggers
title: Open questions and deferrals are written, with triggers
version: 1
delivery: on-demand
origin: personal practice, distilled from running a small team on a long exploratory project
description: Use when a design question is still open, when something is deferred, or when a value is chosen — write it down where it belongs instead of deciding it silently in code.
---

## Rule
- An **open design question** goes to a dedicated file, attached to the milestone that will answer it.
  It is never settled silently in code.
- Every **deferral** names an observable **trigger** (an event, a threshold), not a date, and the cost of
  acting at that point.
- A **value chosen at the keyboard** (a threshold, a tuning, a limit) is written down in the place the
  project uses for such values, in the same commit as the code.
- Each kind of record has one home: a rule in the conventions, a costly decision in a decision record, an
  open question in the questions file, a domain name in the glossary, a value in the values file.

## Why
A decision that leaves no written trace gets reopened again and again, and a newcomer cannot tell a choice
from an accident. Triggers turn "later" into a condition someone will notice; dates expire silently.

## When to apply
Projects that will outlive a single session or a single developer. A throwaway script does not need it.
