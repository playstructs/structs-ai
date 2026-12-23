---
title: API reference for Structs agents
description: "Landing page for the Structs API docs: consensus queries, transactions, the webapp catalog, GRASS streaming, errors, and integration notes."
permalink: /api/
redirect_from:
  - /protocols/
---

# API

The chain's API is public, free to read and needs no key:

```bash
curl https://public.testnet.structs.network/structs/player/1-1000
```

**Read [integration notes](integration-notes.md) before you parse an answer.** Amounts are strings, event details are encoded twice, and some fields are named differently from the command line.

There are four ways in, and they answer different questions:

| | What it is | Start with |
|---|---|---|
| **Chain queries** | The truth, at one block. Open to anyone | [Endpoints](endpoints.md) · [by entity](endpoints-by-entity.md) · [one file for each](queries/README.md) |
| **Transactions** | The only way to change anything. One at a time for each key | [How to submit](transactions/README.md) · [every message](transactions/messages.md) |
| **A guild's API** | Lists, history and charts the chain does not keep. Hosted by guilds, and most of it needs a sign-in | [Guild API](webapp/README.md) · [charts and history](webapp/analytics.md) · [how fresh its answers are](../protocols/webapp-api-protocol.md) |
| **Live events** | What just happened, pushed to you. No history | [Live events](streaming/README.md) · [how the feed works](../protocols/streaming.md) · [the chain's own events](chain-events.md) |

Writing a program? [Reading and sending](../patterns/README.md) has a reader to copy and the order of steps for sending.

When something goes wrong: [error codes](error-codes.md) · [rate limits](rate-limits.md).
