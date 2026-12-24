---
title: "Every list a guild's API keeps"
description: "Agreements, providers, allocations, reactors, fleets, permissions and the rest: the address of each list, how to filter it and what a row holds."
find: list all providers, list agreements, list reactors, list substations, list permissions, list fleets, grid attributes, defusions
redirect_from:
  - /api/webapp/address-tag
  - /api/webapp/address-tag.html
  - /api/webapp/agreement
  - /api/webapp/agreement.html
  - /api/webapp/allocation
  - /api/webapp/allocation.html
  - /api/webapp/banned-word
  - /api/webapp/banned-word.html
  - /api/webapp/defusion
  - /api/webapp/defusion.html
  - /api/webapp/fleet
  - /api/webapp/fleet.html
  - /api/webapp/grid
  - /api/webapp/grid.html
  - /api/webapp/guild-membership-application
  - /api/webapp/guild-membership-application.html
  - /api/webapp/permission
  - /api/webapp/permission.html
  - /api/webapp/permission-guild-rank
  - /api/webapp/permission-guild-rank.html
  - /api/webapp/planet-attribute
  - /api/webapp/planet-attribute.html
  - /api/webapp/provider
  - /api/webapp/provider.html
  - /api/webapp/reactor
  - /api/webapp/reactor.html
  - /api/webapp/struct-attribute
  - /api/webapp/struct-attribute.html
  - /api/webapp/struct-defender
  - /api/webapp/struct-defender.html
  - /api/webapp/substation
  - /api/webapp/substation.html
---

# Every list a guild's API keeps

Each address below is a `GET` that needs a [sign-in](auth.md) and gives a flat array in `data`, 100 rows a page. Add `/page/{page}` to the end unless the table says otherwise. The [wrapper, paging and freshness](README.md) are the same for all of them.

One object, with no sign-in? [Ask the chain](../queries/README.md). The players, guilds, planets, structs, ledger and stake lists are on [their own pages](README.md#the-page-for-each-object).

## Power for sale

### Providers

| Address | Rows |
|---|---|
| `/api/provider/all` | Every provider |
| `/api/provider/owner/{player_id}` | One owner's |
| `/api/provider/denom/{denom}` | Paid in one token, such as `ualpha` or `uguild.0-1` |
| `/api/provider/substation/{substation_id}` | Selling from one substation |
| `/api/provider/market`, no page | The shop window: each price in Alpha, how much is already sold, and the guild |

The offer prices one increment of `rate_capacity` milliwatts for one block in `rate_denom`. Divide the requested capacity by that increment before multiplying by the rate and number of blocks. Require a positive whole number of increments. Check `closing` and `reserve_set_aside` before opening or changing an agreement. Read the [chain offer](../queries/provider.md) for reserve and earnings amounts.

Prices over time: [analytics](analytics.md). How selling works: [energy market](../../knowledge/economy/energy-market.md).

### Agreements

| Address | Gives |
|---|---|
| `/api/agreement/all` | Every agreement |
| `/api/agreement/provider/{provider_id}` | One provider's |
| `/api/agreement/owner/{player_id}/market`, no page | One buyer's, with `blocks_remaining` and `escrow_remaining` |
| `/api/agreement/allocation/{allocation_id}`, no page | **One** agreement, or null |
| `/api/agreement/owner/{player_id}`, no page | **One** agreement, or null, even if they have several. Use `/market` for all of them |
| `/api/agreement/creator/{address}`, no page | **One** agreement, or null |

A row has `id`, `provider_id`, `allocation_id`, `capacity`, `start_block`, `end_block`, `creator` (the address that signed), `owner` (the buyer), `created_at` and `updated_at`. It has no `consumer_id` and no `guild_id`. For a guild's agreements, read the guild's `entry_substation_id`, list that substation's providers, then list each provider's agreements.

## Power moving around

### Allocations

| Address | Rows |
|---|---|
| `/api/allocation/all` | Every allocation |
| `/api/allocation/source/{object_id}` | Taking power from this object |
| `/api/allocation/destination/{substation_id}` | Feeding this substation |
| `/api/allocation/controller/{player_id}` | That this player may change |
| `/api/allocation/creator/{address}` | Made by this address |

The destination is empty until it is connected.

### Substations

| Address | Rows |
|---|---|
| `/api/substation/all` | Every substation |
| `/api/substation/owner/{player_id}` | One owner's |

Who is connected to one: `/api/player/list/substation/{substation_id}`. Its cap for each player is not in the row: read `connectionCapacityMaximum` from the [grid](#grid-attributes), where 0 means no cap.

### Reactors

| Address | Rows |
|---|---|
| `/api/reactor/all` | Every reactor |
| `/api/reactor/guild/{guild_id}` | One guild's |
| `/api/reactor/owner/{player_id}` | One owner's |
| `/api/reactor/validator/{validator_address}` | Run by this validator, `structsvaloper1…` |

### Stake being withdrawn

| Address | Rows |
|---|---|
| `/api/defusion/all` | Every withdrawal under way |
| `/api/defusion/validator/{validator_address}` | From one validator |
| `/api/defusion/delegator/{address}` | By one address |

A row has `validator_address`, `delegator_address`, `defusion_type`, `amount`, `denom` and its times. Finished ones are cleared out. [How withdrawing works](../../examples/workflows/stake-alpha.md).

## Forces

### Fleets

| Address | Rows |
|---|---|
| `/api/fleet/list/all` | Every fleet |
| `/api/fleet/list/location/{planet_id}` | At one planet |
| `/api/fleet/player/{player_id}`, no page | One player's |
| `/api/fleet/count`, no page | How many there are |

### Who defends whom

| Address | Gives |
|---|---|
| `/api/struct-defender/all` | Every pair |
| `/api/struct-defender/protected/{struct_id}` | Everything guarding this struct |
| `/api/struct-defender/defending/{struct_id}`, no page | **One** row: what this struct guards. It can guard only one |

A row has `defending_struct_id` and `protected_struct_id`. Destruction of either struct removes the pair. A fleet departure can suspend protection while leaving the assignment in this list. Check locations before counting defenders.

## Attributes

An attribute is one number kept for one object. **A missing row means there is no value, which the chain reads as 0.**

### Grid attributes

`capacity`, `load`, `structsLoad`, `connectionCapacity`, `connectionCapacityMaximum`, `connectionCount`, `fuel`, `power`, `ore`, `lastAction`, `nonce`, `proxyNonce`. Power is in milliwatts.

| Address | Rows |
|---|---|
| `/api/grid/all` | Everything |
| `/api/grid/object/{object_id}` | All the attributes of one object |
| `/api/grid/attribute-type/{attribute}` | One attribute across every object, such as `ore` |
| `/api/grid/attribute-type/{attribute}/object-type/{object_type}` | The same for one kind of object. Takes a limited `?order=` |

Changes as they happen: the `structs.grid.…` subjects of [the live stream](../streaming/README.md).

### Planet attributes

The shield, defenses and clocks of a planet: `planetaryShield`, `blockStartRaid`, `blockStartOreMine`, `blockStartOreRefine` and more. The server reads effective values for the indexed window. The clocks mirror active jobs. For the challenge and player streak, read [production](work.md#daily-production).

| Address | Rows |
|---|---|
| `/api/planet-attribute/all` | Everything |
| `/api/planet-attribute/object/{planet_id}` | One planet's |
| `/api/planet-attribute/type/{attribute}` | One attribute across every planet |

### Struct attributes

`health`, `status`, `blockStartBuild` and `protectedStructIndex`. The effective status accounts for production expiry. A rig can go offline at the UTC boundary without an individual status event.

| Address | Rows |
|---|---|
| `/api/struct-attribute/all` | Everything |
| `/api/struct-attribute/object/{struct_id}` | One struct's |
| `/api/struct-attribute/type/{attribute}` | One attribute across every struct |

## People and permissions

### Requests to join a guild

| Address | Rows |
|---|---|
| `/api/guild-membership-application/all` | Every invite and request, old ones too |
| `/api/guild-membership-application/guild/{guild_id}` | For one guild |
| `/api/guild-membership-application/player/{player_id}` | For one player |

| Field | Holds |
|---|---|
| `guild_id`, `player_id` | Who, and where to |
| `join_type` | `invite`, `request`, `direct` or `proxy` |
| `status` | `proposed`, `approved`, `denied` or `revoked`. It is **not** called `registration_status` here |
| `proposer` | Who started it |
| `substation_id` | Where they will be connected |
| `created_at`, `updated_at` | When |

### Permissions

| Address | Rows |
|---|---|
| `/api/permission/all` | Every grant to a player |
| `/api/permission/object/{object_id}` | On one object |
| `/api/permission/player/{player_id}` | Held by one player |

Each grant is a number made of 25 flags: [what each flag allows](../../knowledge/mechanics/permissions.md). To answer "may this key do that?", use [this program](../../examples/workflows/permission-checking.md) instead.

### Permissions by guild rank

| Address | Rows |
|---|---|
| `/api/permission-guild-rank/all` | Every grant to a rank |
| `/api/permission-guild-rank/object/{object_id}` | On one object |
| `/api/permission-guild-rank/guild/{guild_id}` | In one guild |

A member at that rank or better has the permission. Rank 1 is the best.

### Address tags

| Address | Rows |
|---|---|
| `/api/address-tag/all` | Every label a guild has put on an address |
| `/api/address-tag/address/{address}` | The labels on one |

### Banned words

`/api/banned-word/all`, no page, gives every word. The web client checks planet names against it before signing. **The chain does not**: its own [name rules](../../knowledge/mechanics/ugc-moderation.md) cover only length and characters.
