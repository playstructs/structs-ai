---
title: "Rankings, charts and prices (guild API)"
description: "Leaderboards, inventory, guild bank history, one object's numbers over time, market prices and counts from a guild's API: what to call for each chart."
find: leaderboard, chart, time series, stats over time, inventory api, guild bank api
redirect_from:
  - /api/webapp/stat
  - /api/webapp/stat.html
---

# Rankings, charts and prices

For drawing a dashboard. Most of it needs a [sign-in](auth.md); the [guild directory and statistics](guild.md#open-to-everyone) do not. The [wrapper and paging](README.md) are the same everywhere.

Amounts are text, counts are numbers. `?limit=` takes 1 to 10,000, and leaderboards give 50 rows if you leave it out. `?bucket=1h` or `1d` groups by hour or day, over the last 30 days.

## Influence contests

Use the [Influence API](influence.md) for standings, personal scores, planet coverage,
and inclusive block-height history. Personal totals are not additive guild shares.

## What to call for a dashboard

| Job | Call |
|-----|------|
| Format any amount | `GET /api/denom` once, cache; never hardcode exponents |
| Resolve a name, id, or address | `GET /api/resolve?q=` or `GET /api/objects?ids=` |
| Rank players / guilds / reactors / substations / providers | `GET /api/leaderboard/{kind}` |
| Who holds a denom | `GET /api/inventory/denom/{denom}/page/{page}` |
| One owner's balances | `GET /api/inventory/owner/{owner_type}/{owner_id}` |
| Every guild bank, live | `GET /api/guild-bank` |
| One guild's mint/burn/infuse volume | `GET /api/guild-bank/{guild_id}/history?bucket=` |
| Energy storefront | `GET /api/provider/market` |
| One buyer's open agreements + escrow remaining | `GET /api/agreement/owner/{owner}/market` |
| One object's metric over time | `GET /api/stat/{metric}/object/{key}/range/page/{n}` |
| Galaxy-wide metric (average and sum) | `GET /api/stat/{metric}/aggregate/range` |
| Activity volume by category | `GET /api/planet-activity/stats` |
| One player's combat / activity feed | `GET /api/planet-activity/player/{id}/page/{n}` |
| One player's activity counts | `GET /api/planet-activity/player/{id}/stats` |
| Ledger volume by action/denom | `GET /api/ledger/stats` |
| Power-margin census | `GET /api/player/power/at-risk`, `GET /api/player/{id}/power` |
| Raid board | `GET /api/planet-raid/all/page/{n}` or `.../status/{status}/page/{n}` |
| Counts of everything | `/api/{player,planet,struct,fleet,work}/count` plus `/api/player/active/count`, `/api/struct/status/counts` |
| Indexer tip vs chain tip | `GET /api/block` (auth) or `meta.height` on stamped responses |

Read `/api/denom` for `precision_suffix`, unit scales, and `.infused` / `.defusing` state suffixes.

## Units and lookup

### GET `/api/denom`

Unit registry: `ualpha` and `ore`, plus every `uguild.{guild_id}` (optional `guild_meta.denom` JSON scale). Also `state_suffixes`, `unknown_denom`, energy base (`milliwatt` / watt, exponent 3), and `precision_suffix: "_p"`. `data.amounts` is `"string"`; counts and ratios are numbers.

### GET `/api/resolve?q=`

Required `q`. Object key (`N-M`) returns one typed row. Bech32 ≥32 chars looks up `player_address`. Anything else is ILIKE on player username, guild name/tag, substation name. Cap `PaginationLimits::BATCH_IDS_MAX` (**200**). `address` (`8-N`) and `infusion` (`7-N`) are not addressable by object key — `object` is `null`.

### GET `/api/objects?ids=`

Comma-separated object keys, same typed fetch as resolve. Cap **200** ids (`RegexPattern::IDS`); more than that is `400`. Projections are explicit column lists, not `SELECT *`.

Resolvable types: guild, player, planet, reactor, substation, struct, allocation, fleet, provider, agreement.

## Leaderboards

### GET `/api/leaderboard/{kind}`

`kind` ∈ `player|guild|reactor|substation|provider`. Query: `order` (allowlisted per kind or `400 order_invalid`), `limit` (default 50, clamp 1–10000).

| kind | Default order | Amount columns (strings, `_p`) |
|------|---------------|--------------------------------|
| player | `alpha_value DESC` | `alpha_balance_p`, `alpha_value_p` |
| guild | `collateral DESC` | `collateral_p`, `supply_p`, `member_capacity_p`, `member_load_p`, `shared_connection_capacity_p` |
| reactor | `fuel DESC` | `fuel_p`, `power_p` |
| substation | `load DESC` | `load_p`, `member_capacity_p`, `shared_connection_capacity_p` |
| provider | `agreement_count DESC` | `rate_amount_p` |

Player also has `username`, `guild_id`. Height stamped from `api_refresh_state` for that leaderboard model.

## Inventory and guild banks

These authenticated reads use complete snapshot metadata, with required model
`inventory` for balance lists and `guild_bank` for the current bank list. Inspect
`data_ready`, model height and contract/epoch from that response. General bank
history has a consistent boundary but no required current-bank projection.
Mint/redeem/convert remain native transactions.

Inventory `balance` is an exact string or, for incomplete synthetic claims, null.
Address rows and their player/guild aggregates describe overlapping assets: never
sum all owner types into a global supply. Current ownership includes approved
retained addresses and canonical vaults; guild vaults remain guild assets.
`ualpha.infused` combines complete native bonded stake with stored generator fuel
(including disabled positions). `ualpha.defusing` uses actual native unbonding claims,
including held entries. Neither is a historical ledger-sum spendable balance.
Use [player funds](player.md#exact-funds-and-raw-values) for spendable vault Alpha.

Preserve the full denomination, including dots/slashes, and URL-encode it as a path
value. Do not split a slash-bearing bank denomination into a different asset.

### GET `/api/inventory/denom/{denom}/page/{page}`

Optional `?limit=`. Rows from `structs.api_inventory`: `owner_type`, `owner_id`, `denom`, `balance` (text), order balance DESC.

### GET `/api/inventory/owner/{owner_type}/{owner_id}`

Same table, one owner. `owner_type` is a `structs.object_type` enum value (`player`, `guild`, …).

### GET `/api/guild-bank`

Every row in `structs.api_guild_bank`: `guild_id`, `denom`, `collateral`, `supply` (text), `ratio`. These are exact current projection values. Supply includes the genesis bank
baseline once, plus later issuance/burn, including escrow/module holdings regardless
of economic attribution. Collateral follows the tagged bank collateral pool; a
player wallet or guild vault is not that pool. History is movement volume, not an
alternate source for current supply/collateral.

### GET `/api/guild-bank/{guild_id}/history`

Optional `?bucket=1h` (else day). Last 30 days. Ledger actions `minted|burned|infused|defusion_completed` on `uguild.{id}` and `uguild.{id}.%`. Rows: `bucket`, `action`, `denom`, `volume` (signed text; debits negative).

## Markets

### GET `/api/provider/market`

Offers with `openMarket` or `guildMarket` access. Providers that are closing or have reserves set aside are excluded. Each row includes the substation owner, inferred `guild_id` and the `committed_capacity` of still-open agreements. The height stamp comes from the `guild_bank` refresh model.

Both `rate_amount` and `alpha_equivalent_rate_p` price **one block of `rate_capacity` mW**. For `ualpha` the values match. For a guild token the equivalent is `floor(rate_amount × collateral / supply)` in ualpha, or null without valid backing data. A fractional equivalent can round to zero. Use the bank's collateral and supply to compare prices precisely.

### GET `/api/agreement/owner/{owner}/market`

Agreements for the given player or guild owner. `blocks_remaining` is the number of blocks to the end, with a minimum of zero. `escrow_remaining` is text in the provider's base denomination.

`escrow_remaining = floor(capacity / rate_capacity) × rate_amount × blocks_remaining`

For 1,000,000 mW priced at 1 ualpha per 1,000,000 mW per block, 100 remaining blocks represent 100 ualpha.

## Time series

### GET `/api/stat/{metric}/object/{object_key}/range/page/{page}`

One object's number over time. `start_time` (included) and `end_time` (not included) are required, in unix seconds.

```text
GET /api/stat/power/object/1-11/range/page/1?start_time=1715000000&end_time=1715600000
```

```json
{
  "success": true,
  "errors": [],
  "data": [
    { "time": "2024-05-06T14:18:20Z", "value": 1024 },
    { "time": "2024-05-06T14:23:20Z", "value": 1018 }
  ]
}
```

| Metric | Object |
|---|---|
| `ore`, `fuel`, `capacity`, `load`, `power` | Any |
| `structs_load` | A player, `1-…` |
| `connection_count`, `connection_capacity` | A substation, `4-…` |
| `struct_health`, `struct_status` | A struct, `5-…` |

The longest window is 7 days, or 30 days with `?bucket=`, which gives the average of each hour or day.

| 400 with | Means |
|---|---|
| `start_time_end_time_required` | One of them is missing |
| `time_range_invalid` | The end is not after the start |
| `time_range_too_large` | The window is too long |
| `object_key_invalid` | Not an ID, or the wrong kind of object for this metric |

### GET `/api/stat/{metric}/aggregate/range`

Required query: `object_type`, `start_time`, `end_time` (unix seconds). Optional `bucket` (`1h` default, or `1d`). Max window 30 days. `400 object_type_start_time_end_time_required` if any of the three is missing.

Reads **precomputed** LOCF hourly snapshots from `structs.stat_rollup` (`sum`, `population`, `samples`; `avg` is `sum / population` when population > 0). Empty buckets are **absent**. The unfinished current hour is not present until the `:02` cron writes it. `?bucket=1d` takes the last hourly row of each day and sums that day's `samples`.

Family-two metrics still require their entity `object_type` (`structs_load` → player, `connection_*` → substation, `struct_health`/`struct_status` → struct).

Events over time, for everyone or one player: [planet activity](planet-activity.md).

### GET `/api/ledger/stats`

Optional `bucket`, `denom`. Last 30 days. Rows: `bucket`, `action`, `denom`, `volume` (text), `count`.

## Power, raids and counts

| Method | Path | Notes |
|--------|------|--------|
| GET | `/api/player/{player_id}/power` | `view.player` capacity/load including `_p` and `margin` / `margin_p` |
| GET | `/api/player/power/at-risk` | Same columns, `ORDER BY margin ASC`, `?limit=` default 25 |
| GET | `/api/player/count` | `count(*)` on `player` |
| GET | `/api/player/active/count` | `lastAction` within `?window_blocks=` (default **16363**) |
| GET | `/api/planet/count` | Planet census |
| GET | `/api/planet-raid/all/page/{page}` | `planet_id`, `fleet_id`, `status`, `updated_at`, `seized_ore`; `?limit=` |
| GET | `/api/planet-raid/status/{status}/page/{page}` | Same, filtered |
| GET | `/api/struct/status/counts` | `view.struct_status`: materialized, built, online, stored, hidden, destroyed, locked, total |
| GET | `/api/struct/count` | Optional `?is_destroyed=0\|1` |
| GET | `/api/fleet/count` | Fleet census |
| GET | `/api/work/count` | Outstanding `view.work` rows |
| GET | `/api/block` | `height`, `tip_height`, `lag_blocks`, `status`, `updated_at` from `current_block` |
| GET | `/api/grid/attribute-type/{attribute_type}/object-type/{object_type}/page/{page}` | Grid slice by attribute **and** object type; `?order=` allowlisted |

How a guild bank works: [Central Banks](../../knowledge/economy/guild-banking.md).
