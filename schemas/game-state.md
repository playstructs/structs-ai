---
description: "The complete game state structure: the top-level shape an agent reads, and the entity definitions nested inside it."
---

# Structs Game State Schema

- **Scope**: global
- **Description**: Complete game state structure for AI agents. See [Structs Data Format Specifications](formats.md) for format specifications.
{: .cx-spec}

---

## Top-Level Game State

The game state is distributed -- no single endpoint returns all state. Use individual entity endpoints to query specific entities, list endpoints with pagination for bulk queries, filtered endpoints for player-specific queries, and GRASS streaming for real-time updates.

**Required Fields**: `blockHeight`

| Property | Type | Entity Type | Endpoint | Schema Reference | Description |
|----------|------|-------------|----------|------------------|-------------|
| blockHeight | integer | -- | `/blockheight` | -- | Current blockchain block height (updates per-block) |
| players | object | Player | `/structs/player` | [Player Entity Schema](entities/player.md) | All players in the game |
| planets | object | Planet | `/structs/planet` | [Planet Entity Schema](entities/planet.md) | All planets in the game |
| structs | object | Struct | `/structs/struct` | [Struct Entity Schema](entities/struct.md) | All structs (units) in the game |
| fleets | object | Fleet | `/structs/fleet` | [Fleet Entity Schema](entities/fleet.md) | All fleets in the game |
| guilds | object | Guild | `/structs/guild` | [Guild Entity Schema](entities/guild.md) | All guilds in the game |
| reactors | object | Reactor | `/structs/reactor` | [Reactor Entity Schema](entities/reactor.md) | All reactors (energy production) |
| substations | object | Substation | `/structs/substation` | [Substation Entity Schema](entities/substation.md) | All substations (power distribution) |
| agreements | object | Agreement | `/structs/agreement` | [Agreement Entity Schema](entities/agreement.md) | All energy agreements |
| allocations | object | Allocation | `/structs/allocation` | [Allocation Entity Schema](entities/allocation.md) | All energy allocations |
| providers | object | Provider | `/structs/provider` | [Provider Entity Schema](entities/provider.md) | All energy providers |
| structTypes | object | StructType | `/structs/struct_type` | [StructType Entity Schema](entities/struct-type.md) | All struct type definitions (templates). Static definitions loaded from genesis/config. |

---

## Production and timed work

Use [consensus work queries](../api/queries/production.md). Request `production-window` for the clock, `production-by-player` for the two owner slots and `production` for the actual rig. Resolve occupied home planet slots even if an owner slot is unbound. Charge and power require separate checks.

A valid current activation binds an attempt and a challenge. Input Ore must be available at activation and submission. A visitor blocks submission. An owner earns at most one credit per operation per window. Expiry clears the effective job, producer Online bit, planet mirrors and passive draw. Check `creditedStep` and `payout` separately on successful completion.

For construction query `build-work` by struct. For raids query `raid-work` by fleet. Preserve exact work, limit and heights. Eligibility can change at each committed block or when the displayed shield changes. A queue promotion changes the fleet's challenge.

## Entity Definitions

### Player

**Endpoint**: `/structs/player/{id}`
**Required Fields**: `Player`

#### Player Core Data

**Required Fields**: `id`, `index`, `creator`, `primaryAddress`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| id | string | entity-id | `^1-[0-9]+$` | Player identifier (e.g., '1-11'). Type 1 = Player. |
| index | string | -- | -- | Player index number |
| guildId | string | entity-id | `^0-[0-9]+$` | Guild ID if member, empty if not. Type 0 = Guild. |
| substationId | string | entity-id | `^4-[0-9]+$` | Substation ID if connected, empty if not. Type 4 = Substation. |
| creator | string | blockchain-address | -- | Blockchain address that created this player |
| primaryAddress | string | blockchain-address | -- | Primary blockchain address for this player |
| planetId | string | entity-id | `^2-[0-9]+$` | Planet ID if player owns a planet, empty if not. Type 2 = Planet. |
| fleetId | string | entity-id | `^9-[0-9]+$` | Fleet ID if player owns a fleet, empty if not. Type 9 = Fleet. |
| guildRank | string | -- | -- | Rank in the guild, 1 is highest |
| name, pfp, pfpClientRenderAttributes | string | -- | -- | Name, picture and avatar recipe |

#### Player Grid Attributes

All values are string representations of integers.

| Field | Type | Description |
|-------|------|-------------|
| ore | string | Current ore amount |
| fuel | string | Current fuel amount |
| capacity | string | Total capacity |
| load | string | Current load |
| structsLoad | string | Load from structs |
| power | string | Current power/energy |
| connectionCapacity | string | Connection capacity |
| connectionCount | string | Number of connections |
| allocationPointerStart | string | Start of allocation pointer |
| allocationPointerEnd | string | End of allocation pointer |
| proxyNonce | string | Proxy nonce value |
| lastAction | string | Block height of the last charge action |
| nonce | string | Nonce value |
| ready | string | Grid counter, not an online flag |
| checkpointBlock | string | Checkpoint block height |

#### Player Inventory

| Field | Type | Description |
|-------|------|-------------|
| rocks | Coin | Spendable vault Alpha, `{"denom": "ualpha", "amount": "0"}` |

#### Player Status

| Field | Type | Description |
|-------|------|-------------|
| *(removed)* | — | No `halted` field; online = `(load+structsLoad) <= (capacity+capacitySecondary)` |

---

### Planet

**Endpoint**: `/structs/planet/{id}`
**Required Fields**: `Planet`

#### Planet Core Data

**Required Fields**: `id`, `maxOre`, `creator`, `owner`, `status`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| id | string | entity-id | `^2-[0-9]+$` | Planet identifier (e.g., '2-1'). Type 2 = Planet. |
| sector | string | uint64 | `^(127\|999\|44)$` | Assigned sector; no effect on consensus combat, mining, travel, or permissions or player setter |
| maxOre | string | -- | -- | Maximum ore capacity (typically '5') |
| creator | string | blockchain-address | -- | Blockchain address that created this planet |
| owner | string | entity-id | `^1-[0-9]+$` | Player ID who owns this planet, empty if unowned. Type 1 = Player. |
| status | string | enum | `active`, `complete` | An exhausted planet stays active until the owner explores a replacement |
| raidOpening | object | WorkOpening | -- | v0.24.0. Raid start height and opening header, when present |
| locationListStart | string | entity-id | `^9-[0-9]+$` | First visiting fleet, empty if none |
| locationListLast | string | entity-id | `^9-[0-9]+$` | Last visiting fleet, empty if none |
| locationListCount, locationListExtra | string | uint64 | -- | Visiting fleets, and extra room in the queue |
| name | string | -- | -- | Planet name |

#### Planet Slot Arrays

Each slot array has 4 entries containing struct IDs (format `^5-[0-9]+$`) or empty strings.

| Field | Type | Slots | Description |
|-------|------|-------|-------------|
| space | array[string] | 4 | Space slot array |
| air | array[string] | 4 | Air slot array |
| land | array[string] | 4 | Land slot array |
| water | array[string] | 4 | Water slot array |

#### Planet Slot Counts

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| spaceSlots | string | '4' | Number of space slots |
| airSlots | string | '4' | Number of air slots |
| landSlots | string | '4' | Number of land slots |
| waterSlots | string | '4' | Number of water slots |

#### Planet Grid Attributes

All values are string representations of integers (same structure as Player Grid Attributes).

| Field | Type | Description |
|-------|------|-------------|
| ore | string | Current ore amount |
| fuel | string | Current fuel amount |
| capacity | string | Total capacity |
| load | string | Current load |
| structsLoad | string | Load from structs |
| power | string | Current power/energy |
| connectionCapacity | string | Connection capacity |
| connectionCount | string | Number of connections |
| allocationPointerStart | string | Start of allocation pointer |
| allocationPointerEnd | string | End of allocation pointer |
| proxyNonce | string | Proxy nonce value |
| lastAction | string | Block height of the last charge action |
| nonce | string | Nonce value |
| ready | string | Grid counter, not an online flag |
| checkpointBlock | string | Checkpoint block height |

#### Planet Attributes

The aggregate fields `blockStartOreMine` and `blockStartOreRefine` mirror live activation heights. `oreMiningActiveQuantity` and `oreRefiningActiveQuantity` are one for the active operation and zero when idle. `blockStartRaid` and `planetaryShield` describe the raid state. Read the appropriate work query for an eligible challenge.

---

### Struct

**Endpoint**: `/structs/struct/{id}`
**Required Fields**: `id`, `type`, `owner`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| id | string | entity-id | `^5-[0-9]+$` | Struct identifier (e.g., '5-42'). Type 5 = Struct. |
| type | string | struct-type-id | -- | Catalog type ID |
| buildOpening | object | WorkOpening | -- | v0.24.0. Build start height and header if present |
| owner | string | entity-id | `^1-[0-9]+$` | Player who owns this struct |
| locationType | string | enum | -- | `planet` or `fleet` |
| locationId | string | -- | -- | ID of location where struct is located |
| operatingAmbit | string | enum | -- | `space`, `air`, `land` or `water` |
| slot | string | uint64 | -- | Slot index in that ambit |
| structAttributes | object | -- | -- | Beside `Struct` in the reply: `health`, `status` and the `is...` flags |

---

### Fleet

**Endpoint**: `/structs/fleet/{id}`
**Required Fields**: `id`, `owner`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| id | string | entity-id | `^9-[0-9]+$` | Fleet identifier (e.g., '9-11'). Type 9 = Fleet. |
| owner | string | entity-id | `^1-[0-9]+$` | Player who owns this fleet. Type 1 = Player. |
| locationId | string | entity-id | `^2-[0-9]+$` | Planet the fleet is at, home or away. Type 2 = Planet. |
| space, air, land, water | array[string] | entity-id | `^5-[0-9]+$` | Struct IDs by ambit slot, empty string for an open slot |
| commandStruct | string | entity-id | `^5-[0-9]+$` | Command Ship, empty string if none |
| status | string | enum | `onStation`, `away` | Fleet status: 'onStation' = at home (can build), 'away' = visiting another planet (cannot build at home) |
| canMove | boolean | -- | -- | Derived, not sent. A fleet can move when: owner online, fleet has command struct, command struct online. |

---

### Guild

**Endpoint**: `/structs/guild/{id}`
**Required Fields**: `Guild`

#### Guild Core Data

**Required Fields**: `id`, `index`, `creator`, `owner`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| id | string | entity-id | `^0-[0-9]+$` | Guild identifier (e.g., '0-1'). Type 0 = Guild. |
| index | string | -- | -- | Guild index number |
| endpoint | string | uri | -- | External endpoint URL for guild communication |
| creator | string | blockchain-address | -- | Blockchain address that created this guild |
| owner | string | entity-id | `^1-[0-9]+$` | Player ID who owns this guild. Type 1 = Player. |
| joinInfusionMinimum | string | -- | -- | Minimum infusion amount required to join |
| joinInfusionMinimumBypassByRequest | string | enum | `closed`, `permissioned`, `member` | Who can approve a request below the minimum |
| joinInfusionMinimumBypassByInvite | string | enum | `closed`, `permissioned`, `member` | Who can invite below the minimum |
| primaryReactorId | string | entity-id | `^3-[0-9]+$` | Primary reactor ID. Type 3 = Reactor. |
| entrySubstationId | string | entity-id | `^4-[0-9]+$` | Entry substation ID. Type 4 = Substation. |

The rest of the record, including fees and rank purchase settings, is in [guild](entities/guild.md).

---

### Reactor

**Endpoint**: `/structs/reactor/{id}`
**Required Fields**: `id`, `owner`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| id | string | entity-id | `^3-[0-9]+$` | Reactor identifier (e.g., '3-1'). Type 3 = Reactor. |
| owner | string | entity-id | `^1-[0-9]+$` | Player who owns this reactor. Type 1 = Player. |
| validator, guildId, defaultCommission, rawAddress, guildCharterEligibleHeight | string | -- | -- | See [reactor](entities/reactor.md) |

#### Reactor Grid Attributes

All values are string representations of integers.

| Field | Type | Description |
|-------|------|-------------|
| ore | string | Current ore amount |
| fuel | string | Current fuel amount |
| capacity | string | Total energy capacity |
| load | string | Current energy load |
| structsLoad | string | Load from structs |
| power | string | Current power generation |
| connectionCapacity | string | Connection capacity |
| connectionCount | string | Number of active connections |
| allocationPointerStart | string | Start pointer for allocations |
| allocationPointerEnd | string | End pointer for allocations |
| proxyNonce | string | Proxy nonce |
| lastAction | string | Block height of the last charge action |
| nonce | string | Nonce for transactions |
| ready | string | Grid counter, not an online flag |
| checkpointBlock | string | Last checkpoint block |

---

### Substation

**Endpoint**: `/structs/substation/{id}`
**Response**: `Substation` record and sibling `gridAttributes`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| id | string | entity-id | `^4-[0-9]+$` | Substation identifier (e.g., '4-3'). Type 4 = Substation. |
| owner | string | entity-id | `^[01]-[0-9]+$` | Player or guild owner inside `Substation`. |

#### Substation Grid Attributes

Same structure as Reactor Grid Attributes (all string representations of integers):
`ore`, `fuel`, `capacity`, `load`, `structsLoad`, `power`, `connectionCapacity`, `connectionCount`, `allocationPointerStart`, `allocationPointerEnd`, `proxyNonce`, `lastAction`, `nonce`, `ready`, `checkpointBlock`, `connectionCapacityMaximum`.

`connectionCapacityMaximum` is the optional per-player mW cap (0 = unlimited).
`connectionCapacity` is the delivered share after 10% loss, outgoing load, sharing,
and the cap. See [substation](entities/substation.md) for the full record and formula.

---

### Agreement

**Endpoint**: `/structs/agreement/{id}`
**Required Fields**: `id`, `providerId`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| id | string | entity-id | `^11-[0-9]+$` | Agreement identifier (e.g., '11-1'). Type 11 = Agreement. |
| providerId | string | entity-id | `^10-[0-9]+$` | Energy provider. Type 10 = Provider. |

---

### Allocation

**Endpoint**: `/structs/allocation/{id}`
**Required Fields**: `id`, `sourceObjectId`

| Field | Type | Format | Description |
|-------|------|--------|-------------|
| id | string | entity-id (`^6-[0-9]+$`) | Allocation identifier. Type 6 = Allocation. |
| type | string | enum | `static`, `dynamic`, `automated` or `providerAgreement` |
| sourceObjectId | string | entity-id | Source: player, guild, reactor or substation |
| destinationId | string | entity-id | Receiving substation (type 4), empty while unconnected |
| controller | string | entity-id | Player ID that controls this allocation |
| index | string | -- | Allocation index number |
| creator | string | blockchain-address | Blockchain address that created this allocation |

---

### Provider

**Endpoint**: `/structs/provider/{id}`
**Required Fields**: `id`, `owner`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| id | string | entity-id | `^10-[0-9]+$` | Provider identifier (e.g., '10-1'). Type 10 = Provider. |
| owner | string | entity-id | `^[01]-[0-9]+$` | Player or guild that owns this provider. |
| rate | object | Coin | -- | Price: `denom` and `amount` |
| accessPolicy | string | enum | `openMarket`, `guildMarket`, `closedMarket` | Who can buy |

The other fields are in [provider](entities/provider.md).

---

### Address

**Endpoint**: `/structs/address/{address}`
**Required Fields**: `address`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| address | string | blockchain-address | -- | Blockchain address (Cosmos SDK format, e.g., 'structs1...') |
| playerId | string | entity-id | `^1-[0-9]+$` | Player ID this address belongs to. Type 1 = Player. |
| permissions | string | uint64 | -- | Permission bitmask |
| proofNonce | string | uint64 | -- | Nonce for the next address registration proof |

---

### Permission

**Endpoint**: `/structs/permission/{permissionId}`
**Required Fields**: `permissionId`, `value`

| Field | Type | Description |
|-------|------|-------------|
| permissionId | string | Permission identifier in format 'objectId@playerId' (e.g., '0-1@1-1') for object permissions, or '8-{address}@0' for address permissions |
| value | string | Permission value (numeric string). 25-bit flags (bits 0-24). `PermAll` = 33554431 (bit 24 = `PermGuildUGCUpdate` = 16777216 for guild-moderated UGC). See [Permission System](../knowledge/mechanics/permissions.md) for the full flag reference. |

The chain sends only these two fields. Split `permissionId` at `@` to get the object ID and the player ID. The web application's permission rows have `object_type`, `object_index`, `object_id` and `player_id` as columns.

---

### Infusion

**Endpoint**: `/structs/infusion/{destinationId}/{address}`
**Required Fields**: `destinationId`, `address`

| Field | Type | Format | Description |
|-------|------|--------|-------------|
| destinationId | string | entity-id | Reactor (type 3) or generator struct (type 5) |
| destinationType | string | -- | `reactor` or `struct` |
| address | string | blockchain-address | Source blockchain address |
| playerId | string | entity-id (`^1-[0-9]+$`) | Associated player ID. Type 1 = Player. |
| fuel | string | -- | Fuel amount (in ualpha units) |
| defusing | string | -- | Defusing amount (in ualpha units) |
| power | string | -- | Power amount (in milliwatts) |
| ratio | string | -- | Infusion ratio |
| commission | string | -- | Commission rate (e.g., '0.04' for 4%) |

---

### StructType

**Endpoint**: `/structs/struct_type/{id}`
**Category**: core
**Required Fields**: `id`, `type`, `class`, `category`

StructTypes are static definitions loaded from genesis/config. They define the properties and capabilities of struct types that can be built.

| Field | Type | Description |
|-------|------|-------------|
| id | string | Struct type identifier (integer as string, e.g., '1'). Note: uses regular integers, not 'type-index' format. |
| type | string | Struct type name (e.g., 'Command Ship', 'Ore Extractor') |
| class | string | Struct class identifier. |
| classAbbreviation | string | Abbreviated class name (e.g., 'CMD Ship') |
| defaultCosmeticModelNumber | string | Default cosmetic model number (e.g., 'ST-21') |
| defaultCosmeticName | string | Default cosmetic name (e.g., 'Spearpoint') |
| category | string | Category: `fleet` or `planet` |
| buildLimit | string | Maximum number buildable |
| buildDifficulty | string | Timed build range in blocks. Query `build-work` for the current target |
| buildDraw | string | Power draw during building (milliwatts) |
| maxHealth | string | Maximum health points |
| passiveDraw | string | Power draw when active (milliwatts) |
| possibleAmbit | string | Possible operating ambit (bitmask) |
| movable | boolean | Whether struct can be moved |
| slotBound | boolean | Whether struct is bound to a slot |
| primaryWeapon | string | Primary weapon type (e.g., 'guidedWeaponry', 'noActiveWeaponry') |
| primaryWeaponControl | string | Primary weapon control type (e.g., 'guided') |
| primaryWeaponCharge | string | Charge cost for primary weapon |
| primaryWeaponAmbits | string | Primary weapon operating ambits (bitmask) |
| primaryWeaponTargets | string | Number of targets primary weapon can hit |
| primaryWeaponShots | string | Number of shots primary weapon can fire |
| primaryWeaponDamage | string | Primary weapon damage |
| primaryWeaponBlockable | boolean | Whether damage can be blocked |
| primaryWeaponCounterable | boolean | Whether weapon can be countered |
| secondaryWeapon | string | Secondary weapon type |
| activateCharge | string | Charge cost to activate |
| buildCharge | string | Charge cost to build |
| oreMiningDifficulty | string | Catalog metadata. Use `production-window` for live work |
| oreRefiningDifficulty | string | Catalog metadata. Use `production-window` for live work |
| generatingRate | string | kW per gram for generators, `0` for the rest |
| stealthActivateCharge | string | Charge cost for stealth (if applicable) |
| stealthSystems | boolean | Whether struct has stealth capability |

**Verification**: Check fields against the live response. Prefer `generated/` for current values. Code reference: `genesis_struct_type.go`.

---

## Notes

- Game state is distributed -- no single endpoint returns all state
- Use individual entity endpoints to query specific entities
- Use list endpoints with pagination for bulk queries
- Use filtered endpoints for player-specific queries
- Use GRASS streaming for real-time updates
