---
title: "API quick reference: one card"
description: Base URLs, common endpoints, response formats, HTTP status codes, and rate limits. The one-page API card for agents.
find: endpoint list, base url, api url, http status, rest routes
redirect_from:
  - /reference/endpoint-index
  - /reference/endpoint-index.html
  - /reference/endpoint-quick-lookup
  - /reference/endpoint-quick-lookup.html
---

# API quick reference

Reading the chain is free and needs no key:

```bash
curl https://public.testnet.structs.network/structs/player/1-1000
```

## Addresses

| What | Public testnet | On your own machine |
|---|---|---|
| Chain REST: every game object | `https://public.testnet.structs.network` | `http://localhost:1317` |
| Chain RPC | `https://public.testnet.structs.network:26657` | `http://localhost:26657` |
| Chain events | `wss://public.testnet.structs.network:26657/websocket` | `ws://localhost:26657/websocket` |
| Guild API: lists, history, charts | `https://crew.oh.energy/api` (Orbital Hydro) | `http://localhost:8080/api` |
| Live game events (GRASS) | `wss://crew.oh.energy:1443` | `ws://localhost:1443` |

The Guild API and live events belong to a guild, not to the chain. Another guild has its own hosts: read `endpoint` on the [guild](../schemas/records.md#guild).

## Read the chain

| You want | Path |
|---|---|
| One object | `/structs/player/1-1000`, and the same for `planet`, `struct`, `fleet`, `guild`, `reactor`, `substation`, `provider`, `agreement`, `allocation`, `vault` |
| All of a kind | `/structs/player?pagination.limit=100` |
| A player's planets | `/structs/planet_by_player/1-1000` |
| Who owns an address | `/structs/address/structs1...` |
| A struct type | `/structs/struct_type/14` |
| The current block | `/blockheight` |
| A transaction's result | `/cosmos/tx/v1beta1/txs/[hash]` |

All 73 queries, each with its path: [Queries](commands/queries.md). By object: [the page for each object](../api/endpoints.md#find-the-page-for-an-object).

**Next page:** pass `pagination.next_key` back as `pagination.key`, URL-encoded, until it is null.

**Sending:** `POST /cosmos/tx/v1beta1/txs` with a signed transaction. [How to build and sign one](../api/transactions/submit-transaction.md).

## Read the Guild API

These need no login. Everything else answers 401 until you [sign in](../api/webapp/auth.md).

| You want | Path |
|---|---|
| Guilds with members | `/api/guild/directory`. It can leave some out: for every guild, read `/structs/guild` on the chain |
| One guild, its members, its power | `/api/guild/0-1`, `/api/guild/0-1/roster`, `/api/guild/0-1/power/stats` |
| Seeded constants | `/api/setting`. They can be out of date: the chain decides |
| Contests | `/api/public/sector-blitz` |

After signing in: [every route, by object](../api/webapp/README.md) and [charts and history](../api/webapp/analytics.md).

## Read the answers

- Numbers are strings: `"load":"50000"`.
- Power is in milliwatts and Alpha in millionths of a gram.
- The chain wraps an object in its kind: `{"Player":{…},"gridAttributes":{…}}`.
- The Guild API always answers `{"success":true,"errors":[],"data":…}`. **Check `success`, not the status code.**

[Integration notes](../api/integration-notes.md) has the rest of the surprises.

## When it fails

| You see | It means | Do |
|---|---|---|
| 500 and `object not found` | The chain has nothing with that ID | Check the ID. Do not retry |
| 501 `Not Implemented` | No such address: a wrong path, or a query newer than the network | Check the path, then [the node version](commands/index.md#versions). Do not retry |
| 200 with `"data":null` | The Guild API has nothing with that ID | Check the ID |
| 401 | The Guild API wants a login | [Sign in](../api/webapp/auth.md) |
| 429 | Too many requests | Wait as long as `Retry-After` says. [Limits](../api/rate-limits.md) |
| 503, or no answer | The host is down or busy | Wait, then retry |
| 200, but the transaction's `code` is not 0 | It was refused | [Look up the error](../play/errors.md) |

## Listen for changes

Listen with one command and nothing to install: [live events](../api/streaming/README.md#listen-now). Curious how it works? [Speak NATS yourself](../examples/working-api-examples.md#every-live-event).
