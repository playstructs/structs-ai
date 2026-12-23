---
description: "Query structs on the consensus network: type, health, status, ambit, and which planet or fleet it belongs to."
---

# Struct Query Endpoints

- **Entity**: Struct
- **Base URL**: local devnet `http://localhost:1317`; public testnet `https://public.testnet.structs.network` (HTTPS, no port — there is no `:1317` on the public host)
- **Base Path**: `/structs`
{: .cx-spec}

---

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/struct/{id}` | Get struct by ID | No | No |
| GET | `/structs/struct` | List all structs | No | Yes |

---

## Endpoint Details

### Get Struct by ID

`GET /structs/struct/{id}`

Returns a single struct by its entity ID (`5-n`). Read its [status and health](struct-attribute.md). On v0.24.0 an unfinished build can carry `buildOpening.startHeight` and `buildOpening.header`. Use [build-work](production.md#build-and-raid-openings) for the actual challenge and current target.

An Ore Extractor (type 14) or Ore Refinery (type 15) finishes construction offline. Query [production](production.md#player-slots-and-rig-view) by this ID for activation readiness and the live job, including when the player slot is unbound.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `id` | string | Yes | entity-id | Struct identifier |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [struct](../../schemas/entities/struct.md)

---

### List All Structs

`GET /structs/struct`

Returns a paginated list of all structs. There is no list by owner: [read the player's planet and fleet](player.md) instead.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `pagination.key` | string | No | - | Pagination key |
| `pagination.limit` | integer | No | - | Page size |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [struct](../../schemas/entities/struct.md) (array)
