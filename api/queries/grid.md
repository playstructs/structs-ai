---
title: Grid query endpoints
description: "Query grid attributes on the consensus network: the per-object key-value store for capacity, load, ore, and charge."
sitemap: false
robots: noindex
---

# Grid Query Endpoints

- **Entity**: Grid (`GridRecord`)
- **Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
- **Base Path**: `/structs`
{: .cx-spec}

The grid is the scalar store behind player/planet/struct power and ore. Mechanics: [Energy and load](../../knowledge/mechanics/energy.md). Webapp: [Webapp Grid API Endpoints](../webapp/grid.md).

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/grid/{attributeId}` | Get one grid attribute | No | No |
| GET | `/structs/grid` | List all grid attributes | No | Yes |

**CLI**: `structsd query structs grid [attributeId]` · `grid-all`

## Endpoint Details

### Get Grid Attribute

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

`structsd query structs grid 4-1-7` and the corresponding player query already exclude expired production draws. Never discount a booking twice. Derive secondary supply from the connected substation’s `gridAttributes.connectionCapacity`. See [power](../../knowledge/mechanics/power.md).

### List All Grid Attributes

`GET /structs/grid`

Read the `gridRecords` array and pagination cursor. Use exact integers and pin the height across pages. The same production projection applies to single and paginated reads.
