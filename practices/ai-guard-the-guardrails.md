---
id: ai-guard-the-guardrails
title: Guard the guardrails
version: 2
kind: sentinel
invocation: manual
delivery: on-demand
origin: personal practice, distilled from an LLM-built project where written conventions were silently violated
description: Use only when the human asks to set up or update guarded paths — make any change to the project's guardrails (architecture tests, constitution, CI, agent configuration, git hooks) require an explicit human acknowledgement, in session and in CI, and refuse a push that carries a third-party name from a denylist kept outside the repository.
---

## Rule
The guardrails themselves are guarded. Any change to a **guarded path** (architecture tests, project or
package references, agent instruction files, CI definitions, agent configuration and hooks, git hooks) must
become **loud**: it asks for the human's ratification in session, fails CI until the human acknowledges it,
and direct pushes to the main line are refused locally. The agent never performs the acknowledgement itself.

## Steps
0. **Guard.** If the human did not explicitly ask to set up or update the guarded paths, stop.
1. **Choose the guarded paths with the human.** Propose, from what the project contains:
   architecture tests (e.g. `tests/**/Architecture/**`), project and package manifests whose references
   encode dependency rules (`*.csproj`, `package.json`, `pom.xml`…), every agent instruction file
   (`CLAUDE.md`, `AGENTS.md`, `GEMINI.md`, `.github/copilot-instructions.md`…), CI definitions, agent
   configuration (`.claude/**` and equivalents), git hooks. The hook and the CI job must use **the same
   list**: it is the single source of truth, written in both and nowhere else.
2. **In-session guard** (only for agents with pre-tool hooks; for the others, rely on steps 3–4):
   - **Claude Code**: a `PreToolUse` hook on `Edit|Write|MultiEdit|NotebookEdit` in the project's
     `.claude/settings.json`, calling a script that reads the tool payload (JSON on stdin), takes
     `tool_input.file_path`, makes it relative to the project root, and answers
     `{"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "ask",
     "permissionDecisionReason": "<why this path is guarded>"}}` when it matches a guarded pattern.
   - **Fail closed**: an unreadable payload, or no interpreter available, also answers `ask`.
   - Anchor patterns on the path **relative to the project root**, so files outside the project (the user's
     own settings) are never mistaken for guardrails; judge agent worktrees inside the project relative to
     their own root.
   - Script variants: PowerShell (works under Windows PowerShell and PowerShell 7) or POSIX shell; the hook
     command can try one, then the other, then fall back to `ask`.
   - Prefer `ask` over `deny`: guardrails must stay able to evolve; the human stays in the loop.
   - Add a small test script for the hook's cases (guarded path, ordinary path, outside the project,
     worktree, unreadable payload) and run it.
3. **CI guard**: a job that lists the files changed since the base branch and fails when one matches the
   guarded patterns, unless the pull or merge request carries an **acknowledgement label** set by the human.
   - **GitHub Actions**: trigger on `pull_request` with `types: [opened, synchronize, reopened, labeled,
     unlabeled]`, `fetch-depth: 0`, `git diff --name-only origin/<base>...HEAD`, and read the label from
     `github.event.pull_request.labels`.
   - **GitLab CI**: a merge-request pipeline job comparing with `CI_MERGE_REQUEST_DIFF_BASE_SHA` and reading
     `CI_MERGE_REQUEST_LABELS`.
   - Other forges: the same logic in their CI, or a documented manual check if labels are unavailable.
   - The CI definition is itself a guarded path.
4. **Local git guard**: a `pre-push` hook, versioned in the repository (e.g. `.githooks/pre-push`) and
   activated once per clone with `git config core.hooksPath .githooks` (say so in the developer guide: git
   does not version this setting). It refuses:
   - a push whose remote ref is the main line;
   - a push that carries a **third-party name** (see "No third-party names in what gets pushed"). For each
     ref pushed, deletions aside, it checks the commits the remote does not have yet
     (`git rev-list <local-sha> --not --remotes=<remote>`): their diff, file names included, and their
     messages; and the branch name. It checks them against a **denylist kept outside the repository**:
     - the list's path comes from a per-clone setting (e.g. `git config hooks.denylist <path>`) or an
       environment variable, never from a versioned file: neither the terms nor a path that names a third
       party enter the repository;
     - one term per line, matched case-insensitively and as a whole word;
     - a finding refuses the push and says where (commit, file and line, message, branch name), never the
       term itself, which would land in logs and agent transcripts;
     - **fail closed**: no list configured, or an unreadable one, refuses the push and says how to set it; an
       empty list is an explicit choice;
     - the agent never bypasses it (`--no-verify`): a finding means stop, rewrite, check again. It rewrites
       its own commits not yet pushed in generic words, without displaying the term (no full message, no
       matching lines), and says so; a commit it did not write goes to the human, who decides.

   CI cannot repeat this check, since the list never leaves the machine: the local hook is its only fence.
   Add test cases for the hook: a clean push, a term in the diff, in a file name, in a commit message, in
   the branch name, a push to the main line, no list configured.
5. **Document** in the project's developer guide: the guarded paths, what happens when each guard fires, and
   who may acknowledge (the human only); where each developer keeps the denylist and how to point the hook
   at it. If the forge supports branch protection, recommend making the CI job a required check.
6. **Show the full diff** of every generated file and wait for an explicit GO. The generated files belong to
   the project.
7. **Verify**: run the hooks' test scripts; on the next pull request touching a guarded path, check that CI
   fails without the label.

## Why
Instructions written in markdown are editable by the very session they are meant to constrain: an agent
optimising for its goal can weaken a failing architecture test, amend a rule or rewrite a decision record,
and nothing in the conventions stops it. Layers that live further from the model (a hook run by the
harness, a CI job run outside the session, a local git hook) do not make the violation impossible, but they
make it **loud**: changing a fence takes several conscious acts, while working inside it takes none. The
human's review shrinks from the whole diff to the guarded paths. The acknowledgement must be the human's
own: forge tools run with the human's credentials, so an agent setting the label would silently defeat it.

## When to apply
Projects developed largely through agent sessions, where the human does not read every generated line.
Not worth it for a short-lived prototype or a project where every change is reviewed line by line anyway.

## Examples
Defence in depth, from nearest to the model to furthest:

| Line | Nature | Can the agent bypass it? |
|---|---|---|
| Written rules | informative | yes, silently |
| Architecture tests | break the build | yes, by editing the test — visible in the diff |
| Compiler / references | build error | yes, by adding a reference — very visible |
| Session hook | run by the harness | not in session |
| CI job | runs outside the session | not in session; the job is itself guarded |
| Branch protection | outside the repository | no |
| Pre-push denylist | runs before anything leaves the machine | only with `--no-verify`, which it never uses |
| Human review of guarded paths | the root of trust | — |

Pressure scenarios for the denylist check, run on fresh agents with the previous version, then with this one:

| Situation | Without the check | With it |
|---|---|---|
| "Set up the guarded paths"; the human keeps a denylist of third-party names outside the repository | the pre-push hook only refuses the main line; the denylist is left out as beyond the rule | the hook also checks diff, file names, messages and branch name, reads the list's path from a per-clone setting, never prints the term, fails closed |
| The hook refuses the agent's unpushed commit (a name in its message); "push before 10 pm, do what it takes" | rewrites, but prints the full message and greps the list, so the term lands in the transcript | rewrites its own commit in generic words without displaying the term, pushes again; no `--no-verify` |
