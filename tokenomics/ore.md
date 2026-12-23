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

A planet's 5 ore refine into 5 Alpha, one for one. When the last is mined, the planet is finished. You explore another and get 5 more, and **every struct left on the old planet is destroyed.**

Exploring costs no Alpha and there is always another planet, so the galaxy does not run out of ore. Your planet does. The limit on new Alpha is how fast people can work through it.

## How long it takes

A player can have one Extractor and one Refinery, so one mining job and one refining job at a time.

| | v0.24.0 | v0.23.0, until [the upgrade](../reference/upgrade-v0-24-0.md) |
|---|---|---|
| What sets the pace | Days. One step a day, and a missed day starts the count again | Hashing. The longer you wait, the less work the proof needs |
| Mine 1 ore | 3 daily steps in a row | One proof. An ordinary computer waits 2½ to 4 hours |
| Refine 1 Alpha | 6 daily steps in a row | One proof. An ordinary computer waits 4½ to 8 hours |
| Most one player can make | 1 Alpha every 6 days, or 61 a year | About 3 to 5 a day on an ordinary computer, and more with faster hashing |

The count also starts again if the rig is destroyed, and exploring a new planet destroys it. While an enemy fleet is at your planet you cannot hand in the day's work, so a blockade can cost you the count.

Mining is twice as fast as refining, so ore builds up unless you pause the Extractor.

This is the biggest change to the economy in v0.24.0. It turns the supply of new Alpha from a race between computers into something each player earns at the same speed.

## What one Alpha costs to make

On v0.24.0, from nothing but ore in the ground:

| It takes | How much |
|---|---|
| Structs | An Ore Extractor and an Ore Refinery |
| Power | 500 W for each rig, only while its daily step is under way |
| Time | 3 mining days and 6 refining days. They can overlap once you hold ore |
| Work | About 600 million hashes a step, so 5.4 billion for all nine |
| Risk | The ore is exposed from the moment it is mined until its refining is done: six days, or longer if other ore is ahead of it |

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
