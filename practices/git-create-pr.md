---
id: git-create-pr
title: Open a pull request
version: 2
kind: command
invocation: manual
delivery: on-demand
origin: personal practice, distilled from day-to-day work with coding agents
description: Use only when the human asks to open a pull or merge request — check the branch, write a description that explains the why and the rejected alternatives and quotes the proofs, then push and open it on the project's forge.
---

## Rule
Open a review request with a description that explains the problem, the **why** of the approach and the
**alternatives rejected**: not a dump of the diff. One pull request = one deliverable package.

## Steps
0. **Guard.** If the human did not explicitly ask for a pull request, stop.
1. **Autonomy level** for git actions:
   - `none` or `commit`, or no level declared: do not push; give the human the title and description;
   - `pr`: push and open only after an explicit GO on the title and description;
   - `autonomous-pr`: push and open without asking.
   At every level: never from or onto `main` directly, never merge, never force-push.
2. **Check the state**: the branch is up to date with its base, the full check is green, no work-in-progress
   or fixup commits remain, nothing relevant is left uncommitted.
3. **Write the description**:
   - the problem and the **why** of the chosen approach;
   - the **alternatives rejected**, and why (the output of the deliberation);
   - **how to test**;
   - the **proofs**: the latest result of the project's proof commands with the head commit's id (counts
     and exit status, not the whole output, which may carry test data). Refresh it (`gh pr edit
     --body-file`, `glab mr update --description`) before marking the request ready and after each commit
     added later. A reviewer who runs none of the request's code reads it as the author's claim;
   - the **linked issue** (closing keyword of the forge);
   - mark it **draft** if review is not wanted yet.
4. **Forge**: as declared in "In this project"; otherwise infer it from the host of the `origin` remote
   (the public hosts of GitHub, GitLab, Azure DevOps and Bitbucket are recognisable) and confirm.
   A self-hosted host is opaque: ask.
5. **Open it** with the forge's tooling. Pass long descriptions through a file rather than inline quoting.
   - **GitHub** (`gh`): check `gh --version` and `gh auth status`. `git push -u origin HEAD`, then
     `gh pr create --title "<title>" --body-file <file> [--base <base>] [--draft]`. Closing keyword:
     `Closes #<n>`. If `gh` is missing, propose installing it after a GO (`winget install GitHub.cli`,
     `brew install gh`, `apt install gh`); otherwise push and open the compare link printed by the push.
   - **GitLab** (`glab`): `glab mr create --title "<title>" --description "<text>" --target-branch <base>
     [--draft] --yes` (`--fill --yes` for a non-interactive run). Closing keyword: `Closes #<n>`.
   - **Azure DevOps** (`az repos pr create`, `azure-devops` extension, installed on first use):
     `--title`, `--description`, `--source-branch <branch>`, `--target-branch <base>`, `--draft`;
     `--org` and `--project` unless defaults are configured (`az devops configure --defaults`).
   - **Bitbucket**: no official CLI. Push, then open the request from the link printed by the push or from
     the web interface.
6. **Report** the request's link.

## Why
A description that records the why and the rejected alternatives is what reviewers need and what the
history keeps; the diff already shows the what. Proofs quoted against the head's id tell a reviewer what
was run on exactly this code, without running it themselves. Checking the branch first avoids review cycles on red or
stale work.

## When to apply
On demand, when a branch holds a complete deliverable. Merging stays a human act, whatever the forge.
