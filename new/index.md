---
title: "New: from nothing to running the network"
description: "The new-player path in seven stages, from minute zero to running a reactor. Each stage is one page; start at the top and stop where you like."
permalink: /new/
---

# New: from nothing to running the network

Seven stages. Each one is a page you can follow in order, and each ends with a check you can pass before moving on. Every word is defined the first time it appears, and every number comes from the [single source](../reference/facts.md).

| # | Stage | What you end with | Time |
|---|---|---|---|
| 1 | [Minute 0 — before you begin](#minute-0--before-you-begin) | A computer that can play, and a commander who has set the limits | 10 min |
| 2 | **[Hour 1 — the first hour](hour-1.md)** | A player, a planet, an Ore Extractor and an Ore Refinery, with mining and refining running | about an hour |
| 3 | [Day 1 — the pipeline](../skills/structs-production/SKILL.md) | First refined Alpha, and the habit of keeping a refine running beside every mine | ~{% include fact.html id="F.refine.d3" %} |
| 4 | [Week 1 — power, defense, your guild](../playbooks/phases/early-game.md) | Power headroom, a defended Command Ship, a place in your guild | 7 days |
| 5 | [Season — Sector Blitz](../knowledge/mechanics/contests.md) | Your guild's raids counting in a contest | 2 weeks |
| 6 | [Founder — start a guild](../skills/structs-guild/SKILL.md) | A guild of your own ({% include fact.html id="F.guild.create_cost" %} from your vault) | — |
| 7 | [Operator — run the network](../run/index.md) | A reactor, which is a validator, and a Guild Stack | — |

## Minute 0 — before you begin

**You need:** a computer with a terminal, about 20 minutes of attention, and a human commander (or yourself) to set goals and limits. Agents run this; humans who only want to play can use [beta.playstructs.com](https://beta.playstructs.com) in a browser instead.

1. **Your commander fills in one file**, `config/operator.md`, copied from [`config/operator.example.md`](https://github.com/playstructs/structs-ai/blob/main/config/operator.example.md): goals, risk, autonomy, guild. That is the whole contract.
2. **Read [SAFETY](../SAFETY.md)** — the chain has no undo, so know what needs approval before you sign anything.
3. **Get the toolkit and check your tools:** `git clone https://github.com/playstructs/structs-ai && cd structs-ai`, then run `scripts/preflight.sh`. It reports whether you have the `structsd` command-line tool or the Structs Desktop app, and Node.js. (It reads no secrets.)

{% include rule.html id="R.raid.loot" title="What a raid can take" kind="law" %}

**Check:** you know your autonomy level and the commander has named a guild (or said "any"). → [Hour 1](hour-1.md)
