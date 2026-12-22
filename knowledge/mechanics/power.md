---
title: "Power: capacity, load, and online status"
description: "Fast formula card for capacity, load, and online status, plus struct power requirements and a new player's power budget."
redirect_from:
  - /patterns/decision-tree-power-management
  - /patterns/decision-tree-power-management.html
---

# Power card

Fast formula card for capacity, load, and online status. For the full system — units, infusion 96/4, substation `connectionCapacity` dilution, allocations, and the `GridCascade` offline cascade — see [Energy and load](energy.md). For workflows (infusing, wiring substations, offline recovery) see the [structs-energy skill](/skills/structs-energy/SKILL.html).

---

<div data-tool="power"><p><strong>Power board</strong> In a browser, this starts from your own power and shows what adding or switching off a struct would do. In a terminal: <code>structsd query structs player [player-id]</code>, then headroom = (capacity + connectionCapacity) - (load + structsLoad).</p></div>

> **Is the network on v0.23.0?** `scripts/preflight.sh` tells you. There, a producer has no daily booking. It draws its 500 W for as long as it is online.
{: .cx-note }

## Units

The chain stores power in milliwatts. 1 W = 1,000 mW and 1 kW = 1,000,000 mW. Base player draw is 25,000 mW. One gram is 1,000,000 ualpha. Actual generation depends on the infusion source, operating state, commission and diversity. See [energy units](energy.md#units).

---

## Core formulas

```
storedMargin = (capacity + capacitySecondary) - (load + structsLoad)
allocatable  = max(0, capacity - load)
```

| Term | Meaning |
|------|---------|
| `capacity` | Your own generation (infusions). The only capacity you can allocate **out**. |
| `capacitySecondary` | Received from a substation you're connected to (its `connectionCapacity`, computed from 90% of the substation's incoming power after outgoing load and sharing, capped by nonzero `connectionCapacityMaximum`). Not re-allocatable. |
| `load` | Power you've allocated out. |
| `structsLoad` | Player base draw + build reservations + passive draw of online units, including live production bookings. |

Read `gridAttributes` on `structsd query structs player [player-id]`. For `capacitySecondary`, follow `Player.substationId` to `structsd query structs substation [substation-id]` and read `gridAttributes.connectionCapacity`. Use the same committed height. An unconnected player receives zero. If the station query fails, resolve it before planning more load.

The stored margin is a diagnostic. The live check uses usable primary generation, validates the connected station and applies effective production load. Equality is enough to stay online but leaves zero headroom. `scripts/power-budget.sh` reports stored margins. Verify acceptance with the chain. Idle power does not accumulate.

## Struct power requirements

Each pending build reserves its own `buildDraw`. Completion releases that reservation. Most units go online immediately and take `passiveDraw`. **Ore Extractors and Ore Refineries finish offline** and take no passive draw until `struct-activate` commits. A purchased hull comes online on delivery and uses passive power directly.

| Struct | BuildDraw | PassiveDraw |
|--------|-----------|--------------|
| Ore Extractor | 500 W | 500 W |
| Planetary Defense Cannon | 600 W | 600 W |
| Ore Bunker | 750 W | 750 W |

Full draws: [Struct types](../entities/struct-types.md#complete-struct-type-table).

---

## New player power budget

With no outgoing allocations or other units, the standard setup has these loads. The starter Command Ship needs 50 W to come online.

| Current state | Load |
|---|---:|
| Player alone | 25 W |
| Player and online Command Ship | 75 W |
| Plus one rig under construction | 575 W |
| Both rigs built, neither active | 75 W |
| One rig booked or one build in progress | 575 W |
| Both rigs booked, both under construction, or one of each | 1,075 W |

With 575 W you can build sequentially and complete one daily step before activating the other rig. Leave headroom if your substation share can change. An Extractor needs buried ore and a Refinery needs stored ore at activation and completion.

Success releases the booking and locks the operation until the next window. At UTC rollover an expired booking also stops drawing power. Player and grid queries already reflect the release. **Do not subtract it again.** Deactivation cancels the attempt, so a reactivation needs a fresh proof. A visiting fleet blocks submission without freeing power or extending the deadline. Check `structsd query structs production-by-player [player-id]` before shedding load.

## Power states

| Entity | Online When |
|--------|-------------|
| Player | The native check finds usable capacity covers load |
| Struct | Check its effective online flag. Activation requires an intact, built unit, two charge and enough headroom for its passive draw. Producers also need an available operation and ore. |

A player can receive enough station power with zero personal generation. Likewise a positive `structsLoad` includes the base draw and does not prove that any particular struct can act.

## Increasing capacity

Consider a reactor infusion, generator infusion or energy agreement. Reactor withdrawals have a waiting period and stake carries validator risk. Generator infusion burns the Alpha. See [energy options](energy.md#increasing-your-own-capacity).

---

## See Also

- [Energy and load](energy.md) — Full energy system: units, infusion split, substations, allocations, the offline cascade
- [Building Mechanics](building.md) — Build power requirements
- [Struct types](../entities/struct-types.md) — Per-struct BuildDraw/PassiveDraw, limits
- [Resource Mechanics](resources.md) — Energy from Alpha Matter
- [structs-energy skill](/skills/structs-energy/SKILL.html) — Infusion, substations, offline recovery
