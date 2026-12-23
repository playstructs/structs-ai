---
title: "API addresses, paging and missing objects"
description: "The base URL of every Structs API, how lists are paged, what a missing object looks like, how to send a transaction, and the page for each kind of object."
find: base url, api url, endpoint list, rest endpoints, pagination, next_key, broadcast a transaction, rpc port, rpc url, what port
redirect_from:
  - /api/endpoints-by-entity
  - /api/endpoints-by-entity.html
---

# API addresses and rules

```bash
curl https://public.testnet.structs.network/structs/player/1-1000
```

## Where each API is

| API | Public testnet | On your own node |
|---|---|---|
| Chain, REST (`/structs/…`) | `https://public.testnet.structs.network` | `http://localhost:1317` |
| Chain, RPC | `https://public.testnet.structs.network:26657` | `http://localhost:26657` |
| Chain, events | `wss://public.testnet.structs.network:26657/websocket` | `ws://localhost:26657/websocket` |
| A guild's API (`/api/…`) | `https://crew.oh.energy`, run by Orbital Hydro | `http://localhost:8080` |
| Live events (GRASS) | `wss://crew.oh.energy:1443`, run by Orbital Hydro | `ws://localhost:1443` |

The chain needs no key. Most of a guild's API needs a [sign-in](webapp/auth.md), and each guild hosts its own.

## Rules for every chain read

- **Paging.** `pagination.limit` is 100 unless you ask, and at most 1,000. Pass the answer's `next_key` back as `pagination.key`, and stop only when it is `null`: on v0.23.0 a filtered list can send an empty page that still has one. `pagination.offset` above 1,000 is refused, and `count_total` is ignored.
- **A missing object is HTTP 500**, not 404, with `object not found` in `message`. Do not retry it. [HTTP statuses](error-codes.md#http-statuses)
- **Amounts are strings.** Power is in milliwatts and Alpha in `ualpha`, a millionth. [Integration notes](integration-notes.md)

[Paging and retries, as code you can copy](../patterns/README.md)

## Find the page for an object

| Object | From the chain | From a guild's API |
|---|---|---|
| Player | [read](queries/player.md) | [read](webapp/player.md) |
| Planet | [read](queries/planet.md) | [read](webapp/planet.md) |
| Struct | [read](queries/struct.md) · [types](queries/struct-type.md) | [read](webapp/struct.md) |
| Fleet | [read](queries/fleet.md) | [read](webapp/lists.md#fleets) |
| Guild | [read](queries/guild.md) · [applications](queries/guild-membership-application.md) | [read](webapp/guild.md) |
| Reactor and stake | [reactor](queries/reactor.md) · [infusion](queries/infusion.md) | [reactor](webapp/lists.md#reactors) · [infusion](webapp/infusion.md) |
| Substation and allocation | [substation](queries/substation.md) · [allocation](queries/allocation.md) | [substation](webapp/lists.md#substations) · [allocation](webapp/lists.md#allocations) |
| Provider and agreement | [provider](queries/provider.md) · [agreement](queries/agreement.md) | [provider](webapp/lists.md#providers) · [agreement](webapp/lists.md#agreements) |
| Address and permission | [address](queries/address.md) · [permission](queries/permission.md) | [devices](webapp/player-address.md) · [permission](webapp/lists.md#permissions) |
| Proof jobs | [read](queries/production.md) | |
| Block height, parameters | [read](queries/system.md) | [read](webapp/system.md) |

Every field of every object: [Objects](../schemas/records.md).

## Send a transaction

`POST /cosmos/tx/v1beta1/txs` takes `{"tx_bytes": "[base64]", "mode": "BROADCAST_MODE_SYNC"}`. The bytes are the signed, protobuf-encoded transaction; plain JSON is refused.

`"code": 0` in the answer means the node let it in, not that it worked. Read `/cosmos/tx/v1beta1/txs/[hash]` once it is in a block. [How to submit](transactions/README.md) · [every message](transactions/messages.md)

## Live events

Subscribe to a subject instead of polling. [How the feed works](../protocols/streaming.md) · [every event](streaming/event-types.md) · [a listener in plain Node](../examples/working-api-examples.md)
