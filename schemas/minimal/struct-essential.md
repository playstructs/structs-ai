---
description: "The minimal Struct schema: only the fields needed for simple operations, with guidance on when to use it over the full definition."
---

# Struct Essential Schema

- **Minimal**: Yes
- **Complete Schema**: [Struct Entity Schema](../entities/struct.md)
{: .cx-spec}

---

## Description

Minimal struct schema for simple lookups and basic operations. Use this for ID format checks, existence verification, and basic struct queries. For complete struct data, use the full [Struct entity schema](../entities/struct.md).

## Properties

| Field | Type | Format | Pattern | Required | Description |
|-------|------|--------|---------|----------|-------------|
| id | string | entity-id | `^5-[0-9]+$` | Yes | Struct identifier in format `type-index` (e.g., `5-42` for struct type 5, index 42). |
| type | string | -- | -- | Yes | Struct type ID (e.g., `1` = Command Ship, `14` = Ore Extractor, `15` = Ore Refinery). |
| owner | string | entity-id | `^1-[0-9]+$` | No | Player ID who owns this struct, empty string if unowned. |
| locationType | string | -- | -- | No | `planet` or `fleet`. |
| locationId | string | entity-id | -- | No | Location ID (planet ID or fleet ID depending on locationType). |
| operatingAmbit | string | -- | -- | No | `space`, `air`, `land` or `water`. |
| slot | string | -- | -- | No | Slot index in that ambit, starting at `0`. |

## Use Cases

- Check if struct exists
- Verify struct ID format
- Check struct ownership
- Get basic struct location
- Quick struct lookup

## When to Use

Use this schema for simple operations that don't require full struct data (attributes, power requirements, build costs, etc.).

## When Not to Use

Don't use this schema if you need: struct attributes, power requirements, build costs, struct status, or any detailed struct state.
