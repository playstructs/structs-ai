---
description: Read struct records from the web application catalog, with the extended response schema the webapp provides.
---

# Webapp Struct API Endpoints

- **Entity**: Struct
- **Base URL**: `${webappBaseUrl}` (default: `http://localhost:8080`, public guild webapp: `https://crew.oh.energy`)
- **Last Updated**: December 22, 2026
{: .cx-spec}

---

## Endpoint Summary

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/struct/player/{player_id}` | Get structs by player ID | Yes |
| GET | `/api/struct/type` | Get struct types | Yes |
| GET | `/api/struct/{struct_id}` | Get struct by ID | Yes |
| GET | `/api/struct/list/all/page/{page}` | Catalog list of every struct | Yes |
| GET | `/api/struct/list/owner/{owner}/page/{page}` | Catalog list of structs owned by a player | Yes |
| GET | `/api/struct/list/location/{location_id}/page/{page}` | Catalog list of structs at a location | Yes |
| GET | `/api/struct/status/counts` | Counts from `view.struct_status` (materialized, built, online, …) | Yes |
| GET | `/api/struct/count` | Struct census; optional `?is_destroyed=0\|1` | Yes |

Per-struct attributes and defender relationships live in [Webapp Struct Attribute API Endpoints](struct-attribute.md) and [Webapp Struct Defender API Endpoints](struct-defender.md).

> **`health` and numeric `status` are only on the bespoke endpoints.** The catalog `list/*` endpoints return **base struct columns only** (no `health`, no `status`) — they read `structs.struct` with no joins. The bespoke endpoints (`/api/struct/player/{id}`, `/api/struct/{id}`) `LEFT JOIN struct_attribute` to add `health` and the numeric `status` bitmask. If the status attribute row is missing, `status` is **32** when `is_destroyed` is true, otherwise **0**. If you need HP, built-state, or status from a list, either call a bespoke endpoint per struct or read the chain entity (`GET /structs/struct/{id}` → `structAttributes.health`, `.isBuilt`, `.blockStartBuild`, `.status`). See [Where struct HP and status live](../integration-notes.md#where-struct-hp-and-status-live).

---

## Generator snapshot

`GET /api/struct/{struct_id}/generator?address={address}` is an authenticated read.
The address is a required source-position selector, not spend authority. Data is one
object or null and carries inventory readiness metadata from the same SQL snapshot.

Fields are `struct_id`, `source_address`, exact string `fuel_p`/`power_p`,
`positions_ready`, `source_exists`, `source_fuel_p`, `source_power_p`,
`source_ratio_p`, `source_commission`, `source_generator_disabled` and
`source_recorded_owner_id`. A missing source position is explicit; malformed stored
positions make totals unavailable, not zero.

Total output is the sum of stored applied power. Preview only the selected source
position at the current generating rate; leave other historic/disabled positions'
output unchanged. The browser separately validates native target/owner/TokenInfuse,
vault funds and exact signed simulation. This snapshot does not authorize a spend.

### Catalog and existing struct reads

`GET /api/struct/type` is a fresh consistent catalog read with protocol/readiness
metadata. Preserve exact work inputs and cache epoch. A metadata-free 24-hour catalog
cache cannot establish current proof rules. Existing struct reads add
`generator_positions_ready`, `generator_fuel_p` and `generator_power_p` for applied
output; do not reconstruct all output from today's rate.

*This generator/catalog section is verified against webapp `43bc1086` StructManager
and StructController plus the restricted-role snapshot fixtures. Other entity fields
below retain their separately documented source scope.*

---

## Endpoint Details

### GET `/api/struct/player/{player_id}`

Get structs by player ID.

- **ID**: `webapp-struct-by-player`
- **Response Schema**: [Struct](../../schemas/entities/struct.md)
- **Content Type**: `application/json`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `player_id` | string | Yes | player-id | Player identifier |

#### Example

**Request**: `GET http://localhost:8080/api/struct/player/1-11`

**Response** — envelope; `data` is a flat array of `struct s.*` rows (snake_case) plus joined `health`, `status`, `defending_struct_ids`:

```json
{
  "success": true,
  "errors": [],
  "data": [
    {
      "id": "5-1",
      "type": 14,
      "owner": "1-11",
      "location_type": "planet",
      "location_id": "2-1",
      "operating_ambit": "land",
      "slot": 0,
      "is_destroyed": false,
      "health": 6,
      "status": 7,
      "defending_struct_ids": []
    }
  ]
}
```

---

### GET `/api/struct/type`

Get struct types.

- **ID**: `webapp-struct-type`
- **Response Schema**: [StructType](../../schemas/entities/struct-type.md)
- **Content Type**: `application/json`

#### Example

**Request**: `GET http://localhost:8080/api/struct/type`

**Response** (envelope; flat array of `struct_type` rows, snake_case):

```json
{
  "success": true,
  "errors": [],
  "data": [
    {
      "id": 1,
      "type": "Command Ship",
      "generating_rate": "0",
      "generating_rate_p": 0,
      "primary_weapon_armour_piercing": false,
      "secondary_weapon_armour_piercing": false,
      "cheatsheet_details": "...",
      "cheatsheet_extended_details": "..."
    }
  ]
}
```

---

### GET `/api/struct/{struct_id}`

Get struct by ID.

- **ID**: `webapp-struct-by-id`
- **Response Schema**: [Struct](../../schemas/entities/struct.md)
- **Content Type**: `application/json`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `struct_id` | string | Yes | struct-id | Struct identifier |

#### Example

**Request**: `GET http://localhost:8080/api/struct/5-1`

**Response** (envelope; `data` is a single snake_case struct row, or `null`):

```json
{
  "success": true,
  "errors": [],
  "data": {
    "id": "5-1",
    "type": 14,
    "owner": "1-11",
    "location_type": "planet",
    "location_id": "2-1",
    "operating_ambit": "land",
    "slot": 0,
    "is_destroyed": false,
    "health": 6,
    "status": 7,
    "defending_struct_ids": []
  }
}
```

---

### GET `/api/struct/list/all/page/{page}`

Catalog list of every struct on the chain, paginated.

- **ID**: `webapp-struct-list-all`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `page` | integer | Yes | `\d+` | Page number, 1-indexed |

#### Response

The catalog list returns **base columns only** — `id, index, type, creator, owner, location_type, location_id, operating_ambit, slot, is_destroyed, destroyed_block, created_at, updated_at`. **No `health`, no `status`, no `defending_struct_ids`** (verified in webapp `TableReadManager::structListAll`). The same column set applies to the `owner` and `location` list variants.

```json
{
  "success": true,
  "errors": [],
  "data": [
    {
      "id": "5-1",
      "index": 1,
      "type": 14,
      "creator": "structs1...",
      "owner": "1-11",
      "location_type": "planet",
      "location_id": "2-1",
      "operating_ambit": "land",
      "slot": 0,
      "is_destroyed": false,
      "destroyed_block": null,
      "created_at": "...",
      "updated_at": "..."
    }
  ]
}
```

---

### GET `/api/struct/list/owner/{owner}/page/{page}`

Catalog list of structs owned by a player.

- **ID**: `webapp-struct-list-by-owner`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `owner` | string | Yes | player-id | Owning player identifier (e.g. `1-11`) |
| `page` | integer | Yes | `\d+` | Page number |

---

### GET `/api/struct/list/location/{location_id}/page/{page}`

Catalog list of structs sitting on a given location object (planet, fleet, or other container).

- **ID**: `webapp-struct-list-by-location`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `location_id` | string | Yes | entity-id | Location object identifier (e.g. planet `2-1` or fleet `9-11`) |
| `page` | integer | Yes | `\d+` | Page number |

---

## Response Schema

### Struct Response

Destroyed structs stay on the bespoke reads until `destroyed_block + STRUCT_SWEEP_DELAY` is behind the current height; after that they disappear. When a remaining destroyed struct has no `status` attribute row, `status` is **32** (Destroyed bit) rather than `0`. The bespoke struct managers select `struct s.*` (snake_case DB columns) plus joined `health`, `status`, and `defending_struct_ids`, wrapped in the standard envelope:

```json
{
  "success": true,
  "errors": [],
  "data": {
    "id": "5-1",
    "type": 14,
    "owner": "1-11",
    "location_type": "planet",
    "location_id": "2-1",
    "operating_ambit": "land",
    "slot": 0,
    "is_destroyed": false,
    "health": 6,
    "status": 7,
    "defending_struct_ids": []
  }
}
```

### Struct Type Response

Struct type responses include cheatsheet fields plus the power/weapon columns (verified via `SELECT * FROM struct_type`). The type name is in `type`; there is no `name` column:

```json
{
  "id": 1,
  "type": "Command Ship",
  "generating_rate": "0",
  "generating_rate_p": 0,
  "primary_weapon_armour_piercing": false,
  "secondary_weapon_armour_piercing": false,
  "cheatsheet_details": "...",
  "cheatsheet_extended_details": "...",
  ...
}
```

- **`generating_rate_p`** is the raw per-gram rate from the chain, as a number (Field Generator 2, Continental Power Plant 5, World Engine 10). **`generating_rate`** is that rate times 1000, as a numeric string (see [Integration notes](../integration-notes.md#struct_type-db-field-shapes)).
- **`primary_weapon_armour_piercing`** / **`secondary_weapon_armour_piercing`** are booleans indicating whether each weapon ignores armour mitigation.

The `/api/struct/list/...` endpoints return the shared envelope with rows **directly in `data` as a flat array** (default page size 100, `?limit=` 1 to 10000 — if you get a full page, fetch the next one). These catalog rows carry only the base struct columns (no `health`/`status`/`defending_struct_ids`); use a bespoke endpoint or the chain entity for those. Bespoke struct endpoints also use the `{ "success", "errors", "data" }` envelope. See [Web Application API Protocol](../../protocols/webapp-api-protocol.md).
