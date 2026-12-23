---
title: "Read struct attributes (chain API)"
description: "Query struct attributes on the consensus network: health, status, ambit, and other per-struct scalars."
sitemap: false
robots: noindex
---

# Read struct attributes

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address.

HP and numeric status live here, not on the base struct row. See [integration-notes — Where struct HP and status live](../integration-notes.md#where-struct-hp-and-status-live). Webapp: [Webapp Struct Attribute API Endpoints](../webapp/lists.md#struct-attributes).

For a producer, the Online flag (`status & 4`) reflects a job in the current window. At expiry the projected flag clears, even before lazy settlement. Use the [production view](production.md) to identify the attempt, blockers and deadline. For an unfinished build use `build-work` to read eligibility.

| `GET` | Gives |
|---|---|
| `/structs/struct_attribute/{structId}/{attributeType}` | One attribute |
| `/structs/struct_attribute` | Every struct attribute, in pages |

**CLI**: `struct-attribute` · `struct-attribute-all`

## Get Struct Attribute

`GET /structs/struct_attribute/{structId}/{attributeType}`

| Name | Type | Required | Description |
|-------|------|----------|-------------|
| structId | string | Yes | Struct id (`5-n`) |
| attributeType | string | Yes | `health`, `status`, `blockStartBuild`, `blockStartOreMine`, `blockStartOreRefine`, `protectedStructIndex` or `typeCount` |

The reply is `{"attribute": "6"}`: the value as a decimal string. On v0.23.0 an unknown attribute name does not fail. It returns the first attribute, `health`, so check your spelling. v0.24.0 refuses it with `unknown attribute`.

A missing row means no value stored (often treat as 0), not a 404 for “zero HP.”
