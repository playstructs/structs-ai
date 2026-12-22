---
description: "Query permissions on the consensus network, including the flag layout for the 25-bit bitmask and how to read a grantee's authority."
---

# Permission Query Endpoints

- **Entity**: Permission
- **Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
- **Base Path**: `/structs`
{: .cx-spec}

---

## Permission Flags

Permissions use 25-bit flags stored as `uint64`. There are 25 individual permission bits (bits 0–24). `PermAll` = 33554431 (all 25 bits set, 2^25 − 1). The bit-24 flag is `PermGuildUGCUpdate` (16777216), used for guild-moderated name/pfp updates.

---

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/permission/{permissionId}` | Get permission by ID | No | No |
| GET | `/structs/permission` | List all permissions | No | Yes |
| GET | `/structs/permission/object/{objectId}` | Get permissions by object | No | Yes |
| GET | `/structs/permission/player/{playerId}` | Get permissions by player | No | Yes |
| GET | `/structs/guild_rank_permission/object/{object_id}` | Get guild rank permissions by object | No | Yes |
| GET | `/structs/guild_rank_permission/object/{object_id}/guild/{guild_id}` | Get guild rank permissions by object and guild | No | Yes |

---

## Interpreting authority

A stored grant alone cannot authorize a transaction. Check the [signing address](address.md), object existence and current ownership at the same height. A key must have every required bit. The player must qualify by ownership, a complete direct grant or an eligible rank. Administration requires ownership or direct administration. Retired objects can leave permission rows awaiting cleanup.

Individual structs (`5-N`) do not accept object or rank grants. For a [Fleet Depot](guild.md#fleet-depot) (`12-N`), verify the parent guild. Direct depot grants allow administration (2), token transfer (16) and substation connection (1024). Rank grants use one of 16 or 1024 and a qualifying nonzero rank in that parent guild. Check treasury authority on the guild separately.

## Endpoint Details

### Get Permission by ID

`GET /structs/permission/{permissionId}`

Returns a single permission by its ID.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `permissionId` | string | Yes | permission-id | Permission identifier |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [Permission](../../schemas/entities/permission.md)

---

### List All Permissions

`GET /structs/permission`

Returns a paginated list of all permissions.

#### Response

- **Content-Type**: `application/json`
- **Schema**: [Permission](../../schemas/entities/permission.md) (array)

---

### Get Permissions by Object

`GET /structs/permission/object/{objectId}`

Returns all permissions associated with a specific object.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `objectId` | string | Yes | - | Object identifier |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [Permission](../../schemas/entities/permission.md) (array)

---

### Get Permissions by Player

`GET /structs/permission/player/{playerId}`

Returns all permissions granted to a specific player.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `playerId` | string | Yes | entity-id (`^1-[0-9]+$`) | Player identifier in format 'type-index' (e.g., '1-11' for player type 1, index 11). Type 1 = Player. |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [Permission](../../schemas/entities/permission.md) (array)

---

### Get Guild Rank Permissions by Object

`GET /structs/guild_rank_permission/object/{object_id}`

Returns all guild rank permission records for a given object. Each record represents a single permission bit with its worst-allowed rank for a specific guild.

**CLI**: `structsd query structs guild-rank-permission-by-object {objectId}`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `objectId` | string | Yes | - | Object identifier |
| `pagination.key` | string | No | - | Pagination key |
| `pagination.limit` | integer | No | - | Page size |

#### Response

- **Content-Type**: `application/json`

```json
{
  "guild_rank_permission_records": [
    {"objectId": "6-1", "guildId": "0-1", "permissions": "4", "rank": "3"}
  ]
}
```

Each record contains a single permission bit. Combined bitmasks are always decomposed in query responses.

---

### Get Guild Rank Permissions by Object and Guild

`GET /structs/guild_rank_permission/object/{object_id}/guild/{guild_id}`

Returns guild rank permission records for a specific (objectId, guildId) pair. Returns at most 25 records (one per permission bit).

**CLI**: `structsd query structs guild-rank-permission-by-object-and-guild {objectId} {guildId}`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `objectId` | string | Yes | - | Object identifier |
| `guildId` | string | Yes | entity-id | Guild identifier |

#### Response

- **Content-Type**: `application/json`

```json
{
  "guild_rank_permission_records": [
    {"objectId": "6-1", "guildId": "0-1", "permissions": "4", "rank": "3"}
  ]
}
```

The route accepts pagination, but one page is enough: there are at most 25 records.
