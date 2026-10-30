---
id: method-estimate-from-measured-velocity
title: Estimate from measured velocity
version: 1
delivery: on-demand
origin: personal practice, distilled from estimating agent-built work where textbook multipliers inflated every figure
description: Use when estimating the effort of software work done with coding agents — start from the session time measured in the history, extrapolate by analogy with measured batches, and count machine time, client-side tasks and risk apart.
---

## Rule
- **Measure what was built.** After each batch, record the estimated time, the real time and what surprised.
  The real time is the session time read from the history (the span between a batch's commits), which counts
  the agent's work and the human's live arbitration; say what it leaves out (pull request review, background
  downloads).
- **Estimate the rest by analogy** with a measured batch of comparable size and nature, in days, at a stated
  number of session hours per day.
- **No textbook multiplier.** A correction factor is allowed only when it comes from a measured batch
  (real time over estimate), and it applies only to the work that resembles that batch.
- **Count apart** what does not depend on development speed: machine time (downloads, image builds,
  benchmark runs), which stretches the calendar without occupying anyone; and tasks on the client's side
  (installation, acceptance on their data, meetings, coordination), at their own realistic durations.
- **A risk provision** only on what has not been prototyped and depends on real time or a third-party tool,
  named item by item.
- When a measurement contradicts the estimate, revise the estimate and keep the old figures for the record.

## Why
Agent-assisted work does not move at the pace the textbooks assume: multiplying measured time by a
habitual factor produces figures nobody can defend. A measured batch is evidence; an analogy with it can be
discussed. Mixing machine time or client tasks into development time hides what would actually shrink with
a faster team and what would not.

## When to apply
Estimating or re-estimating work that agents largely build, once at least one comparable batch has been
measured. Before any measurement exists, say that the estimate is a guess and measure the first batch.
