---
title: "Read structs (guild API)"
description: "One struct, a player's structs, struct types, counts and a generator's output from a guild's API, and which answers include health."
---

# Read structs from a guild's API

All of these need a [sign-in](auth.md). The [wrapper and paging](README.md) are the same everywhere.

| `GET` | `data` | Has health and status |
|---|---|---|
| `/api/struct/{struct_id}` | One struct, or null | Yes |
| `/api/struct/player/{player_id}` | All of a player's structs, no pages | Yes |
| `/api/struct/list/all/page/{page}` | Every struct | **No** |
| `/api/struct/list/owner/{player_id}/page/{page}` | One owner's | **No** |
| `/api/struct/list/location/{location_id}/page/{page}` | At one planet, or in one fleet such as `9-11` | **No** |
| `/api/struct/type` | Every struct type | |
| `/api/struct/count` | How many. `?is_destroyed=0` or `1` | |
| `/api/struct/status/counts` | How many are built, online, stored, hidden, destroyed and locked | |
| `/api/struct/{struct_id}/generator?address={address}` | What a generator makes, below | |

Need health for a whole planet? Read [struct attributes](lists.md#struct-attributes), or [ask the chain](../queries/struct.md).

## One struct

```json
{
  "success": true,
  "errors": [],
  "data": {
    "id": "5-1",
    "type": 14,
    "owner": "1-11",
    "location_type": "planet",
    "location_id": "2-1",
    "operating_ambit": "land",
    "slot": 0,
    "is_destroyed": false,
    "health": 6,
    "status": 7,
    "defending_struct_ids": []
  }
}
```

- `status` adds up flags: [what each one means](../../schemas/records.md#struct). A destroyed struct with no status row reads as 32, the Destroyed flag.
- Test `(status & 32) !== 0` for destruction. A Fleet Depot purchase carries bit 128 alongside other flags. A sale retires the ID without a kill. Use [planet activity](planet-activity.md) and [the ledger](ledger.md#fleet-depot-trades) to distinguish those events.
- A destroyed struct stays readable for a short time, `STRUCT_SWEEP_DELAY` blocks after `destroyed_block`, then disappears.
- The three lists give `id`, `index`, `type`, `creator`, `owner`, `location_type`, `location_id`, `operating_ambit`, `slot`, `is_destroyed`, `destroyed_block`, `created_at` and `updated_at`.

## Struct types

One row for each type, with every weapon, power and build column. The type's name is in `type`; there is no `name`.

| Field | Holds |
|---|---|
| `generating_rate_p` | The generator rate as the chain has it, a number: 2, 5 or 10 |
| `generating_rate` | That times 1,000, as text |
| `primary_weapon_armour_piercing`, `secondary_weapon_armour_piercing` | Whether the weapon ignores armour |
| `cheatsheet_details`, `cheatsheet_extended_details` | The text the game shows |

Refresh the type catalog when `cache_epoch` in [`meta`](README.md#snapshot-metadata) changes. More about these fields: [integration notes](../integration-notes.md#struct_type-db-field-shapes).

## What a generator makes

`address` picks which funder's share to show. It gives no right to spend.

| Field | Holds |
|---|---|
| `struct_id`, `source_address` | What you asked about |
| `fuel_p`, `power_p` | The generator's total fuel and output |
| `positions_ready` | False when a stored share is malformed. The totals are then unknown, not 0 |
| `source_exists` | Whether that address has fuelled it |
| `source_fuel_p`, `source_power_p`, `source_ratio_p`, `source_commission` | That address's share |
| `source_generator_disabled`, `source_recorded_owner_id` | Whether its share is switched off, and whose it was |

Each share keeps the rate it was made at. Do not work out the total from today's rate.
