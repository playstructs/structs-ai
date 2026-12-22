---
description: "Read live tunables from the web application: the settings that govern game behaviour and can change without a release."
---

# Webapp Setting API Endpoints

- **Entity**: Setting (`structs.setting`)
- **Base URL**: `${webappBaseUrl}` (default: `http://localhost:8080`, public guild webapp: `https://crew.oh.energy`)
- **Last Updated**: May 13, 2026
{: .cx-spec}

---

## Overview

Live tunables that control chain economy and gameplay constants. The table is `(name, value)` keyed on `name` and seeded with the values listed in [Database schema](../../knowledge/infrastructure/database-schema.md). Clients read this at startup and refresh relevant constants at protocol changes.
The table can include `REACTOR_RATIO`, `PLAYER_RESUME_CHARGE`, `PLANETARY_SHIELD_BASE`, `PLAYER_PASSIVE_DRAW`, `PLANET_STARTING_ORE`, `PLANET_STARTING_SLOTS`, etc.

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

*Setting row/envelope and public access verified against webapp `43bc1086`
SettingManager/SettingController; seeded constants are not a live native-rule certificate.*
