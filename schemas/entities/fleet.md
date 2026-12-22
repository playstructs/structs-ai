---
description: "The Fleet entity schema: core data, the structs it carries, status values, and its relationships."
---

# Fleet Entity Schema

- **Entity**: Fleet
- **Endpoint**: `/structs/fleet/{id}`
{: .cx-spec}

---

## Fleet Core Data

| Field | Type | Format | Pattern | Required | Description |
|-------|------|--------|---------|----------|-------------|
| id | string | entity-id | `^9-[0-9]+$` | Yes | Unique fleet identifier in format `type-index` (e.g., `9-11` for fleet type 9, index 11). Type 9 = Fleet. |
| owner | string | entity-id | `^1-[0-9]+$` | Yes | Player ID who owns this fleet. Format: `type-index` (e.g., `1-11` for player type 1, index 11). Type 1 = Player. |
| locationType | string | objectType | `planet` | Yes | What `locationId` refers to |
| locationId | string | entity-id | `^2-[0-9]+$` | Yes | Planet the fleet is at. When the fleet is away, this is the planet it is visiting |
| locationListForward, locationListBackward | string | entity-id | `^9-[0-9]+$` | No | Neighbours in the planet's visitor queue |
| space, air, land, water | array of strings | entity-id | `^5-[0-9]+$` | Yes | Struct IDs by ambit slot, empty string for an open slot |
| spaceSlots, airSlots, landSlots, waterSlots | string | uint64 | | Yes | Slot counts, typically `4` |
| commandStruct | string | entity-id | `^5-[0-9]+$` | No | Command Ship, empty string if there is none |
| status | string | | | No | Fleet status (see Status Values below) |

## Fleet Structs

There is no single `structs` field. Join the four slot arrays and `commandStruct`, and skip the empty strings.

## Status Values

| Status | Description |
|--------|-------------|
| onStation | Fleet at its owner's home planet, can build there |
| away | Fleet away from home, cannot build on the home planet |

## Relationships

| Relation | Entity | Schema |
|----------|--------|--------|
| owner | Player | [Player Entity Schema](player.md) |
| planet | Planet | [Planet Entity Schema](planet.md) |
| structs | Struct | [Struct Entity Schema](struct.md) |

## Verification

| Property | Value |
|----------|-------|
| Verified | Yes |
| Verified By | GameCodeAnalyst |
| Verified Date | 2026-12-22, live v0.23.0 replies and the v0.24.0 proto files |
| Method | code-analysis |
| Confidence | high |
| Code Reference | `x/structs/types/fleet.pb.go`, `x/structs/keeper/fleet_cache.go` |
| Verified Fields | all |

API response schema. Status values verified. For code-based field definitions with movement requirements, see [Structs Entity Definitions](../entities.md#fleet).
