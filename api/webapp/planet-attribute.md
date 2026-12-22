---
description: "Read planet attributes from the web application catalog: the per-planet key-value values behind ore, slots, and defenses."
---

# Webapp Planet Attribute API Endpoints

- **Entity**: PlanetAttribute (`structs.planet_attribute`)
- **Base URL**: `${webappBaseUrl}` (default: `http://localhost:8080`, public guild webapp: `https://crew.oh.energy`)
- **Last Updated**: May 13, 2026
{: .cx-spec}

---

## Overview

Per-planet typed attributes (planetary shield, defensive counts, the raid clock, **mine/refine clocks**). Cache rows are deleted when the chain attribute reaches zero — missing rows mean "no value", not "value of zero".

Mine and refine `blockStart` live on the **planet** (`blockStartOreMine` / `blockStartOreRefine`, attribute prefixes `12-` / `13-`). Do not read them from struct attributes. See [Proof-of-work](../../knowledge/mechanics/hashing.md).

---

## Endpoint Summary

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/planet-attribute/all/page/{page}` | List every planet attribute row | Yes |
| GET | `/api/planet-attribute/object/{object_id}/page/{page}` | List attributes on a planet | Yes |
| GET | `/api/planet-attribute/type/{attribute_type}/page/{page}` | List one attribute type across every planet | Yes |

---

## Endpoint Details

### GET `/api/planet-attribute/all/page/{page}`

- **ID**: `webapp-planet-attribute-all`

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `page` | integer | Yes | `\d+` | Page number |

---

### GET `/api/planet-attribute/object/{object_id}/page/{page}`

- **ID**: `webapp-planet-attribute-by-object`

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `object_id` | string | Yes | planet-id | Planet identifier (e.g. `2-1`) |
| `page` | integer | Yes | `\d+` | Page number |

---

### GET `/api/planet-attribute/type/{attribute_type}/page/{page}`

- **ID**: `webapp-planet-attribute-by-type`

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `attribute_type` | string | Yes | -- | Attribute type name (e.g. `planetaryShield`, `blockStartRaid`, `blockStartOreMine`) |
| `page` | integer | Yes | `\d+` | Page number |

---

Responses use the shared envelope (`{ "success": true, "errors": [], "data": [ ...rows ] }`); catalog rows are returned **directly in `data` as a flat array** with a default page size of 100 — if `data.length === 100`, request the next page. `?limit=` changes the page size (1 to 10000). See [Web Application API Protocol](../../protocols/webapp-api-protocol.md).
