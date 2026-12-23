---
title: "Early game: the first eight days"
description: "Your first eight days in Structs, day by day: what to build, when to switch each rig on, how to guard the ore, and what the first gram of Alpha needs."
find: beginner, first day, first week, build order, what to build first
---

# Early game: the first eight days

The goal is one gram of Alpha in your vault and a routine you can repeat. With nothing missed, that takes eight days in a row:

| Day (UTC) | Extractor | Refinery |
|---|---|---|
| 1 and 2 | One step a day | Build it, if you have the power |
| 3 | Third step: **one stored ore** | Switch it on as soon as the ore lands, and do step 1 the same day |
| 4 to 7 | Keep going only if you can guard more ore | Steps 2 to 5 |
| 8 | Next step, if you are mining | Sixth step: **1 Alpha in your vault** |

A missed day starts that rig's count again, and losing the ore stops the Refinery. The days are the chain's: `structsd query structs production-window` gives the deadline.

> **Is the network on v0.23.0?** `scripts/preflight.sh` tells you. There are no days there: each proof pays by itself. Build and mine with [Hour 1's steps for v0.23.0](../../new/hour-1.md#on-v0230-steps-5-and-6). The order below still holds.
{: .cx-note }

## Produce

| Order | Build | Draw | Notes |
|---|---| ---: |---|
| 1 | Command Ship (type 1) | 50 W | You get it with your first planet. Check that it is on and your fleet is home |
| 2 | Ore Extractor (type 14) | 500 W | Land or water slot. Ready in seconds |
| 3 | Ore Refinery (type 15) | 500 W | Another land or water slot. Ready after 347 blocks, about 9 minutes |

Both rigs finish switched off. [Hour 1](../../new/hour-1.md) has every command.

**Power:** you draw 25 W yourself. One rig at a time needs 575 W in all, both at once 1,075 W. On v0.24.0 a rig stops drawing when its step lands, so with little power you do one step, then the other.

## Protect

Stored ore is the only thing a raid can take. In this order:

1. **Fleet home, Command Ship on.** While both hold, no raid can finish. This is most of your defense.
2. **Two ships in the Command Ship's ambit**, assigned with `struct-defense-set [defender-id] [command-ship-id]`. They block shots aimed at it.
3. **Then buildings, if you have the power:**

| Building | Draw | What it does |
|---| ---: |---|
| Orbital Shield Generator (16) | 200 W | Shield +25. A raid's proof takes longer |
| Ore Bunker (18) | 750 W | Shield +50. The same, for more power. It does not store ore |
| Planetary Defense Cannon (19) | 600 W | Hits back when someone attacks a building of yours. It does not protect the Command Ship |
| Jamming Satellite (17) | 600 W | Makes guided weapons miss your buildings some of the time |

**Do not raid while you hold ore.** Your own is open for as long as your fleet is away.

## Expand

When the first Alpha lands, [stake it](../../tokenomics/energy.md): a gram gives you about 960 W, and you can take it back later. That is the difference between running on your guild's share and running on your own.

Then add ships for the threats you have actually met. If you hold guild tokens, compare building with [buying one from a depot](../../knowledge/mechanics/fleet-depot.md).

## The daily routine

1. `scripts/assess.sh [player-id]`: online, unvisited, ore guarded?
2. Each rig that has ore to work on: switch on, compute, submit. [Production](/skills/structs-production/SKILL.html) has the steps.
3. Read back `creditedStep` and `payout`. A transaction hash is not income.
4. Write down what is next and when, in `memory/`.

## You are through when

- Both rigs run every day without help.
- Your first gram is in your vault.
- Your Command Ship has two defenders.
- You have the power for both rigs from sources you chose.

Next: [mid game](mid-game.md).
