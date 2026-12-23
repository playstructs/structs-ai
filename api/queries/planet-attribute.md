---
title: "Read planet attributes (chain API)"
description: "Query planet attributes on the consensus network: shields, slots, and active mining and refining jobs."
sitemap: false
robots: noindex
---

# Read planet attributes

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address.

The aggregate `planetAttributes` fields `blockStartOreMine`, `blockStartOreRefine`, `oreMiningActiveQuantity` and `oreRefiningActiveQuantity` mirror active production jobs. An active operation reports its activation height and quantity 1. With no current job on this planet both values read zero. Use [production](production.md) for consecutive credits, window lock, challenge and deadline. The [raid-work view](production.md#build-and-raid-openings) gives the live work range for the displayed shield.

| `GET` | Gives |
|---|---|
| `/structs/planet_attribute/{planetId}/{attributeType}` | One attribute |
| `/structs/planet_attribute` | Every planet attribute, in pages |

**CLI**: `planet-attribute` · `planet-attribute-all`

## Get Planet Attribute

`GET /structs/planet_attribute/{planetId}/{attributeType}`

| Name | Type | Required | Description |
|-------|------|----------|-------------|
| planetId | string | Yes | Planet id (`2-n`) |
| attributeType | string | Yes | Attribute name, spelled as in `planetAttributes` on the [planet query](planet.md), e.g. `planetaryShield` or `blockStartRaid` |

The reply is `{"attribute": "25"}`: the value as a decimal string. On v0.23.0 an unknown attribute name does not fail. It returns the first attribute, `planetaryShield`, so check your spelling. v0.24.0 refuses it with `unknown attribute`.
