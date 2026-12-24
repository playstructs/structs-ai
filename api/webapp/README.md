---
title: "Guild API: how it answers"
description: "The API a guild's own server offers: base URL, sign-in, the envelope around every answer, paging, how fresh an answer is, and the page for each object."
permalink: /api/webapp/
find: guild api, webapp api, response format, envelope, success errors data, api paging, page size
redirect_from:
  - /api/webapp/README
  - /api/webapp/README.html
  - /protocols/webapp-api-protocol
  - /protocols/webapp-api-protocol.html
  - /schemas/responses
  - /schemas/responses.html
---

# Guild API: how it answers

Each guild can run its own server. It keeps history, lists and rankings that the chain does not. If the chain can answer your question, [ask the chain](../queries/README.md): it needs no sign-in and it is always current.

```bash
curl https://crew.oh.energy/api/guild/directory
```

`https://crew.oh.energy` is one guild's server. On your own [Guild Stack](../../knowledge/infrastructure/guild-stack.md) it is `http://localhost:8080`.

## Sign in

These are open to everyone: `/api/timestamp`, `/api/setting`, `/api/auth/*`, `/api/public/sector-blitz*`, and the [guild profile, name, directory, roster and statistics reads](auth.md#public-guild-reads). Everything else answers 401 until you [sign in](auth.md) with your player's key. You then send a session cookie or a bearer token.

## Every answer has the same wrapper

```json
{ "success": true, "errors": [], "data": { "id": "1-11" } }
```

1. Check `success`, not only the HTTP status. A server in front of the API can also fail with a page that is not JSON.
2. When it is false, `errors` is an object of keyed messages, such as `{"signature_validation_failed": "Invalid signature"}`. When it is true, it is an empty array.
3. Read `data`. It is one object, a flat array, or `null`. There is no `rows`, `player` or `guild` inside it. **A missing object is `null` with `success: true`, not a 404.**

Field names are the database's own, in `snake_case`. Expect new ones to appear.

**Numbers are strings.** Keep them as strings until you display them. A field ending in `_p` is the exact raw value: milliwatts for power, `ualpha` for Alpha. The same name without `_p` is rounded for display. **`null` means unknown, never zero.**

The status codes, and which ones to retry: [error codes](../error-codes.md#http-statuses).

## Lists and paging
{: #paging}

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
- There is no `/api/reactor/{id}` or `/api/substation/{id}`. Read [those from the chain](../queries/README.md).

## How fresh is it?
{: #snapshot-metadata}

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

After a send, wait for the block, then for `indexed_height` to reach it. A row that has not appeared yet does not mean the transaction failed: [look up its hash](../../patterns/README.md#sending).

## The page for each object

| You want | Page |
|---|---|
| To sign in, or sign up a player | [Sign in](auth.md) · [login example](../../examples/auth/webapp-login.md) |
| To add a second device to a player | [Player addresses](player-address.md) |
| A player: money, power, history | [Player](player.md) |
| A guild: profile, roster, power | [Guild](guild.md) · [join requests](lists.md#requests-to-join-a-guild) |
| A planet, its shield and raids | [Planet](planet.md) · [everything that happened there](planet-activity.md) · [attributes](lists.md#planet-attributes) |
| Structs and fleets | [Struct](struct.md) · [attributes](lists.md#struct-attributes) · [defenders](lists.md#who-defends-whom) · [fleet](lists.md#fleets) |
| Daily production, progress, payouts and open proofs | [Work](work.md) |
| Alpha, ore, Fleet Depot trades and IBC transfers | [Ledger](ledger.md) |
| Stake | [Infusion](infusion.md) · [withdrawals](lists.md#stake-being-withdrawn) · [reactor](lists.md#reactors) |
| Power bought, sold and shared | [Provider](lists.md#providers) · [agreement](lists.md#agreements) · [allocation](lists.md#allocations) · [substation](lists.md#substations) · [grid](lists.md#grid-attributes) |
| Rankings, charts, prices, inventory | [Analytics](analytics.md) · [one object over time](analytics.md#time-series) |
| Contest scores | [Sector Blitz](sector-blitz.md) · [Influence](influence.md) |
| Who may do what | [Permission](lists.md#permissions) · [by guild rank](lists.md#permissions-by-guild-rank) · [address tags](lists.md#address-tags) |
| Settings, time, block, banned words | [Time, block and settings](system.md) · [banned words](lists.md#banned-words) |

Events as they happen come from [the live stream](../streaming/README.md), not from here.
