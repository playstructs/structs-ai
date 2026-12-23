---
description: The catalog of GRASS event types and categories, the subject each arrives on, and which events are never sent.
---

# GRASS Event Types

Every GRASS category and where it arrives. For what to do with each, see [Watch events live](/skills/structs-streaming/SKILL.html). For the fields inside, see [Event schemas](event-schemas.md).

The chain's own events, such as `EventAttack` and `ugc_moderated`, are not GRASS. See [Chain events](../chain-events.md).

## Planet Events

These arrive on `structs.planet.{planet_id}.{owner_id}`. Subscribe to `structs.planet.{planet_id}.*`.

| Category | Sent when |
|------------|-------------|
| `raid_status` | A raid on the planet changes state |
| `block_raid_start` | The raid clock starts, or clears to 0 |
| `shield_change` | The planet's shield value changes |
| `fleet_arrive` | A fleet arrives |
| `fleet_depart` | A fleet leaves |

## Struct Events

These arrive on the planet subject too. There is no struct subject.

| Category | Sent when |
|------------|-------------|
| `struct_attack` | A struct attacks. One event holds every shot |
| `struct_health` | Health changes to anything above 0, including a new build going from 0 to full. At 0, only `struct_status` is sent |
| `struct_status` | A struct is placed (0 to 1), finishes building, goes online, goes offline or is destroyed |
| `struct_defense_add` | A defender starts guarding a struct, or its fleet comes home |
| `struct_defense_remove` | A defender stops guarding a struct, or its fleet leaves |
| `struct_move` | A struct changes place, ambit or slot |
| `struct_block_build_start` | A build starts |
| `struct_block_ore_mine_start` | The mining clock is set |
| `struct_block_ore_refine_start` | The refining clock is set |

### struct_attack payload stubbing

A large attack arrives with `stub: "true"` and no `detail`. Fetch the full event before you use it. See [Stubs](../../protocols/streaming.md#stubs).

## Player Events

| Category | Subject | Sent when |
|------------|-------------|-----------------|
| `player_consensus` | `structs.player.{guild_id}.{player_id}` | The player's record changes, including `username` and `pfp` |
| `player_address` | `structs.player.{guild_id}.{player_id}` | An address is added or changed |
| `player_address_pending` | `structs.address.register.{code}` | A new device uses an activation code |

## Guild Events

All arrive on `structs.guild.{guild_id}`.

| Category | Sent when |
|------------|-------------|
| `guild_consensus` | The guild's chain record changes, including its name |
| `guild_meta` | The guild's own config changes |
| `guild_membership` | A request to join is made or answered |

Guild rank permissions have no category. Read them from [`/structs/guild_rank_permission/object/{object_id}`](../queries/permission.md).

## Energy Market Events

| Category | Subject |
|------------|-------------|
| `provider` | `structs.provider.{substation_id}.{provider_id}` |
| `agreement` | `structs.agreement.{provider_id}.{agreement_id}` |

## Inventory Events

Each token movement arrives on `structs.inventory.{denom}.{guild_id}.{player_id}.{address}`. The category is the ledger action. See [event categories](event-schemas.md#event-categories). Fleet Depot unit rows (`struct-<type_id>`) send nothing.

## Grid Events

A changed number arrives on `structs.grid.{object_type}.{object_id}.{owner_id}`. The category is its name, such as `ore` or `load`.

A change in someone's staking arrives as `player_consensus` on `structs.grid.player.{owner_id}`, or `guild_consensus` on `structs.grid.guild.{owner_id}`, with an `invalidates` field.

## Block and Influence Events

| Category | Subject | Sent when |
|---|---|---|
| `block` | `consensus` | Every new block |
| `influence_part` | `structs.influence.{chain}.{contest}.*` | Sector Blitz scores change. See the [Influence contract](../webapp/influence.md#grass-loading-and-recovery) |

## Never sent

`fleet_advance` and `player_meta` are in the database's category list, but nothing sends them. Do not wait for them.

## Related Documentation

- [Event schemas](event-schemas.md)
- [Subscription patterns](README.md)
- [Streaming protocol](../../protocols/streaming.md)
