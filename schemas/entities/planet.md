---
description: "The Planet entity schema: core data, the map, starting properties, and the planet view the webapp exposes."
---

# Planet Entity Schema

- **Entity**: Planet
- **Endpoint**: `/structs/planet/{id}`
- **Last Updated**: 2026-12-22
{: .cx-spec}

---

## Planet Core Data

| Field | Type | Format | Pattern | Required | Description |
|-------|------|--------|---------|----------|-------------|
| id | string | entity-id | `^2-[0-9]+$` | Yes | Unique planet identifier in format `type-index` (e.g., `2-1` for planet type 2, index 1). Type 2 = Planet. |
| sector | string | uint64 | `^(127\|999\|44)$` | Yes | Assigned on-chain sector; no consensus combat/travel effect or player setter. LCD JSON uses a decimal string. |
| maxOre | string | | | Yes | Maximum ore capacity (string representation of integer, typically `5`) |
| creator | string | blockchain-address | | Yes | Blockchain address that created this planet |
| owner | string | entity-id | `^1-[0-9]+$` | No | Player ID who owns this planet, empty string if unowned. Format: `type-index` (e.g., `1-11` for player type 1, index 11). Type 1 = Player. |
| status | string | enum | `active` or `complete` | Yes | An exhausted home stays active until replacement by exploration |
| locationListStart | string | fleet ID | | No | First visitor. A nonempty queue blocks production submission |
| locationListCount | string | uint64 | | No | Visiting fleet count |
| locationListLast | string | fleet ID | | No | Last visitor |
| locationListExtra | string | uint64 | | No | Extra room in the visitor queue |
| name | string | | | No | Planet name |
| spaceSlots, airSlots, landSlots, waterSlots | string | uint64 | | Yes | Slot counts, typically `4` |
| raidOpening | object | WorkOpening | | No | v0.24.0. `startHeight` and base64 `header`. Read `raid-work` by fleet for the challenge and current target |

### Slot Arrays

Planets have four slot arrays (space, air, land, water), each containing 4 slots for structs. Each slot holds a struct ID in `type-index` format (e.g., `5-42` for struct type 5, index 42) or an empty string if unoccupied.

| Slot Array | Slots | Item Format | Pattern | Description |
|------------|-------|-------------|---------|-------------|
| space | 4 | entity-id | `^5-[0-9]+$` | Space slot array (struct IDs or empty strings) |
| air | 4 | entity-id | `^5-[0-9]+$` | Air slot array (struct IDs or empty strings) |
| land | 4 | entity-id | `^5-[0-9]+$` | Land slot array (struct IDs or empty strings) |
| water | 4 | entity-id | `^5-[0-9]+$` | Water slot array (struct IDs or empty strings) |

## Work and resources

Read `gridAttributes.ore` on the planet for buried Ore and on the player for stored Ore. Resolve occupied slots through the [struct query](../../api/queries/struct.md) to discover producers. A built rig may be unbound in `production-by-player`. Read the [rig and owner views](../../api/queries/production.md) for the actual job and lock.

The aggregate `planetAttributes` fields `blockStartOreMine`, `blockStartOreRefine`, `oreMiningActiveQuantity` and `oreRefiningActiveQuantity` mirror live production jobs. Each operation reports its activation height and quantity one, or zeroes when idle. The SQL planet map is a separate representation of the four slot arrays.

## Starting Properties

| Property | Default Value |
|----------|---------------|
| sector | Assigned 44, 127, or 999 |
| maxOre | 5 |
| spaceSlots | 4 |
| airSlots | 4 |
| landSlots | 4 |
| waterSlots | 4 |

## Planet View (view.planet)

The planet view provides computed fields beyond the base table:

| Field | Type | Description |
|-------|------|-------------|
| sector | smallint | Indexed chain sector: 0 (unassigned), 44, 127, or 999 |
| buried_ore | numeric | Ore still underground on the planet |
| available_ore | numeric | Stored ore of the planet's **owner**. This is what a raid can take |
| planetary_shield | integer | Total planetary shield value |
| defensive_cannon_quantity | integer | Number of Planetary Defense Cannons |
| repair_network_quantity | integer | Number of repair network structs |
| coordinated_global_shield_network_quantity | integer | CGSN count |
| low_orbit_ballistics_interceptor_network_quantity | integer | LOBI count |
| advanced_low_orbit_ballistics_interceptor_network_quantity | integer | Advanced LOBI count |
| lobi_network_success_rate_numerator | integer | LOBI interception rate numerator |
| lobi_network_success_rate_denominator | integer | LOBI interception rate denominator |
| orbital_jamming_station_quantity | integer | Orbital jamming station count |
| advanced_orbital_jamming_station_quantity | integer | Advanced orbital jamming count |
| block_start_raid | integer | Block at which current raid started |

## Planet Raid (structs.planet_raid)

Tracks active raid status per planet. Separate from the planet table.

| Field | Type | Description |
|-------|------|-------------|
| planet_id | varchar | Planet ID (PK) |
| fleet_id | varchar | Raiding fleet ID |
| status | varchar | Raid status such as `ongoing`, `shieldsVulnerable`, `raidSuccessful` or `attackerDefeated` |
| updated_at | timestamptz | Last status change |
| seized_ore | numeric | Ore seized during raid |

`seized_ore` offers a convenient at-a-glance figure on the raid record. For an **authoritative** count of ore stolen, derive it from `ledger` rows with `action = 'seized'` — the ledger is the source of truth for token movement and preserves 0-gram seizures (raids that reached the planet but took nothing). See [Planet_raid](../../knowledge/infrastructure/database-schema.md#structsplanet_raid).

## Relationships

| Relation | Entity | Schema |
|----------|--------|--------|
| owner | Player | [Player Entity Schema](player.md) |
| structs (in slots) | Struct | [Struct Entity Schema](struct.md) |
| raid | Planet Raid | `structs.planet_raid` |

## Verification

| Property | Value |
|----------|-------|
| Verified | Yes |
| Verified By | GameCodeAnalyst + DB verification |
| Verified Date | 2026-02-24 |
| Method | code-analysis + direct database inspection |
| Confidence | high |
| Code Reference | `x/structs/types/keys.go` (PlanetStartingOre = 5), `x/structs/keeper/planet_cache.go` |
| DB Reference | `structs.planet` (14 columns), `structs.planet_raid` (5 columns), `view.planet` (20 columns) verified |
| Verified Fields | maxOre, status, `gridAttributes.ore` (unmined ore), seized_ore (planet_raid) |

API response schema. Starting properties verified: maxOre=5, slots=4 each. For code-based field definitions with formulas, see [Structs Entity Definitions](../entities.md#planet).
