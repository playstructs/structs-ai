---
title: "Read an infusion (chain API)"
description: "Query infusions on the consensus network: Alpha committed to a reactor or generator, keyed by destination and address."
sitemap: false
robots: noindex
---

# Read an infusion

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address. Every field: [Infusion](../../schemas/records.md#infusion).

Keyed on `(destinationId, address)`. Do not treat the first list row as “the reactor’s infusion.” Mechanics: [Energy and load](../../knowledge/mechanics/energy.md#creating-capacity-infusion-splits-964).

| `GET` | Gives |
|---|---|
| `/structs/infusion/{destinationId}/{address}` | One infusion |
| `/structs/infusion` | Every infusion, in pages |
| `/structs/infusion_by_destination/{destinationId}` | Infusions to a destination, in pages |

**CLI**: `infusion` · `infusion-all` · `infusion-all-by-destination`

## Get Infusion

`GET /structs/infusion/{destinationId}/{address}`

| Name | Type | Required | Description |
|-------|------|----------|-------------|
| destinationId | string | Yes | Reactor `3-n` or generator struct id |
| address | string | Yes | Infusing `structs1...` address |

## List Infusions by Destination

`GET /structs/infusion_by_destination/{destinationId}`

Returns **one row per infusing address**. Aggregate across pages (default 100, maximum 1000) for a destination total.
