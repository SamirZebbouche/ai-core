---
id: ui-command-feedback
title: A command shows it left, locks, bounds its wait and never hides failure
version: 1
delivery: on-demand
origin: personal practice, web interface driving a long-running back end, after double submissions and silent failures found by an audit of in-flight actions
description: Use when writing or reviewing a control that sends a command (a button, a form, a select that changes something) — it shows at once that the command left, locks what would contradict it, bounds its wait, never retries blindly, never hides its failure, and each lock is held by a test.
---

## Rule
A **command** is what a control sends to change something on the other side: start, stop, sign in, save,
validate, upload, run again. Every command:

- **shows at once that it left**: from the click, its control says what is happening ("Saving…", "Allow the
  microphone in your browser…") and is marked busy (`aria-busy`). The words come from the interface's own
  text catalogue, never from a server message.
- **locks what would contradict it**: the control itself, so a double click sends nothing twice, and every
  control whose command would contradict this one while it runs. The lock is in place before a human can
  click a second time: a pending state the control reads before the next event, or a flag set
  synchronously in the click handler. A lock only covers this tab: another tab, another device or a replayed
  request is the server's to refuse.
- **bounds its wait**: every request has a timeout, reading the response body included. A long command (an
  upload) gets a bound derived from what it carries; when the bound is not measured, it is written as
  chosen.
- **never retries blindly**: no automatic retry of a command. A request that got no answer at all failed. A
  request that **timed out may have succeeded**: the screen says the outcome is unknown, reads again what the
  command would have changed, and only then gives the control back. A conflict returned after such a timeout
  is first suspected to be the command's own earlier success.
- **never hides its failure**: a refusal or a failure is shown where the command was made, in the user's
  words, and stays until the next attempt. A command made of several requests says which ones passed when
  one fails.

**The lock table.** Keep one line per command: what it locks while it runs, and what the screen reads again
after a timeout. Each line is held by behaviour tests seen failing: a second click sends nothing, the
contradicting control is locked, a timeout shows an unknown outcome. A line without its test is prose that
the next change forgets.

## Why
A control that stays live while its command runs invites a second command: two orders placed by a double
click, two sign-ins, an item validated then rejected before the first answer came back. A command with no
bound waits forever and says nothing. A command retried after a timeout repeats what may already be done.
A silent failure leaves the user trusting a state that is not true. Each of these is cheap to prevent at the
control and expensive to diagnose afterwards.

## When to apply
Every control that sends a command, on every screen. Reads get the timeout without the lock. Not for local
controls that send nothing (a tab, a filter, a display language), nor for background transmissions that are
idempotent by design and retried by their own uploader as an outage, which are no user's command.

## Examples
| Command | Locks while it runs | After a timeout, reads again |
|---|---|---|
| Start an import | itself, "Sign out" | the list of imports |
| Sign out | itself, "New import" | the authentication state |
| Edit an item | every action on that item | the item |
