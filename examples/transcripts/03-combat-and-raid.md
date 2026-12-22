---
title: "Transcript 03 — Combat and Raid"
description: "A full transcript of clearing a vulnerable planet's defenders and completing a raid, applying the levers that actually decide a fight."
---

# Transcript 03 — Combat and Raid

This worked example uses illustrative units and heights. The [combat skill](/skills/structs-combat/SKILL.html) covers targeting, the [intel skill](/skills/structs-intel/SKILL.html) covers scouting, and [SAFETY](../../SAFETY.md) defines the approval process.

## Scout and obtain a battle order

**Agent** — Planet `2-90` is the active home of player `1-260`. The player has three stored ore. The planet has one buried ore, an empty visitor queue and displayed shield 25. Their fleet is on station, but the Command Ship is offline. Our fleet `9-318` and Command Ship are online. Our stored ore balance is zero. Departure will expose our home.

**Commander** — You may move to `2-90`, fire at the hostile Tank `5-802` up to twice and submit one raid completion if at least two ore remain. Withdraw if their Command Ship comes online or ours takes damage. No other targets or automatic orders.

**Agent** — I’ll check position after movement. Our Battleship `5-901` can fire on land from space. Its unguided armour-piercing primary bypasses the Tank's reduction. That Tank cannot counter into space. I’ll verify other defenders separately.

```sh
structsd tx structs fleet-move --from ferro --gas auto --gas-adjustment 1.5 -- 9-318 2-90
```

## Read the opening before attacking

**Agent** — The move committed. Our fleet is away and front of the queue. The planet's `locationListStart` is `9-318`, and our forward link is empty.

```sh
structsd query structs fleet 9-318
structsd query structs planet 2-90
structsd query structs raid-work 9-318 -o json
```

| Job field | Illustrative value |
|---|---|
| `objectId`, `planetId` | `9-318`, `2-90` |
| `status` | `waiting` |
| `startHeight`, `firstLegalHeight` | 5,000,000 and 5,000,018 |
| `displayedShield`, `workRange` | 25 and 25 |

**Agent** — We have a challenge but the timing gate is closed. I can compute locally while checking the engagement. This worker signs nothing.

```sh
structsd tx structs planet-raid-compute --proof-only -- 9-318
```

## Resolve the fight

**Agent** — The Tank is a built 3 HP threat to our land Command Ship. No eligible defender can block or counter this attack. Our player has five charge and the target remains in reach.

```sh
structsd tx structs struct-attack --from ferro --gas auto --gas-adjustment 1.5 -- 5-901 5-802 primaryWeapon
```

**Agent** — Committed damage is two, leaving one HP. Our Command Ship is unharmed. The charge bar reset. After five more blocks I’ll check the authorization, target and power again before the second shot.

```sh
structsd query structs player 1-318
structsd query structs struct 5-802
structsd tx structs struct-attack --from ferro --gas auto --gas-adjustment 1.5 -- 5-901 5-802 primaryWeapon
```

**Agent** — The second shot destroyed the Tank. That exhausts the attack allowance. Removing a Tank has no effect on the raid opening. I’ll check the defender and live work again.

## Submit and verify

```sh
structsd query structs player 1-260
structsd query structs fleet 9-318
structsd query structs raid-work 9-318 -o json
```

**Agent** — The owner still has three ore. The Command Ships and queue satisfy the order. The job is `eligible`. I compared the base64 challenge from the query with the worker's hex challenge as bytes. The proof's unsigned score is within the current inclusive limit. I’ll submit once using the worker’s 64-character lowercase proof and decimal nonce.

```sh
structsd tx structs planet-raid-complete --from ferro --gas auto --gas-adjustment 1.5 -- 9-318 [proof] [nonce]
structsd query tx [transaction-hash]
structsd query structs fleet 9-318
structsd query structs player 1-318
structsd query structs production-by-player 1-318
```

**Agent** — The transaction committed with code zero. The raid event reports `raidSuccessful`, the theft event records three ore and fleet `9-318` is back on station automatically. We have three stored ore exposed. Today's refinery step is available. One ore converts to Alpha on the sixth consecutive daily credit under the default rules. The battle order is complete and no other transactions are pending.
