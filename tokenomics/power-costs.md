---
title: "What everything draws: power requirements"
description: "How much power a player, a ship, a rig and a whole planet need, and how many grams of Alpha keep each one running. Every struct type in one table."
find: energy requirements, power requirements, how much power, watts, draw, load, budget, cost to run, how much electricity, extractor power, refinery power
---

# What everything draws

**Power is the running cost of everything in Structs.** Nothing charges you Alpha to exist, build or fight. You need enough watts, all the time, for everything you have switched on.

## Common setups

"Alpha to run it" is what you would stake in one reactor, at the 0.96 kW a gram [you keep](energy.md#two-ways-to-turn-alpha-into-power). The Alpha is not used up.

| You have | Draw | Alpha to run it |
|---|---:|---:|
| A player and nothing else | 25 W | 0.03 g |
| Plus a Command Ship | 75 W | 0.08 g |
| Plus one rig working | 575 W | 0.6 g |
| Plus both rigs working | 1,075&nbsp;W | 1.12 g |
| Both rigs, a cannon and an Ore Bunker | 2,425&nbsp;W | 2.53 g |
| That, with three Tanks and three Starfighters | 2,950&nbsp;W | 3.07 g |

A guild's shared power often covers the first four. On v0.24.0 a rig draws only while its daily step is under way, so one at a time is enough: 575 W. On v0.23.0 a rig draws for as long as it is on.

## Try it with your own numbers

<div data-tool="power"><p><strong>Power board</strong> In a browser, this starts from your own power and shows what adding or switching off a struct would do. In a terminal: <code>structsd query structs player [player-id]</code>, then headroom = (capacity + connectionCapacity) - (load + structsLoad).</p></div>

## Every struct

A build reserves the same number of watts while it is under way as the finished struct draws when it is on.

| Struct | Draw | Alpha to run it | How many you can have |
|---|---:|---:|---|
| Command Ship | 50 W | 0.05 g | 1 |
| Pursuit Fighter | 60 W | 0.06 g | No limit |
| Frigate, Mobile Artillery, Tank, SAM Launcher | 75 W | 0.08 g | No limit |
| Starfighter, Destroyer | 100 W | 0.1 g | No limit |
| Cruiser | 110 W | 0.11 g | No limit |
| Stealth Bomber, High Altitude Interceptor, Submersible | 125 W | 0.13 g | No limit |
| Battleship | 135 W | 0.14 g | No limit |
| Orbital Shield Generator | 200 W | 0.21 g | No limit |
| Ore Extractor, Ore Refinery | 500 W | 0.52 g | 1 of each |
| Field Generator | 500 W | It makes power | 1 |
| Jamming Satellite, Planetary Defense Cannon | 600 W | 0.63 g | 1 of each |
| Ore Bunker | 750 W | 0.78 g | No limit |
| Continental Power Plant | 10,000&nbsp;W | It makes power | 1 |
| World Engine | 100,000&nbsp;W | It makes power | 1 |

"No limit" still means what fits: a planet and a fleet each have four slots in space, air, land and water. [Struct types](../knowledge/entities/struct-types.md) has every other figure.

## Other things that draw

| Thing | Draw |
|---|---|
| A ship in a guild's [Fleet Depot](../knowledge/mechanics/fleet-depot.md) (v0.24.0) | Four times what it draws in a fleet. A stored Tank is 300 W |
| Power you send to a substation | All of it, for as long as the allocation exists |
| Power you have [sold](providers.md) | All of it, until the agreement ends |

## If you run short

You go offline and cannot act: no attacks, no builds, nothing switched on. Your planetary cannon stops firing.

Structs that were already on stay on, so a Command Ship that was online still keeps your shields up. If it is switched off or destroyed, you cannot bring one back until you have power, and [stored ore](ore.md#why-ore-is-dangerous-to-hold) becomes easy to take.

If power you were passing on to others no longer fits, the chain cancels those allocations one at a time until it does.

[Offline](../playbooks/situations/offline.md) has the ways back.
