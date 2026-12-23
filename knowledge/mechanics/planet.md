---
title: "Planet mechanics: explore and deplete"
description: "Planet lifecycle: exploring, charting, starting properties and ore depletion. Exploring a new planet completes the old one and destroys its structs."
redirect_from:
  - /visuals/spatial/coordinate-system
  - /visuals/spatial/coordinate-system.html
---

# Planets

What a planet gives you, how it runs out of ore, and what happens to everything on it when you leave.

---

## Planet sectors

Every planet has a `sector` of **127**, **999**, or **44**, assigned at creation with equal probability per draw. Assignment is deterministic from the block AppHash and planet ID; it does not guarantee an evenly divided population. There is no player action to select or change it. Sector has no effect on combat, mining, travel, or permissions.

Read `Planet.sector` from the individual chain query, or `sector` on records in the list query and `EventPlanet`. It is a uint64, encoded as a decimal string in LCD JSON. Genesis import preserves assigned sectors and assigns records with zero sector; nonzero values outside the three-sector set are invalid.

See the [Sector Blitz contest guide](contests.md) for the official schedule, scoring
and sector rankings.

The Guild Stack [Influence contest projection](../../api/webapp/influence.md) can
use planet sectors as scoring areas. Those scoring rules do not alter consensus
combat, mining, travel, or permissions.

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
- All fleets there, including raiders in the queue, are sent away (peace deal)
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

## Charting

- Planet attributes queryable via `planet_attribute` endpoints
- Resource charting informs mining strategy

---

## Production on the home planet

The [production views](../../api/queries/production.md) track two owner slots. A miner requires buried Ore, while a refinery requires the owner's stored Ore. Both checks apply at activation and submission. An exhausted active planet still supports refining. Exploring a replacement destroys the producers and clears their streaks. Any credit already earned this window still counts toward the owner lock.

## Raid Vulnerability

A visiting fleet blocks production submission even if shields remain up. The production deadline keeps advancing. For actual raid eligibility, query `raid-work` with the visiting fleet ID. It reports the displayed shield and its separate work range. A queue promotion requires a fresh fleet challenge.

- **What gets stolen**: The player's `storedOre` (`StoredOreAttributeId` on the **player** object). Raids seize ore from the player who owns the planet, not from the planet itself.
- **What is NOT at risk**: The planet's unmined `buriedOre` (`BuriedOreAttributeId`, still in the ground). LCD payloads may label both as `gridAttributes.ore` — they are different attributes on different objects. Unmined ore can only be extracted by an Ore Extractor — raiders cannot touch it.
- Once ore is refined into Alpha Matter, it is cryptographically secure and cannot be stolen.
- **Fleet/CMD gate the raid, not the shield number.** Raidability is `IsDefenderCommandStructVulnerable()` (no fleet / fleet off-station / no CMD ship / CMD destroyed / CMD offline). The displayed shield value only sets raid PoW difficulty. A planet can only be raided to completion while that predicate is true (`shieldsVulnerable` is the status name for an open gate). The Command Ship defends the home planet only while the fleet is on station; an off-station fleet (for example, one you sent away to raid) opens **your** gate. Keeping the fleet on station with the Command Ship online — and well defended — is the primary raid defense. See the raid phases in [Combat](combat.md#raid-phases-and-shields_vulnerable).
- **A raid only steals ore**: A successful raid seizes **all** `storedOre` and nothing more — it does not destroy the player or their structs. Settlement is atomic at `MsgPlanetRaidComplete`; there is no partial-loot or refund. Killing the defender's Command Ship opens the `shieldsVulnerable` window that lets the raid complete; if the defender restores or rebuilds the Command Ship before completion, the raid is rejected (`shields_active`). The `trigger_raid_defeat_by_destruction` property defeats an attacking fleet: if the **raider's** Command Ship is destroyed while away from home, the raiding fleet is defeated (`attackerDefeated`). See [What a raid does](combat.md#what-a-raid-does).
- **Planetary defense beyond shields**: The Jamming Satellite struct provides a low-orbit ballistic interceptor network that can **evade incoming _guided_ ordnance aimed at planetary structs on their own planet, regardless of ambit** (`evadedByPlanetaryDefenses`); unguided ordnance passes through untouched. See [Other Planetary Defense Structs](combat.md#other-planetary-defense-structs).
- **Seized ore tracking**: The `planet_raid` table includes a `seized_ore` field that records the amount of ore stolen from the player during a raid.
- See [Combat](combat.md), [Resource Mechanics](resources.md)

---

## See Also

- [Resource Mechanics](resources.md) — Ore mining, planet starting ore
- [Fleet](fleet.md) — Exploration, fleet movement
- [Combat](combat.md) — Raids, planet defense
- [Structs Entity Definitions](../../schemas/entities.md) — Planet entity, ownership rules
- [Planet Query Endpoints](../../api/queries/planet.md) — Planet query endpoints
- [Structs Data Format Specifications](../../schemas/formats.md) — Planet ID format (2-{index})
