---
description: "Keeper state, struct types, production jobs and the actions that update them in Structs."
---

# Structs Code Structures

Paths below refer to `x/structs/keeper` and `x/structs/types` in the Structs chain repository.

## PlayerCache

**Type**: struct
**File**: `x/structs/keeper/player_cache.go`

Player cache structure for game state management.

### Fields

| Field | Type | Unit | Description |
|-------|------|------|-------------|
| Capacity | uint64 | milliwatts | Primary power capacity |
| CapacitySecondary | uint64 | milliwatts | Secondary power capacity |
| Load | uint64 | milliwatts | Current power load |
| StructsLoad | uint64 | milliwatts | Load from structs |

### Methods

| Method | Returns | Description |
|--------|---------|-------------|
| GetAvailableCapacity | uint64 | Calculate available power capacity. Formula: `(Capacity + CapacitySecondary) - (Load + StructsLoad)`. Unit: milliwatts. |
| GetAllocatableCapacity | uint64 | Calculate allocatable capacity (primary only). Formula: `Capacity - Load`. Unit: milliwatts. |
| CanSupportLoadAddition | bool | Check if player can support additional load. |
| StoredOreIncrement | void | Increase stored ore by the given amount. |
| StoredOreDecrement | void | Decrease stored ore by the given amount. |
| DepositRefinedAlpha | void | Mint 1,000,000 ualpha (1 gram) into the player's vault. |

---

## StructCache

**Type**: struct
**File**: `x/structs/keeper/struct_cache.go`

Struct cache structure for struct state management.

### Methods

| Method | Returns | Description | Code Reference |
|--------|---------|-------------|----------------|
| CanCounterAttack | error | Check if this struct can counter an attacker | `struct_cache.go` |
| applyPostDestructionDamageCore | (damage, attackerDestroyed, passive) | Deal the destroyed struct's post-destruction damage to its destroyer (0 for every current type) | `struct_cache.go` |
| IsSuccessful | bool | Check if action succeeds based on success rate (random value seeded from the block's app hash and the player's nonce) | `struct_cache.go` |
| GoOnline | void | Activate struct (bring online) | `struct_cache.go` |
| GoOffline | void | Deactivate struct (take offline) | `struct_cache.go` |

The attack itself is resolved in `attack_context.go` by `AttackContext`:

| Method | Description |
|--------|-------------|
| `ResolveEvasion` | Roll the target's evasion (guided vs unguided) |
| `ResolveDefenders` | Let defenders counter and block |
| `ResolveAttackDamage` | Fire the volley and apply damage reduction |
| `ResolveTargetCounter` | Let the target counter |
| `ResolveRecoil` | Apply weapon recoil to the attacker |
| `ResolvePlanetaryDefense` | Apply Planetary Defense Cannon damage to the attacker |

### GoOnline Effects

- Increments StructsLoad
- Producers use `startProduction` for activation. `GoOnline` refuses producers.
- Increments planetary defenses
- Sets StatusAddOnline()

### GoOffline Effects

- Decrements StructsLoad
- A producer cancels its active job and releases its booked draw
- Decrements planetary defenses
- Sets StatusRemoveOnline()

---

## FleetCache

**Type**: struct
**File**: `x/structs/keeper/fleet_cache.go`

Fleet cache structure for fleet state management.

### Methods

| Method | Returns | Description |
|--------|---------|-------------|
| PlanetMoveReadinessCheck | error | Check if fleet is ready to move to planet |

**PlanetMoveReadinessCheck** validates:

1. Owner is online (not offline)
2. Fleet has command struct
3. Command struct is online

---

## PlanetCache

**Type**: struct
**File**: `x/structs/keeper/planet_cache.go`

Planet cache structure for planet state management.

### Methods

| Method | Returns | Description |
|--------|---------|-------------|
| AttemptComplete | void | Attempt to complete planet (when ore is depleted) |
| IsEmptyOfOre | bool | Check if planet has no ore remaining |

**AttemptComplete** conditions:

1. Planet is empty of ore (IsEmptyOfOre())
2. Sets status to complete
3. Destroys structs
4. Sends fleets away

---

## Player

**Type**: struct
**File**: `x/structs/keeper/player_cache.go`

Player structure for player state management.

### Methods

| Method | Returns | Description |
|--------|---------|-------------|
| GetCharge | uint64 | Get player's current charge. Formula: `charge = CurrentBlockHeight - lastAction` (missing lastAction ⇒ 0 ⇒ full charge) |
| Discharge | void | Discharge player (update last action block) |
| AttemptPlanetExplore | void | Attempt to explore new planet |

**AttemptPlanetExplore** effects:

1. Creates new planet
2. Sets planet as player's planet
3. Initializes PlanetStartingOre = 5

---

## Work (Package)

| Type or function | Purpose | File |
|------------------|---------|------|
| `WorkOpening` | Start height and header for a build or raid | `types/timed_work.go` |
| `WorkView` | Challenge, status, range, legal height, version and current target | `keeper/timed_work.go` |
| `ProductionClock` and `ProductionRules` | Chain, window index and fixed work and step counts | `types/production_rules.go` |
| `ProductionOwner` | Per-player mine and refine slots, attempts, progress and window locks | `keeper/production_cache.go` |
| `ProductionJob` | Activation header, start height and time, step, draw and challenge | `keeper/production.go` |
| `CheckWorkProof` | Validates the active challenge, work, proof and nonce | `types/production_work.go` |

See [consensus queries](../api/queries/production.md) for the public views.

## Keys (Package)

**Type**: package
**File**: `x/structs/types/keys.go`

Key constants and values.

### Constants

| Constant | Value | Type | Unit | Description | Code Reference |
|----------|-------|------|------|-------------|----------------|
| ReactorFuelToEnergyConversion | 1 | uint64 | -- | Reactor conversion rate: 1 gram alpha = 1,000 watts | `keys.go` |
| PlayerPassiveDraw | 25000 | uint64 | milliwatts | Base power consumption for player when online | `keys.go` |
| PlanetStartingOre | 5 | uint64 | ore | Initial ore amount for all planets | `keys.go` |

---

## StructType

**Type**: struct
**File**: `x/structs/types/struct_type.go`, with values in `x/structs/types/genesis_struct_type.go`

Struct type definitions with properties.

### Fields

| Field | Type | Unit | Description | Known Values |
|-------|------|------|-------------|--------------|
| BuildDifficulty | uint64 | -- | Proof-of-work difficulty for building | -- |
| BuildDraw | uint64 | milliwatts | Power draw during building | -- |
| PassiveDraw | uint64 | milliwatts | Power draw when active | -- |
| GeneratingRate | uint64 | -- | Energy generation rate for generators | Field Generator: 2, Continental Power Plant: 5, World Engine: 10 |
| ActivateCharge | uint64 | -- | Charge cost to activate struct | -- |
| BuildCharge | uint64 | -- | Charge cost to build struct | -- |
| StealthActivateCharge | uint64 | -- | Charge cost to activate stealth | -- |

---

## Data Flows

### Struct Building Flow

1. `MsgStructBuildInitiate` checks the player, charge, headroom, type limits and location. It reserves build draw and opens timed work for the materialized struct.
2. `MsgStructBuildComplete` checks owner power, permission and the current eligible build proof. It releases build draw, restores full health and marks the struct built. Nonproducers go online. Producers await activation.

See `keeper/msg_server_struct_build_initiate.go` and `keeper/msg_server_struct_build_complete.go`.

### Resource Extraction Flow

1. `MsgStructActivate` starts a producer's job on the active home planet. The keeper checks Ore, capacity and charge, books passive draw and issues a challenge tied to this attempt.
2. `MsgStructOreMinerComplete` or `MsgStructOreRefineryComplete` checks the live attempt, window, visiting fleet, input and proof. A credit releases draw and takes the producer offline.
3. A payout moves one buried Ore into player storage for mining, or consumes one stored Ore and credits 1,000,000 ualpha to the player vault for refining. `EventProduction` reports `creditedStep` and `payout` separately.
4. `keeper/query_production.go` projects expiry into the rig's Online bit, planet attributes and player load. `keeper/production_cache.go` settles the underlying booking lazily.

### Power Management Flow

Power capacity and load management.

1. **Query**: Get player via `GET /structs/player/{id}` -- extract Capacity, Load, StructsLoad. CapacitySecondary is not on the player: it is `gridAttributes.connectionCapacity` of the player's substation
2. **Calculate**: GetAvailableCapacity = `(Capacity + CapacitySecondary) - (Load + StructsLoad)` (code: `x/structs/keeper/player_cache.go`)
3. **Check**: CanSupportLoadAddition (code: `x/structs/keeper/player_cache.go`)

**Code references**: capacity (`x/structs/keeper/player_cache.go` GetAvailableCapacity), allocatable (`x/structs/keeper/player_cache.go` GetAllocatableCapacity)
