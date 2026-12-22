---
description: "The Guild entity schema: core data, members, relationships, and the fields known to be missing."
---

# Guild Entity Schema

- **Entity**: Guild
- **Endpoint**: `/structs/guild/{id}`
{: .cx-spec}

---

## Guild Core Data

| Field | Type | Format | Pattern | Required | Description |
|-------|------|--------|---------|----------|-------------|
| id | string | entity-id | `^0-[0-9]+$` | Yes | Unique guild identifier in format `type-index` (e.g., `0-1` for guild type 0, index 1). Type 0 = Guild. |
| creator | string | blockchain-address | | Yes | Blockchain address that created this guild |
| entrySubstationId | string | entity-id | `^4-[0-9]+$` | No | Entry substation ID for guild. Format: `type-index` (e.g., `4-3` for substation type 4, index 3). Type 4 = Substation. |
| joinInfusionMinimum | string | | | No | Minimum infusion required to join (string representation of integer) |
| index | string | uint64 | | Yes | Guild index number |
| endpoint | string | uri | | No | URL of the guild's own `guild.json` |
| owner | string | entity-id | `^1-[0-9]+$` | Yes | Player who owns the guild |
| primaryReactorId | string | entity-id | `^3-[0-9]+$` | Yes | Primary reactor |
| joinInfusionMinimumBypassByRequest | string | enum | `closed`, `permissioned`, `member` | Yes | Who can approve a join request below the minimum |
| joinInfusionMinimumBypassByInvite | string | enum | `closed`, `permissioned`, `member` | Yes | Who can invite below the minimum |
| name | string | | | No | On-chain name, empty if unset. A guild can still have a name in its `guild.json` |
| pfp | string | | | No | On-chain profile picture, empty if unset |
| bankConvertInFee, bankConvertOutFee | string | decimal | | Yes | Central Bank fees as fractions |
| charterSolverId | string | | | No | Who solved the guild charter |
| rankPurchaseBasePrice, rankPurchaseStepIncrease, rankPurchaseMinimumRank | string | uint64 | | Yes | Rank purchase settings |
| joinByRankPurchaseEnabled | boolean | | | Yes | Whether a player can join by buying a rank |
| entryRank | uint64 | | | No | Default guild rank assigned to new members (chain default: 101). Lower = more privileged. |

## Members

The guild record has no member list. Read `/api/guild/{guild_id}/roster` on the web application, or page through `/structs/player` and match `guildId`.

## Relationships

| Relation | Entity | Schema |
|----------|--------|--------|
| members (by `Player.guildId`) | Player | [Player Entity Schema](player.md) |
| entrySubstation | Substation | substation schema |

## Known Missing Fields

None. The table above lists every field of the `Guild` message in v0.24.0. The reply has no `gridAttributes`.

## Verification

| Property | Value |
|----------|-------|
| Verified | Yes |
| Verified By | GameCodeAnalyst |
| Verified Date | 2026-12-22, live v0.23.0 replies and the v0.24.0 proto files |
| Method | code-analysis |
| Confidence | high |
| Code Reference | `proto/structs/structs/guild.proto`, `x/structs/keeper/guild_cache.go` |
| Database Reference | `structs.guild` table |
| Verified Fields | all |

API response schema. For code-based field definitions, see [Structs Entity Definitions](../entities.md#guild).
