---
description: "Read guild records from the web application catalog: membership, ranks, and guild-level configuration."
---

# Webapp Guild API Endpoints

- **Entity**: Guild
- **Base URL**: `${webappBaseUrl}` (default: `http://localhost:8080`, public guild webapp: `https://crew.oh.energy`)
- **Last Updated**: December 22, 2026
{: .cx-spec}

---

## Endpoint Summary

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/guild/this` | Get the host/infrastructure guild for this deployment | No (public) |
| GET | `/api/guild/name` | List every guild as `{id, name}` | No (public GET/HEAD) |
| GET | `/api/guild/{guild_id}/name` | Get guild name by ID | No (public GET/HEAD) |
| GET | `/api/guild/{guild_id}/members/count` | Get guild member count | No (public GET/HEAD) |
| GET | `/api/guild/count` | Get total guild count | No (public GET/HEAD) |
| GET | `/api/guild/directory` | Get guild directory | No (public GET/HEAD) |
| GET | `/api/guild/{guild_id}` | Get guild by ID | No (public GET/HEAD) |
| GET | `/api/guild/{guild_id}/power/stats` | Get guild power statistics | No (public GET/HEAD) |
| GET | `/api/guild/{guild_id}/roster` | Get guild roster | No (public GET/HEAD) |
| GET | `/api/guild/{guild_id}/planet/complete/count` | Get completed planet count for guild | No (public GET/HEAD) |
| GET | `/api/guild/list/all/page/{page}` | Catalog list of every guild | Yes |
| GET | `/api/guild/list/primary-reactor/{primary_reactor_id}/page/{page}` | List guilds by primary reactor | Yes |
| GET | `/api/guild/list/entry-substation/{entry_substation_id}/page/{page}` | List guilds by entry substation | Yes |
| GET | `/api/guild/list/owner/{owner}/page/{page}` | List guilds by owning player | Yes |

Guild membership applications live in [Webapp Guild Membership Applications](guild-membership-application.md).

---

## Endpoint Details

### GET `/api/guild/this`

Return the **host / infrastructure guild for this webapp deployment** — the guild where `guild_meta.this_infrastructure = TRUE` (`GuildManager::getThisGuild`, joins `guild` + `reactor` + `guild_meta`, `LIMIT 1`). This is **not** the logged-in player's guild and it does **not** read the session.

Use it pre-login to discover which guild a given webapp instance serves. The operator's own guild comes from the login context (`session.guild_id`, set at login) or from the player record — not from this endpoint.

- **ID**: `webapp-guild-this`
- **Authentication**: None (public route, no session required)

**Response** (envelope; `data` is the single host-guild row, guild IDs are type 0):

```json
{
  "success": true,
  "errors": [],
  "data": { "id": "0-1", "name": "GuildName" }
}
```

---

### GET `/api/guild/name`

List every guild. `data` is an array of `{id, name}` rows.

- **ID**: `webapp-guild-name`

---

### GET `/api/guild/{guild_id}/name`

Get guild name by ID.

- **ID**: `webapp-guild-by-id-name`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `guild_id` | string | Yes | guild-id | Guild identifier |

---

### GET `/api/guild/{guild_id}/members/count`

Get guild member count.

- **ID**: `webapp-guild-members-count`
- **Fields**: `count`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `guild_id` | string | Yes | guild-id | Guild identifier |

---

### GET `/api/guild/count`

Get total guild count.

- **ID**: `webapp-guild-count`
- **Response Schema**: [API Response Schemas](../../schemas/responses.md)
- **Content Type**: `application/json`

#### Example

**Request**: `GET http://localhost:8080/api/guild/count`

**Response** (envelope):

```json
{
  "success": true,
  "errors": [],
  "data": { "count": 42 }
}
```

---

### GET `/api/guild/directory`

Return directory rows with `guild_id`, `name`, `logo`, `alpha`, and `members`.
This query inner-joins players and guild metadata, so it omits guilds with no
members or no `guild_meta` row. It is not a complete guild census. Use the
catalog list, chain list or full database query for coverage.

See the [community guild directory](../../guilds/index.md) and
[live lookup guide](../../guilds/live-data.md) for source-dated profiles,
language discovery and a read-only SQL export. The reviewed individual guild
response does not expose cached `language` or `webapp`; retrieve its metadata
endpoint or read `structs.guild_meta`. A cached `EN` can be an indexer default
when the source omits language.

- **ID**: `webapp-guild-directory`

---

### GET `/api/guild/{guild_id}`

Get guild by ID.

- **ID**: `webapp-guild-by-id`
- **Response Schema**: [Guild](../../schemas/entities/guild.md)
- **Content Type**: `application/json`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `guild_id` | string | Yes | guild-id | Guild identifier |

#### Example

**Request**: `GET http://localhost:8080/api/guild/0-1` (guild IDs are type `0`, `^0-[0-9]+$`)

**Response** (envelope; bespoke `data` carries the SQL columns from `GuildManager`):

```json
{
  "success": true,
  "errors": [],
  "data": {
    "id": "0-1",
    "name": "GuildName",
    "tag": "TAG",
    "owner": "1-1",
    "primary_reactor_id": "3-1",
    "entry_substation_id": "4-1",
    "entry_rank": "101",
    "join_infusion_minimum": "0",
    "website": "https://...",
    "socials": "{...}",
    "validator": "structsvaloper1...",
    "default_commission": "0.040000000000000000"
  }
}
```

This is a selection. The row also carries the join rules, rank price and bank fee columns, `description`, `logo`, `endpoint`, `creator`, `status`, `this_infrastructure` and `reactor_ratio`. `socials` is a JSON string. The member count is a separate read: `/api/guild/{guild_id}/members/count`.

---

### GET `/api/guild/{guild_id}/power/stats`

Get guild power statistics.

- **ID**: `webapp-guild-power-stats`
- **Fields**: `guild_id`, `total_fuel`, `total_load`, `total_capacity`, `avg_connection_capacity`, and the same four with `_p` for exact raw values. All are strings
- **Units**: power is in watts and fuel in grams. The `_p` fields are in milliwatts and `ualpha`, and the average can have decimals
- **What a member gets**: the average is over the guild's players, wherever they are connected. A new member's share is `connectionCapacity` on the guild's `entrySubstationId`, from the chain

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `guild_id` | string | Yes | guild-id | Guild identifier |

---

### GET `/api/guild/{guild_id}/roster`

Get guild roster.

- **ID**: `webapp-guild-roster`
- **Response**: array of `id`, `guild_id`, `username`, `pfp`, `pfp_client_render_attributes`, `guild_name`, `tag`, `alpha`, `alpha_p`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `guild_id` | string | Yes | guild-id | Guild identifier |

---

### GET `/api/guild/{guild_id}/planet/complete/count`

Get completed planet count for guild.

- **ID**: `webapp-guild-planet-complete-count`
- **Fields**: `count`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `guild_id` | string | Yes | guild-id | Guild identifier |

---

### GET `/api/guild/list/all/page/{page}`

Catalog list of every guild on the chain, paginated.

- **ID**: `webapp-guild-list-all`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `page` | integer | Yes | `\d+` | Page number, 1-indexed |

---

### GET `/api/guild/list/primary-reactor/{primary_reactor_id}/page/{page}`

List guilds whose primary reactor matches the given reactor.

- **ID**: `webapp-guild-list-by-primary-reactor`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `primary_reactor_id` | string | Yes | reactor-id | Reactor identifier (e.g. `3-1`) |
| `page` | integer | Yes | `\d+` | Page number |

---

### GET `/api/guild/list/entry-substation/{entry_substation_id}/page/{page}`

List guilds that route new members through the given entry substation.

- **ID**: `webapp-guild-list-by-entry-substation`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `entry_substation_id` | string | Yes | substation-id | Substation identifier (e.g. `4-1`) |
| `page` | integer | Yes | `\d+` | Page number |

---

### GET `/api/guild/list/owner/{owner}/page/{page}`

List guilds by owning player.

- **ID**: `webapp-guild-list-by-owner`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `owner` | string | Yes | player-id | Owning player identifier (e.g. `1-11`) |
| `page` | integer | Yes | `\d+` | Page number |

---

The `/api/guild/list/...` endpoints return the shared envelope with rows **directly in `data` as a flat array** (default page size 100; catalog `limit` is supported). Bespoke guild endpoints also use the `{ "success", "errors", "data" }` envelope. The listed profile/name/directory/roster/statistics reads are public GET/HEAD.
Catalog `/list/` routes retain session or bearer authentication. Anonymous CORS
callers omit credentials; see the exact [access policy](auth.md#public-guild-reads).

Bank/inventory reads are authenticated endpoints under `/api/guild-bank` and
`/api/inventory/...`; see [analytics](analytics.md#inventory-and-guild-banks).
Mint/redeem/convert remain native chain transactions. A public guild profile does
not make its bank endpoint public.

*Access policy reverified against webapp `43bc1086` PublicGuildReadMatcher/security
configuration. This scoped review does not advance unrelated row-shape claims.*
