---
title: Webapp analytics and charting API
description: "Charting endpoints on the guild webapp: leaderboards, inventory, bank history, time-series aggregates, market snapshots, and census counts."
---

# Webapp analytics and charting API

- **Verified against**: structs-webapp `08e13e2` (2026-09-30)
- **Base URL**: `${webappBaseUrl}` (default: `http://localhost:8080`, public guild webapp: `https://crew.oh.energy`)
{: .cx-spec}

These routes exist to **draw the board**, not to look up one entity. Leaderboards, inventory, bank history, time-series aggregates, market snapshots, and census counts all return chart-ready rows: amounts as **strings**, endpoint-specific source/readiness metadata, and (where noted) `?bucket=1h|1d` windows over the last 30 days.

They still sit behind a session cookie. The exceptions are the [public guild reads](auth.md#public-guild-reads), such as `/api/guild/directory` and `/api/guild/0-1/power/stats`.

Envelope: `{ "success", "errors", "data" }` plus optional `meta` and `total`. Unwrap `data` after `success`. Protocol: [webapp-api-protocol](../../protocols/webapp-api-protocol.md). Per-entity lookup routes stay on their entity pages; this file is the charting map.

**Limits** (`PaginationLimits` in structs-webapp):

| Constant | Value | Applies to |
|---------|-------|------------|
| `DEFAULT` | 100 | Catalog / range page size when `?limit=` is omitted |
| `MAX` | **10000** | `?limit=` clamp on lists, leaderboards, stats, inventory, planet-raid |
| `LEADERBOARD_DEFAULT` | 50 | Leaderboards when `?limit=` is omitted |
| `BATCH_IDS_MAX` | **200** | `/api/objects?ids=` (regex cap) and `/api/resolve` name-search `LIMIT` |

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
| Galaxy-wide metric (LOCF average/sum) | `GET /api/stat/{metric}/aggregate/range` |
| Activity volume by category | `GET /api/planet-activity/stats` |
| One player's combat / activity feed | `GET /api/planet-activity/player/{id}/page/{n}` |
| One player's activity counts | `GET /api/planet-activity/player/{id}/stats` |
| Ledger volume by action/denom | `GET /api/ledger/stats` |
| Power-margin census | `GET /api/player/power/at-risk`, `GET /api/player/{id}/power` |
| Raid board | `GET /api/planet-raid/all/page/{n}` or `.../status/{status}/page/{n}` |
| Census tiles | `/api/{player,planet,struct,fleet,work}/count` plus `/api/player/active/count`, `/api/struct/status/counts` |
| Indexer tip vs chain tip | `GET /api/block` (auth) or `meta.height` on stamped responses |

`_p` fields are base-precision strings (ualpha, milliwatt, …). Unsuffixed twins are truncated display values. Read `/api/denom` for `precision_suffix`, unit scales, and `.infused` / `.defusing` state suffixes.

## Units and lookup

### GET `/api/denom`

- **ID**: `webapp-denom`

Unit registry: `ualpha` and `ore`, plus every `uguild.{guild_id}` (optional `guild_meta.denom` JSON scale). Also `state_suffixes`, `unknown_denom`, energy base (`milliwatt` / watt, exponent 3), and `precision_suffix: "_p"`. `data.amounts` is `"string"`; counts and ratios are numbers.

### GET `/api/resolve?q=`

- **ID**: `webapp-resolve`

Required `q`. Object key (`N-M`) returns one typed row. Bech32 ≥32 chars looks up `player_address`. Anything else is ILIKE on player username, guild name/tag, substation name. Cap `PaginationLimits::BATCH_IDS_MAX` (**200**). `address` (`8-N`) and `infusion` (`7-N`) are not addressable by object key — `object` is `null`.

### GET `/api/objects?ids=`

- **ID**: `webapp-objects`

Comma-separated object keys, same typed fetch as resolve. Cap **200** ids (`RegexPattern::IDS`); more than that is `400`. Projections are explicit column lists, not `SELECT *`.

Resolvable types: guild, player, planet, reactor, substation, struct, allocation, fleet, provider, agreement.

## Leaderboards

### GET `/api/leaderboard/{kind}`

- **ID**: `webapp-leaderboard`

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

- **ID**: `webapp-inventory-by-denom`

Optional `?limit=`. Rows from `structs.api_inventory`: `owner_type`, `owner_id`, `denom`, `balance` (text), order balance DESC.

### GET `/api/inventory/owner/{owner_type}/{owner_id}`

- **ID**: `webapp-inventory-by-owner`

Same table, one owner. `owner_type` is a `structs.object_type` enum value (`player`, `guild`, …).

### GET `/api/guild-bank`

- **ID**: `webapp-guild-bank`

Every row in `structs.api_guild_bank`: `guild_id`, `denom`, `collateral`, `supply` (text), `ratio`. These are exact current projection values. Supply includes the genesis bank
baseline once, plus later issuance/burn, including escrow/module holdings regardless
of economic attribution. Collateral follows the tagged bank collateral pool; a
player wallet or guild vault is not that pool. History is movement volume, not an
alternate source for current supply/collateral.

### GET `/api/guild-bank/{guild_id}/history`

- **ID**: `webapp-guild-bank-history`

Optional `?bucket=1h` (else day). Last 30 days. Ledger actions `minted|burned|infused|defusion_completed` on `uguild.{id}` and `uguild.{id}.%`. Rows: `bucket`, `action`, `denom`, `volume` (signed text; debits negative).

## Markets

### GET `/api/provider/market`

- **ID**: `webapp-provider-market`

Every provider with substation owner, inferred `guild_id`, `alpha_equivalent_rate_p` (guild-token rates converted via `api_guild_bank.ratio`; ualpha/alpha pass through), and `committed_capacity` of still-open agreements. Height stamped from the `guild_bank` refresh model.

### GET `/api/agreement/owner/{owner}/market`

- **ID**: `webapp-agreement-owner-market`

That owner's agreements plus `blocks_remaining` and `escrow_remaining` (capacity × rate × remaining blocks, text). `owner` is a player id.

## Time series

Raw per-object range still lives on [Webapp Stat API Endpoints](stat.md). Charting additions:

- Optional `?bucket=1h|1d` on the per-object range: `date_trunc` + `AVG(value)`. With a bucket the max window is **30 days** (`2592000` s); without it the max stays **7 days**.
- Optional `?limit=` on that range (default 100, max 10000).

### GET `/api/stat/{metric}/aggregate/range`

- **ID**: `webapp-stat-aggregate-range`

Required query: `object_type`, `start_time`, `end_time` (unix seconds). Optional `bucket` (`1h` default, or `1d`). Max window 30 days. `400 object_type_start_time_end_time_required` if any of the three is missing.

Reads **precomputed** LOCF hourly snapshots from `structs.stat_rollup` (`sum`, `population`, `samples`; `avg` is `sum / population` when population > 0). Empty buckets are **absent**. The unfinished current hour is not present until the `:02` cron writes it. `?bucket=1d` takes the last hourly row of each day and sums that day's `samples`.

Family-two metrics still require their entity `object_type` (`structs_load` → player, `connection_*` → substation, `struct_health`/`struct_status` → struct).

### GET `/api/planet-activity/stats`

- **ID**: `webapp-planet-activity-stats`

Optional `category`, `bucket` (`1h` or `1d`; omit = daily). Last 30 days from `planet_activity_hourly` / `planet_activity_daily`. Rows: `bucket`, `category`, `count`.

### GET `/api/planet-activity/player/{player_id}/stats`

- **ID**: `webapp-planet-activity-player-stats`

Daily only (`400 bucket_invalid` on `1h`). Optional `category`, `role` (`attacker|target|owner|planet_owner|defender|protected|fleet_owner`). Last 30 days from `planet_activity_player_daily`. Rows: `bucket`, `category`, `role`, `count`.

The matching event feed is `GET /api/planet-activity/player/{player_id}/page/{page}` (`?category=`, `?role=`, `?since_height=`, `?order=asc|desc`). See [Webapp Planet Activity API Endpoints](planet-activity.md).

### GET `/api/ledger/stats`

- **ID**: `webapp-ledger-stats`

Optional `bucket`, `denom`. Last 30 days. Rows: `bucket`, `action`, `denom`, `volume` (text), `count`.

## Power, raids, census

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

Entity pages that own the non-charting routes: [player](player.md), [planet](planet.md), [struct](struct.md), [fleet](fleet.md), [ledger](ledger.md), [work](work.md), [system](system.md), [grid](grid.md), [agreement](agreement.md), [provider](provider.md), [planet-activity](planet-activity.md), [stat](stat.md).

Guild banking economics: [Central Banks](../../knowledge/economy/guild-banking.md).

*Inventory/current-bank/history section verified against webapp `43bc1086`
InventoryController/InventoryManager and structs-pg `400e1c1` current claims and
current-supply projection. Other analytics sections retain their independent
verification scope.*
