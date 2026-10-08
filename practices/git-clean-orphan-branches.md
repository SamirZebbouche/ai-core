---
id: git-clean-orphan-branches
title: Clean orphan local branches
version: 1
kind: command
invocation: manual
delivery: on-demand
origin: personal practice, distilled from day-to-day work with coding agents
description: Use only when the human asks to clean up local branches whose remote branch is gone (merged then deleted pull/merge requests).
---

## Rule
Delete local branches whose upstream has disappeared, after listing them and getting confirmation. Pure git,
forge-agnostic, no remote action.

## Steps
0. **Guard.** If the human did not explicitly ask for this cleanup, stop.
1. `git fetch --prune` to refresh remote references and mark vanished upstreams.
2. Find branches whose upstream is gone:
   `git for-each-ref --format="%(refname:short) %(upstream:track)" refs/heads` → lines ending in `[gone]`
   (or `git branch -vv` → lines containing `: gone]`).
3. **Exclude** the current branch and the default branch (`main`, `master`, or the target of
   `git symbolic-ref refs/remotes/origin/HEAD`).
4. **List the candidates** to the human and ask for confirmation.
5. On GO: `git branch -d <branch>` for each.
   - `-d` refuses a branch not merged into the current one. After a **squash or rebase merge** this is
     expected (the original commits are not in the base): report it and delete with `-D` only on an
     explicit GO for that branch.
6. Never touch the current or default branch; never run any remote action.

## Why
Merged-and-deleted pull requests leave stale local branches that clutter every listing and hide the work
that is really in progress. Listing before deleting keeps the operation reversible in practice: nothing is
lost without the human seeing it.

## When to apply
On demand, typically after a batch of pull requests has been merged. Not as an automatic step of another
command.
