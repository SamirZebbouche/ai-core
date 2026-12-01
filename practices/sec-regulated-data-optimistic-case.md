---
id: sec-regulated-data-optimistic-case
title: Regulated data, the optimistic case first
version: 1
delivery: on-demand
origin: personal practice, product installed by clients who are the data controllers, after options bent to avoid a ratification cost product value and round trips
description: Use when an option processes personal data whose lawfulness depends on a ratification only the client can give (a legal basis for special-category data such as biometrics or health, an impact assessment, its data protection officer's opinion) — build the optimistic case, give it a fallback that needs no ratification, write down what the client must ratify, and keep the full security rigour.
---

## Rule
When an item has an effective option that needs a ratification only the client can give, as the data
controller, and a weaker option that needs none:
- **Build the optimistic case first**: the effective option, on the assumption that the client ratifies.
  The ratification never gates the design, the order of construction or the code.
- **Give every such item a fallback that needs no ratification**, designed with the item and built under the
  same rigour. The client chooses it at installation: a setting read at start-up, refused when invalid, and
  logged without any content.
- **Write down what the client must ratify**, in the item's decision record and in its tracked item, so
  that the client chooses its mode knowingly.
- **Keep the security rigour on the optimistic case**: the data serves its stated purpose only, for a
  stated duration; it never reaches a log, an event, an exception, telemetry or an outbound call; it is
  bounded and deleted. Each guarantee is proven by a test that tries to break it.

A reviewer who meets such an option checks three things: the fallback exists, the ratification is written
down, the rigour holds. It does not propose to drop the optimistic case or to wait for an opinion.

## Why
Options bent to dodge a ratification lose what made the product worth having, and each new doubt reopens the
same debate. The law sets conditions to meet; whether a client meets them is that client's legal choice,
not the product's. The fallback keeps the product usable by a client who does not ratify, and the rigour
makes sure the optimistic case is safe to ratify.

## When to apply
Products installed and operated by clients who are the data controllers, for any processing whose
lawfulness depends on their ratification. Not for the project's own rules, which no client ratifies away:
sensitive content kept out of logs and outbound calls, the limits on test and trial data. Not a way around
an accepted decision record that forbids the optimistic case: that record is amended, and the amendment
ratified by the human, before any code.
