---
description: "The Player entity schema: core data, grid attributes, inventory, and the additional properties the webapp adds."
---

# Player Entity Schema

- **Entity**: Player
- **Endpoint**: `/structs/player/{id}`
- **Source**: [Structs Game State Schema](../game-state.md#player)
- **Minimal Schema**: [Player Essential Schema](../minimal/player-essential.md)
{: .cx-spec}

---

## Player Core Data

| Field | Type | Format | Pattern | Required | Description |
|-------|------|--------|---------|----------|-------------|
| id | string | entity-id | `^1-[0-9]+$` | Yes | Unique player identifier in format `type-index` (e.g., `1-11` for player type 1, index 11). Type 1 = Player. |
| index | string | | | Yes | Player index number |
| guildId | string | entity-id | `^0-[0-9]+$` | No | Guild ID if player is a member, empty string if not. Format: `type-index` (e.g., `0-1` for guild type 0, index 1). Type 0 = Guild. |
| substationId | string | entity-id | `^4-[0-9]+$` | No | Substation ID if connected, empty string if not. Format: `type-index` (e.g., `4-3` for substation type 4, index 3). Type 4 = Substation. |
| creator | string | blockchain-address | | Yes | Blockchain address that created this player |
| primaryAddress | string | blockchain-address | | Yes | Primary blockchain address for this player |
| planetId | string | entity-id | `^2-[0-9]+$` | No | Planet ID if player owns a planet, empty string if not. Format: `type-index` (e.g., `2-1` for planet type 2, index 1). Type 2 = Planet. |
| fleetId | string | entity-id | `^9-[0-9]+$` | No | Fleet ID if player owns a fleet, empty string if not. Format: `type-index` (e.g., `9-11` for fleet type 9, index 11). Type 9 = Fleet. |
| guildRank | uint64 | | | No | Player's rank within their guild. 1 = highest (guild creator), 101 = default on join, 0 = unset. Lower = more privileged. |
| name | string | | | No | UGC display name (the webapp calls it `username`), empty string if unset. Set via `MsgPlayerUpdateName`. See [Names and moderation](../../knowledge/mechanics/ugc-moderation.md). |
| pfp | string | | | No | Profile-picture reference (opaque content id or allow-listed URI), empty string if unset. Set via `MsgPlayerUpdatePfp`. |
| pfpClientRenderAttributes | string | | | No | Composited-avatar recipe: a JSON **string** (`JSON.parse` to read), empty string if unset. Webapp convention is 5 layer indices `{head, neck, body, arms, background}`. Set via `MsgPlayerUpdatePfpClientRenderAttributes`. See [Names and moderation](../../knowledge/mechanics/ugc-moderation.md#official-webapp-client-convention-the-5-layer-avatar). |

## Grid Attributes

Resource and power counters, in the reply beside `Player`. All values are decimal strings. The API sends zeros as `"0"`; the CLI leaves them out.

| Field | Description |
|-------|-------------|
| ore | Stored ore. A raid can take it |
| fuel | Current fuel amount |
| capacity | Own generation in mW. The substation share is not included |
| load | mW allocated out to others |
| structsLoad | mW drawn by the player and its structs |
| power | Current power/energy |
| connectionCapacity | Always `0` on a player. Read it on the player's substation |
| connectionCount | Number of connections |
| allocationPointerStart | Start of allocation pointer |
| allocationPointerEnd | End of allocation pointer |
| proxyNonce | Proxy nonce value |
| lastAction | Block height of the last charge action |
| nonce | Nonce value |
| ready | Grid counter, not an online flag |
| checkpointBlock | Checkpoint block height (used by providers) |
| connectionCapacityMaximum | Substation setting, `0` on a player |

## Player Inventory

| Field | Type | Description |
|-------|------|-------------|
| rocks | Coin | Spendable vault Alpha: `{"denom": "ualpha", "amount": "0"}`. 1,000,000 ualpha is 1 g |

## Additional Properties

| Field | Type | Description |
|-------|------|-------------|
| *(removed)* | — | No `halted` field; online = `(load+structsLoad) <= (capacity+capacitySecondary)`, where `capacitySecondary` is `gridAttributes.connectionCapacity` of the player's substation |

## Relationships

| Relation | Entity | Schema |
|----------|--------|--------|
| guildId | Guild | [Guild Entity Schema](guild.md) |
| substationId | Substation | substation schema |
| planetId | Planet | [Planet Entity Schema](planet.md) |
| fleetId | Fleet | [Fleet Entity Schema](fleet.md) |

## Loading Strategy

**When to load:**

- Need complete Player entity data
- Working with player resources (ore, fuel, power)
- Checking player inventory
- Verifying player state for actions

**When not to load:**

- Simple existence check (use minimal schema instead)
- ID format verification (use [Structs Data Format Specifications](../formats.md) instead)
- Basic status check (use minimal schema instead)

**Related schemas:**

- [Player Essential Schema](../minimal/player-essential.md)
- [Planet Entity Schema](planet.md)
- [Fleet Entity Schema](fleet.md)
- [Guild Entity Schema](guild.md)

## Verification

| Property | Value |
|----------|-------|
| Verified | Yes |
| Verified By | GameCodeAnalyst |
| Verified Date | 2026-12-22, live v0.23.0 replies and the v0.24.0 proto files |
| Method | api-response-verification |
| Confidence | high |
| Code Reference | `x/structs/types/player.pb.go` |
| API Reference | [Player Query Endpoints](../../api/queries/player.md) |

API response schema verified against actual API responses. For code-based field definitions with formulas, see [Structs Entity Definitions](../entities.md#player).
