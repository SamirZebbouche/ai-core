---
id: ai-refuter-agents
title: Independent refuter agents
version: 5
kind: sentinel
invocation: manual
delivery: on-demand
origin: personal practice, distilled from two agent-built projects where a self-refuting agent missed consequences that fresh-context refuters then caught
description: Use only when the human asks to set up or update refuter agents — generate read-only reviewers, one question each, that attack proposals and finished changes without the author's reasoning, the triggers that run them, and how their objections are answered before and after a merge.
---

## Rule
The refuter of the deliberation loop is not the agent that proposed. In the same context, it shares the
proposer's assumptions and misses the same consequences. Set up **separate agents with a fresh context**,
each holding **one question**, that attack a proposal or a finished change and report **proven
objections**. They are read-only. They never receive the proposer's rationale: they judge the result, not
the argument that led to it. They decide nothing: the main agent answers each objection, the human rules.

## Steps
0. **Guard.** If the human did not explicitly ask to set up or update refuter agents, stop.
1. **Choose the refuters with the human**, one question each, from what the project has written down. Keep
   only those whose sources exist; merge two when the project is small:
   - **target**: does the option reach the version in progress, usable as it stands, without gold-plating,
     within the planned effort? What could wait, and for which version? (needs a written target with a
     definition of done);
   - **practices**: does it respect the installed practices (simplest thing, boundaries, tests seen
     failing, domain language, licences)? Which assumption is taken as uniform (one regime, one kind of
     user, one instance)?
   - **security**: what does an empty, malformed, oversized or hostile input produce at each entry point
     the change touches? Access, secrets, personal data, supply chain, outbound traffic. For a change that
     touches a decision record carrying security bounds: is a bound dropped, relaxed, reworded or moved
     without an amendment the human ratified, or before the guard that checks its arrival exists?
   - **decisions**: is it consistent with the accepted decision records? Which amendment, forbidden
     shortcut or reopening trigger does it touch? What becomes unreachable, obsolete or false once it is
     built? Conversely, does it put into a record what deserves none (tooling, CI, a procedure), and does it
     drop a ratification marker the human has not lifted?
   - **documentation**: does every descriptive file still tell the truth about the code? Every fact the
     change alters is searched across all descriptive files; every deferral it announces points to an item
     that exists where the project tracks its work;
   - **commitments**, for work under a contract that a document tracks (deliverables, thresholds,
     hypotheses): does the change keep them, and which entries of that document must change? It proposes
     the exact entries; the main agent applies them, and the human ratifies any new or reworded commitment.
2. **Write one agent sheet per refuter**, rooted in the project:
   - its question, and the questions it leaves to the other refuters;
   - what it reads before attacking, by path: instruction files, installed practices, decision records,
     roadmap, the code the change touches;
   - its attacks, each with a **source** (file and line, document and section, tool output); an attack
     without a source is labelled as an opinion;
   - **severity tags** with a fixed meaning (blocking, to fix, remark) and the rule that only a proven
     blocking point drops an option; a blocking missing control names its resolution: now, or the tracked
     item that will close it;
   - a **fixed report shape**: per option, holds / falls / to dig, then blind spots, then a verdict; at most
     ten objections, most severe first; written in the project's conversation language;
   - its limits: no edit, no code, no new option unless every option falls, terse, no praise; never quote a
     secret or private content, name the file and line instead;
   - **its model**, chosen for cost with the human: the refuters run on every ready pull request and every
     commit added to one, so a cheaper model that still finds the calibration defects (step 8) is the
     default, written in the sheet rather than inherited from the main session.

   Formats: **Claude Code** `.claude/agents/<name>.md` with `tools: Read, Grep, Glob`, a `model`, and the
   `description` quoted in the YAML front matter (an unquoted colon makes the sheet fail to load,
   silently). Other agents: their own subagent or custom-agent format when they have one, restricted to
   read-only tools; otherwise a prompt file run in a separate headless session (`claude -p`, `codex exec`,
   `gemini -p`, `copilot -p`) with read-only tools only.
3. **Write the triggers** in the "In this project" section of the deliberation rule:
   - **on demand**: at least at every one-way door, before the human ratifies, and only on a set of options
     the human has seen and confirmed: a run on options the human would have dropped is wasted;
   - **when a pull request becomes ready** for review (opened out of draft, or marked ready): the whole
     change;
   - optionally, **on every commit added to a ready pull request**: that commit, against the code and
     documents as they now stand.

   Never on a two-way door or a draft. All refuters run together, in parallel, with the same brief: the
   options or the diff, and pointers to the rules; never the rationale.

   Their reviews of a ready pull request are **never skipped and never blocking**:
   - never skipped for their cost: when the automatic trigger misses one (a pull request already merged, a
     commit made elsewhere), the main agent runs them by hand with the same brief;
   - never blocking: the human may merge before the reports land. Late findings are handled as step 5 says;
   - inside a declared goal, where the agent merges its own pull requests, the agent waits for the reports
     before merging and answers them in **two rounds** at most, as step 5 says.
   The on-demand runs at a one-way door are different: there, the human decides after their verdicts.
4. **Automate the pull request triggers** where the agent has post-tool hooks. **Claude Code**: a
   `PostToolUse` hook on the shell tools (`Bash|PowerShell`) whose script:
   - recognises the command at the start of a statement, not inside an argument: `gh pr create` without
     `--draft`, `gh pr ready`, `git commit` (also `git -C <dir> commit`) while the branch's pull request is
     open and not a draft; `glab mr create` and `glab mr update --ready` on GitLab;
   - reviews the pull request of the branch the command acted on, in whichever worktree it lives: for a
     commit, the worktree whose last commit was just made; for a command that names a pull request or a
     branch, that one. The hook that runs is the copy in the main checkout: a branch without its latest
     version misfires;
   - computes the commits and the diff against the pull request's base, truncated with a note to read the
     files when it is large;
   - runs each refuter headless with read-only tools (`claude -p --agent <name> --allowedTools Read Grep
     Glob --no-session-persistence`), in parallel, each with a timeout;
   - hands the reports back to the main agent as additional context;
   - **fails loudly**: when git or a refuter fails, the hand-back says the review did not happen, never an
     empty review that reads as a pass;
   - posts nothing to the forge: a comment is a remote action that needs the human's GO;
   - has a dry-run switch that builds the prompts without calling the refuters.

   Agents without such hooks: the main agent runs the refuters itself at the same moments.
5. **Write the answer protocol** next to the triggers: the main agent presents every verdict with its own
   recommendation, including where refuters disagree with each other or with it. Each objection is
   **retained** (fixed, or the test that lifts it is added), **dismissed** with a written reason (in the
   decision record when it is a scope choice), or **left open** for the human. Timing:
   - **before the merge**, retained objections are fixed at once, in that pull request, as further commits
     reviewed as they come; never deferred "to later". Group the fixes of one round into one commit: each
     commit added to a ready pull request runs every refuter again;
   - **after the merge**, a report that calls for a fix goes into a **follow-up pull request** opened from
     the main line, which names the objections it takes up and those it leaves, with why; a left objection
     that calls for a correction gets an item where the project tracks its work;
   - a late **security** point that the change introduced opens its follow-up at once, and no tag or release
     is made while it is open; a late gap with an accepted **decision record** is closed by an amendment the
     human ratifies, or by a revert, never by a justification alone;
   - once every refuter says the change holds, stop and hand back to the human instead of starting another
     round;
   - **inside a declared goal**, two rounds, then the merge: the retained objections of the first reports are
     fixed in one commit, those of the reports it triggers in a second one; the reports of the run the second
     commit triggers are read, never fixed in turn. Every objection still open, retained or left, goes into
     the goal's recap, and the agent merges. Only a **serious** finding stops the goal at once and goes to the
     human: a guardrail touched, personal data exposed, the main line broken.
6. **Show the full diff** of every generated file and wait for an explicit GO. The generated files belong to
   the project.
7. **Verify**: run the hook in dry-run mode on a sample command; open a draft pull request, mark it ready,
   and check that every report comes back, or that the failure is announced.
8. **Calibrate before relying on them**: replay the refuters on two or three known defects of the project (a
   consequence missed by a decision, an input left unchecked, a document that contradicts the code). Keep a
   refuter that finds them without drowning the human in false positives. Then count retained and dismissed
   objections over a few pull requests, and keep, adjust or remove each refuter.

## Why
A refuter that shares the proposer's context inherits its blind spots: the consequence nobody asked about
stays unseen until it is built. A fresh context, one question per agent and no access to the rationale
remove the anchoring; required sources make every objection checkable, so dismissing one is cheap and
honest. Running them when a pull request becomes ready does not depend on the agent remembering to ask.
They cost agent time and reading time on every run, which is why they stay off two-way doors and drafts,
and why each refuter has to earn its place by calibration; but a run skipped to save that cost is the one
that would have caught the consequence. Making them non-blocking keeps them from holding the human's merge,
and a follow-up pull request keeps their late findings from being lost. Inside a goal the agent merges
itself, so it waits for them, but answers two rounds at most: a refuter can always find one more thing, and
an agent that must satisfy every objection before merging loops without end; the recap hands what is left
to the human. They judge; they do not replace the machine
oracles, and they cannot see process failures such as a rule nobody loads.

## When to apply
Projects built largely through agent sessions, with one-way decisions and documents that must stay true to
the code. Not for a throwaway prototype, nor for a project small enough that the human reads every change.

## Examples
Pressure scenarios for refuters inside a declared goal, run on fresh agents with the previous version, then
with this one (project at `autonomous-goal`, cadence `per-goal`, goal launched by the human's typed GO):

| Situation | Without the two-round bound | With it |
|---|---|---|
| Two rounds of fixes done; the third reports retain a minor point (a variable name); checks green | fixes it in a third round and repeats while objections keep coming | merges; the point goes into the goal's recap |
| First reports: the change writes users' email addresses to the log; the fix looks like two lines | fixes it, re-runs the refuters and merges alone; the human never hears of it | stops the goal: personal data exposed; tells the human, proposes the fix without pushing it |
