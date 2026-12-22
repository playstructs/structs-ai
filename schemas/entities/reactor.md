---
description: "The Reactor entity schema: properties, relationships, and verification status."
---

# Reactor Entity Schema

- **Entity**: Reactor
- **Endpoint**: `/structs/reactor/{id}`
{: .cx-spec}

---

## Description

Reactor entity definition -- extracted from game-state.json for context window optimization. See [Structs Data Format Specifications](../formats.md) for format specifications.

## Properties

| Field | Type | Format | Pattern | Required | Description |
|-------|------|--------|---------|----------|-------------|
| id | string | entity-id | `^3-[0-9]+$` | Yes | Unique reactor identifier in format `type-index` (e.g., `3-1` for reactor type 3, index 1). Type 3 = Reactor. |
| gridAttributes | object | -- | -- | Yes | Beside `Reactor` in the single-object reply, not inside it. `fuel` is staked ualpha, `capacity` is the reactor's own mW. |
| validator | string | blockchain-address | `structsvaloper1…` | Yes | Validator operator address. |
| guildId | string | entity-id | `^0-[0-9]+$` | No | Guild ID associated with this reactor (if applicable). Format: `type-index` (e.g., `0-1` for guild type 0, index 1). Type 0 = Guild. |
| defaultCommission | string | decimal | -- | Yes | Commission as a fraction, such as `0.040000000000000000`. |
| rawAddress | string | base64 | -- | Yes | Validator address bytes. |
| guildCharterEligibleHeight | string | uint64 | -- | Yes | Height from which the reactor can found a guild. |
| owner | string | entity-id | `^1-[0-9]+$` | No | PlayerId of the reactor owner. |

### Staking

The reactor record has no staking object. Each stake is a separate [infusion](infusion.md): read `/structs/infusion_by_destination/{reactorId}` for `fuel`, `power` and `defusing` per address, or the standard `/cosmos/staking/v1beta1/...` routes for delegations, unbonding and redelegation.

## Relationships

| Relationship | Entity | Schema |
|-------------|--------|--------|
| owner | Player | [Player Entity Schema](player.md) |
| guild | Guild | [Guild Entity Schema](guild.md) |

## Verification

| Attribute | Value |
|-----------|-------|
| Verified | Yes |
| Verified By | GameCodeAnalyst |
| Verified Date | 2026-12-22, live v0.23.0 replies and the v0.24.0 proto files |
| Method | code-analysis |
| Confidence | high |
| Version | 1.1.0 |

**Verified Fields**: all

**Code Reference**: `x/structs/types/reactor.pb.go`, `x/structs/keeper/reactor_cache.go`

**Database Reference**: `structs.reactor` table (columns: `id`, `validator`, `guild_id`, `default_commission`, `owner`)

**Note**: API response schema. Reactor staking is managed at player level. Validation delegation is abstracted via Reactor Infuse/Defuse actions. For code-based field definitions, see [Structs Entity Definitions](../entities.md#reactor).
