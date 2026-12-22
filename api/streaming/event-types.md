---
description: The catalog of GRASS event types and categories, their subject patterns, and notes on which events are still stubbed.
---

# GRASS Event Types

- **Last Updated**: 2026-12-22
- **Description**: Complete catalog of GRASS event types and categories
{: .cx-spec}

This page is GRASS (NATS) only. For structsd Tendermint events (`structs.structs.EventAttack`, `ugc_moderated`, …) see [Chain events (Cosmos / Tendermint)](../chain-events.md).

---

## Event Categories

### Consensus Events

| Event Name | Description | Subject Pattern | Schema |
|------------|-------------|-----------------|--------|
| block | Block updates | `consensus` | [GRASS Event Schemas](event-schemas.md) |

### Guild Events

| Event Name | Description | Subject Pattern | Schema |
|------------|-------------|-----------------|--------|
| guild_consensus | Guild consensus data updates | `structs.guild.*` | [GRASS Event Schemas](event-schemas.md) |
| guild_meta | Guild metadata updates | `structs.guild.*` | [GRASS Event Schemas](event-schemas.md) |
| guild_membership | Guild membership changes | `structs.guild.*` | [GRASS Event Schemas](event-schemas.md) |

Guild rank permission changes are indexed but have no GRASS category. Read them from [`/structs/guild_rank_permission/object/{object_id}`](../queries/permission.md) or the chain event `EventGuildRankPermission`.

### Planet Events

These are `planet_activity` rows; they arrive on the **planet subject** `structs.planet.{planet_id}.{player_id}` (the owning player id was appended 2026-07-07; subscribe with `structs.planet.{planet_id}.*`). Every payload also carries a top-level `player_id` (or `noPlayer` when unresolved).

| Event Name | Description | Subject Pattern | Schema |
|------------|-------------|-----------------|--------|
| raid_status | Raid status changes | `structs.planet.*.*` | [GRASS Event Schemas](event-schemas.md) |
| shield_change | Planetary shield value changed (`planetary_shield` / `planetary_shield_old`) | `structs.planet.*.*` | -- |
| block_raid_start | Raid vulnerability clock (`blockStartRaid`) armed | `structs.planet.*.*` | -- |
| fleet_arrive | Fleet arrival | `structs.planet.*.*` | [GRASS Event Schemas](event-schemas.md) |
| fleet_depart | Fleet departure | `structs.planet.*.*` | -- |

> `fleet_advance` exists in the category enum but is **not emitted** by the current indexer — fleet movement surfaces as `fleet_depart` then `fleet_arrive`. Do not wait on `fleet_advance`.

### Struct Events

These are `planet_activity` rows and arrive on the **planet subject** `structs.planet.{planet_id}.{player_id}` (not the struct subject; subscribe `structs.planet.{planet_id}.*`). See [struct_attack stubbing](#struct_attack-payload-stubbing) below.

| Event Name | Description | Subject Pattern | Schema |
|------------|-------------|-----------------|--------|
| struct_attack | Struct attack (per-shot `detail`; **stubbed when large** — see below) | `structs.planet.*.*` | -- |
| struct_health | Struct HP changed (`health` / `health_old`) | `structs.planet.*.*` | -- |
| struct_defense_remove | Defense structure removed | `structs.planet.*.*` | -- |
| struct_defense_add | Defense structure added | `structs.planet.*.*` | -- |
| struct_defender_clear | Defense relationships cleared from a struct | `structs.planet.*.*` | -- |
| struct_status | Struct status changes (online / offline / destroyed) | `structs.planet.*.*` | [GRASS Event Schemas](event-schemas.md) |
| struct_move | Struct movement | `structs.planet.*.*` | -- |
| struct_block_build_start | Build operation started | `structs.planet.*.*` | -- |
| struct_block_ore_mine_start | Mining operation started | `structs.planet.*.*` | -- |
| struct_block_ore_refine_start | Refining operation started | `structs.planet.*.*` | -- |

#### struct_attack payload stubbing

The PostgreSQL notification trigger can replace a large planet activity payload
with a stub containing `subject`, `planet_id`, `player_id`, `seq`, `category`,
`time`, and `stub: "true"`, without `detail`. Small attacks carry full detail.
Accept the boolean form of `true` as well. Use the authenticated
[exact event lookup](../webapp/planet-activity.md#exact-event-lookup) with the full
`(time, planet_id, seq)` key, preserving microseconds, then validate the returned
identity/category before replay. Await this fetch before later events on the same
stream; discard late responses after session or planet replacement. No durable
notification replay is implied. Refresh current state after delivery gaps.

### Player Events

| Event Name | Description | Subject Pattern | Schema |
|------------|-------------|-----------------|--------|
| player_consensus | Player state updates, including UGC `username`/`pfp` on `structs.player` | `structs.player.>` | [GRASS Event Schemas](event-schemas.md) |
| player_address | Address added to / changed on a player | `structs.player.>` | -- |

### Address Events

| Event Name | Description | Subject Pattern |
|------------|-------------|-----------------|
| player_address_pending | A new device used an activation code; the row is on the code's own subject | `structs.address.register.{code}` |

### Energy Market Events

| Event Name | Description | Subject Pattern |
|------------|-------------|-----------------|
| provider | A `structs.provider` row changed | `structs.provider.{substation_id}.{provider_id}` |
| agreement | A `structs.agreement` row changed | `structs.agreement.{provider_id}.{agreement_id}` |

### Inventory Events

Each ledger row is published on `structs.inventory.{denom}.{guild_id}.{player_id}.{address}`. Missing parts are the literals `noGuild`, `noPlayer` and `noAddress`. The category is the ledger action, such as `mined`, `refined`, `sent` or `received`. See [event categories](event-schemas.md#event-categories).

### Grid Events

The category is the attribute name, such as `ore`, `load` or `lastAction`, on `structs.grid.{object_type}.{object_id}.{player_id}`. An infusion change has no category of its own. It arrives on `structs.grid.player.{owner}` as `player_consensus`, or on `structs.grid.guild.{owner}` as `guild_consensus`, with `invalidates: "infusion"`.

### UGC Moderation Events (Cosmos chain events, not GRASS)

`ugc_moderated` is **not** a GRASS event. Catalog, subscribe query, and attributes: [Chain events (Cosmos / Tendermint)](../chain-events.md#untyped). Attribute table: [Names and moderation](../../knowledge/mechanics/ugc-moderation.md#the-ugc_moderated-event).

The corresponding `player_consensus` GRASS events fire when sync-state commits UGC updates to `structs.player`. `guild_meta` fires for off-chain guild config on `structs.guild_meta`.

---

## Subject Patterns

| Entity | Pattern | Specific Format | Example |
|--------|---------|-----------------|---------|
| Player | `structs.player.>` | `structs.player.{guild_id}.{player_id}` | `structs.player.0-1.1-11` |
| Guild | `structs.guild.*` | `structs.guild.{guild_id}` | `structs.guild.0-1` |
| Planet | `structs.planet.>` | `structs.planet.{planet_id}.{player_id}` | `structs.planet.2-1.1-11` |
| Address | `structs.address.register.*` | `structs.address.register.{code}` | `structs.address.register.ABC123` |
| Grid | `structs.grid.>` | `structs.grid.{object_type}.{object_id}.{player_id}` | `structs.grid.struct.5-1.1-11` |
| Provider | `structs.provider.>` | `structs.provider.{substation_id}.{provider_id}` | `structs.provider.4-4.10-1` |
| Agreement | `structs.agreement.>` | `structs.agreement.{provider_id}.{agreement_id}` | `structs.agreement.10-1.11-1` |
| Inventory | `structs.inventory.>` | `structs.inventory.{denom}.{guild_id}.{player_id}.{address}` | `structs.inventory.ualpha.0-1.1-11.structs1...` |
| Block | `consensus` | `consensus` | `consensus` |

There are no `structs.struct.*`, `structs.fleet.*` or `structs.global` subjects: struct and fleet events arrive as `planet_activity` on `structs.planet.{planet_id}.{owner_player_id}`, and blocks arrive on `consensus`.

> **NATS wildcard rule**: `*` matches exactly one token; `>` matches one or more trailing tokens. Since grid and planet subjects now end with the owner `player_id`, `structs.planet.*` (two tokens) no longer matches — use `structs.planet.{planet_id}.*` for one planet or `structs.planet.>` for all. The player subject is three tokens (`structs.player.{guild_id}.{player_id}`), so use `structs.player.>`. Payloads for grid/planet events also carry a top-level `player_id` (or `noPlayer`).

---

## Related Documentation

- [GRASS Event Schemas](event-schemas.md) - Event schema definitions
- [Subscription Patterns](subscription-patterns.md) - Subscription patterns
- [Streaming Protocol](../../protocols/streaming.md) - Streaming protocol
- [Live events](README.md) - Streaming overview
