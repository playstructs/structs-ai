---
title: Mining bot example
description: Schedule independent mining and refining steps, handle a visiting fleet and reconcile a payout in the player vault.
---

# Mining Bot Example

A production scheduler checks two slots per player. Each slot can earn one credit per window. This example uses the default daily rules, a built Ore Extractor and a built Ore Refinery. Start with five buried Ore and zero stored Ore.

## Step 1: Find live work

```
structsd query structs player [player-id]
structsd query structs planet [planet-id]
structsd query structs production-window
structsd query structs production-by-player [player-id]
structsd query structs production [extractor-id]
structsd query structs production [refinery-id]
```

Resolve IDs from the active planet's occupied slots. An unbound slot can have a built rig. If construction is pending, check `build-work` before trying to [build another rig](/skills/structs-building/SKILL.html). Read the [window and slot fields](../api/queries/production.md).

## Step 2: Choose the next action

Run the following decision for each operation. Check the current rig again after every committed action, since both operations share player power, charge and stored Ore.

```text
if solvedToday: schedule a check in the next window
else if online and job exists: resume this attempt
else if activationBlocker is present: record the reason and wait for a relevant change
else if power or charge is insufficient: wait or resolve capacity
else: request activation for this rig
```

Mining requires buried Ore. Refining requires stored Ore. Check both on activation and submission. The first window only has mining input.

```
structsd tx structs struct-activate --from [key] --gas auto --gas-adjustment 1.5 -- [extractor-id]
```

Wait for a successful commit. Requery the extractor and save its attempt, day, step, challenge, first legal height and exclusive deadline.

## Step 3: Prepare and submit

```
structsd tx structs struct-ore-mine-compute --proof-only --from [key] --gas auto -- [extractor-id]
```

Keep the result for this attempt. Recheck the live challenge and empty submission blocker, including the height after activation. Confirm enough time remains for inclusion. Follow [approval and signing conventions](/skills/conventions.html).

```
structsd tx structs struct-ore-mine-complete --from [key] --gas auto --gas-adjustment 1.5 -- [extractor-id] [proof] [nonce]
structsd query tx [tx-hash]
```

Record the committed code, production result action, credited step and payout. For the first credit, expect step 1, no payout and an offline extractor. Schedule another activation for the next window.

## Step 4: Schedule the first payout

With the default rules and no interruptions, the following schedule minimizes the time from the first stored Ore to starting refinement. This example pauses mining after the first payout to limit exposure.

| Window | Mining credit | Refining credit | Stored Ore after settlement |
|--------|---------------|-----------------|-----------------------------|
| 1 | 1 of 3 | No input | 0 |
| 2 | 2 of 3 | No input | 0 |
| 3 | 3 of 3, payout | 1 of 6 after mining commits | 1 |
| 4–7 | Idle | 2 through 5 of 6 | 1 |
| 8 | Idle | 6 of 6, payout | 0 |

Each refining step starts with a separate activation. Wait for activation to commit, prepare a proof and check its live attempt before submitting.

```
structsd tx structs struct-activate --from [key] --gas auto --gas-adjustment 1.5 -- [refinery-id]
structsd query structs production [refinery-id]
structsd tx structs struct-ore-refine-compute --proof-only --from [key] --gas auto -- [refinery-id]
structsd tx structs struct-ore-refine-complete --from [key] --gas auto --gas-adjustment 1.5 -- [refinery-id] [proof] [nonce]
```

On the final credit, confirm `payout=true`, `EventAlphaRefine`, one less stored Ore and a vault credit of 1,000,000 ualpha. The credit can fund an authorized infusion. See [resource mechanics](../knowledge/mechanics/resources.md).

## Error Handling

- **Blockade** — a visitor blocks submissions even with shields up. Keep working with `--proof-only` and recheck the same attempt after departure. The deadline still applies.
- **Ore stolen** — stop submitting refinement until stored Ore is available. Retain a live candidate for the same attempt only.
- **Window ends** — drop the expired proof. Check projected power and streak progress. A missed window breaks the streak.
- **Unknown broadcast** — reconcile committed state before retrying. A running process, a local proof and a transaction hash are distinct from step credit.
- **Destroyed rig** — check the owner lock and planet before rebuilding. Destruction clears streak progress.

See the [production skill](/skills/structs-production/SKILL.html) for the full procedure and [work mechanics](../knowledge/mechanics/hashing.md) for proof eligibility.
