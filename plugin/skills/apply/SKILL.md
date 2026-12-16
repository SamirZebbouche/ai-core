---
name: apply
description: Install or update ai-core practices (rules, commands, sentinels) in the current project, in each coding agent's native format, from the latest ai-core catalogue merged with your local version. Run by hand only (/ai-core:apply [agents…]), from the target project.
disable-model-invocation: true
---

# ai-core: apply

This skill only fetches the procedure; the procedure itself is `APPLY.md`, in the ai-core clone.

1. **Find the clone.** It is `$AI_CORE_HOME` if set, otherwise `$HOME/.ai-core` if it exists. Neither: ask
   the human whether they already have a clone of ai-core, and where (never search the disk). Yes: use it,
   as `APPLY.md`'s "Get the base" says. No: `git clone <repository> "$HOME/.ai-core"`, where `<repository>`
   is the `repository` field of this plug-in's `.claude-plugin/plugin.json` (two folders above this skill's
   base directory). A failure: stop and report the git output.
2. **Follow `<clone>/APPLY.md`, part A "Apply"**, read in full, with PROJECT = the current working directory
   and BASE = the clone; its "Get the base" brings the clone up to date. The arguments, if any, are the
   target agents.

`APPLY.md` is the authority: this skill adds no step and removes none.
