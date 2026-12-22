---
title: Planet attribute query endpoints
description: "Query planet attributes on the consensus network: shields, slots, and active mining and refining jobs."
sitemap: false
robots: noindex
---

# Planet Attribute Query Endpoints

- **Entity**: PlanetAttribute
- **Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
- **Base Path**: `/structs`
{: .cx-spec}

The aggregate `planetAttributes` fields `blockStartOreMine`, `blockStartOreRefine`, `oreMiningActiveQuantity` and `oreRefiningActiveQuantity` mirror active production jobs. An active operation reports its activation height and quantity 1. With no current job on this planet both values read zero. Use [production](production.md) for consecutive credits, window lock, challenge and deadline. The [raid-work view](production.md#build-and-raid-openings) gives the live work range for the displayed shield.

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/planet_attribute/{planetId}/{attributeType}` | Get one attribute | No | No |
| GET | `/structs/planet_attribute` | List all planet attributes | No | Yes |

**CLI**: `planet-attribute` · `planet-attribute-all`

## Endpoint Details

### Get Planet Attribute

`GET /structs/planet_attribute/{planetId}/{attributeType}`

| Name | Type | Required | Description |
|-------|------|----------|-------------|
| planetId | string | Yes | Planet id (`2-n`) |
| attributeType | string | Yes | Attribute name, spelled as in `planetAttributes` on the [planet query](planet.md), e.g. `planetaryShield` or `blockStartRaid` |

The reply is `{"attribute": "25"}`: the value as a decimal string. On v0.23.0 an unknown attribute name does not fail. It returns the first attribute, `planetaryShield`, so check your spelling. v0.24.0 refuses it with `unknown attribute`.

### List All Planet Attributes

`GET /structs/planet_attribute`
