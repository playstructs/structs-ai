---
description: "Read grid attributes from the web application: the key-value store behind most entity state, and the GRASS events that update it."
---

# Webapp Grid API Endpoints

- **Entity**: Grid attribute (`structs.grid` / GRASS `grid` events)
- **Base URL**: `${webappBaseUrl}` (default: `http://localhost:8080`, public guild webapp: `https://crew.oh.energy`)
- **Last Updated**: May 13, 2026
{: .cx-spec}

---

## Overview

The grid table holds per-object scalar attributes (`capacity`, `connectionCapacity`, `connectionCount`, `fuel`, `lastAction`, `load`, `nonce`, `ore`, `power`, `proxyNonce`, `structsLoad`, etc.). The same data drives the GRASS `structs.grid.{object_type}.{object_id}.{player_id}` event stream — see `.cursor/skills/structs-streaming/SKILL.md`. These read endpoints expose the current snapshot for browsing or analytics.

---

## Endpoint Summary

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/grid/all/page/{page}` | List every grid attribute row | Yes |
| GET | `/api/grid/object/{object_id}/page/{page}` | List all grid attributes for one object | Yes |
| GET | `/api/grid/attribute-type/{attribute_type}/page/{page}` | List one attribute type across every object | Yes |
| GET | `/api/grid/attribute-type/{attribute_type}/object-type/{object_type}/page/{page}` | Same, filtered to one object type; `?order=` allowlisted | Yes |

---

## Endpoint Details

### GET `/api/grid/all/page/{page}`

- **ID**: `webapp-grid-all`

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `page` | integer | Yes | `\d+` | Page number |

---

### GET `/api/grid/object/{object_id}/page/{page}`

- **ID**: `webapp-grid-by-object`

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `object_id` | string | Yes | entity-id | Object identifier (player, planet, struct, etc.) |
| `page` | integer | Yes | `\d+` | Page number |

---

### GET `/api/grid/attribute-type/{attribute_type}/page/{page}`

List one attribute type across every object that has it. Useful for "show me every entity with `ore > 0`" style scans (after client-side filtering).

- **ID**: `webapp-grid-by-attribute-type`

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `attribute_type` | string | Yes | -- | Attribute type name (e.g. `ore`, `capacity`, `load`, `fuel`, `power`) |
| `page` | integer | Yes | `\d+` | Page number |

---

Responses use the shared envelope (`{ "success": true, "errors": [], "data": [ ...rows ] }`); catalog rows are returned **directly in `data` as a flat array** with a default page size of 100 — if `data.length === 100`, request the next page. `?limit=` changes the page size (1 to 10000). See [Web Application API Protocol](../../protocols/webapp-api-protocol.md).
