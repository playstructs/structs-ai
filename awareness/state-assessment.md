---
title: Assess your position
description: "What to check at the start of every session, in order, with the command and the Desktop call for each, and what the answers mean."
find: assess, status, check my state, how am i doing, where do i stand
---

# Assess your position

Run these checks in order at the start of a session. Stop at the first bad answer and fix that before you go on.

```bash
node scripts/next-step.mjs [player-id]   # what to do now, most urgent first
scripts/assess.sh [player-id]            # your numbers, at one block
```

In Structs Desktop, `structs_dashboard` gives the same picture and takes no arguments. For one row at a time, call `structs_intel`: `power_forecast {struct_type}` for row 1; `scout {location_id}` for row 2; `query {type: "fleet", id}` for row 3; `forecast {player}` for row 4; `query {type: "planet", id}` for row 5; `economy_status` for row 6.

| # | Question | `structsd query structs …` | Good | If not |
|---|---|---|---|---|
| 1 | **Can I act?** | `player [player-id]` and `substation [substation-id]` | `capacity` plus the substation's `connectionCapacity` is at least `load + structsLoad` | [Offline](../playbooks/situations/offline.md) |
| 2 | **Is anyone here?** | `planet [planet-id]` | `locationListStart` is empty | [Under attack](../playbooks/situations/under-attack.md) |
| 3 | **Is my ore guarded?** | `fleet [fleet-id]`, then `struct [command-ship-id]` | No `status: away` line (nothing is printed while it is home), and its Command Ship is online | Bring it home, or switch it on |
| 4 | **Is today's step done?** | `production-by-player [player-id]` | `solvedToday` for each rig that has ore to work on | [Production](/skills/structs-production/SKILL.html) |
| 5 | **How much ore is left?** | `planet [planet-id]`: `gridAttributes.ore` is buried ore | Above 0 | [Planet running out](../playbooks/situations/planet-depletion.md) |
| 6 | **What can I spend?** | `vault [player-id]`, then the bank balance of that address | Enough for what you plan next | [Short of resources](../playbooks/situations/resource-scarce.md) |

On v0.23.0 there is no `production-by-player`. Check that each rig is online and has a job running instead.

Desktop calls take the name as `query` and the rest as `args`: `structs_intel {query: "scout", args: {location_id: "2-117"}}`. Every query is on the [Structs Desktop](../knowledge/infrastructure/structs-desktop.md#structs_intel-queries) page.

## Reading the numbers

- **Headroom** is `(capacity + connectionCapacity) - (load + structsLoad)`. The chain counts in milliwatts, so 500,000 is one rig. A guild-powered player has a `capacity` of 0, which is normal.
- **The useful test is the next thing you want to switch on.** A rig needs 500 W. A Command Ship and both rigs at once need 1,075 W with your own 25 W. [What everything draws](../tokenomics/power-costs.md) has the rest.
- **Stored ore is on the player, buried ore is on the planet.** Both are `gridAttributes.ore`. A missing key means 0. Only stored ore can be stolen.
- **Charge** is the current block height minus `lastAction`. It is one bar for the whole player. A missing `lastAction` means a full bar.
- **Your Alpha is in your vault**, not on your signing key: `playerInventory.rocks` on the player is the same number.
- **A good reading is not a promise.** The chain checks again when you sign, so confirm the committed result.

## Next

Nothing wrong? [Set priorities](priority-framework.md), then look for [opportunities](opportunity-identification.md). To be told when something changes, [watch for threats](threat-detection.md).
