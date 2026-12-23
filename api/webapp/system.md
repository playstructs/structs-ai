---
title: "Time, block and settings (guild API)"
description: "The server's clock for signing in, the block its copy of the chain has reached, and why the settings list is not the chain's rules."
redirect_from:
  - /api/webapp/setting
  - /api/webapp/setting.html
---

# Time, block and settings

| `GET` | Sign-in | `data` |
|---|---|---|
| `/api/timestamp` | No | `unix_timestamp`: the server's clock in seconds, not the chain's |
| `/api/block` | Yes | `chain_id`, `height`, `tip_height`, `lag_blocks`, `status`, `updated_at`, or null |
| `/api/setting` | No | Rows of `name`, `value` and `updated_at` |

## The clock

```json
{"success":true,"errors":[],"data":{"unix_timestamp":1704067200}}
```

Use it for the [sign-in proof](auth.md), which must be less than 600 seconds from the server's time.

## The block

`lag_blocks` is how far the server's copy is behind the chain. The answer has [`meta`](README.md#snapshot-metadata) too, but it speaks only for this request. It does not promise that a balance or a list of work read separately is ready.

## The settings

**These are not the chain's rules.** They are written when a guild sets up its server, and nothing updates them when the game changes. On 23 December 2026 one guild's copy said `PLANETARY_SHIELD_BASE` is 1500, while the chain gives a bare planet a shield of 25. Look at `updated_at`.

The names include `REACTOR_RATIO`, `PLAYER_RESUME_CHARGE`, `PLANETARY_SHIELD_BASE`, `PLAYER_PASSIVE_DRAW`, `PLANET_STARTING_ORE` and `PLANET_STARTING_SLOTS`. New ones can appear, so find a row by `name`.

For a number that decides something, read the object on the chain, or [the facts](../../reference/facts.md).
