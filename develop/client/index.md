---
title: Building a Structs client
description: "How a real Structs client is assembled: REST for bulk reads, GRASS for live deltas, RPC for writes, and what surprises people."
permalink: /develop/client/
---

# How the client works

How a real Structs client is put together — the three channels it talks
over, and what each one is responsible for.

These pages describe [structs-webapp](../repos.md), the flagship client, as a **reference
implementation**. It is not the only valid architecture, but it is the one the game is
actually played through, and every mechanic here is verified against its source rather
than inferred from the chain's API surface.

If you are building a UI rather than a client, start at [develop/ui/](../ui/index.md).

---

## Three channels, three jobs

A Structs client is not a single API client. It talks to the game over three separate
channels, and getting the division of labour right is most of the architecture.

| Channel | Carries | Latency | Authority |
|---|---|---|---|
| **REST** — Guild API over PostgreSQL | Bulk reads, search, history, bootstrap | Deployment-dependent | Indexed snapshot with explicit source/readiness metadata |
| **NATS/WebSocket** — [GRASS](realtime-grass.md) | Notifications, invalidations and ordered combat events | Usually sub-second | No replay; reconcile from authoritative reads |
| **Native RPC/LCD** — [signing](actions-and-signing.md) | Current authority/account/asset reads, simulation, signed sends and inclusion | Block-dependent | Chain state and committed execution |

The rule that falls out of this: **read from REST on load, keep current with GRASS, write
over RPC, and never assume a write you sent is a write that landed.**

GRASS has no replay buffer. Messages that arrive while you are disconnected are gone. Any
client that treats the event stream as its source of truth will silently drift; the
webapp re-fetches authoritative state from REST at login and after significant events,
using GRASS only to stay current in between.

---

For an existing fork, follow the [client migration checklist](migration.md).

## The subsystems

| Page | Covers |
|---|---|
| [Client state, data, and precision](state-and-data.md) | GameState, factories, the string-number trap, the REST client, the event bus |
| [Actions and signing](actions-and-signing.md) | Wallet, protobuf registry, the dual-lane signing queue, charge gating |
| [Work and proof-of-work](work-and-pow.md) | Proof-of-work: hash format, difficulty decay, workers, completion |
| [Real-time events with GRASS](realtime-grass.md) | NATS connection, the listener contract, the listeners the client uses |
| [Rendering entities](rendering-entities.md) | PFP layer compositing, struct art, Lottie lifecycle, the animation queue |
| [The tactical map in a Structs client](map.md) | The ambit stack, tiles, fog of war, picture-in-picture |
| [Extending Structs Desktop](desktop-extensions.md) | Extending Structs Desktop: MCP tools, Console pages, serving SUI over HTTP |

For the framework the webapp wraps around all of this — its MVVM layer, router, and view
model conventions — see [Frontend architecture](../frontend-architecture.md).

---

## Four things that surprise people

**Charge is a rate limit, not a resource.** It accrues as blocks elapse since your last
charged action, and it gates *when* you can act rather than what you can afford. The
client schedules from `currentBlock - (max(confirmedLastAction, scheduleAnchor) + 1)`
and holds transactions until projected charge covers the action's cost. Get this wrong and your
transactions fail on-chain rather than queueing politely.

**One new transaction per observed block per address.** This is the browser queue's
policy, alongside real shared player/charge/object chain limits. Same-origin tabs
coordinate with a Web Lock. Signed bytes, hash and account context are durably saved;
uncertain submissions that can still execute block new sends. Historical unknown
records and durable proof of a consumed sequence can release that reservation
without inventing an outcome. A sequence change never authorizes automatic replay.
See [recovery rules](actions-and-signing.md#retries-and-settlement).

**Build and raid proofs get easier with age. Daily production does not.** Start a build
early and finish it later: waiting saves work. From v0.24.0, a mining or refining step is
the same amount of work all day and expires at the window's deadline, so start those at
once. On v0.23.0 they get easier with age too, and the webapp's worker waits hours for that.

**Exact values cross the API and journal as decimal strings.** Balances, ranks, work
clocks and proof inputs must not be rounded through JavaScript Numbers. Explicit
display conversions and safe-range library guards are separate from signing values. See
[Client state, data, and precision](state-and-data.md#numbers-arrive-as-strings).

---

*Reviewed against structs-webapp `ae4457e2`; subsystem pages retain their individually
verified source revisions.*
