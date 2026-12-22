---
description: Read permission records from the web application catalog, resolved into a form easier to inspect than the raw bitmask.
---

# Webapp Permission API Endpoints

- **Entity**: Permission (`structs.permission`)
- **Base URL**: `${webappBaseUrl}` (default: `http://localhost:8080`, public guild webapp: `https://crew.oh.energy`)
- **Last Updated**: May 13, 2026
{: .cx-spec}

---

## Overview

Per-object, per-player permission grants. The chain stores a 25-bit permission mask per `(object_id, player_id)` pair; bits are documented in [Permission System](../../knowledge/mechanics/permissions.md). For grants tied to a guild rank rather than a specific player, see [Webapp Permission Guild Rank API Endpoints](permission-guild-rank.md).

---

## Endpoint Summary

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/permission/all/page/{page}` | List every permission grant | Yes |
| GET | `/api/permission/object/{object_id}/page/{page}` | List grants on an object | Yes |
| GET | `/api/permission/player/{player_id}/page/{page}` | List grants held by a player | Yes |

---

## Endpoint Details

### GET `/api/permission/all/page/{page}`

- **ID**: `webapp-permission-all`

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `page` | integer | Yes | `\d+` | Page number |

---

### GET `/api/permission/object/{object_id}/page/{page}`

- **ID**: `webapp-permission-by-object`

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `object_id` | string | Yes | entity-id | Target object identifier |
| `page` | integer | Yes | `\d+` | Page number |

---

### GET `/api/permission/player/{player_id}/page/{page}`

- **ID**: `webapp-permission-by-player`

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `player_id` | string | Yes | player-id | Player identifier |
| `page` | integer | Yes | `\d+` | Page number |

---

Responses use the shared envelope (`{ "success": true, "errors": [], "data": [ ...rows ] }`); catalog rows are returned **directly in `data` as a flat array** with a default page size of 100 — if `data.length === 100`, request the next page. `?limit=` changes the page size (1 to 10000). See [Web Application API Protocol](../../protocols/webapp-api-protocol.md).
