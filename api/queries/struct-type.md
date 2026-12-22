---
title: Struct type query endpoints
description: "Query struct types on the consensus network: the catalog of buildable types, stats, and weapon fields."
sitemap: false
robots: noindex
---

# Struct Type Query Endpoints

- **Entity**: StructType
- **Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
- **Base Path**: `/structs`
{: .cx-spec}

Integer IDs (not `type-index`). Schema: [StructType Entity Schema](../../schemas/entities/struct-type.md). Gameplay catalog: [Struct types](../../knowledge/entities/struct-types.md). Generated stamp: [generated/struct-types.md](https://github.com/playstructs/structs-ai/blob/main/generated/struct-types.md).

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/struct_type/{id}` | Get struct type by integer id | No | No |
| GET | `/structs/struct_type` | List all struct types | No | Yes |

```sh
structsd query structs struct-type 1
structsd query structs struct-type-all
structsd query structs build-work 5-31
```

## Endpoint Details

### Get Struct Type

`GET /structs/struct_type/{id}`

| Name | Type | Required | Description |
|-------|------|----------|-------------|
| id | uint64 | Yes | Struct type id (`1` Command Ship, `14` Ore Extractor, …) |

- **Schema**: [struct-type](../../schemas/entities/struct-type.md)

The numbers below are for [v0.24.0](../../reference/commands/index.md#versions). A v0.23.0 network still reports 200 for the Command Ship, and answers the work and production queries with HTTP 501.

Read `StructType.buildDifficulty` as a timed build range. For a Command Ship the range is 160, with `buildDraw` and `passiveDraw` both 50,000 mW. The range does not specify a completion height. Query `GET /structs/work/build/{structId}` on a pending instance to obtain its challenge, status, first legal height and current limit.

Types 14 and 15 complete offline. Query `GET /structs/production/struct/{structId}` for activation, daily progress, work and submission blockers. Types 2–13 are tradable fleet hulls. A depot counts stock by type, and each deployed purchase receives its own ID.

### List All Struct Types

`GET /structs/struct_type`

Read the `StructType` array and follow pagination until the next key is empty. Decode uint64 strings as exact integers.
