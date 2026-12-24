---
layout: null
sitemap: false
permalink: /api/webapp/README.md
---
{% raw %}<!-- Guild API: how it answers | Markdown copy of https://structs.ai/api/webapp/ | links start at https://structs.ai -->

# Guild API: how it answers

Each guild can run its own server. It keeps history, lists and rankings that the chain does not. If the chain can answer your question, [ask the chain](/api/queries/README.md): it needs no sign-in and it is always current.

```bash
curl https://crew.oh.energy/api/guild/directory
```

`https://crew.oh.energy` is one guild's server. On your own [Guild Stack](/knowledge/infrastructure/guild-stack.md) it is `http://localhost:8080`.

## Sign in

These are open to everyone: `/api/timestamp`, `/api/setting`, `/api/auth/*`, `/api/public/sector-blitz*`, and the [guild profile, name, directory, roster and statistics reads](/api/webapp/auth.md#public-guild-reads). Everything else answers 401 until you [sign in](/api/webapp/auth.md) with your player's key. You then send a session cookie or a bearer token.

## Every answer has the same wrapper

```json
{ "success": true, "errors": [], "data": { "id": "1-11" } }
```

1. Check `success`, not only the HTTP status. A server in front of the API can also fail with a page that is not JSON.
2. When it is false, `errors` is an object of keyed messages, such as `{"signature_validation_failed": "Invalid signature"}`. When it is true, it is an empty array.
3. Read `data`. It is one object, a flat array, or `null`. There is no `rows`, `player` or `guild` inside it. **A missing object is `null` with `success: true`, not a 404.**

Field names are the database's own, in `snake_case`. Expect new ones to appear.

**Numbers are strings.** Keep them as strings until you display them. A field ending in `_p` is the exact raw value: milliwatts for power, `ualpha` for Alpha. The same name without `_p` is rounded for display. **`null` means unknown, never zero.**

The status codes, and which ones to retry: [error codes](/api/error-codes.md#http-statuses).

## Lists and paging

Lists are at `/api/{object}/…/page/{page}`. Pages start at 1 and hold 100 rows. `?limit=` takes 1 to 10,000 on most lists. If a page comes back full, ask for the next.

| Add | To get | Where |
|---|---|---|
| `include_total=1` | `total` beside `data` | Most lists |
| `include_meta=1` | The height the page was read at | Most lists |
| `updated_since`, `after_id`, `since_seq`, `since_height`, `order`, `is_destroyed` | Only new or matching rows | Listed on each object's page. An unsupported one answers 400 |

- Player, infusion, ledger, fleet, planet and struct lists have `/list/` in the path, because `/api/player/{id}` is already one player.
- Rows can move between pages while you read. Do not treat several pages as one moment.
- A player's work, production and fleets come back whole, with no pages.
- `/api/objects?ids=` and the name search at `/api/resolve` take up to 200 IDs.
- There is no `/api/reactor/{id}` or `/api/substation/{id}`. Read [those from the chain](/api/queries/README.md).

## How fresh is it?

The server copies the chain, so it can be behind. Reads about players, money, work and generators carry a `meta` object that says how far:

| In `meta` | Tells you |
|---|---|
| `height`, `indexed_height`, `observed_tip` | The block this answer is from, the block the copy has reached, and the newest block it has seen. `null` when unknown |
| `source_time` | When that block was made |
| `data_ready` | The rows agree with each other at that height |
| `transaction_ready` | They are also current. **Do not build a transaction from an answer where this is false** |
| `models`, `required_models` | Which parts of the copy this answer needed, and the height of each |
| `chain_id`, `protocol`, `observed_protocol`, `activation_height` | Network, indexed protocol, observed protocol and protocol activation height |
| `api_contract`, `cache_epoch` | Which version of these rules. Drop your cache when `cache_epoch` changes |
| `inventory_authority` | How the server attributes balances to current owners |

The web client checks these fields together. Heights in this contract are strings.

```json
{
  "chain_id": "structstestnet-111",
  "protocol": "v0.24.0",
  "activation_height": "4796000",
  "api_contract": "structs-api-v024-1",
  "cache_epoch": "structs-api-v024-1:v0.24.0",
  "inventory_authority": "current-claims-v1"
}
```

For a transaction, require `observed_protocol` to match the indexed protocol and check `transaction_ready`. Compare the indexed height to a live node. A ready flag alone cannot tell you whether blocks are advancing.

Some answers add their own: `funds_meta` for a balance and `positions_meta` for stake. A list with `include_meta=1` has only the height, which does not promise the rest.

Even a ready answer reserves nothing. Before you sign, check the owner, permission and balance on the chain, and simulate.

After a send, wait for the block, then for `indexed_height` to reach it. A row that has not appeared yet does not mean the transaction failed: [look up its hash](/patterns/README.md#sending).

## The page for each object

| You want | Page |
|---|---|
| To sign in, or sign up a player | [Sign in](/api/webapp/auth.md) · [login example](/examples/auth/webapp-login.md) |
| To add a second device to a player | [Player addresses](/api/webapp/player-address.md) |
| A player: money, power, history | [Player](/api/webapp/player.md) |
| A guild: profile, roster, power | [Guild](/api/webapp/guild.md) · [join requests](/api/webapp/lists.md#requests-to-join-a-guild) |
| A planet, its shield and raids | [Planet](/api/webapp/planet.md) · [everything that happened there](/api/webapp/planet-activity.md) · [attributes](/api/webapp/lists.md#planet-attributes) |
| Structs and fleets | [Struct](/api/webapp/struct.md) · [attributes](/api/webapp/lists.md#struct-attributes) · [defenders](/api/webapp/lists.md#who-defends-whom) · [fleet](/api/webapp/lists.md#fleets) |
| Daily production, progress, payouts and open proofs | [Work](/api/webapp/work.md) |
| Alpha, ore, Fleet Depot trades and IBC transfers | [Ledger](/api/webapp/ledger.md) |
| Stake | [Infusion](/api/webapp/infusion.md) · [withdrawals](/api/webapp/lists.md#stake-being-withdrawn) · [reactor](/api/webapp/lists.md#reactors) |
| Power bought, sold and shared | [Provider](/api/webapp/lists.md#providers) · [agreement](/api/webapp/lists.md#agreements) · [allocation](/api/webapp/lists.md#allocations) · [substation](/api/webapp/lists.md#substations) · [grid](/api/webapp/lists.md#grid-attributes) |
| Rankings, charts, prices, inventory | [Analytics](/api/webapp/analytics.md) · [one object over time](/api/webapp/analytics.md#time-series) |
| Contest scores | [Sector Blitz](/api/webapp/sector-blitz.md) · [Influence](/api/webapp/influence.md) |
| Who may do what | [Permission](/api/webapp/lists.md#permissions) · [by guild rank](/api/webapp/lists.md#permissions-by-guild-rank) · [address tags](/api/webapp/lists.md#address-tags) |
| Settings, time, block, banned words | [Time, block and settings](/api/webapp/system.md) · [banned words](/api/webapp/lists.md#banned-words) |

Events as they happen come from [the live stream](/api/streaming/README.md), not from here.
{% endraw %}
