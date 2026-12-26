---
description: "The fields inside every GRASS event: planet and struct events, attacks, raids, player and guild rows, and token movements."
---

# GRASS Event Schemas

The fields inside each GRASS event. For when each is sent, see [Event types](event-types.md). For whole example messages, see [Message format](../../protocols/streaming.md#message-format).

## Base Event

| Field | Type | Description |
|-------|------|-------------|
| `subject` | string | The NATS subject |
| `category` | string | The event's name |

Everything else depends on the category. All fields are at the top level, except that planet events keep theirs in `detail`.

## Planet and struct events

<a id="planetactivityevent"></a>

Each is one row of `planet_activity`:

| Field | Type | Description |
|-------|------|-------------|
| `planet_id` | string | The planet |
| `player_id` | string | The planet's owner, or `noPlayer` |
| `seq` | integer | Order within the planet |
| `time` | string | Event time, with microseconds |
| `block_height` | integer | Chain height |
| `detail` | object | The fields below. Missing in a [stub](../../protocols/streaming.md#stubs) |

| Category | `detail` fields |
|----------|-----------------|
| `raid_status` | `planet_id`, `fleet_id`, `status`, `seized_ore` |
| `block_raid_start` | `block_start_raid`, `block_start_raid_old`. 0 means no raid clock |
| `shield_change` | `planetary_shield`, `planetary_shield_old` |
| `fleet_arrive`, `fleet_depart` | `fleet_id`, `fleet_status`. For a visiting fleet, also `fleet_list`: the fleets in the raid queue, first to last |
| `struct_health` | `struct_id`, `health`, `health_old` |
| `struct_status` | `struct_id`, `status`, `status_old`. Each is a [bitmask](../../knowledge/mechanics/building.md#status-field-numeric) |
| `struct_defense_add`, `struct_defense_remove` | `defender_struct_id`, `protected_struct_id` |
| `struct_move` | `struct_id`, `location_type`, `location_id`, `ambit`, `slot` |
| `struct_block_build_start` | `struct_id`, `block` |
| `struct_block_ore_mine_start`, `struct_block_ore_refine_start` | `planet_id`, `block`. A zero clears the clock. Recheck [production](../webapp/work.md#daily-production) before acting |
| `struct_attack` | [Below](#structattackevent) |

### Destruction and defense

Use `(status & 32) !== 0 && (status_old & 32) === 0` to recognize a transition into destruction. A purchased ship can also carry bit 128. Bit 256 marks a sale in the chain lifecycle and does not indicate a kill. Health zero alone produces no `struct_health` event.

Remove the destroyed ID from both sides of local defense assignments. The indexer emits `struct_defense_remove` on the protected struct's planet when it can resolve that location. The same event can also mean a fleet left. After a reconnect, read [the current assignments](../webapp/lists.md#who-defends-whom) and check where the ships are.

### Raid status

| `status` | Meaning |
|---|---|
| `initiated` | A fleet became first in the raid queue |
| `shieldsVulnerable` | The front visitor has a running raid clock. A promoted fleet can inherit the clock. Check `raid-work` for eligibility |
| `ongoing` | The shields are back up, so it cannot finish for now |
| `raidSuccessful` | The raider took the ore. `seized_ore` is how much, as a string |
| `attackerDefeated`, `attackerRetreated` | The raid ended without a win |
| `demilitarized` | The planet was completed, so every visiting fleet was sent home |

### StructAttackEvent

The attacker is at the top level of `detail`, and each shot is an entry in `eventAttackShotDetail`. Keys are camelCase. Numbers usually arrive as strings.

**The attacker**

| Field | Type | Description |
|-------|------|-------------|
| `attackerStructId`, `attackerPlayerId` | string | Who attacked |
| `attackerStructType`, `attackerStructTypeId` | string | Type name, and type number |
| `attackerStructOperatingAmbit` | string | Such as `land` |
| `attackerHealthBefore`, `attackerHealthAfter`, `attackerHealthMax` | string | The attacker's health |
| `weaponSystem` | string | `primaryWeapon` or `secondaryWeapon` |
| `weaponControl` | string | `guided` or `unguided` |
| `recoilDamage`, `recoilDamageToAttacker`, `recoilDamageDestroyedAttacker` | string, boolean, boolean | Recoil, whether it hit the attacker, and whether it killed it |
| `planetaryDefenseCannonDamage`, `planetaryDefenseCannonDamageToAttacker`, `planetaryDefenseCannonDamageDestroyedAttacker` | string, boolean, boolean | The same for the planet's cannon |

**Each shot**

| Field | Type | Description |
|-------|------|-------------|
| `targetStructId`, `targetPlayerId` | string | What was hit, and its owner |
| `targetStructType`, `targetStructTypeId` | string | Type name, and type number |
| `targetHealthBefore`, `targetHealthAfter`, `targetHealthMax` | string | The target's health |
| `evaded`, `evadedCause` | boolean, string | Whether it missed, and why |
| `evadedByPlanetaryDefenses` | boolean | The planet's defenses made it miss |
| `blocked`, `blockedByStructId`, `blockerDestroyed` | boolean, string, boolean | Whether a defender took the shot, which one, and whether it died |
| `blockerHealthBefore`, `blockerHealthAfter`, `blockerHealthMax` | string | The defender's health |
| `damageDealt` | string | What this shot rolled |
| `damage` | string | Total damage of the volley. Only on the last shot |
| `damageReduction` | string | Damage removed by armour and effects |
| `targetDestroyed` | boolean | The target reached 0 health |
| `targetCountered`, `targetCounteredDamage` | boolean, string | Whether the target fired back, and its damage |
| `postDestructionDamage`, `postDestructionDamageToAttacker` | string, boolean | Damage from the target exploding, and whether it hit the attacker |
| `eventAttackDefenderCounterDetail` | array | Counters from defenders |

The target can fire back and then die in the same event. To replay it, show the counter first. Until then, the target's health is `targetHealthBefore` minus `damage`, never below 0. For a captured example, see [struct_attack detail](../integration-notes.md#struct_attack-event-detail-schema).

## Player and guild events

Each contains the whole database row in snake_case. These are the useful fields. For all columns, see the [database schema](../../schemas/database-schema.md).

| Category | Fields |
|---|---|
| `player_consensus` | `id`, `guild_id`, `primary_address`, `substation_id`, `planet_id`, `fleet_id`, `username`, `pfp` |
| `player_address` | `address`, `player_id`, `guild_id`, `status` |
| `guild_consensus` | `id`, `name`, `owner`, `primary_reactor_id`, `entry_substation_id` |
| `guild_meta` | `id`, `description`, `tag`, `logo`, `services`. A guild's `name` and `pfp` are in `guild_consensus` |
| `guild_membership` | `guild_id`, `player_id`, `join_type`, `status`, `proposer`, `substation_id` |
| `provider`, `agreement` | The row |

When `player_consensus` or `guild_consensus` arrives on a `structs.grid` subject, it is a staking change instead. It has `invalidates`, `notification_owner_type` and `notification_owner_id`. See [Read it again](../../protocols/streaming.md#read-it-again).

## Grid events

| Field | Description |
|---|---|
| `object_type`, `object_id`, `player_id` | The object and its owner |
| `attribute_type` | The same as `category` |
| `value_p`, `value_old_p` | The exact number, now and before. Power is in mW |
| `value`, `value_old` | Rounded for display. Power is in watts |

| Category | Meaning |
|---|---|
| `ore` | Ore held, or still buried in a planet |
| `capacity`, `load`, `structsLoad` | Power you have, power you send out, and what your structs draw |
| `connectionCapacity`, `connectionCount` | A substation's share for each player, and how many are connected |
| `connectionCapacityMaximum` | The most each player can get. 0 means no limit |
| `fuel`, `power` | Fuel in a reactor or generator, and the energy an object gives |
| `ready` | 1 while a generator is online |
| `lastAction` | The block of the last action. Charge counts from here |
| `nonce`, `proxyNonce` | Counters. A change means the player was active |
| `allocationPointerStart`, `allocationPointerEnd`, `checkpointBlock` | Bookkeeping |

Raising or lowering `connectionCapacityMaximum` sends no `connectionCapacity` event unless the share itself changes.

## Inventory events

See [Tokens that moved](../../protocols/streaming.md#tokens-that-moved).

## BlockEvent

`height` and `updated_at`. There is no block hash.

## Event Categories

| Group | Categories |
|----------------|-------------|
| Block | `block` |
| Planet | `raid_status`, `shield_change`, `block_raid_start`, `fleet_arrive`, `fleet_depart` |
| Struct | `struct_attack`, `struct_health`, `struct_status`, `struct_defense_add`, `struct_defense_remove`, `struct_move`, `struct_block_build_start`, `struct_block_ore_mine_start`, `struct_block_ore_refine_start` |
| Player | `player_consensus`, `player_address`, `player_address_pending` |
| Guild | `guild_consensus`, `guild_meta`, `guild_membership` |
| Energy market | `provider`, `agreement` |
| Grid | `ore`, `fuel`, `capacity`, `load`, `structsLoad`, `power`, `connectionCapacity`, `connectionCapacityMaximum`, `connectionCount`, `allocationPointerStart`, `allocationPointerEnd`, `proxyNonce`, `lastAction`, `nonce`, `ready`, `checkpointBlock` |
| Inventory | `genesis`, `received`, `sent`, `migrated`, `infused`, `defusion_started`, `defusion_cancelled`, `defusion_completed`, `mined`, `refined`, `seized`, `forfeited`, `minted`, `burned`, `diversion_started`, `diversion_completed`, `purchase`, `sale`, `ibc_sent`, `ibc_received`, `ibc_refunded` |
| Sector Blitz | `influence_part` |

## Related Documentation

- [Event types](event-types.md)
- [Streaming protocol](../../protocols/streaming.md)
