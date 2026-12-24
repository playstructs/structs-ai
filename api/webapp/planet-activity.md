---
title: "What happened at a planet (guild API)"
description: "Raids, attacks, builds, fleet moves and shield changes from a guild's API: by planet, by player, by kind or one exact event, with 30 days of counts."
---

# What happened at a planet

A guild's API keeps every raid, attack, build and fleet move. Use this for history. To act on something as it happens, use [the live stream](../streaming/README.md).

All of these need a [sign-in](auth.md). The [wrapper and paging](README.md) are the same everywhere.

| `GET` | Gives |
|---|---|
| `/api/planet-activity/planet/{planet_id}/page/{page}` | One planet's events |
| `/api/planet-activity/player/{player_id}/page/{page}` | Everything one player took part in, wherever it was |
| `/api/planet-activity/category/{category}/page/{page}` | One kind of event |
| `/api/planet-activity/all/page/{page}` | Everything |
| `/api/planet-activity/planet/{planet_id}/event/{seq}?time={time}` | One exact event, with its full detail |
| `/api/planet-activity/stats` | Counts by kind, last 30 days. `?category=`, and `?bucket=1h` or `1d` |
| `/api/planet-activity/player/{player_id}/stats` | One player's daily counts, last 30 days. `?category=`, `?role=` |

**Categories:** `struct_attack`, `raid_status`, `fleet_arrive`, `fleet_depart`, `struct_status`, `struct_health`, `struct_move`, `struct_block_build_start`, `struct_block_ore_mine_start`, `struct_block_ore_refine_start`, `struct_defense_add`, `struct_defense_remove`, `shield_change`, `block_raid_start`.

## Follow one player

```text
GET /api/planet-activity/player/1-11/page/1?since_height=4796000&order=asc
```

| Add | Does |
|---|---|
| `since_height` | Exclusive lower bound. Returns rows with `block_height > since_height` |
| `category` | One kind |
| `role` | `attacker`, `target`, `owner`, `planet_owner`, `defender`, `protected` or `fleet_owner` |
| `order` | `desc`, the default, or `asc` |
| `include_total=1`, `include_meta=1` | A count of events, and the height of the page |

A row has `time`, `seq`, `planet_id`, `block_height`, `category`, `detail` as text, and `detail_json` as an object, or null if the text is not JSON.

- An event is one row, even when the player had two roles in it.
- `seq` counts within **one planet**. It cannot order events from two planets, so `since_seq` answers `400 since_seq_unsupported` here. The all-planets list does not take `since_height`.
- Roles record who owned things **when it happened**. In an attack, the attacker is `attackerPlayerId`, and each target is in `eventAttackShotDetail[].targetPlayerId`.
- A wrong value answers 400 with `category_invalid`, `role_invalid`, `order_invalid` or, for player counts by the hour, `bucket_invalid`.

### Continue without skipping events

Keep `since_height` fixed and request `order=asc` through every page. Several events in one block can straddle a page boundary. Saving the highest height on page one would skip the rest of that block. Advance the saved height only through fully processed blocks after draining the pages. On interruption, restart from the last saved height. When overlapping reads, deduplicate by `(block_height, time, planet_id, seq)` using the exact timestamp.

## Fetch one exact event

The live stream sends a short notice when an event is too long. Its `planet_id`, `seq` and `time` are the address of the full one:

```json
{
  "success": true,
  "errors": [],
  "data": {
    "time": "2026-10-30T12:34:56.123456Z",
    "planet_id": "2-1",
    "seq": "4",
    "category": "struct_attack",
    "block_height": "3353001",
    "detail": {"attackerStructId": "5-1", "eventAttackShotDetail": []}
  }
}
```

- Send `time` exactly as you got it, URL-encoded, with its timezone. **A JavaScript `Date` drops the microseconds, and then nothing matches.**
- `time` is the only parameter it takes. A malformed address answers `400 activity_key_invalid`. No such event is `data: null`.
- Here `seq` and `block_height` are text and `detail` is already an object.

## How current it is

The events are as current as the server's copy of the chain. The hourly counts are rebuilt every 10 minutes, so they can be behind. How the tables are stored: [database schema](../../knowledge/infrastructure/database-schema.md#structsplanet_activity).
