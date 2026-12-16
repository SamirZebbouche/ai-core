---
name: choices
description: Review one by one the choices of the current project (the ai-core choice practices it has installed: git autonomy level, orchestrator lock, review cadence, mutation testing trigger, languages…) so the human confirms or changes each. Run by hand only (/ai-core:choices), from the target project; /ai-core:apply offers it at the end of every run.
disable-model-invocation: true
---

# ai-core: choices

This skill only fetches the procedure; the procedure itself is `CHOICES.md`, in the ai-core clone.

1. **Find the clone.** It is `$AI_CORE_HOME` if set, otherwise `$HOME/.ai-core` if it exists. Neither: ask
   the human whether they already have a clone of ai-core, and where (never search the disk). Yes: use it,
   as `APPLY.md`'s "Get the base" says. No: `git clone <repository> "$HOME/.ai-core"`, where `<repository>`
   is the `repository` field of this plug-in's `.claude-plugin/plugin.json` (two folders above this skill's
   base directory). A failure: stop and report the git output.
2. **Follow `<clone>/CHOICES.md`**, read in full, with PROJECT = the current working directory and BASE = the
   clone. It brings the clone up to date through `APPLY.md`'s "Get the base".

`CHOICES.md` is the authority: this skill adds no step and removes none.
