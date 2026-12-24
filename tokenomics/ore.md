---
title: "Ore: how new Alpha gets made"
description: "Ore in the economy: five per planet, how it is mined and refined into Alpha, how long that takes, what it costs in power, and when a raid can take it."
find: ore, mining, refining, raid, buried ore, stored ore, how is alpha made, emission, issuance, ore somewhere safe, ore safe, protect my ore
---

# Ore

**Ore is the only thing Alpha is made from, and the only thing a raid can take.** It is a number on your player and your planet. It is not a coin, so it cannot be sent, sold or moved to another chain.

## Three states

| State | Where the chain keeps it | Safe? |
|---|---|---|
| Buried | On the planet. Every new planet has exactly 5 | Yes. Nobody can reach it but the owner |
| Stored | On the player who mined it | **No.** A successful raid takes all of it |
| Refined | It is gone. You have 1 Alpha in your [vault](vaults.md) instead | Yes |

The first two have the same name when you read them. `gridAttributes.ore` on a planet is buried ore. On a player it is stored ore.

## One planet is worth five Alpha

A planet's 5 ore refine into 5 Alpha, one for one. Once the last is mined, you can stay and finish refining. Exploring a replacement gives you 5 more and **destroys every planetary struct you leave behind.**

Exploring costs no Alpha and there is always another planet, so the galaxy does not run out of ore. Your planet does. The limit on new Alpha is how fast people can work through it.

## How long it takes

A player can have one Extractor and one Refinery, so one mining job and one refining job at a time.

Each slot earns at most one credit in a UTC day. A credit must land in a block before the window closes. Check the exact deadline and rules with `structsd query structs production-window`.

| Operation | Consecutive daily credits | Result |
|---|---:|---|
| Mine | 3 | One buried ore becomes one stored ore |
| Refine | 6 | One stored ore becomes 1,000,000 `ualpha` in your vault |

**Starting with no stored ore, the first Alpha can arrive on day 8.** The third mining credit on day 3 gives you the ore for your first refining credit that same day. With ore available, the refinery can then pay out once every six days. Mining at full speed produces twice as much ore as one refinery can consume.

Missing a full day or losing a rig breaks that operation's streak. A visiting fleet blocks submission even while shields hold. Exploration destroys the rigs on the planet you leave, so finish any refining streak you want to keep before you explore.

## What one Alpha costs to make

| It takes | How much |
|---|---|
| Structs | An Ore Extractor and an Ore Refinery |
| Power | 500 W for each rig, only while its daily step is under way |
| Time | 3 mining days and 6 refining days. They can overlap once you hold ore |
| Work | About 600 million hashes a step, so 5.4 billion for all nine |
| Risk | Stored ore remains exposed until the refining payout, including all six refining windows |

It costs no Alpha. Someone with a free account and enough power from their guild can start from zero.

## Why ore is dangerous to hold

Stored ore is the reason people raid. While it sits on your player, a raider who gets past your shields takes all of it, refinery running or not. Refining is the only way to put it out of reach.

So the economy has a pinch in the middle: value is safe underground and safe in a vault, and exposed on the way between. [Defense](../knowledge/mechanics/defense.md) covers how to hold on to it, and [what a raid can take](../play/faq.md) answers the common worry.

## Read it yourself

Ore still in a planet, and ore a player is holding:

```bash
structsd query structs planet [planet-id]
```

```bash
structsd query structs player [player-id]
```

To do it rather than read about it: [Mine and refine](/skills/structs-production/SKILL.html).
