---
id: lang-conversation-and-code
title: Languages of conversation, code and messages
version: 3
delivery: always
origin: personal practice, distilled from day-to-day work with coding agents on business and game projects
description: Use in every exchange and every file — follow the project's declared languages for conversation, code, technical messages and user-facing text, and name things with the domain's ubiquitous language.
---

## Rule
Each project **declares its languages** in its "In this project" section, and the agent follows them:
the conversation, the code (identifiers and comments), technical messages (logs, exceptions,
configuration errors), and text read by end users. The conversation language covers **every** message to
the human, short progress lines between tool calls included, not only the summaries. In every project:
- name things with the domain's **ubiquitous language**: no home-made synonyms; a missing term is added to
  the project's glossary in the same commit as the code that introduces it;
- **user-facing text stays translatable**: gathered in few places, never scattered through the logic, even
  before any localisation system exists.

## Options
- **Conversation**: the human's language (default: the language they write in).
- **Code and comments**: English (default), or the team's language when the team decides so (for example,
  comments or test names in the team's language).
- **Technical messages**: English (default) — they address developers, even when they end up on screen.
- **User-facing text**: hard-coded in one language while no localisation is needed (YAGNI), or a
  localisation system from the start when translation is certain. Record the trigger for setting it up.

## Why
The conversation is for thinking, so it belongs in the human's language; the short lines written fast
between two tool calls are the first to slip into another one. A mixed codebase is harder to
search and to hand over; technical messages are read by developers, not users. User-facing strings
scattered through the logic make later localisation a rewrite, while gathering them costs nothing. One name
per domain concept keeps code, tests and conversation aligned.

## When to apply
Always. The defaults hold until the project declares otherwise.
