---
title: "Read a planet (guild API)"
description: "A planet, its shield, its raid and the raid board from a guild's API: every address, what each one answers, and an example."
---

# Read a planet from a guild's API

All of these need a [sign-in](auth.md). The [wrapper and paging](README.md) are the same everywhere. For one planet with no sign-in, [ask the chain](../queries/planet.md).

| `GET` | `data` |
|---|---|
| `/api/planet/{planet_id}` | One planet, below |
| `/api/planet/{planet_id}/shield` | `planet_id`, `planetary_shield`, and `block_start_raid`: the height the raid clock started, `0` or null when none is running |
| `/api/planet/{planet_id}/shield/health` | `health`: how much of the raid clock is left, 0 to 100. It falls as blocks pass after `block_start_raid` |
| `/api/planet/{planet_id}/raid/active` | The raid on this planet, below, or null |
| `/api/planet/raid/active/fleet/{fleet_id}` | The raid this fleet is making. `planet_owner` replaces `fleet_owner` |
| `/api/planet/list/all/page/{page}` | Every planet |
| `/api/planet/list/owner/{player_id}/page/{page}` | One player's planets |
| `/api/planet/count` | How many planets there are |
| `/api/planet-raid/all/page/{page}` | Every raid, newest first |
| `/api/planet-raid/status/{status}/page/{page}` | Raids with one [status](../../knowledge/mechanics/combat.md#raid-statuses) |

What happened at a planet: [planet activity](planet-activity.md). Counts and charts: [analytics](analytics.md).

## One planet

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

`sector` is 44, 127 or 999, and `0` when none is assigned. It matters only to [contests](influence.md), where sector 0 means every planet. It changes nothing about combat or travel.

## A raid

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
