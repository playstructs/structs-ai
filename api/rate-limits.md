---
title: "Rate limits"
description: "Which routes are limited, the size and refill of each bucket, what a 429 looks like, and how fast to read when there is no limit."
---

# Rate limits

**The chain's public API has no documented limit. A guild's API limits the routes below. On a 429, wait the number of seconds in `Retry-After`.**

Nothing sends `X-RateLimit-…` headers, so you cannot read what you have left. Keep to a few requests at a time, ask for 1,000 rows a page instead of 100, and read changing values at most once a block, about 1.5 seconds. [How fast to read](../patterns/README.md#how-fast-to-read) says when to listen instead.

## A guild's API

These are the defaults in the guild webapp's source. A guild can change them, and nobody has measured them on a live host. Each is a bucket that refills: the burst is its size.

| Used by | Client burst | Client refill | Global burst | Global refill |
|---------|--------------|---------------|--------------|---------------|
| Device registration proof, status and pending consent | 12 | 1 every 2 seconds | 60 | 10 per second |
| Chain reads made for you (about 3 tokens for a player, up to 10 for a reactor, 5 for device state) | 120 | 12 per second | 480 | 48 per second |
| Retained funds lookups (uncached) | 66 | 8 per second | 264 | 32 per second |
| Public Sector Blitz | 60 | 2 per second | 60 | 20 per second |

`PUT /api/player/objective-state` allows 30 writes a minute for each player.

## What a refusal looks like

HTTP 429, with `Retry-After: 2` on most routes:

```json
{
  "success": false,
  "errors": { "rate_limited": "Too many requests" },
  "data": null
}
```

Go by the status code, not the body. Device registration puts its text in `message`, and the objective and onboarding routes leave out `Retry-After`.

## Transactions

No HTTP limit applies. The chain has its own: one action that costs charge for each player in a block, and one proof a block for each target. See [Transactions and gas](../knowledge/mechanics/transactions.md).
