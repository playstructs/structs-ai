---
description: The complete catalog of game entities as JSON schema, with query patterns and an index pointing at each entity definition.
---

# Structs Entity Definitions

**Description**: Complete catalog of all game entities for AI agents. See [Structs Data Format Specifications](formats.md) for format specifications.

---

## Entity Categories

| Category | Entities |
|----------|----------|
| core | Player, Planet, Struct, StructType, Fleet, Address, Permission |
| social | Guild |
| resource | Reactor, Substation |
| economic | Provider, Agreement, Allocation, Infusion |

## Query Patterns

| Pattern | Format |
|---------|--------|
| Single entity | `{endpoint}/{id}` |
| List all | `{listEndpoint}` |
| Filtered | `{endpoint}_by_{filter}/{filterValue}` |
| Attributes | `{endpoint}_attribute/{entityId}/{attributeType}` |
| All attributes | `{endpoint}_attribute` (planet and struct only) |

---

## Entity Index

### Player

- **ID**: `player`
- **Category**: core
- **Description**: A player in the game
- **Endpoint**: `/structs/player/{id}`
- **List Endpoint**: `/structs/player`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| owns | Planet, Struct, Fleet, Reactor, Substation, Provider |
| memberOf | Guild |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/player/{id}` |
| all | `/structs/player` |
| online (derived) | `structsd query structs player [id]` — `(load+structsLoad) <= (capacity+capacitySecondary)`; there is no `halted` field or `player_halted` query |

### Planet

- **ID**: `planet`
- **Category**: core
- **Description**: A planet in the game
- **Endpoint**: `/structs/planet/{id}`
- **List Endpoint**: `/structs/planet`

**Sector**: On-chain `sector` is uint64 127, 999, or 44 (decimal string in LCD JSON). It is assigned at creation, has no player setter, and has no effect on consensus combat, mining, travel, or permissions.

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| ownedBy | Player |
| contains | Struct |
| hasAttributes | PlanetAttribute |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/planet/{id}` |
| all | `/structs/planet` |
| byPlayer | `/structs/planet_by_player/{playerId}` |
| attributes | `/structs/planet_attribute/{planetId}/{attributeType}` |
| allAttributes | `/structs/planet_attribute` |

**Starting Properties** (all newly explored planets start with identical properties):

| Property | Value |
|----------|-------|
| maxOre | 5 |
| spaceSlots | 4 |
| airSlots | 4 |
| landSlots | 4 |
| waterSlots | 4 |

**Ownership Rules**:

- Players can only own one planet at a time
- Current planet must be empty (0 ore) before exploring new planet
- On exploration: new planet created, fleet moves to new planet, old planet released

### Struct

- **ID**: `struct`
- **Category**: core
- **Description**: A struct (unit) in the game
- **Endpoint**: `/structs/struct/{id}`
- **List Endpoint**: `/structs/struct`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| ownedBy | Player |
| typeOf | StructType |
| locatedOn | Planet, Fleet |
| hasAttributes | StructAttribute |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/struct/{id}` |
| all | `/structs/struct` |
| attributes | `/structs/struct_attribute/{structId}/{attributeType}` |
| allAttributes | `/structs/struct_attribute` |

### StructType

- **ID**: `struct-type`
- **Category**: core
- **Description**: A struct type definition (template)
- **Endpoint**: `/structs/struct_type/{id}`
- **List Endpoint**: `/structs/struct_type`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| instances | Struct |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/struct_type/{id}` |
| all | `/structs/struct_type` |

### Fleet

- **ID**: `fleet`
- **Category**: core
- **Description**: A fleet (group of structs)
- **Endpoint**: `/structs/fleet/{id}`
- **List Endpoint**: `/structs/fleet`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| ownedBy | Player |
| contains | Struct |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/fleet/{id}` |
| byIndex | `/structs/fleet_by_index/{index}` |
| all | `/structs/fleet` |

### Guild

- **ID**: `guild`
- **Category**: social
- **Description**: A guild (player organization)
- **Endpoint**: `/structs/guild/{id}`
- **List Endpoint**: `/structs/guild`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| hasMembers | Player |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/guild/{id}` |
| all | `/structs/guild` |

### Reactor

- **ID**: `reactor`
- **Category**: resource
- **Description**: A reactor (energy production)
- **Endpoint**: `/structs/reactor/{id}`
- **List Endpoint**: `/structs/reactor`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| ownedBy | Player |
| boundTo | A Cosmos validator |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/reactor/{id}` |
| all | `/structs/reactor` |

### Substation

- **ID**: `substation`
- **Category**: resource
- **Description**: A substation (power distribution); `gridAttributes.connectionCapacity` is the usable per-player share, capped by nonzero `connectionCapacityMaximum` (mW; zero means unlimited).
- **Endpoint**: `/structs/substation/{id}`
- **List Endpoint**: `/structs/substation`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| ownedBy | Player, Guild |
| connects | Player |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/substation/{id}` |
| all | `/structs/substation` |

### Provider

- **ID**: `provider`
- **Category**: economic
- **Description**: An energy provider
- **Endpoint**: `/structs/provider/{id}`
- **List Endpoint**: `/structs/provider`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| ownedBy | Player, Guild |
| hasAgreements | Agreement |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/provider/{id}` |
| all | `/structs/provider` |

### Agreement

- **ID**: `agreement`
- **Category**: economic
- **Description**: An energy agreement (automated contract)
- **Endpoint**: `/structs/agreement/{id}`
- **List Endpoint**: `/structs/agreement`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| providedBy | Provider |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/agreement/{id}` |
| all | `/structs/agreement` |
| byProvider | `/structs/agreement_by_provider/{providerId}` |

### Allocation

- **ID**: `allocation`
- **Category**: economic
- **Description**: An energy allocation
- **Endpoint**: `/structs/allocation/{id}`
- **List Endpoint**: `/structs/allocation`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| from | Player, Guild, Reactor, Substation |
| to | Substation |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/allocation/{id}` |
| all | `/structs/allocation` |
| bySource | `/structs/allocation_by_source/{sourceId}` |
| byDestination | `/structs/allocation_by_destination/{destinationId}` |

### Address

- **ID**: `address`
- **Category**: core
- **Description**: A blockchain address
- **Endpoint**: `/structs/address/{address}`
- **List Endpoint**: `/structs/address`

**Fields** (flat response — `playerId` is top-level camelCase, not nested under an `Address` wrapper):

| Field | Type | Notes |
|-------|------|-------|
| address | string | The blockchain address |
| playerId | string | Owning player entity ID (e.g. `1-11`) |
| permissions | string | `uint64` permission bitmask, serialized as a string |
| proofNonce | string | Nonce for the next address registration proof |

```json
{ "address": "structs1...", "playerId": "1-11", "permissions": "33554431", "proofNonce": "0" }
```

(Verified in `proto/structs/structs/query.proto` `QueryAddressResponse`.)

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| belongsTo | Player |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byAddress | `/structs/address/{address}` |
| all | `/structs/address` |
| byPlayer | `/structs/address_by_player/{playerId}` |

### Permission

- **ID**: `permission`
- **Category**: core
- **Description**: A permission (access control). Permission values are 25-bit flags (bits 0-24). `PermAll` = 33554431. Bit 24 (`PermGuildUGCUpdate` = 16777216) gates guild-moderated UGC updates. See [Permission System](../knowledge/mechanics/permissions.md) for the full reference.
- **Endpoint**: `/structs/permission/{permissionId}`
- **List Endpoint**: `/structs/permission`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| grantedTo | Player |
| appliesTo | Guild, Planet, Struct, Fleet, Substation, Allocation, Reactor, Provider, Agreement |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byId | `/structs/permission/{permissionId}` |
| all | `/structs/permission` |
| byObject | `/structs/permission/object/{objectId}` |
| byPlayer | `/structs/permission/player/{playerId}` |
| guildRankByObject | `/structs/guild_rank_permission/object/{objectId}` |
| guildRankByObjectAndGuild | `/structs/guild_rank_permission/object/{objectId}/guild/{guildId}` |

### Infusion

- **ID**: `infusion`
- **Category**: economic
- **Description**: An infusion (resource transfer)
- **Endpoint**: `/structs/infusion/{destinationId}/{address}`
- **List Endpoint**: `/structs/infusion`

**Relationships**:

| Relationship | Target Entities |
|-------------|-----------------|
| toDestination | Reactor, Struct (generators) |
| fromAddress | Address |

**Query Patterns**:

| Pattern | Endpoint |
|---------|----------|
| byDestinationAndAddress | `/structs/infusion/{destinationId}/{address}` |
| all | `/structs/infusion` |
| byDestination | `/structs/infusion_by_destination/{destinationId}` |

---

## Entity Definitions (Schema)

### Player Definition

**Code Reference**: `x/structs/types/player.pb.go`, `x/structs/keeper/player_cache.go`
**Description**: Player fields, with derived values. `capacitySecondary`, `availableCapacity`, `allocatableCapacity`, `playerOnline`, `lastActionBlock`, `charge` and `storedOre` are names used in these docs, not keys in the reply. `capacity`, `load`, `structsLoad`, `lastAction`, `nonce` and `ore` are in `gridAttributes`.
**Required Fields**: `id`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| id | string | entity-id | `^1-[0-9]+$` | Unique player identifier in format 'type-index' (e.g., '1-11'). Type 1 = Player. |
| index | string | -- | -- | Player index number |
| guildId | string | entity-id | `^0-[0-9]+$` | Guild ID if player is a member, empty string if not. Type 0 = Guild. |
| substationId | string | entity-id | `^4-[0-9]+$` | Substation ID if connected, empty string if not. Type 4 = Substation. |
| creator | string | blockchain-address | -- | Blockchain address that created this player |
| primaryAddress | string | blockchain-address | -- | Primary blockchain address for this player |
| planetId | string | entity-id | `^2-[0-9]+$` | Planet ID if player owns a planet, empty string if not. Type 2 = Planet. |
| fleetId | string | entity-id | `^9-[0-9]+$` | Fleet ID if player owns a fleet, empty string if not. Type 9 = Fleet. |
| capacity | string | milliwatts | -- | Personal generation — energy the player produces via their own infusions (reactor/generator). Only this can be allocated out. |
| capacitySecondary | integer | milliwatts | -- | Substation-provided — energy received from the player's connected substation. Matches substation `connectionCapacity`. |
| load | string | milliwatts | -- | Energy allocated out — total power routed to others via allocations the player created. |
| structsLoad | string | milliwatts | -- | Struct consumption — sum of PassiveDraw from all the player's online structs. |
| availableCapacity | integer | milliwatts | -- | Available power capacity. Formula: `(Capacity + CapacitySecondary) - (Load + StructsLoad)` |
| allocatableCapacity | integer | milliwatts | -- | Allocatable capacity (primary capacity only). Formula: `Capacity - Load` |
| playerOnline | boolean | -- | -- | Player online status. Formula: `(Load + StructsLoad) <= (Capacity + CapacitySecondary)` |
| lastActionBlock | integer | -- | -- | Block height of last action (`gridAttributes.lastAction` in live JSON). A missing key in CLI output means 0 |
| charge | integer | -- | -- | Current charge (blocks since last action). Formula: `CurrentBlockHeight - lastAction` (missing lastAction ⇒ 0) |
| storedOre | integer | ore | -- | Raw ore stored by player (can be stolen in raids). Separate from refined Alpha Matter. |
| *(none)* | -- | -- | -- | There is no `halted` field. Use `playerOnline`. |
| nonce | string | -- | -- | Nonce for randomness generation (increments with each use) |
| name | string | -- | -- | Player display name (UGC; the webapp calls it `username`; see [Names and moderation](../knowledge/mechanics/ugc-moderation.md)). Set via `MsgPlayerUpdateName`. |
| pfp | string | -- | -- | Profile picture reference (opaque content id or allow-listed URL). Set via `MsgPlayerUpdatePfp`. |
| pfpClientRenderAttributes | string | -- | -- | Optional render hints (compacted JSON object, ≤512 bytes) for a locally-rendered pfp. `JSON.parse` to read; the webapp convention is 5 layer indices `{head, neck, body, arms, background}`. Owner-only; set via `MsgPlayerUpdatePfpClientRenderAttributes`. See [Names and moderation](../knowledge/mechanics/ugc-moderation.md#official-webapp-client-convention-the-5-layer-avatar). |

### Planet Definition

**Code Reference**: `x/structs/types/planet.pb.go`, `x/structs/keeper/planet_cache.go`
**Description**: Complete Planet entity with verified field definitions
**Required Fields**: `id`

| Field | Type | Format | Pattern | Default | Description |
|-------|------|--------|---------|---------|-------------|
| id | string | entity-id | `^2-[0-9]+$` | -- | Unique planet identifier. Type 2 = Planet. |
| owner | string | entity-id | `^1-[0-9]+$` | -- | Planet owner |
| status | string | enum | `active`, `complete` | -- | An exhausted home stays active until replacement by exploration |
| gridAttributes.ore | string | ore | -- | -- | Unmined ore remaining. A **grid attribute**, not a `Planet` field — there is no `remainingOre` on the wire. |
| maxOre | string | ore | -- | 5 | Ore capacity; every planet starts at 5 (`PlanetStartingOre`). There is no `startingOre` field. |
| spaceSlots | string | -- | -- | 4 | Number of space slots available |
| airSlots | string | -- | -- | 4 | Number of air slots available |
| landSlots | string | -- | -- | 4 | Number of land slots available |
| waterSlots | string | -- | -- | 4 | Number of water slots available |
| planetaryShieldBase | integer | -- | -- | 25 | Base planetary shield, before online defense structs add to it. Contributes to displayed shield. Use `raid-work` for the live range and limit. A chain constant (`PlanetaryShieldBase`, `x/structs/types/keys.go`), not a planet field |

The home planet's `locationListStart` identifies the first visitor. A nonempty queue blocks production submission. A `raidOpening` contains a start height and header. Fetch `raid-work` by fleet to determine whether a specific challenge is eligible.

### Struct Definition

**Code Reference**: `x/structs/types/struct.pb.go`, `x/structs/keeper/struct_cache.go`
**Description**: Complete Struct entity with verified field definitions
**Required Fields**: `id`, `type`, `owner`

| Field | Type | Format | Pattern | Default | Description |
|-------|------|--------|---------|---------|-------------|
| id | string | entity-id | `^5-[0-9]+$` | -- | Unique struct identifier. Type 5 = Struct. |
| type | string | struct-type-id | -- | -- | Catalog type ID, for example `14` for an extractor |
| owner | string | entity-id | `^1-[0-9]+$` | -- | Owning player |
| locationType | string | enum | `planet` or `fleet` | -- | Where the struct is placed |
| locationId | string | entity-id | -- | -- | Planet or fleet ID |
| operatingAmbit | string | enum | -- | -- | Space, air, land or water |
| slot | string | uint64 | -- | -- | Index in the location's ambit array |
| buildOpening | object | WorkOpening | -- | -- | v0.24.0. Start height and header for a pending build |

Read `structAttributes.status` as flags. Built is 2 and Online is 4. Read the [type catalog](entities/struct-type.md) for build draw, passive draw, activation charge and the timed build range. Use `build-work` for the live challenge.

### Production state

Read [production](../api/queries/production.md) by rig, the two owner slots by player, and the chain window. A producer finishes offline. `struct-activate` issues an attempt with input Ore, sufficient charge and power. The earliest submission is the next block. A credited job releases the draw and takes the rig offline. Verify payout separately. Owner locks survive replacement of a rig during the same window.

### Fleet Definition

**Code Reference**: `x/structs/types/fleet.pb.go`, `x/structs/keeper/fleet_cache.go`
**Description**: Complete Fleet entity with verified field definitions
**Required Fields**: `id`, `owner`

| Field | Type | Format | Pattern | Description |
|-------|------|--------|---------|-------------|
| id | string | entity-id | `^9-[0-9]+$` | Unique fleet identifier. Type 9 = Fleet. |
| owner | string | entity-id | `^1-[0-9]+$` | Player who owns this fleet. Type 1 = Player. |
| locationId | string | entity-id | `^2-[0-9]+$` | Planet the fleet is at |
| space, air, land, water | array[string] | entity-id | `^5-[0-9]+$` | Struct IDs by ambit slot, empty string for an open slot |
| commandStruct | string | entity-id | `^5-[0-9]+$` | Command Ship, empty string if none |
| status | string | enum | `onStation`, `away` | Fleet status (onStation = home, away = raiding/elsewhere) |
| canMove | boolean | -- | -- | Derived, not sent. See the requirements below |

**Fleet Movement Requirements** (`canMove`):

- Owner is online (not offline)
- Fleet has command struct
- Command struct is online

---

## Verification

| Field | Value |
|-------|-------|
| Verified | true |
| Verified By | GameCodeAnalyst |
| Verified Date | 2026-12-22, live v0.23.0 replies and the v0.24.0 proto files |
| Method | code-analysis |
| Confidence | high |
| Note | Field definitions verified against codebase. Some entities need additional field verification. |
