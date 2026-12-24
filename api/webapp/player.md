---
title: "Read a player (guild API, needs sign-in)"
description: "A player's profile, spendable Alpha, history, raids and power from a guild's API: each address, what each field means, and what null means."
---

# Read a player from a guild's API

**No sign-in?** The chain serves every player openly: `curl https://public.testnet.structs.network/structs/player/1-1000`. [Read a player on the chain](../queries/player.md). A guild's API adds history, search and lists.

All of these need a [sign-in](auth.md). The [wrapper and paging](README.md) are the same everywhere.

| `GET` | Gives |
|---|---|
| `/api/player/{player_id}` | [The profile](#the-profile), with funds |
| `/api/player/{player_id}/power` | Capacity, load and what is left |
| `/api/player/{player_id}/action/last/block/height` | `last_action_block_height`, for working out charge |
| `/api/player/{player_id}/ore/stats` | Ore `mined`, `seized` and `forfeited`, all time |
| `/api/player/{player_id}/planet/completed` | `count` of finished planets |
| `/api/player/{player_id}/raid/launched`, `/raid/won` | `count` |
| `/api/player/{player_id}/mini-game/{interface_name}` | Mini-game progress |
| `/api/player/raid/search` | [Search for someone to raid](#search) |
| `/api/player/transfer/search` | [Search for someone to send to](#search) |
| `/api/player/list/all/page/{page}` | Every player |
| `/api/player/list/guild/{guild_id}/page/{page}` | A guild's members |
| `/api/player/list/substation/{substation_id}/page/{page}` | Players on one substation |
| `/api/player/power/at-risk` | Players closest to going offline. `?limit=`, 25 unless you say |
| `/api/player/count`, `/api/player/active/count` | How many, and how many acted in the last `?window_blocks=` (16,363) |

Some only work for the player who is signed in: [their review state](#performance-review-state), and `PUT /api/player/mini-game/progress`. Rankings: [leaderboards](analytics.md#leaderboards). What they did: [planet activity](planet-activity.md#follow-one-player).

## The profile

One flat object, or null. It has `id`, `username`, `pfp`, `guild_id`, `guild_name`, `tag`, `substation_id`, `planet_id`, `fleet_id`, `primary_address` and a `fleet` object.

### Exact funds and raw values

A player's Alpha is in their [vault](../../tokenomics/vaults.md), not on `primary_address`.

| Field | Holds |
|---|---|
| `spendable_alpha_p` | `ualpha` the vault can spend now, as text |
| `available_alpha_p` | That, plus Alpha left on the player's own keys that can be collected |
| `alpha` | The same in whole Alpha, rounded down, for display |
| `vault_address` | The vault |
| `retained_alpha_p`, `retained_sources` | The part still on keys, and which ones |
| `funds_meta`, `retained_funds_meta` | Whether each figure is `ready`, at which `height`, and why not |
| `ore`, `load`, `structs_load`, `capacity`, `connection_capacity` | The chain's own numbers. Power is in milliwatts |

**`"0"` means none. `null` means unknown,** so never show it as zero or build a payment on it. Staked Alpha and refunds on their way are not in these figures: see [stakes](infusion.md).

`retained_funds_meta` looks at the 16 keys holding most. `complete: false` says there are more. If the checks are refused for being too frequent, the vault figure still comes back.

Before you spend, check the vault on the chain and simulate. To collect retained Alpha with `player-send`, the signing key needs `PermTokenTransfer`. The source address must still belong to that player and hold enough spendable funds. It needs no separate signing grant. See [actions and signing](../../develop/client/actions-and-signing.md).

## Search

| | Takes |
|---|---|
| `/api/player/raid/search` | `search_string`, `guild_id`, `min_ore`, `sector`, `fleet_away_only`, `not_under_attack`, `rival_guilds_only`, `undefeated`, `contest_id`, `count_only`, `page` |
| `/api/player/transfer/search` | `search_string`, required, and `guild_id` |

Raid search finds players with ore. It does not check whether their shields are down: [open planets](../../raid/index.md) does.

Sending to a player goes to their vault. Sending to an address you typed goes to exactly that address. Never swap one for the other.

## Names and pictures

There is no address here to change them. They live on the chain: [`player-update-name`](../../reference/commands/index.md) and `player-update-pfp`.

## Performance Review state

These routes act on the signed-in player. Send `?player_id={player_id}` on reads and writes, including a final background save. A different ID returns HTTP 409 `player_mismatch`.

| | Send | `data` |
|---|---|---|
| `GET /api/player/objective-state` | | `state` and `revision`. `{"v":1,"e":0}` and `0` at first |
| `PUT /api/player/objective-state` | `{state}` | The two after merging |
| `GET /api/player/objective-facts` | | `mined`, `refined`, `seized`, `reactor_infused`, `struct_types` |

**`PUT` merges, it does not replace.** Each time keeps its earliest value. A document with a higher reset number `e` replaces the other. Broken fields are dropped without an error. `revision` goes up only when something changed. [The document's shape](../../develop/client/state-and-data.md#performance-review-state).

| Status | Means |
|---|---|
| 400 `state_required` | `state` is missing or is not an object |
| 413 `state_too_large` | More than 32,768 bytes. If two documents only pass that once merged, the stored one is kept |
| 429 `rate_limited` | More than 30 `PUT`s in a minute |

The first `mined` and `seized` credits and the first `refined` credit in `ualpha` give the payout times in milliseconds. A daily step alone does not count. `reactor_infused` counts reactor stake. A missing time is null. For each type, `struct_types` gives the earliest creation time among the player's indexed structs with the built bit set. It does not establish the block when the build finished.
