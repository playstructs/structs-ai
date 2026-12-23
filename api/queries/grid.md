---
title: "Read grid attributes (chain API)"
description: "Query grid attributes on the consensus network: the per-object key-value store for capacity, load, ore, and charge."
sitemap: false
robots: noindex
---

# Read grid attributes

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address.

The grid is the scalar store behind player/planet/struct power and ore. Mechanics: [Energy and load](../../knowledge/mechanics/energy.md). Webapp: [Webapp Grid API Endpoints](../webapp/lists.md#grid-attributes).

| `GET` | Gives |
|---|---|
| `/structs/grid/{attributeId}` | One grid attribute |
| `/structs/grid` | Every grid attribute, in pages |

**CLI**: `structsd query structs grid [attributeId]` · `grid-all`

## Get Grid Attribute

`GET /structs/grid/{attributeId}`

| Name | Type | Required | Description |
|-------|------|----------|-------------|
| attributeId | string | Yes | Grid attribute id |

The response wraps `attributeId` and decimal uint64 `value` in `gridRecord`. A grid key combines the attribute number and object ID.

| Key for player 1-7 | Value |
|---|---|
| `0-1-7` | Stored ore. Use `0-2-7` for the buried ore on planet 2-7. |
| `2-1-7` | Primary capacity in mW |
| `3-1-7` | Outgoing load in mW |
| `4-1-7` | Player base draw, build reservations and effective online draws in mW |
| `11-1-7` | Last charge action height. Subtract from the current height and clamp at zero. |

`structsd query structs grid 4-1-7` and the corresponding player query already exclude expired production draws. Never discount a booking twice. Derive secondary supply from the connected substation’s `gridAttributes.connectionCapacity`. See [power](../../knowledge/mechanics/energy.md).

## List All Grid Attributes

`GET /structs/grid`

Read the `gridRecords` array and pagination cursor. Use exact integers and pin the height across pages. The same production projection applies to single and paginated reads.
