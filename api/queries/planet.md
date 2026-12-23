---
title: "Read a planet (chain API)"
description: "Query planets on the consensus network: ore remaining, struct slots, defenses, and who currently holds it."
---

# Read a planet

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address. Every field: [Planet](../../schemas/records.md#planet).

| `GET` | Gives |
|---|---|
| `/structs/planet/{id}` | One planet |
| `/structs/planet` | Every planet, in pages |
| `/structs/planet_by_player/{playerId}` | Planets owned by player, in pages |

## Get Planet by ID

`GET /structs/planet/{id}`

For what is built there, take the IDs in `Planet.land`, `water`, `air` and `space` that are not empty, and [read each struct](struct.md).

A `Planet.locationListStart` that is not empty means visitors block production submissions even if the defender's Command Ship is protecting the planet. `Planet.raidOpening` (v0.24.0) carries the opening record when present. Use [raid-work](production.md#build-and-raid-openings) with the attacking fleet ID for its current status, shield, range and limit.

```bash
curl https://public.testnet.structs.network/structs/planet/2-1
```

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

## Get Planets by Player

`GET /structs/planet_by_player/{playerId}`

Finished planets stay in this list, still owned by the player. The one in use is `Player.planetId`.
