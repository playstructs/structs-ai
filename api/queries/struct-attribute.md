---
title: Struct attribute query endpoints
description: "Query struct attributes on the consensus network: health, status, ambit, and other per-struct scalars."
sitemap: false
robots: noindex
---

# Struct Attribute Query Endpoints

- **Entity**: StructAttribute
- **Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
- **Base Path**: `/structs`
{: .cx-spec}

HP and numeric status live here, not on the base struct row. See [integration-notes — Where struct HP and status live](../integration-notes.md#where-struct-hp-and-status-live). Webapp: [Webapp Struct Attribute API Endpoints](../webapp/struct-attribute.md).

For a producer, the Online flag (`status & 4`) reflects a job in the current window. At expiry the projected flag clears, even before lazy settlement. Use the [production view](production.md) to identify the attempt, blockers and deadline. For an unfinished build use `build-work` to read eligibility.

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/struct_attribute/{structId}/{attributeType}` | Get one attribute | No | No |
| GET | `/structs/struct_attribute` | List all struct attributes | No | Yes |

**CLI**: `struct-attribute` · `struct-attribute-all`

## Endpoint Details

### Get Struct Attribute

`GET /structs/struct_attribute/{structId}/{attributeType}`

| Name | Type | Required | Description |
|-------|------|----------|-------------|
| structId | string | Yes | Struct id (`5-n`) |
| attributeType | string | Yes | `health`, `status`, `blockStartBuild`, `blockStartOreMine`, `blockStartOreRefine`, `protectedStructIndex` or `typeCount` |

The reply is `{"attribute": "6"}`: the value as a decimal string. On v0.23.0 an unknown attribute name does not fail. It returns the first attribute, `health`, so check your spelling. v0.24.0 refuses it with `unknown attribute`.

A missing row means no value stored (often treat as 0), not a 404 for “zero HP.”

### List All Struct Attributes

`GET /structs/struct_attribute`
