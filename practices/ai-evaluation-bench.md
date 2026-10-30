---
id: ai-evaluation-bench
title: Evaluate a model like an experiment
version: 1
delivery: on-demand
origin: personal practice, distilled from choosing and tuning language models for a product feature on a measurement bench
description: Use when measuring what an AI model is worth for a task (choosing a model or its size, tuning a prompt, admitting an automatic judge into a product) — fix the threshold before the first run, keep tuning and measurement data apart, repeat the draws, and state the limits of the result.
---

## Rule
A model's quality for a task is measured, not judged by eye, and the measurement is set up so that it can
say no:
- **Write the grid and the threshold before the first run**, and have the human ratify them: what counts
  as a serious fault (eliminatory) and what only ranks the candidates, and the pass mark ("no serious
  fault on at least N % of the cases"). A change made after the first run is a dated amendment on top of
  the grid, never a silent rewrite: otherwise the bar ends up fitted to the results.
- **Keep tuning cases apart from measurement cases.** The prompt is tuned on its own set; the measurement
  set is never shown during tuning. Scores measured on the tuning set are inflated and say nothing.
- **Build the cases from the traps** of the task: each case targets a known way of failing. When the data is
  sensitive, write invented cases instead of copying real ones.
- **Repeat the draws** (several runs per case and per setting) and record, per call, the duration, the input
  and output size and the retries.
- **Separate invalid from failed**: a run broken by the bench itself (context overflow, timeout,
  infrastructure) is rerun, not counted as a fault of the model.
- **Measure speed apart from quality** when the bench machine differs from the target: say what transposes
  and how.
- **Measure an automatic judge before trusting it** (a second model that challenges the first one's output):
  generate faulty cases from correct ones, then measure its recall (faults it flags) and its false positive
  rate (correct cases it contests), against a cheaper baseline such as the first model's self-critique. Its
  admission criterion is fixed before the measurement too, and in the product its objections alert a
  person; they never reject on their own.
- **State the limits** with the result: a few dozen cases can eliminate a candidate, not guarantee a fault
  rate in production; give the confidence interval.

## Why
A model looks good on the examples it was tuned on, and a threshold chosen after seeing the scores always
passes. Fixing the bar first, hiding the measurement set during tuning and repeating the draws turn a demo
into evidence that can disappoint, which is the only kind worth having. Stating the limits keeps a bench
result from being sold as a guarantee.

## When to apply
Whenever a decision depends on how well a model performs a task: choosing a model, its size or its mode,
tuning a prompt that will ship, admitting a judge model. Not for a one-off exploration whose output a person
checks entirely anyway.
