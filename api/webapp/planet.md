---
description: Read planet records from the web application catalog, with the extended response schema the webapp provides.
---

# Webapp Planet API Endpoints

- **Entity**: Planet
- **Base URL**: `${webappBaseUrl}` (default: `http://localhost:8080`, public guild webapp: `https://crew.oh.energy`)
- **Last Updated**: December 22, 2026
{: .cx-spec}

---

## Endpoint Summary

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/planet/{planet_id}` | Get planet information from web application | Yes |
| GET | `/api/planet/{planet_id}/shield/health` | Get planet shield health | Yes |
| GET | `/api/planet/{planet_id}/shield` | Get planet shield information | Yes |
| GET | `/api/planet/{planet_id}/raid/active` | Get active raid for planet | Yes |
| GET | `/api/planet/raid/active/fleet/{fleet_id}` | Get active raid for fleet | Yes |
| GET | `/api/planet/list/all/page/{page}` | Catalog list of all planets, paginated | Yes |
| GET | `/api/planet/list/owner/{owner}/page/{page}` | Catalog list of planets owned by a player | Yes |
| GET | `/api/planet/count` | Planet census | Yes |
| GET | `/api/planet-raid/all/page/{page}` | Raid board, newest first (`?limit=`) | Yes |
| GET | `/api/planet-raid/status/{status}/page/{page}` | Raid board filtered by status | Yes |

Planet activity (including the per-player feed and stats) and per-planet attribute reads live in [Webapp Planet Activity API Endpoints](planet-activity.md) and [Webapp Planet Attribute API Endpoints](planet-attribute.md). Charting surface: [Webapp analytics and charting API](analytics.md).

---

## Endpoint Details

### GET `/api/planet/{planet_id}`

Get planet information from web application.

- **ID**: `webapp-planet-by-id`
- **Response Schema**: [Planet](../../schemas/entities/planet.md)
- **Content Type**: `application/json`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `planet_id` | string | Yes | planet-id | Planet identifier |

#### Example

**Request**: `GET http://localhost:8080/api/planet/2-1`

**Response** — envelope; `data` is a single planet row with the `PlanetManager::getPlanet` SQL columns (snake_case), or `null`:

```json
{
  "success": true,
  "errors": [],
  "data": {
    "id": "2-1",
    "sector": 127,
    "owner": "1-11",
    "map": "{...}",
    "name": "PlanetName",
    "space_slots": 4,
    "air_slots": 4,
    "land_slots": 4,
    "water_slots": 4,
    "undiscovered_ore": 5
  }
}
```

---

### GET `/api/planet/{planet_id}/shield/health`

Get planet shield health.

- **ID**: `webapp-planet-shield-health`
- **Response Schema**: [API Response Schemas](../../schemas/responses.md)
- **Content Type**: `application/json`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `planet_id` | string | Yes | planet-id | Planet identifier |

#### Example

**Request**: `GET http://localhost:8080/api/planet/2-1/shield/health` (planet IDs are type 2, `^2-[0-9]+$`)

**Response** (envelope):

```json
{
  "success": true,
  "errors": [],
  "data": {
    "health": 100
  }
}
```

`health` is a percentage from 0 to 100. It is the share of the shield clock still left, so it falls as blocks pass after `block_start_raid`. There is no `planet_id` or `max_health`.

---

### GET `/api/planet/{planet_id}/shield`

Get planet shield information.

- **ID**: `webapp-planet-shield`
- **Fields**: `planet_id`, `planetary_shield`, `block_start_raid`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `planet_id` | string | Yes | planet-id | Planet identifier |

---

### GET `/api/planet/{planet_id}/raid/active`

Get active raid for planet.

- **ID**: `webapp-planet-raid-active`
- **Fields**: `planet_id`, `fleet_id`, `status`, `updated_at`, `fleet_owner`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `planet_id` | string | Yes | planet-id | Planet identifier |

---

### GET `/api/planet/raid/active/fleet/{fleet_id}`

Get active raid for fleet.

- **ID**: `webapp-planet-raid-active-fleet`
- **Fields**: `planet_id`, `fleet_id`, `status`, `updated_at`, `planet_owner`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `fleet_id` | string | Yes | fleet-id | Fleet identifier |

---

### GET `/api/planet/list/all/page/{page}`

Catalog list of every planet on the chain, paginated.

- **ID**: `webapp-planet-list-all`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `page` | integer | Yes | `\d+` | Page number, 1-indexed |

---

### GET `/api/planet/list/owner/{owner}/page/{page}`

Catalog list of planets owned by a player.

- **ID**: `webapp-planet-list-by-owner`

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `owner` | string | Yes | player-id | Owning player identifier (e.g. `1-11`) |
| `page` | integer | Yes | `\d+` | Page number |

---

## Sector and contest snapshots

`data.sector` on the planet detail response comes from `structs.planet.sector`:
44, 127, or 999; SQL 0 denotes an unassigned indexed record. This does not change
consensus combat or travel. Contest-specific claims and coverage are available
through the [Influence API](influence.md), whose scoring sector can be 0 for
“All planets”.

**Sector field verified against:** webapp `4fb40a54`, `PlanetManager::getPlanet`;
structs-pg `4d04c29`, `planet-sector-20261110`.

## Response Schema

Raid reads return one flat row, or `null` when there is no active raid:

```json
{
  "success": true,
  "errors": [],
  "data": {
    "planet_id": "2-1",
    "fleet_id": "9-12",
    "status": "ongoing",
    "updated_at": "2026-12-22 19:19:21+00",
    "fleet_owner": "1-12"
  }
}
```

The `/api/planet/list/...` endpoints return the shared envelope with rows **directly in `data` as a flat array** (default page size 100, `?limit=` 1 to 10000 — if you get a full page, fetch the next one). Bespoke planet endpoints also use the `{ "success", "errors", "data" }` envelope. See [Web Application API Protocol](../../protocols/webapp-api-protocol.md).
