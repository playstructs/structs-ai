---
description: "The Struct entity schema: core data, grid attributes, status values, and its relationships to planets and fleets."
---

# Struct Entity Schema

- **Entity**: Struct
- **Endpoint**: `/structs/struct/{id}`
- **Last Updated**: 2026-12-22
{: .cx-spec}

---

## Struct Core Data

| Field | Type | Format | Pattern | Required | Description |
|-------|------|--------|---------|----------|-------------|
| id | string | entity-id | `^5-[0-9]+$` | Yes | Unique struct identifier in format `type-index` (e.g., `5-42` for struct type 5, index 42). Type 5 = Struct. |
| owner | string | entity-id | `^1-[0-9]+$` | Yes | Player ID who owns this struct. Format: `type-index` (e.g., `1-11` for player type 1, index 11). Type 1 = Player. |
| type | string | uint64 | | Yes | Catalog type ID, such as `14` for the Ore Extractor |
| locationType | string | objectType | `planet` or `fleet` | Yes | Location class |
| locationId | string | entity-id | | Yes | Planet or fleet ID |
| operatingAmbit | string | enum | | Yes | `land`, `water`, `air` or `space` |
| slot | string | uint64 | | Yes | Index in the ambit’s slot array |
| index | string | uint64 | | Yes | Struct index number |
| creator | string | blockchain-address | | Yes | Address that signed the build |
| buildOpening | object | WorkOpening | | No | v0.24.0. Start height and base64 header when a build opening exists. A v0.23.0 network does not send it |

The [single struct query](../../api/queries/struct.md) returns `Struct`, `structAttributes`, `gridAttributes` and `structDefenders`. The instance’s `type` links to the catalog. Read [build-work](../../api/queries/production.md#build-and-raid-openings) for the current proof target.

## Struct attributes

`structAttributes` sits beside `Struct` in the single struct query, and holds what changes:

| Field | Type | Meaning |
|---|---|---|
| `health` | string | Health left |
| `status` | string | The bitmask below |
| `isMaterialized`, `isBuilt`, `isOnline`, `isHidden`, `isDestroyed`, `isLocked` | boolean | The same bits, already read for you |
| `protectedStructIndex` | string | The struct this one guards, as an index: `1034650` is `5-1034650`. `0` means none |
| `blockStartBuild`, `blockStartOreMine`, `blockStartOreRefine` | string | The block each clock started. `0` means it is not running |

`structDefenders` lists the structs guarding this one.

## Status Values

`structAttributes.status` is a bitmask. Materialized is 1, Built is 2, Online is 4, Hidden is 16 and Destroyed is 32. For example, 3 means materialized and built offline. 7 includes Online. Check Destroyed even if the ID still appears in a slot awaiting cleanup.

Extractors and refineries finish offline. A current production job supplies their effective Online state. Expiry clears that bit and releases their effective draw. Read [production](../../api/queries/production.md) for step, attempt and deadline.

## Destroyed Fields

A SQL projection can expose `is_destroyed` and `destroyed_block`. For gameplay check the chain status attribute. A destroyed rig loses streak progress. Its owner's solved lock still applies for the rest of the window.

## Relationships

| Relation | Entity | Schema |
|----------|--------|--------|
| owner | Player | [Player Entity Schema](player.md) |
| type | StructType | [StructType Entity Schema](struct-type.md) |
| location (planet) | Planet | [Planet Entity Schema](planet.md) |
| location (fleet) | Fleet | [Fleet Entity Schema](fleet.md) |

## Verification

| Property | Value |
|----------|-------|
| Verified | Yes |
| Verified By | GameCodeAnalyst + DB verification |
| Verified Date | 2026-02-24 |
| Method | code-analysis + direct database inspection |
| Confidence | high |
| Code Reference | `x/structs/types/struct.pb.go`, `x/structs/keeper/struct_cache.go` |
| DB Reference | `structs.struct` table (13 columns verified against live database) |
| Verified Fields | id, index, type, creator, owner, location_type, location_id, operating_ambit, slot, is_destroyed, destroyed_block |

API response schema. For code-based field definitions with power draw, charge costs, and formulas, see [Structs Entity Definitions](../entities.md#struct).
