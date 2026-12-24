---
title: "Planet mechanics: explore and deplete"
description: "Planet lifecycle: exploring, charting, starting properties and ore depletion. Exploring a new planet completes the old one and destroys its structs."
redirect_from:
  - /visuals/spatial/coordinate-system
  - /visuals/spatial/coordinate-system.html
---

# Planets

**A planet has 5 ore and 16 slots, and you hold one at a time.** At 0 ore nothing happens until you explore. Then every struct on the old planet is destroyed.

<div data-tool="planet"><p><strong>Your planet</strong> In a browser, this shows your own planet's sixteen slots, live, and explores your first one. In a terminal: <code>structsd query structs planet [planet-id]</code>.</p></div>

## Planet Lifecycle

| Status | Condition |
|--------|-----------|
| active | Current home, including a home with zero buried Ore |
| complete | Ore was 0 and the owner explored a new planet |

---

## Ore Depletion

When planet ore reaches 0, nothing happens on its own: the planet stays `active`, your structs stay where they are, and stored ore can still be raided. Mining has nothing left to take. The planet is completed only when you run `planet-explore` (`AttemptComplete`, called only from `msg_server_planet_explore.go`). At that moment:

- Planet status becomes `complete`; the planet keeps its `owner` stamp and stays in the store, but it is **unreachable**: `fleet-move` refuses it as a destination and no raid can target it
- All structs on the planet are destroyed
- All fleets there, including raiders in the queue, are sent away
- Your fleet moves to the new planet

**Strategy options before depletion**: Refine the last stored ore before you explore, and accept that planet structs are lost at explore and must be rebuilt on the new planet. Because nothing is destroyed until you explore, you choose the moment.

---

## Starting Properties

| Property | Value |
|----------|-------|
| maxOre | 5 |
| spaceSlots | 4 |
| airSlots | 4 |
| landSlots | 4 |
| waterSlots | 4 |

All newly explored planets start with identical properties.

---

## Exploration

- Creates new planet with fresh ore and slots
- Fleet moves to new planet
- Optional planet name at explore time: `planet-explore [player-id] [name]` — validated before explore burns state (same rules as `MsgPlanetUpdateName`)
- Explore does not consume the player's charge bar
- Old planet is completed and its planet structs are **destroyed** (explore requires the current planet's ore to be 0, then completes it)
- Query the new planet after exploration to read its slots and remaining Ore
- **Requirement (existing players)**: Current planet must have 0 ore before exploring (otherwise `has_ore`) AND the fleet must be `onStation` at the current planet, not `away`. Recall the fleet first if needed via `fleet-move`.
- **Requirement (first-time players)**: No fleet check applies — a brand-new player with no current planet can call `planet-explore` immediately after creation. The chain only enforces the fleet/ore checks for players who already own a planet.
- **Requirement (everyone)**: The player must be online (load within capacity), including for the first explore.
- **Ownership**: One planet per player at a time

---

## Production on the home planet

The [production views](../../api/queries/production.md) track two owner slots. A miner requires buried Ore, while a refinery requires the owner's stored Ore. Both checks apply at activation and submission. An exhausted active planet still supports refining. Exploring a replacement destroys the producers and clears their streaks. Any credit already earned this window still counts toward the owner lock.

## What a raid can do here

- **It takes stored ore, all of it, and nothing else.** Ore still in the ground and Alpha in your vault are out of reach. Both kinds of ore read as `gridAttributes.ore`: on the **player** it is stored, on the **planet** it is buried.
- **It works only while your guard is down:** no Command Ship, or it is off, destroyed or away with the fleet. The planet's shield number only sets how hard the raider's proof is.
- **A visitor blocks mining and refining submissions even with the guard up.** You can activate eligible rigs, compute and save a valid solution. The deadline keeps running.
- **Destroying the raider's Command Ship** sends the whole fleet home.
- **A Jamming Satellite** gives your planetary structs a one-in-three chance to evade guided fire across ambits while you and the satellite are online. Unguided shots get through.

[Combat](combat.md#what-a-raid-does) has the full rules, and [Defense](defense.md) the short version. If it is happening now: [Under attack](../../playbooks/situations/under-attack.md).

---

## Sectors

Every planet has a `sector` of **127**, **999**, or **44**, assigned at creation with equal probability per draw. Assignment is deterministic from the block AppHash and planet ID; it does not guarantee an evenly divided population. There is no player action to select or change it. Sector has no effect on combat, mining, travel, or permissions.

Read `Planet.sector` from the individual chain query, or `sector` on records in the list query and `EventPlanet`. It is a uint64, encoded as a decimal string in LCD JSON. Genesis import preserves assigned sectors and assigns records with zero sector; nonzero values outside the three-sector set are invalid.

See the [Sector Blitz contest guide](contests.md) for the official schedule, scoring
and sector rankings.

The Guild Stack [Influence contest projection](../../api/webapp/influence.md) can
use planet sectors as scoring areas. Those scoring rules do not alter consensus
combat, mining, travel, or permissions.

---

## See Also

- [Resource Mechanics](resources.md) — Ore mining, planet starting ore
- [Fleet](fleet.md) — Exploration, fleet movement
- [Combat](combat.md) — Raids, planet defense
- [Objects and their fields](../../schemas/records.md) — Planet entity, ownership rules
- [Planet Query Endpoints](../../api/queries/planet.md) — Planet query endpoints
- [How values are written](../../schemas/records.md#how-values-are-written) — Planet ID format (2-{index})
