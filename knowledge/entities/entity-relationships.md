---
description: "How every entity type relates: the ownership graph, the economic graph, power flow, and the type-index ID format that names them all."
redirect_from:
  - /visuals/graphs/entity-relationships
  - /visuals/graphs/entity-relationships.html
---

# Entity Relationships

How players, planets, fleets, structs, guilds and power connect, and how their IDs work.

---

## ID Format

All entities use `type-index` format (e.g., `1-11`, `2-1`). Exception: **StructType** uses integer IDs only (e.g., `1`, `2`).

| Type Code | Entity | Example |
|-----------|--------|---------|
| 0 | Guild | `0-1` |
| 1 | Player | `1-11` |
| 2 | Planet | `2-1` |
| 3 | Reactor | `3-1` |
| 4 | Substation | `4-3` |
| 5 | Struct | `5-42` |
| 6 | Allocation | `6-1` |
| 7 | Infusion | `3-1-structs1...` (destination ID, then address) |
| 8 | Address | `structs1...` (`8-` appears only in permission keys) |
| 9 | Fleet | `9-11` |
| 10 | Provider | `10-1` |
| 11 | Agreement | `11-1` |
| 12 | Fleet Depot | `12-1` |

---

## Ownership Graph

```
Guild (0-N)
  ├── hasMembers → Player
  ├── owns → Fleet Depot (12-N)
  └── can own → Provider or Agreement

Fleet Depot (12-N)
  ├── holds → Stock counts by fleet type ID (2–13)
  ├── settles trades through → Depot vault
  └── draws one share from → Connected substation

Player
  ├── owns → Planet (one at a time)
  ├── owns → Struct (many)
  ├── owns → Fleet (one)
  ├── owns → Reactor (many)
  ├── owns → Substation (many)
  ├── owns → Provider (many)
  └── memberOf → Guild

Planet
  ├── ownedBy → Player
  └── contains → Struct (planet structs, in slots per ambit)

Reactors and substations are not on planets. A reactor is backed by a validator (`Reactor.validator`) and belongs to a guild; a substation is a grid object owned by a player. Neither is destroyed when a planet is.

Fleet
  ├── ownedBy → Player
  ├── contains → Struct (slots)
  └── status: onStation | away

Struct
  ├── ownedBy → Player
  ├── typeOf → StructType (integer ID)
  └── locatedOn → Planet | Fleet
```

---

## Economic Graph

```
Provider (10-x)
  ├── ownedBy → Player | Guild
  ├── substationId → Substation
  └── hasAgreements → Agreement

Agreement (11-x)
  ├── providerId → Provider
  ├── allocationId → Allocation
  └── owner → Player | Guild

Allocation (6-x)
  ├── sourceObjectId → Guild | Player | Reactor | Substation
  └── destinationId → Substation
```

**Flow**: Provider offers capacity → Consumer opens Agreement → Allocation records energy flow from source to destination.

---

## Power Flow

```
Reactor (3-x) → infuse Alpha Matter → produces kW
     ↓
Substation (4-x) → shares power among connected players and Fleet Depots
     ↓
Player usablePrimaryCapacity from owner-reactor-diversity + the connected station’s connectionCapacity
     ↓
Struct.passiveDraw (when online)
```

A player can allocate up to `max(0, capacity - load)` from primary capacity. The connected substation's `gridAttributes.connectionCapacity` adds power for personal use only. A substation takes 90% of incoming power, subtracts its own load and divides the remainder among connections, subject to its cap. An empty connected depot also takes a share. See [Energy and load](../mechanics/energy.md).

## Alpha Flow (vaults)

```
Ore Refinery → refine complete → ualpha minted into Player VAULT (1-x)
     ↓                                 ↓
Reactor infuse (stake from vault)   Guild Central Bank (mint from Guild VAULT 0-x; redeem/convert via Player VAULT)
     ↓                                 ↓
Generator infuse (burn from vault)  Rank purchase: Player VAULT → Guild VAULT in uguild.<id>
```

Each player (`1-x`) and guild (`0-x`) has one deterministic **vault** account (`structsd query structs vault [owner-id]`). Refined Alpha, generator fuel, agreement collateral and Central Bank operations settle against vaults. Reactor infusion defaults to the vault and can also use a registered address. `playerInventory.rocks` **is** the vault's spendable `ualpha`. Move value out with `vault-send` or `player-send` from the vault address; the spending permission is the key's token bits (`PermTokenTransfer` etc.) on the owner. See [Vaults](../mechanics/energy.md#vaults-where-game-alpha-lives).

---

## Entity Categories

| Category | Entities |
|----------|----------|
| core | Player, Planet, Struct, StructType, Fleet, Address, Permission |
| social | Guild |
| resource | Reactor, Substation |
| economic | Provider, Agreement, Allocation, Infusion, Fleet Depot |

---

## Key Constraints

| Constraint | Entities |
|------------|----------|
| One planet per player | Player, Planet |
| Planet must be empty (0 ore) to explore new | Planet |
| Online Command Ship required for planetary build initiation, fleet movement and retail ship purchases | Fleet, Struct, Fleet Depot |
| 1 Planetary Defense Cannon per player | Struct |
| 1 Command Ship per player | Struct |
| Agreements bind Provider → Player or Guild | Provider, Agreement |

---

## Query Patterns by Relationship

| Relationship | Query |
|--------------|-------|
| Player's planets | `GET /structs/planet_by_player/{playerId}` |
| Planet's structs | Filter structs by `locationId` = planetId |
| Player's fleet | Follow `Player.fleetId` to `GET /structs/fleet/{id}` |
| Guild's [Fleet Depot](../mechanics/fleet-depot.md) | For guild `0-N`, read `GET /structs/fleet-depot/12-N` and check `view.guildId` |
| Depots sharing a station | `GET /structs/fleet-depot/by-substation/{substationId}` |
| Agreements by provider | `GET /structs/agreement_by_provider/{providerId}` |
| Agreements for a guild (webapp) | No `guild_id` on agreements. Resolve guild → `entry_substation_id` → `GET /api/provider/substation/{id}/page/{n}` → `GET /api/agreement/provider/{provider_id}/page/{n}` |
| Allocations by source/dest | `GET /structs/allocation_by_source/{id}`, `_by_destination/{id}` |

---

## See Also

- [Struct types](struct-types.md) — Struct definitions, categories
- [Energy market](../economy/energy-market.md) — Provider/Agreement/Allocation flow
- [Objects and their fields](../../schemas/records.md) — Full entity definitions
