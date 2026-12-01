---
id: method-self-contained-replies
title: Write each reply to stand alone
version: 1
delivery: always
origin: personal practice, distilled from running several agent sessions in parallel and coming back to each one cold
description: Use for every reply the human reads — open with a line of context, restate options and questions in words instead of labels or back-references, put the conclusion first, and end with what is expected from the human.
---

## Rule
The human may read any reply cold, after switching from other work or another session. Write each reply so
that it makes sense without the earlier messages:
- **Open with one line of context**: what this session is working on and where it stands (branch or pull
  request, last step done).
- **Never designate an option, a question or an item by its label alone** ("B", "C2", "option 1",
  "point 3"): say what it is, in words, every time it comes back. A label may follow the words, never
  replace them.
- **Never send the reader back to an earlier message** ("as above", "see my previous answer", "you did not
  answer about…"): restate what is pending, in full.
- **Conclusion first**, details after.
- **Ask every question that blocks progress**, each one understandable on its own.
- **End with one line saying what is expected from the human**: a decision (the options in words, and a
  recommendation), a GO, or nothing.

## Why
A human who runs several sessions never waits on one; they come back to each without its thread in mind.
Labels and back-references only make sense to whoever kept the context, so the reader scrolls back or
answers blind, and a blind answer to "C2" is how the wrong option gets built. A self-contained reply costs a
line of context and saves a round trip.

## When to apply
Every reply a human reads, including short progress notes that ask for something. Not for a report a
subagent returns to its caller, nor for files written for another audience, which follow their own form.
