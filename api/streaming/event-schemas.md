---
description: "JSON payload schemas for every GRASS event: the base event shape, individual definitions, and how events are categorised."
---

# GRASS Event Schemas

Complete catalog of GRASS event payload schemas for AI agents.

This page is GRASS (NATS) only. For structsd Tendermint events see [Chain events (Cosmos / Tendermint)](../chain-events.md).

---

## Base Event

GRASS messages share routing fields; entity-specific fields depend on the category. Payloads are flat and snake_case. Row events such as `player_consensus` put the table's columns at the top level; there is no `data` wrapper. Planet activity puts its fields in `detail`.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| subject | string | Yes | NATS subject for this event; game subjects begin `structs.`, block ticks use `consensus` |
| category | string | Yes | Event category (see [GRASS Event Types](event-types.md)) |
| id | string | Category-dependent | Entity identifier; not present on every envelope |
| time / updated_at | string (date-time) | Category-dependent | Planet activity uses `time`, including microseconds |

> **Grid and planet events carry the owner `player_id`** (added 2026-07-07). Their subjects append it — `structs.grid.{object_type}.{object_id}.{player_id}` and `structs.planet.{planet_id}.{player_id}` — and their payloads include a top-level `player_id` string field (the literal `noPlayer` when the owner can't be resolved). This holds for full and stubbed planet payloads. Subscribe with a trailing `*`/`>` (see [Subscription Patterns](subscription-patterns.md)).

> **`detail` has two representations depending on transport.** Over **NATS/GRASS** the frame is parsed once (`message.json()`), so `detail` arrives as an **already-parsed object** — access `detail.*` directly. Over the **Guild API `planet-activity` REST feed** the same `detail` comes from a PostgreSQL column as a **JSON-encoded string** — you must `JSON.parse(row.detail)` first. Code that consumes both transports must branch on the source. See [Event detail has two representations](../integration-notes.md#event-detail-has-two-representations).

---

## Event Definitions

### PlayerConsensusEvent

Extends [BaseEvent](#base-event). Category: `player_consensus`

**Data Fields**:

| Field | Type | Description |
|-------|------|-------------|
| id | string | Player ID |
| guild_id | string | Guild ID |
| primary_address | string | Player primary address |
| substation_id / planet_id / fleet_id | string | Current links |
| username | string | Player display name (on `structs.player`; from chain UGC) |
| pfp | string | Profile picture URI (on `structs.player`; from chain UGC) |

Fires when sync-state commits an insert or update to `structs.player`, including UGC changes from `MsgPlayerUpdateName` / `MsgPlayerUpdatePfp` or signup proxy.

### GuildConsensusEvent

Extends [BaseEvent](#base-event). Category: `guild_consensus`

**Data Fields**: The `structs.guild` row in snake_case, for example `id`, `name`, `owner`, `primary_reactor_id`, `entry_substation_id`.

### GuildMetaEvent

Extends [BaseEvent](#base-event). Category: `guild_meta`

**Data Fields**:

| Field | Type | Description |
|-------|------|-------------|
| id | string | Guild ID |
| description | string | Guild description (off-chain config on `structs.guild_meta`) |
| tag | string | Short guild tag |
| logo | string | Logo URI |
| services | object | Guild API / GRASS / webapp endpoint map |

Chain UGC `name` and `pfp` live on `structs.guild` and surface via `guild_consensus` / chain events — not through `guild_meta`.

### UGCModeratedEvent (Cosmos chain event)

**Not** delivered through GRASS. Untyped Cosmos event `ugc_moderated`. Subscribe and catalog: [Chain events (Cosmos / Tendermint)](../chain-events.md#untyped). Attribute table: [Names and moderation](../../knowledge/mechanics/ugc-moderation.md#the-ugc_moderated-event).

### GuildMembershipEvent

Extends [BaseEvent](#base-event). Category: `guild_membership`

**Data Fields**: The `structs.guild_membership_application` row in snake_case, including `guild_id`, `player_id` and `status`.

### EventGuildRankPermission

**Not** delivered through GRASS. This is the chain event `structs.structs.EventGuildRankPermission`. It fires when guild rank permissions are set or revoked on an object. See [Chain events (Cosmos / Tendermint)](../chain-events.md).

**Data Fields**:

| Field | Type | Description |
|-------|------|-------------|
| guildRankPermissionRecord | object | Guild rank permission record |
| guildRankPermissionRecord.objectId | string | Object the permission applies to |
| guildRankPermissionRecord.guildId | string | Guild ID |
| guildRankPermissionRecord.permissions | decimal string | Permission bitmask (single bit, decomposed) |
| guildRankPermissionRecord.rank | decimal string | Worst-allowed rank for this permission bit (0 = revoked) |

```json
{
  "guildRankPermissionRecord": {
    "objectId": "6-1",
    "guildId": "0-1",
    "permissions": "4",
    "rank": "3"
  }
}
```

### PlanetRaidStatusEvent

Extends [BaseEvent](#base-event). Category: `raid_status`

**Data Fields**:

| Field | Type | Description |
|-------|------|-------------|
| status | string | The chain's `RaidStatus` name, in `detail.status`. One of: `initiated` (a fleet became the front raider), `ongoing`, `shieldsVulnerable`, `attackerDefeated`, `attackerRetreated`, `raidSuccessful` (ore seized), `demilitarized` |
| fleet_id | string | Raiding fleet ID (`detail.fleet_id`) |
| planet_id | string | Target planet ID (`detail.planet_id`) |
| seized_ore | decimal string | Ore taken, on `raidSuccessful` (`detail.seized_ore`) |

Published as a `planet_activity` row on `structs.planet.{planet_id}.{owner_player_id}` (sync-state `internal/events/raid.go`). The raid clock has its own category, `block_raid_start`; shield level changes arrive as `shield_change`.

### PlanetActivityEvent

There is no `planet_activity` category. Every planet and struct category below is one row of the `planet_activity` table and shares this shape:

| Field | Type | Description |
|-------|------|-------------|
| subject | string | `structs.planet.{planet_id}.{player_id}` |
| category | string | The event, such as `fleet_arrive` or `struct_health` |
| planet_id | string | Planet the activity belongs to |
| player_id | string | Planet owner, or `noPlayer` |
| seq | integer | Order within the planet |
| time | string (date-time) | Event time, with microseconds |
| block_height | integer | Chain height |
| detail | object | Fields for this category |

| Category | `detail` fields |
|----------|-----------------|
| `struct_health` | `struct_id`, `health`, `health_old` |
| `struct_status` | `struct_id`, `status`, `status_old` |
| `struct_move` | `struct_id`, `location_type`, `location_id`, `ambit`, `slot` |
| `struct_block_build_start` | `struct_id`, `block` |
| `struct_block_ore_mine_start`, `struct_block_ore_refine_start` | `planet_id`, `block` |
| `struct_defense_add`, `struct_defense_remove` | `defender_struct_id`, `protected_struct_id` |
| `shield_change` | `planetary_shield`, `planetary_shield_old` |
| `block_raid_start` | `block_start_raid`, `block_start_raid_old` |

### FleetArriveEvent

Extends [BaseEvent](#base-event). Category: `fleet_arrive`

**Data Fields**: `detail.fleet_id`, `detail.fleet_status`, and, for a visiting fleet, `detail.fleet_list` (the raid queue in order).

### StructAttackEvent

Extends [BaseEvent](#base-event). Category: `struct_attack`

The `detail` payload has the **attacker context flat at the top** and the **per-projectile outcomes nested** in `eventAttackShotDetail[]` (one entry per shot). Field keys are camelCase (unlike most other struct events).

**Top-level (attacker) fields**:

| Field | Type | Description |
|-------|------|-------------|
| attackerStructId | string | Attacking struct ID |
| attackerStructType / attackerStructTypeId | string / decimal string | Type name / separate type ID |
| attackerStructOperatingAmbit | string | JSON ambit label, e.g. `land` |
| weaponSystem | string | `primaryWeapon` or `secondaryWeapon` |
| weaponControl | string | JSON control label, e.g. `unguided` |
| recoilDamage | decimal string | Recoil damage amount |
| recoilDamageToAttacker | boolean | Whether recoil hit the attacker |
| planetaryDefenseCannonDamage | decimal string | PDC damage contribution |
| attackerPlayerId | string | Attacking player ID |
| eventAttackShotDetail | array | Per-projectile shot outcomes (see below) |

**`eventAttackShotDetail[]` (per-projectile) fields**:

| Field | Type | Description |
|-------|------|-------------|
| targetPlayerId | string | Player owning this shot's target |
| targetStructId | string | Struct hit by this shot |
| targetStructType / targetStructTypeId | string / decimal string | Type name / separate type ID |
| evaded | boolean | Shot evaded |
| evadedCause | string | Evasion label, e.g. `defensiveManeuver` |
| blocked | boolean | Shot absorbed by a defender |
| blockedByStructId | string | Defender struct that blocked (empty if none) |
| damageDealt | decimal string | Rolled projectile damage |
| damage | decimal string | Net volley damage, carried by the final projectile row |
| damageReduction | decimal string | Volley damage reduced by armor/effects |
| targetDestroyed | boolean | Target reached 0 HP |
| targetCountered | boolean | Target fired a counter |
| targetCounteredDamage | decimal string | Counter damage dealt back |

`targetPlayerId` is per shot. The attribution function expands the array for role
`target`. Canonical observed health is `attackerHealthBefore/After/Max` at the top
level and `targetHealth*` / `blockerHealth*` per shot, normally decimal strings.
Final target health can include rebound after a target counter; the animation
must play that counter before destruction. See the
[captured detail and health contract](../integration-notes.md#struct_attack-event-detail-schema).

The PostgreSQL notification payload limit can produce a stub with `subject`,
`category`, `planet_id`, `player_id`, `seq`, `time`, and `stub: "true"`, without
`detail`. Accept boolean `true` too. Fetch the authenticated
[exact event](../webapp/planet-activity.md#exact-event-lookup) by the full
`(time, planet_id, seq)` key. Preserve timestamp microseconds; do not substitute a
latest-page row. Keep stream ordering while awaiting detail and discard late
responses after a session or observed-planet change. A missing row is unavailable
detail, not an empty successful attack. Re-read current state after a stream gap.

### StructStatusEvent

Extends [BaseEvent](#base-event). Category: `struct_status`

**Data Fields**: `detail.struct_id`, `detail.status` and `detail.status_old`. Both status values are the [status bitmask](../../knowledge/mechanics/building.md#status-field-numeric).

### BlockEvent

Extends [BaseEvent](#base-event). Category: `block`

**Data Fields**:

| Field | Type | Description |
|-------|------|-------------|
| height | integer | Block height |
| updated_at | string (date-time) | Block time |

```json
{ "subject": "consensus", "category": "block", "height": 4730294, "updated_at": "2026-12-22T19:19:21Z" }
```

There is no block hash in this message.

---

## Event Categories

All `planet`/`struct` categories below are `planet_activity` rows delivered on `structs.planet.{planet_id}.{player_id}` (subscribe `structs.planet.{planet_id}.*`).

| Category Group | Event Types |
|----------------|-------------|
| consensus | `block` |
| guild | `guild_consensus`, `guild_meta`, `guild_membership` |
| planet | `raid_status`, `shield_change`, `block_raid_start`, `fleet_arrive`, `fleet_depart` |
| struct | `struct_attack`, `struct_health`, `struct_defense_remove`, `struct_defense_add`, `struct_defender_clear`, `struct_status`, `struct_move`, `struct_block_build_start`, `struct_block_ore_mine_start`, `struct_block_ore_refine_start` |
| player | `player_consensus`, `player_address` |
| grid (`structs.grid.{object_type}.{object_id}.{player_id}`) | attribute names: `ore`, `fuel`, `capacity`, `load`, `structsLoad`, `power`, `connectionCapacity`, `connectionCount`, `allocationPointerStart`, `allocationPointerEnd`, `proxyNonce`, `lastAction`, `nonce`, `ready`, `checkpointBlock` |
| inventory (`structs.inventory.{denom}…`) | ledger actions: `genesis`, `received`, `sent`, `migrated`, `infused`, `defusion_started`, `defusion_cancelled`, `defusion_completed`, `mined`, `refined`, `seized`, `forfeited`, `minted`, `burned`, `diversion_started`, `diversion_completed` |
| address (`structs.address.register.{code}`) | `player_address_pending` |
| energy market | `provider`, `agreement` |

The indexed grid vocabulary includes `connectionCapacityMaximum` (ID 15,
uint64 mW; zero means unlimited). Its GRASS `value_p` / `value_old_p` carry raw
values; `value` / `value_old` use truncated whole watts. Decode numeric JSON
without losing uint64 precision. The cap has no dedicated stat hypertable.
A binding cap can leave the derived connection share unchanged, with no share event.
`EventPlanet.sector` is stored in `structs.planet` and exposed by `view.planet`
and the webapp planet detail API.

Influence uses complete, digest-checked multipart state frames on
`structs.influence.<chain>.<contest>.*` scopes. API snapshots handle initial load
and recovery; healthy updates require no HTTP request. See the
[Influence contract](../webapp/influence.md#grass-loading-and-recovery).

> Not emitted by the current indexer (present in the enum/older docs only): `fleet_advance` and `player_meta`. Do not subscribe expecting them.

---

## Related Documentation

- [Event Types](event-types.md)
- [Streaming Protocol](../../protocols/streaming.md)
