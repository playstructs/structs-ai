---
description: "Read the constants a guild's web application was seeded with. They can be out of date, so check the chain before you rely on one."
---

# Webapp Setting API Endpoints

- **Entity**: Setting (`structs.setting`)
- **Base URL**: `${webappBaseUrl}` (default: `http://localhost:8080`, public guild webapp: `https://crew.oh.energy`)
- **Last Updated**: May 13, 2026
{: .cx-spec}

---

## Overview

**These are seeded values, not the chain's rules.** They are written when the guild's stack is set up, and nothing updates them when the game changes. On 23 December 2026 Orbital Hydro's copy said `PLANETARY_SHIELD_BASE` is 1500, while the chain gives a bare planet a shield of 25. Each row has an `updated_at`.

For a value that decides something, read the object on the chain, or [combat](../../knowledge/mechanics/combat.md) and [the rules](../../reference/facts.md). The table is `(name, value)`, keyed on `name`.

---

## Endpoint Summary

| Method | Path | Description | Auth Required |
|--------|------|-------------|---------------|
| GET | `/api/setting` | Return every setting row | No (public) |

`/api/setting` is public; no session cookie is required. See the current
[public access policy](auth.md#public-guild-reads) for the separate guild allowlist.

---

## Endpoint Details

### GET `/api/setting`

Return every setting in a single payload. There are no path or query parameters.

- **ID**: `webapp-setting-all`

#### Example

**Request**: `GET http://localhost:8080/api/setting`

**Response** (shape) — `queryAll` returns the `setting` rows **directly in `data` as a flat array** (`SELECT *` so each row carries the SQL columns, `name`, `value`, `updated_at`):

```json
{
  "success": true,
  "errors": [],
  "data": [
    { "name": "REACTOR_RATIO", "value": "...", "updated_at": "..." },
    { "name": "PLAYER_RESUME_CHARGE", "value": "...", "updated_at": "..." },
    { "name": "PLANETARY_SHIELD_BASE", "value": "...", "updated_at": "..." },
    { "name": "PLAYER_PASSIVE_DRAW", "value": "...", "updated_at": "..." },
    { "name": "PLANET_STARTING_ORE", "value": "...", "updated_at": "..." },
    { "name": "PLANET_STARTING_SLOTS", "value": "...", "updated_at": "..." }
  ]
}
```

The exact key list grows over time — treat `data` as an open list of name/value rows and match by `name`.

---

The response uses the standard envelope (see [Web Application API Protocol](../../protocols/webapp-api-protocol.md)).

*Row, envelope and public access checked against webapp `43bc1086`.*
