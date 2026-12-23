---
title: "Read a guild (guild API)"
description: "Guild profiles, names, members, power and the directory from a guild's API: which addresses are open to everyone, what each answers, and an example."
---

# Read a guild from a guild's API

The [wrapper and paging](README.md) are the same everywhere.

## Open to everyone

No sign-in. A web page on another site may call these too, as long as it sends no cookie or token.

| `GET` | `data` |
|---|---|
| `/api/guild/directory` | `guild_id`, `name`, `logo`, `alpha`, `members` for each guild. **It leaves out guilds with no members or no stored profile**, so it is not a full list |
| `/api/guild/name` | `id` and `name` of each guild that has members |
| `/api/guild/this` | The guild that runs this server. It is not the signed-in player's guild |
| `/api/guild/count` | `count` |
| `/api/guild/{guild_id}` | One guild, below |
| `/api/guild/{guild_id}/name` | `name` |
| `/api/guild/{guild_id}/members/count` | `count` |
| `/api/guild/{guild_id}/roster` | One row for each member: `id`, `guild_id`, `username`, `pfp`, `pfp_client_render_attributes`, `guild_name`, `tag`, and `alpha` with `alpha_p`: what they hold, have staked and are withdrawing |
| `/api/guild/{guild_id}/power/stats` | `total_fuel`, `total_load`, `total_capacity`, `avg_connection_capacity`, each with an exact `_p` |
| `/api/guild/{guild_id}/planet/complete/count` | `count` of planets its members finished |

**How much power would I get if I joined?** Not `avg_connection_capacity`: that averages the guild's players wherever they are connected. Read `connectionCapacity` on the guild's `entrySubstationId` [from the chain](../queries/substation.md).

## After you sign in

| `GET` | Lists guilds |
|---|---|
| `/api/guild/list/all/page/{page}` | All of them |
| `/api/guild/list/owner/{player_id}/page/{page}` | Owned by a player |
| `/api/guild/list/primary-reactor/{reactor_id}/page/{page}` | With this main reactor |
| `/api/guild/list/entry-substation/{substation_id}/page/{page}` | That connect new members here |

Bank balances and inventory are at `/api/guild-bank` and `/api/inventory/…`, which also need a sign-in: [analytics](analytics.md#inventory-and-guild-banks). Requests to join: [membership applications](lists.md#requests-to-join-a-guild).

## One guild

```json
{
  "success": true,
  "errors": [],
  "data": {
    "id": "0-1",
    "name": "GuildName",
    "tag": "TAG",
    "owner": "1-1",
    "primary_reactor_id": "3-1",
    "entry_substation_id": "4-1",
    "entry_rank": "101",
    "join_infusion_minimum": "0",
    "website": "https://...",
    "socials": "{...}",
    "validator": "structsvaloper1...",
    "default_commission": "0.040000000000000000"
  }
}
```

This is part of the row. It also has the join rules, rank price, bank fees, `description`, `logo`, `endpoint`, `creator`, `status`, `this_infrastructure` and `reactor_ratio`. `socials` is JSON inside a string.

A guild's language and web address are not here. Read its own metadata file, or `structs.guild_meta` in a Guild Stack. A stored language of `EN` can simply mean the guild never said. See [the guild directory](../../guilds/index.md) and [live lookups](../../guilds/live-data.md).
