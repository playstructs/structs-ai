---
description: "The Allocation entity schema: properties, relationships, and verification status."
---

# Allocation Entity Schema

- **Entity**: Allocation
- **Endpoint**: `/structs/allocation/{id}`
{: .cx-spec}

---

## Description

Allocation entity definition -- extracted from game-state.json for context window optimization. See [Structs Data Format Specifications](../formats.md) for format specifications.

## Properties

| Field | Type | Format | Pattern | Required | Description |
|-------|------|--------|---------|----------|-------------|
| id | string | entity-id | `^6-[0-9]+$` | Yes | Unique allocation identifier in format `type-index` (e.g., `6-1` for allocation type 6, index 1). Type 6 = Allocation. |
| type | string | -- | -- | Yes | `static`, `dynamic`, `automated` or `providerAgreement`. |
| index | string | uint64 | -- | Yes | Allocation index number. |
| creator | string | blockchain-address | -- | Yes | Address that created it. |
| sourceObjectId | string | entity-id | -- | Yes | Player, guild, reactor or substation that supplies the power. |
| destinationId | string | entity-id | `^4-[0-9]+$` | No | Receiving substation, empty string while unconnected. |
| controller | string | entity-id | `^1-[0-9]+$` | Yes | PlayerId of the controlling player. |
| gridAttributes | object | -- | -- | Yes | Beside `Allocation` in the single-object reply, not inside it. `gridAttributes.power` is the allocated amount in mW. |

## Relationships

An allocation links a source to a destination substation.

### Source

| Entity | Schema |
|--------|--------|
| Reactor | [Reactor Entity Schema](reactor.md) |
| Player | [Player Entity Schema](player.md) |
| Guild | [Guild Entity Schema](guild.md) |
| Substation | [Substation Entity Schema](substation.md) |

### Destination

| Entity | Schema |
|--------|--------|
| Substation | [Substation Entity Schema](substation.md) |

## Verification

| Attribute | Value |
|-----------|-------|
| Verified | Yes |
| Verified By | GameCodeAnalyst |
| Verified Date | 2026-12-22, live v0.23.0 replies and the v0.24.0 proto files |
| Method | code-analysis |
| Confidence | high |

**Verified Fields**: all

**Code Reference**: `x/structs/types/allocation.pb.go`, `x/structs/keeper/allocation_cache.go`

**Database Reference**: `structs.allocation` table (columns: `id`, `allocation_type`, `source_id`, `destination_id`, `controller`)

**Note**: `controller` is a PlayerId (e.g., `1-42`), not an address.
