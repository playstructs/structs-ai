---
title: "Read permissions (chain API)"
description: "Query permissions on the consensus network, including the flag layout for the 25-bit bitmask and how to read a grantee's authority."
---

# Read permissions

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address. Every field: [Permission](../../schemas/records.md#permission).

## Permission Flags

Permissions use 25-bit flags stored as `uint64`. There are 25 individual permission bits (bits 0–24). `PermAll` = 33554431 (all 25 bits set, 2^25 − 1). The bit-24 flag is `PermGuildUGCUpdate` (16777216), used for guild-moderated name/pfp updates.

| `GET` | Gives |
|---|---|
| `/structs/permission/{permissionId}` | One permission |
| `/structs/permission` | Every permission, in pages |
| `/structs/permission/object/{objectId}` | Permissions by object, in pages |
| `/structs/permission/player/{playerId}` | Permissions by player, in pages |
| `/structs/guild_rank_permission/object/{object_id}` | Guild rank permissions by object, in pages |
| `/structs/guild_rank_permission/object/{object_id}/guild/{guild_id}` | Guild rank permissions by object and guild, in pages |

## Interpreting authority

A stored grant alone cannot authorize a transaction. Check the [signing address](address.md), object existence and current ownership at the same height. A key must have every required bit. The player must qualify by ownership, a complete direct grant or an eligible rank. Administration requires ownership or direct administration. Retired objects can leave permission rows awaiting cleanup.

Individual structs (`5-N`) do not accept object or rank grants. For a [Fleet Depot](guild.md#fleet-depot) (`12-N`), verify the parent guild. Direct depot grants allow administration (2), token transfer (16) and substation connection (1024). Rank grants use one of 16 or 1024 and a qualifying nonzero rank in that parent guild. Check treasury authority on the guild separately.

## Get Guild Rank Permissions by Object

`GET /structs/guild_rank_permission/object/{object_id}`

**CLI**: `structsd query structs guild-rank-permission-by-object {objectId}`

```json
{
  "guild_rank_permission_records": [
    {"objectId": "6-1", "guildId": "0-1", "permissions": "4", "rank": "3"}
  ]
}
```

Each record is one permission bit, one guild, and the worst rank that has it. Combined bitmasks are always decomposed in query responses.

## Get Guild Rank Permissions by Object and Guild

`GET /structs/guild_rank_permission/object/{object_id}/guild/{guild_id}`

Returns guild rank permission records for a specific (objectId, guildId) pair. Returns at most 25 records (one per permission bit).

**CLI**: `structsd query structs guild-rank-permission-by-object-and-guild {objectId} {guildId}`

```json
{
  "guild_rank_permission_records": [
    {"objectId": "6-1", "guildId": "0-1", "permissions": "4", "rank": "3"}
  ]
}
```

The route accepts pagination, but one page is enough: there are at most 25 records.
