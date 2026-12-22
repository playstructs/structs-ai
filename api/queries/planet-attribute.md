---
title: Planet attribute query endpoints
description: "Query planet attributes on the consensus network: shields, slots, and active mining and refining jobs."
sitemap: false
robots: noindex
---

# Planet Attribute Query Endpoints

**Category**: Query
**Entity**: PlanetAttribute
**Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
**Base Path**: `/structs`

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
| attributeType | string | Yes | Attribute name |

### List All Planet Attributes

`GET /structs/planet_attribute`
