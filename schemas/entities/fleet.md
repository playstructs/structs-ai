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
| planetId | string | entity-id | `^2-[0-9]+$` | No | Planet ID where fleet is located, empty string if away. Format: `type-index` (e.g., `2-1` for planet type 2, index 1). Type 2 = Planet. |
| status | string | | | No | Fleet status (see Status Values below) |

## Fleet Structs

The `structs` field is an array of struct IDs belonging to this fleet. Each entry is an entity-id string matching pattern `^5-[0-9]+$` (e.g., `5-42` for struct type 5, index 42).

## Status Values

| Status | Description |
|--------|-------------|
| onStation | Fleet at planet, can build on planets |
| away | Fleet away from planet, cannot build on planets |

## Relationships

| Relation | Entity | Schema |
|----------|--------|--------|
| owner | Player | [Player Entity Schema](player.md) |
| planet | Planet | [Planet Entity Schema](planet.md) |
| structs | Struct | [Struct Entity Schema](struct.md) |

## Verification

| Property | Value |
|----------|-------|
| Verified | Check live response fields against the pinned protobuf definitions |
| Verified By | GameCodeAnalyst |
| Verified Date | 2025-01-01 (stale: prefer [generated/](https://github.com/playstructs/structs-ai/tree/main/generated) and [api/queries/](/api/queries/) for current shapes) |
| Method | code-analysis |
| Confidence | low until re-verified |
| Code Reference | `x/structs/types/fleet.pb.go`, `x/structs/keeper/fleet_cache.go` |
| Verified Fields | id, owner, status, canMove |

API response schema. Status values verified. For code-based field definitions with movement requirements, see `schemas/entities.md#fleet`.
