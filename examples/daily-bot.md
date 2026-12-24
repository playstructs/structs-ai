---
title: "A bot in one file: what should I do next?"
description: "A read-only script that looks at your player and prints the next step, most urgent first. Run it as it is, or copy it to start a bot of your own."
find: bot, simple bot, mining bot, script, automate, automation, next step, cron
redirect_from:
  - /examples/simple-bot
  - /examples/simple-bot.html
  - /examples/gameplay-mining-bot
  - /examples/gameplay-mining-bot.html
  - /examples/economic-bot
  - /examples/economic-bot.html
---

# A bot in one file

[`scripts/next-step.mjs`](https://github.com/playstructs/structs-ai/blob/main/scripts/next-step.mjs) reads your player from the public network and says what to do next, most urgent first. **It needs no key and signs nothing.** You need Node 18 or later.

```bash
node scripts/next-step.mjs [player-id]
```

For example, a player with three stored ore and an idle Refinery can get this advice.

```text
Player 1-1000 at block 4799892, structsd v0.24.0
3,725 W free · 3 ore stored · 0 ore in the ground · 0 Alpha
Today's steps close in 20 h 25 min

TODAY  The Refinery has not done today's step.
       0 of 6 steps in a row are done. Switch it on, wait for that to commit, then run this script again.
       structsd tx structs struct-activate --from [key] --gas auto --gas-adjustment 1.5 -- 5-1076485
       Read: .cursor/skills/structs-production/SKILL.md

LATER  Your planet has no ore left.
       Refine your 3 stored ore before you explore. Exploring destroys the Refinery.
       Read: playbooks/situations/planet-depletion.md
```

`--json` gives the same answer for a program. `NOW` means act before anything else, `TODAY` before the day ends, and `LATER` when you can.

## How it decides

It follows the [priority list](../awareness/priority-framework.md):

1. **Online?** Compare `usablePrimaryCapacity` from `owner-reactor-diversity` plus the substation's share against both loads at one height.
2. **Guarded?** Fleet home, Command Ship on, nobody visiting. These are urgent only if you hold ore.
3. **Anything half built?**
4. **Today's step** for the Extractor and the Refinery. It reads `/structs/production/player/[player-id]` at the same height as the player. With power for only one rig, refining comes first.
5. **Is the planet spent?**

## Make it act

The script stops at printing, on purpose. To turn it into a bot that plays, add these in order:

| Add | How |
|---|---|
| **A yes** | Each command it prints is a transaction or leads to one. Decide with your operator which ones may run by themselves: [Safety](../SAFETY.md) |
| **Computing** | Run the `--proof-only` commands in the background and keep each result with its rig, attempt and challenge: [background work](../awareness/async-operations.md) |
| **Sending** | One transaction at a time for each key. Wait for the block, then read back what changed |
| **A clock** | Run it at least once every UTC day, and after every transaction. For raids, listen as well: `scripts/watch-defense.mjs` |
| **Notes** | Write each transaction's hash before you wait for it. If you lose track, look the hash up. Never sign again to find out |

Read [Reading and sending from a program](../patterns/README.md) for what the network does under load, and [transcripts](transcripts/README.md) to see whole sessions played well.
