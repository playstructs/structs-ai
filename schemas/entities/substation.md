---
description: "The on-chain Substation entity: ownership, connection capacity, the per-player maximum, and deletion state."
---

# Substation Entity Schema

**Endpoint**: `/structs/substation/{id}`

The query returns `Substation` and a sibling `gridAttributes` object. Owner IDs
can name a player (`1-N`) or guild (`0-N`).

## Substation record

| Field | Type | Description |
|-------|------|-------------|
| id | string | Substation ID (`4-N`) |
| owner | string | Player or guild owner ID |
| creator | string | Creator’s blockchain address |
| name | string | Display name |
| pfp | string | Profile picture |
| deletion_pending | boolean | Station is closing and refuses connections and maximum updates |
| deletion_migration_substation_id | string | Destination for player migration during deletion, if set |

## Grid attributes

LCD uint64 values are decimal strings. The API sends zeros as `"0"`; the CLI leaves them out.

| Field | Type | Description |
|-------|------|-------------|
| capacity | string | Raw incoming power in mW; usable power is `floor(capacity × 9/10)` |
| load | string | Power assigned to outgoing allocations |
| connectionCount | string | Connected player count |
| connectionCapacity | string | Delivered share per player after loss, outgoing load, sharing, and the maximum |
| connectionCapacityMaximum | string | Optional maximum per player in mW; zero means unlimited, not zero supply |

The maximum is grid attribute ID **15** (`15-4-N`) and protobuf
`GridAttributes` field **16**. It is not a field inside `Substation`.
Set it with `substation-update-connection-capacity-maximum`; the signing address
and station require `PermUpdate` (4). The setting guarantees no minimum capacity
and does not cap outgoing allocations. See [energy](../../knowledge/mechanics/energy.md#substations-connectioncapacity-dilutes).

**Verified against:** structsd v0.24.0 (`0cc3a0b9`),
`proto/structs/structs/{substation,grid,query}.proto`,
`x/structs/keeper/{substation_cache,grid_context}.go`.
