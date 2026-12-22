---
description: "Query planets on the consensus network: ore remaining, struct slots, defenses, and who currently holds it."
---

# Planet Query Endpoints

- **Entity**: Planet
- **Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
- **Base Path**: `/structs`
{: .cx-spec}

---

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/planet/{id}` | Get planet by ID | No | No |
| GET | `/structs/planet` | List all planets | No | Yes |
| GET | `/structs/planet_by_player/{playerId}` | Get planets owned by player | No | Yes |

---

## Endpoint Details

### Get Planet by ID

`GET /structs/planet/{id}`

Returns a single planet by its entity ID. Resolve the nonempty IDs in `Planet.land`, `Planet.water`, `Planet.air` and `Planet.space` with the [struct query](struct.md) to find built and pending rigs.

A nonempty `Planet.locationListStart` means visitors block production submissions even if the defender's Command Ship is protecting the planet. `Planet.raidOpening` (v0.24.0) carries the opening record when present. Use [raid-work](production.md#build-and-raid-openings) with the attacking fleet ID for its current status, shield, range and limit.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `id` | string | Yes | entity-id (`^2-[0-9]+$`) | Planet identifier in format 'type-index' (e.g., '2-1' for planet type 2, index 1). Type 2 = Planet. |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [planet](../../schemas/entities/planet.md)

#### Example

**Request**: `GET /structs/planet/2-1`

**Response**:

```json
{
  "Planet": {
    "id": "2-1",
    "maxOre": "5",
    "sector": "127",
    "creator": "structs1...",
    "owner": "1-11",
    "space": ["", "", "", ""],
    "air": ["", "", "", ""],
    "land": ["", "", "", ""],
    "water": ["", "", "", ""],
    "status": "active"
  },
  "gridAttributes": {
    "ore": "5",
    "capacity": "0",
    "load": "0",
    "structsLoad": "0"
  },
  "planetAttributes": {
    "planetaryShield": "25"
  }
}
```

`Planet.sector` is the assigned sector (`"127"`, `"999"`, or `"44"`). List records also contain `sector`. It does not affect gameplay.

Remaining ore is `gridAttributes.ore` (cap is `Planet.maxOre`). An active planet can have zero buried Ore. Check the player for stored Ore and [production](production.md) for refining eligibility.

---

### List All Planets

`GET /structs/planet`

Returns a paginated list of all planets.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `pagination.key` | string | No | - | Pagination key |
| `pagination.limit` | integer | No | - | Page size |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [planet](../../schemas/entities/planet.md) (array)

---

### Get Planets by Player

`GET /structs/planet_by_player/{playerId}`

Returns planets owned by a specific player.

Use the player’s current planet ID and check status before choosing a production site. Completed planets retain their owner record.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `playerId` | string | Yes | entity-id (`^1-[0-9]+$`) | Player identifier in format 'type-index' (e.g., '1-11' for player type 1, index 11). Type 1 = Player. |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [planet](../../schemas/entities/planet.md) (array)
