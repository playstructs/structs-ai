---
title: "Endpoint index: a route lookup table"
description: "Lookup table of API routes across consensus and webapp. LCD families live under api/queries, not this table."
---

# Endpoints by name

**Last Updated**: 2026-09-15

**Canonical routes**: [Endpoints](../api/endpoints.md) (index) and [api/queries/](../api/queries/) (per-entity LCD). This table is a lookup, not a completeness claim — grid, infusion, attributes, vault, and reactor stake-share/diversity live on the query pages.

---

## Categories

| Category | Description |
|----------|-------------|
| query | Read-only operations to query game state |
| transaction | Write operations to perform actions |
| webapp | Web Application API endpoints (PHP/Symfony) |

## Query Patterns

| Pattern | Description |
|---------|-------------|
| single | Get single entity by ID |
| list | List all entities (with pagination) |
| filtered | Get entities filtered by relationship |
| transaction | Submit transaction to perform action |

---

## Consensus Network API Endpoints

Base URL: `http://localhost:1317` (local) or `https://public.testnet.structs.network` (public testnet, SSL).

### Player

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| player-by-id | GET | `/structs/player/{id}` | No | Player | [Structs Entity Definitions](../schemas/entities.md#player) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| player-list | GET | `/structs/player` | Yes | Player | [Structs Entity Definitions](../schemas/entities.md#player) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |

### Planet

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| planet-by-id | GET | `/structs/planet/{id}` | No | Planet | [Structs Entity Definitions](../schemas/entities.md#planet) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| planet-list | GET | `/structs/planet` | Yes | Planet | [Structs Entity Definitions](../schemas/entities.md#planet) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |
| planet-by-player | GET | `/structs/planet_by_player/{playerId}` | No | Planet | [Structs Entity Definitions](../schemas/entities.md#planet) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-3) |

### Struct

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| struct-by-id | GET | `/structs/struct/{id}` | No | Struct | [Structs Entity Definitions](../schemas/entities.md#struct) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| struct-list | GET | `/structs/struct` | Yes | Struct | [Structs Entity Definitions](../schemas/entities.md#struct) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |

### Fleet

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| fleet-by-id | GET | `/structs/fleet/{id}` | No | Fleet | [Structs Entity Definitions](../schemas/entities.md#fleet) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| fleet-list | GET | `/structs/fleet` | Yes | Fleet | [Structs Entity Definitions](../schemas/entities.md#fleet) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |

### Guild

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| guild-by-id | GET | `/structs/guild/{id}` | No | Guild | [Structs Entity Definitions](../schemas/entities.md#guild) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| guild-list | GET | `/structs/guild` | Yes | Guild | [Structs Entity Definitions](../schemas/entities.md#guild) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |

### Reactor

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| reactor-by-id | GET | `/structs/reactor/{id}` | No | Reactor | [Structs Entity Definitions](../schemas/entities.md#reactor) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| reactor-list | GET | `/structs/reactor` | Yes | Reactor | [Structs Entity Definitions](../schemas/entities.md#reactor) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |

### Substation

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| substation-by-id | GET | `/structs/substation/{id}` | No | Substation | [Structs Entity Definitions](../schemas/entities.md#substation) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| substation-list | GET | `/structs/substation` | Yes | Substation | [Structs Entity Definitions](../schemas/entities.md#substation) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |

### Provider

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| provider-by-id | GET | `/structs/provider/{id}` | No | Provider | [Structs Entity Definitions](../schemas/entities.md#provider) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| provider-list | GET | `/structs/provider` | Yes | Provider | [Structs Entity Definitions](../schemas/entities.md#provider) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |

### Agreement

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| agreement-by-id | GET | `/structs/agreement/{id}` | No | Agreement | [Structs Entity Definitions](../schemas/entities.md#agreement) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| agreement-list | GET | `/structs/agreement` | Yes | Agreement | [Structs Entity Definitions](../schemas/entities.md#agreement) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |
| agreement-by-provider | GET | `/structs/agreement_by_provider/{providerId}` | No | Agreement | [Structs Entity Definitions](../schemas/entities.md#agreement) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-3) |

### Allocation

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| allocation-by-id | GET | `/structs/allocation/{id}` | No | Allocation | [Structs Entity Definitions](../schemas/entities.md#allocation) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| allocation-list | GET | `/structs/allocation` | Yes | Allocation | [Structs Entity Definitions](../schemas/entities.md#allocation) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |
| allocation-by-source | GET | `/structs/allocation_by_source/{sourceId}` | No | Allocation | [Structs Entity Definitions](../schemas/entities.md#allocation) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-3) |
| allocation-by-destination | GET | `/structs/allocation_by_destination/{destinationId}` | No | Allocation | [Structs Entity Definitions](../schemas/entities.md#allocation) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-3) |

### Address

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| address-by-address | GET | `/structs/address/{address}` | No | Address | [Structs Entity Definitions](../schemas/entities.md#address) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| address-list | GET | `/structs/address` | Yes | Address | [Structs Entity Definitions](../schemas/entities.md#address) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |
| address-by-player | GET | `/structs/address_by_player/{playerId}` | No | Address | [Structs Entity Definitions](../schemas/entities.md#address) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-3) |

### Permission

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| permission-by-id | GET | `/structs/permission/{permissionId}` | No | Permission | [Structs Entity Definitions](../schemas/entities.md#permission) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| permission-list | GET | `/structs/permission` | Yes | Permission | [Structs Entity Definitions](../schemas/entities.md#permission) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-2) |
| permission-by-object | GET | `/structs/permission/object/{objectId}` | No | Permission | [Structs Entity Definitions](../schemas/entities.md#permission) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-3) |
| permission-by-player | GET | `/structs/permission/player/{playerId}` | No | Permission | [Structs Entity Definitions](../schemas/entities.md#permission) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-3) |

### System

| ID | Method | Path | Paginated | Entity | Schema | Protocol |
|----|--------|------|-----------|--------|--------|----------|
| block-height | GET | `/blockheight` | No | BlockHeight | [Structs Game State Schema](../schemas/game-state.md#blockheight) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |
| params | GET | `/structs/structs/params` | No | Params | [Structs Entity Definitions](../schemas/entities.md#params) | [Query protocol for reading game state](../protocols/query-protocol.md#pattern-1) |

### Transaction

| ID | Method | Path | Entity | Schema | Protocol |
|----|--------|------|--------|--------|----------|
| submit-transaction | POST | `/cosmos/tx/v1beta1/txs` | Transaction | [Structs Action Definitions](../schemas/actions.md) | [Action protocol for submitting transactions](../protocols/action-protocol.md) |

---

## Web Application API Endpoints

Base URL: `http://localhost:8080` (local) or `http://crew.oh.energy` (public Orbital Hydro guild webapp).

### Bespoke entity endpoints (selected)

| ID | Method | Path | Entity | Per-entity doc |
|----|--------|------|--------|----------------|
| webapp-player-by-id | GET | `/api/player/{player_id}` | Player | [Webapp Player API Endpoints](../api/webapp/player.md) |
| webapp-player-ore-stats | GET | `/api/player/{player_id}/ore/stats` | Player | [Webapp Player API Endpoints](../api/webapp/player.md) |
| webapp-planet-by-id | GET | `/api/planet/{planet_id}` | Planet | [Webapp Planet API Endpoints](../api/webapp/planet.md) |
| webapp-planet-shield-health | GET | `/api/planet/{planet_id}/shield/health` | Planet | [Webapp Planet API Endpoints](../api/webapp/planet.md) |
| webapp-guild-by-id | GET | `/api/guild/{guild_id}` | Guild | [Webapp Guild API Endpoints](../api/webapp/guild.md) |
| webapp-guild-count | GET | `/api/guild/count` | Guild | [Webapp Guild API Endpoints](../api/webapp/guild.md) |
| webapp-struct-by-id | GET | `/api/struct/{struct_id}` | Struct | [Webapp Struct API Endpoints](../api/webapp/struct.md) |
| webapp-timestamp | GET | `/api/timestamp` | Timestamp | [Webapp System API Endpoints](../api/webapp/system.md) |
| webapp-setting-all | GET | `/api/setting` | Setting | [Webapp Setting API Endpoints](../api/webapp/setting.md) |
| webapp-stat-range-by-object | GET | `/api/stat/{metric}/object/{object_key}/range/page/{page}` | Stat | [Webapp Stat API Endpoints](../api/webapp/stat.md) |

### Catalog read endpoints (paginated `/api/{entity}[/{filter}]/page/{page}`)

| Entity | Doc | Filters |
|--------|-----|---------|
| address-tag | [Webapp Address Tag API Endpoints](../api/webapp/address-tag.md) | `all`, `address` |
| agreement | [Webapp Agreement API Endpoints](../api/webapp/agreement.md) | `all`, `provider`, `allocation`, `creator`, `owner` |
| allocation | [Webapp Allocation API Endpoints](../api/webapp/allocation.md) | `all`, `source`, `destination`, `creator`, `controller` |
| banned-word | [Webapp Banned Word API Endpoints](../api/webapp/banned-word.md) | `all` |
| defusion | [Webapp Defusion API Endpoints](../api/webapp/defusion.md) | `all`, `validator`, `delegator` |
| fleet | [Webapp Fleet API Endpoints](../api/webapp/fleet.md) | `list/all`, `list/location` |
| grid | [Webapp Grid API Endpoints](../api/webapp/grid.md) | `all`, `object`, `attribute-type` |
| guild list | [Webapp Guild API Endpoints](../api/webapp/guild.md) | `list/all`, `list/primary-reactor`, `list/entry-substation`, `list/owner` |
| guild-membership-application | [Webapp Guild Membership Applications](../api/webapp/guild-membership-application.md) | `all`, `guild`, `player` |
| infusion list | [Webapp Infusion API Endpoints](../api/webapp/infusion.md) | `list/all`, `list/destination`, `list/address`, `list/player` |
| ledger list | [Webapp Ledger API Endpoints](../api/webapp/ledger.md) | `list/all`, `list/player`, `list/address` |
| permission | [Webapp Permission API Endpoints](../api/webapp/permission.md) | `all`, `object`, `player` |
| permission-guild-rank | [Webapp Permission Guild Rank API Endpoints](../api/webapp/permission-guild-rank.md) | `all`, `object`, `guild` |
| planet list | [Webapp Planet API Endpoints](../api/webapp/planet.md) | `list/all`, `list/owner` |
| planet-activity | [Webapp Planet Activity API Endpoints](../api/webapp/planet-activity.md) | `all`, `planet`, `category` |
| planet-attribute | [Webapp Planet Attribute API Endpoints](../api/webapp/planet-attribute.md) | `all`, `object`, `type` |
| player list | [Webapp Player API Endpoints](../api/webapp/player.md) | `list/all`, `list/guild`, `list/substation` |
| provider | [Webapp Provider API Endpoints](../api/webapp/provider.md) | `all`, `owner`, `denom`, `substation` |
| reactor | [Webapp Reactor API Endpoints](../api/webapp/reactor.md) | `all`, `validator`, `guild`, `owner` |
| struct list | [Webapp Struct API Endpoints](../api/webapp/struct.md) | `list/all`, `list/owner`, `list/location` |
| struct-attribute | [Webapp Struct Attribute API Endpoints](../api/webapp/struct-attribute.md) | `all`, `object`, `type` |
| struct-defender | [Webapp Struct Defender API Endpoints](../api/webapp/struct-defender.md) | `all`, `defending`, `protected` |
| substation | [Webapp Substation API Endpoints](../api/webapp/substation.md) | `all`, `owner` |

