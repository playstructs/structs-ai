---
title: REST API endpoints specification
description: "The REST API specification: base URLs, consensus network queries, transaction endpoints, and the web application API."
---

# Endpoints

**Last Updated**: December 22, 2026

---

## Base URLs

| API | Local | Public testnet (SSL) |
|-----|-------|----------------------|
| Consensus Network REST (`/structs/...`) | `http://localhost:1317` | `https://public.testnet.structs.network` |
| Tendermint RPC (`/`) | `http://localhost:26657` | `https://public.testnet.structs.network:26657` |
| Tendermint WebSocket | `ws://localhost:26657/websocket` | `wss://public.testnet.structs.network:26657/websocket` |
| Web Application (`/api`) | `http://localhost:8080` | `https://crew.oh.energy` (Orbital Hydro) |
| GRASS NATS WebSocket | `ws://localhost:1443` | `wss://crew.oh.energy:1443` (Orbital Hydro) |

`public.testnet.structs.network` runs only `structsd` (chain). The Web Application and GRASS NATS services are hosted by individual guilds.

For the full per-entity catalog read surface (paginated lists for every entity, time-series stats, live tunables, banned-word list, guild membership applications, etc.) see [`webapp/`](webapp/).

---

## Query Endpoints (Consensus Network)

All query endpoints use the Consensus Network REST API (`http://localhost:1317` locally or `https://public.testnet.structs.network` on the public testnet).

Paginated lists: `pagination.limit` defaults to 100 and is clamped to 1000; `pagination.count_total` is ignored (`total` is `0`); `pagination.offset` above 1000 is refused — walk with `pagination.key` / `next_key`. Stop only when `next_key` is `null`: on v0.23.0 a filtered list such as `/structs/address_by_player/{playerId}` can return an empty page that still carries a `next_key`.

A well-formed ID that does not exist returns HTTP 500 with `"code": 2` and `object not found`, not 404.

### Player Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/player/{id}` | Get player by ID | No |
| GET | `/structs/player` | List all players | Yes |

**`GET /structs/player/{id}`** (`player-by-id`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| id | string | Yes | `^1-[0-9]+$` | Player identifier in format `type-index` (e.g., `1-11`). Type 1 = Player. |

Response schema: [Player](../schemas/entities/player.md)

```json
// Example request: GET /structs/player/1-11
// Example response:
{
  "Player": {...},
  "gridAttributes": {
    "capacity": "...",
    "load": "...",
    "structsLoad": "...",
    "connectionCapacity": "...",
    "lastAction": "..."
  },
  "playerInventory": {...}
}
```

No field says whether a player is online. A player is online when `load + structsLoad <= capacity + connectionCapacity`, where the first three are the player's and `connectionCapacity` is their substation's (0 if they have none).

**`GET /structs/player`** (`player-list`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| pagination.key | string | No | Pagination key |
| pagination.limit | integer | No | Page size |

Response schema: [Player](../schemas/entities/player.md) (array)

### Planet Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/planet/{id}` | Get planet by ID | No |
| GET | `/structs/planet` | List all planets | Yes |
| GET | `/structs/planet_by_player/{playerId}` | Get planets owned by player | Yes |

**`GET /structs/planet/{id}`** (`planet-by-id`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| id | string | Yes | `^2-[0-9]+$` | Planet identifier in format `type-index` (e.g., `2-1`). Type 2 = Planet. |

Response schema: [Planet](../schemas/entities/planet.md)

**`GET /structs/planet_by_player/{playerId}`** (`planet-by-player`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| playerId | string | Yes | `^1-[0-9]+$` | Player identifier in format `type-index` (e.g., `1-11`). Type 1 = Player. |

Response schema: [Planet](../schemas/entities/planet.md) (array)

### Struct Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/struct/{id}` | Get struct by ID | No |
| GET | `/structs/struct` | List all structs | Yes |

**`GET /structs/struct/{id}`** (`struct-by-id`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| id | string | Yes | `^5-[0-9]+$` | Struct identifier in format `type-index` (e.g., `5-42`). Type 5 = Struct. |

Response schema: [Struct](../schemas/entities/struct.md)

### Fleet Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/fleet/{id}` | Get fleet by ID | No |
| GET | `/structs/fleet` | List all fleets | Yes |
| GET | `/structs/fleet_by_index/{index}` | Get fleet by index | No |

**`GET /structs/fleet/{id}`** (`fleet-by-id`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| id | string | Yes | `^9-[0-9]+$` | Fleet identifier in format `type-index` (e.g., `9-11`). Type 9 = Fleet. |

Response schema: [Fleet](../schemas/entities/fleet.md)

**`GET /structs/fleet_by_index/{index}`** (`fleet-by-index`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| index | integer | Yes | Fleet index |

Response schema: [Fleet](../schemas/entities/fleet.md)

### Guild Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/guild/{id}` | Get guild by ID | No |
| GET | `/structs/guild` | List all guilds | Yes |

**`GET /structs/guild/{id}`** (`guild-by-id`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| id | string | Yes | `^0-[0-9]+$` | Guild identifier in format `type-index` (e.g., `0-1`). Type 0 = Guild. |

Response schema: [Guild](../schemas/entities/guild.md)

### Reactor Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/reactor/{id}` | Get reactor by ID | No |
| GET | `/structs/reactor` | List all reactors | Yes |
| GET | `/structs/reactor/{reactorId}/stake-share` | Stake cap headroom, slash revisions ([detail](queries/reactor.md#reactor-stake-share)) | No |
| GET | `/structs/owner/{ownerId}/reactor-diversity` | Owner diversity bonus accounting ([detail](queries/reactor.md#owner-reactor-diversity)) | No |

**`GET /structs/reactor/{id}`** (`reactor-by-id`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| id | string | Yes | `^3-[0-9]+$` | Reactor identifier in format `type-index` (e.g., `3-1`). Type 3 = Reactor. |

Response schema: [Reactor](../schemas/entities/reactor.md)

### Substation Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/substation/{id}` | Get substation by ID | No |
| GET | `/structs/substation` | List all substations | Yes |

**`GET /structs/substation/{id}`** (`substation-by-id`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| id | string | Yes | `^4-[0-9]+$` | Substation identifier in format `type-index` (e.g., `4-3`). Type 4 = Substation. |

Response schema: [Substation](../schemas/entities/substation.md)

### Provider Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/provider/{id}` | Get provider by ID | No |
| GET | `/structs/provider` | List all providers | Yes |

**`GET /structs/provider/{id}`** (`provider-by-id`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Provider identifier |

Response schema: [Provider](../schemas/entities/provider.md)

### Agreement Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/agreement/{id}` | Get agreement by ID | No |
| GET | `/structs/agreement` | List all agreements | Yes |
| GET | `/structs/agreement_by_provider/{providerId}` | Get agreements by provider | Yes |

**`GET /structs/agreement/{id}`** (`agreement-by-id`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Agreement identifier |

Response schema: [Agreement](../schemas/entities/agreement.md)

**`GET /structs/agreement_by_provider/{providerId}`** (`agreement-by-provider`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| providerId | string | Yes | Provider identifier |

Response schema: [Agreement](../schemas/entities/agreement.md) (array)

### Allocation Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/allocation/{id}` | Get allocation by ID | No |
| GET | `/structs/allocation` | List all allocations | Yes |
| GET | `/structs/allocation_by_source/{sourceId}` | Get allocations by source | Yes |
| GET | `/structs/allocation_by_destination/{destinationId}` | Get allocations by destination | Yes |

**`GET /structs/allocation/{id}`** (`allocation-by-id`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | string | Yes | Allocation identifier |

Response schema: [Allocation](../schemas/entities/allocation.md)

**`GET /structs/allocation_by_source/{sourceId}`** (`allocation-by-source`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| sourceId | string | Yes | Source identifier |

Response schema: [Allocation](../schemas/entities/allocation.md) (array)

**`GET /structs/allocation_by_destination/{destinationId}`** (`allocation-by-destination`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| destinationId | string | Yes | Destination identifier |

Response schema: [Allocation](../schemas/entities/allocation.md) (array)

### Address Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/address/{address}` | Get address by blockchain address | No |
| GET | `/structs/address` | List all addresses | Yes |
| GET | `/structs/address_by_player/{playerId}` | Get addresses by player | Yes |

**`GET /structs/address/{address}`** (`address-by-address`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| address | string | Yes | blockchain-address | Blockchain address |

Response schema: [Address](../schemas/entities/address.md)

**`GET /structs/address_by_player/{playerId}`** (`address-by-player`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| playerId | string | Yes | `^1-[0-9]+$` | Player identifier in format `type-index` (e.g., `1-11`). Type 1 = Player. |

Response schema: [Address](../schemas/entities/address.md) (array)

### Permission Queries

| Method | Path | Description | Pagination |
|--------|------|-------------|------------|
| GET | `/structs/permission/{permissionId}` | Get permission by ID | No |
| GET | `/structs/permission` | List all permissions | Yes |
| GET | `/structs/permission/object/{objectId}` | Get permissions by object | Yes |
| GET | `/structs/permission/player/{playerId}` | Get permissions by player | Yes |
| GET | `/structs/guild_rank_permission/object/{object_id}` | Get guild rank permissions by object | Yes |
| GET | `/structs/guild_rank_permission/object/{object_id}/guild/{guild_id}` | Get guild rank permissions by object and guild | Yes |

**`GET /structs/permission/{permissionId}`** (`permission-by-id`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| permissionId | string | Yes | Permission identifier |

Response schema: [Permission](../schemas/entities/permission.md)

**`GET /structs/permission/object/{objectId}`** (`permission-by-object`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| objectId | string | Yes | Object identifier |

Response schema: [Permission](../schemas/entities/permission.md) (array)

**`GET /structs/permission/player/{playerId}`** (`permission-by-player`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| playerId | string | Yes | `^1-[0-9]+$` | Player identifier in format `type-index` (e.g., `1-11`). Type 1 = Player. |

Response schema: [Permission](../schemas/entities/permission.md) (array)

**`GET /structs/guild_rank_permission/object/{object_id}`** (`guild-rank-permission-by-object`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| object_id | string | Yes | Object identifier |
| pagination.key | string | No | Pagination key |
| pagination.limit | integer | No | Page size |

Response schema: guild rank permission records ([permissions](../knowledge/mechanics/permissions.md#guild-rank-permission-system))

**`GET /structs/guild_rank_permission/object/{object_id}/guild/{guild_id}`** (`guild-rank-permission-by-object-and-guild`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| object_id | string | Yes | Object identifier |
| guild_id | string | Yes | Guild identifier |

Response schema: guild rank permission records ([permissions](../knowledge/mechanics/permissions.md#guild-rank-permission-system); at most 25 records, one per permission bit)

### Block Height and Parameters

| Method | Path | Description |
|--------|------|-------------|
| GET | `/blockheight` | Get current block height |
| GET | `/structs/structs/params` | Get module parameters |

**`GET /blockheight`** (`block-height`)

Response schema: block height (`blockHeight`, a decimal string)

```json
// Example request: GET /blockheight
// Example response:
{
  "blockHeight": "12345"
}
```

**`GET /structs/structs/params`** (`params`)

Response schema: module [params](../knowledge/mechanics/transactions.md)

**`GET /structs/vault/{ownerId}`** (`vault`)

Response: `ownerId`, `address`, `provisioned` — the deterministic vault account of a player (`1-N`) or guild (`0-N`). Balances are read from `/cosmos/bank/v1beta1/balances/{address}`. See [System Query Endpoints](queries/system.md#vault).

Per-entity query files also cover LCD families not expanded above: [grid](queries/grid.md), [infusion](queries/infusion.md), [struct-type](queries/struct-type.md), [struct-attribute](queries/struct-attribute.md), [planet-attribute](queries/planet-attribute.md), [guild-membership-application](queries/guild-membership-application.md), plus collateral/validate on [guild](queries/guild.md), [provider](queries/provider.md), and [system](queries/system.md). The webapp catalog is [webapp/](webapp/), not the short list later on this page.

The production, build and raid work, Fleet Depot, sweep preview and provider recovery queries are new in v0.24.0. A network still on v0.23.0 answers them with HTTP 501 `Not Implemented`. See [versions](../reference/commands/index.md#versions).

---

## Transaction Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/cosmos/tx/v1beta1/txs` | Submit a signed transaction | None (the signature is inside the transaction) |

**`POST /cosmos/tx/v1beta1/txs`** (`submit-transaction`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| tx_bytes | string | Yes | Base64 of the signed, protobuf-encoded transaction (`TxRaw`). Unsigned JSON is refused |
| mode | string | Yes | `BROADCAST_MODE_SYNC` returns after admission checks. `BROADCAST_MODE_ASYNC` returns at once |

Messages to put in the transaction: [Messages and commands](transactions/messages.md) (live Msg list). Field notes for a subset: [Structs Action Definitions](../schemas/actions.md).
Response schema: [TransactionResponse](../schemas/responses.md)

```json
// Example request:
// POST /cosmos/tx/v1beta1/txs
{
  "tx_bytes": "CpUBCpIB...",
  "mode": "BROADCAST_MODE_SYNC"
}
```

```json
// Example response:
{
  "tx_response": {
    "code": 0,
    "txhash": "...",
    "height": "0"
  }
}
```

In sync mode, `code: 0` means the node admitted the transaction. It is not in a block yet, so `height` is `"0"`. Read `/cosmos/tx/v1beta1/txs/{txhash}` for the committed result. See [Submit a transaction](transactions/submit-transaction.md).

---

## Web Application API Endpoints

All webapp endpoints use the Web Application API (`http://localhost:8080` locally or `https://crew.oh.energy` for the public Orbital Hydro guild webapp). Authoritative reference: per-entity files in [`webapp/`](webapp/).

### Catalog Read Surface

In addition to the bespoke endpoints below, the webapp exposes a uniform catalog read surface — paginated `GET /api/{entity}[/{filter}]/page/{page}` for: `address-tag`, `agreement`, `allocation`, `banned-word`, `defusion`, `fleet/list`, `grid`, `guild/list`, `guild-membership-application`, `infusion/list`, `ledger/list`, `permission`, `permission-guild-rank`, `planet/list`, `planet-activity`, `planet-attribute`, `player/list`, `provider`, `reactor`, `struct/list`, `struct-attribute`, `struct-defender`, `substation`. Plus `GET /api/setting` (live tunables) and time-series stats. **Charting / admin reads** (leaderboards, inventory, guild banks, denom/resolve, aggregates, markets, census) live in [Webapp analytics and charting API](webapp/analytics.md). See [`webapp/`](webapp/) for per-entity detail and [Web Application API Protocol](../protocols/webapp-api-protocol.md) for the catalog conventions.

### Player Endpoints

> Player, planet, struct, ledger and infusion reads need a `PHPSESSID` session or a bearer token. Public without login: `/api/auth/*`, `/api/timestamp`, `/api/setting`, `/api/public/sector-blitz*` and the guild reads listed under [Guild Endpoints](#guild-endpoints). All responses use the `{ "success", "errors", "data" }` envelope — unwrap `data`.

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/player/{player_id}` | Get player information | Yes |
| GET | `/api/player/{player_id}/action/last/block/height` | Get last action block height | Yes |
| GET | `/api/player/raid/search` | Search player raids | Yes |
| GET | `/api/player/transfer/search` | Search player transfers | Yes |
| GET | `/api/player/{player_id}/ore/stats` | Get player ore statistics | Yes |
| GET | `/api/player/{player_id}/planet/completed` | Get completed planets for player | Yes |
| GET | `/api/player/{player_id}/raid/launched` | Count of raids this player initiated | Yes |
| GET | `/api/player/objective-state` | Logged-in player's Performance Review state: `{state, revision}` | Yes (own only) |
| PUT | `/api/player/objective-state` | Grow-only merge of body `{state}`; returns `{state, revision}`. 30 writes/min per player, then 429; 413 over 32 KB | Yes (own only) |
| GET | `/api/player/objective-facts` | First `mined`, `refined`, `seized`, `reactor_infused` (epoch ms or null) plus `struct_types` | Yes (own only) |

> The three objective routes take no player id: the player always comes from the session or bearer token. See [Webapp Player API Endpoints](webapp/player.md#performance-review-state).

> Username and PFP updates use on-chain `MsgPlayerUpdateName` / `MsgPlayerUpdatePfp`; the webapp queues them through the signing client manager. See [Names and moderation](../knowledge/mechanics/ugc-moderation.md).

**`GET /api/player/{player_id}`** (`webapp-player-by-id`)

| Parameter | Type | Required | Format | Description |
|-----------|------|----------|--------|-------------|
| player_id | string | Yes | `^1-[0-9]+$` | Player identifier in format `type-index` (e.g., `1-11`). Type 1 = Player. |

Response schema: [API Response Schemas](../schemas/responses.md)

```json
// Example request: GET http://localhost:8080/api/player/1-11
// Example response (envelope; data is one flat row of snake_case SQL columns, shortened here):
{
  "success": true,
  "errors": [],
  "data": {
    "id": "1-11",
    "primary_address": "structs1...",
    "username": "PlayerName",
    "guild_id": "0-1",
    "guild_name": "GuildName",
    "substation_id": "4-1",
    "planet_id": "2-1",
    "fleet_id": "9-11"
  }
}
```

**`GET /api/player/{player_id}/action/last/block/height`** (`webapp-player-action-last-block`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| player_id | string | Yes | Player identifier |

Response schema: [API Response Schemas](../schemas/responses.md)

```json
// Example response (envelope; data is a single row, the height is a numeric string):
{
  "success": true,
  "errors": [],
  "data": { "last_action_block_height": "12345" }
}
```

**`GET /api/player/{player_id}/ore/stats`** (`webapp-player-ore-stats`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| player_id | string | Yes | Player identifier |

Response schema: [API Response Schemas](../schemas/responses.md)

```json
// Example response (envelope):
{
  "success": true,
  "errors": [],
  "data": {
    "player_id": "1-11",
    "forfeited": "0",
    "mined": "12",
    "seized": "3"
  }
}
```

### Planet Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/planet/{planet_id}` | Get planet information |
| GET | `/api/planet/{planet_id}/shield/health` | Get planet shield health |
| GET | `/api/planet/{planet_id}/shield` | Get planet shield information |
| GET | `/api/planet/{planet_id}/raid/active` | Get active raid for planet |
| GET | `/api/planet/raid/active/fleet/{fleet_id}` | Get active raid for fleet |

**`GET /api/planet/{planet_id}`** (`webapp-planet-by-id`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| planet_id | string | Yes | Planet identifier |

Response schema: [Planet](../schemas/entities/planet.md)

```json
// Example response (envelope):
{
  "success": true,
  "errors": [],
  "data": {
    "id": "2-1",
    "sector": 999,
    "owner": "1-11",
    "space_slots": 4,
    "air_slots": 4,
    "land_slots": 4,
    "water_slots": 4,
    "undiscovered_ore": "5"
  }
}
```

**`GET /api/planet/{planet_id}/shield/health`** (`webapp-planet-shield-health`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| planet_id | string | Yes | Planet identifier |

Response schema: [API Response Schemas](../schemas/responses.md)

```json
// Example response (envelope):
{
  "success": true,
  "errors": [],
  "data": {
    "health": 100
  }
}
```

### Guild Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/guild/this` | Host/infrastructure guild for this deployment (`guild_meta.this_infrastructure = TRUE`) — not the logged-in player's guild | No (public) |
| GET | `/api/guild/name` | List every guild as `{id, name}` | No (public) |
| GET | `/api/guild/{guild_id}/name` | Get guild name by ID | No (public) |
| GET | `/api/guild/{guild_id}/members/count` | Get guild member count | No (public) |
| GET | `/api/guild/count` | Get total guild count | No (public) |
| GET | `/api/guild/directory` | Get guild directory | No (public) |
| GET | `/api/guild/{guild_id}` | Get guild by ID | No (public) |
| GET | `/api/guild/{guild_id}/power/stats` | Get guild power statistics | No (public) |
| GET | `/api/guild/{guild_id}/roster` | Get guild roster | No (public) |
| GET | `/api/guild/{guild_id}/planet/complete/count` | Get completed planet count for guild | No (public) |

**`GET /api/guild/{guild_id}`** (`webapp-guild-by-id`)

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| guild_id | string | Yes | Guild identifier |

Response schema: [Guild](../schemas/entities/guild.md)

```json
// Example response (envelope; guild IDs are type 0):
{
  "success": true,
  "errors": [],
  "data": {
    "id": "0-1",
    "name": "GuildName",
    "tag": "TAG",
    "owner": "1-1",
    "primary_reactor_id": "3-1",
    "entry_substation_id": "4-1"
  }
}
```

**`GET /api/guild/count`** (`webapp-guild-count`)

Response schema: [API Response Schemas](../schemas/responses.md)

```json
// Example response (envelope):
{
  "success": true,
  "errors": [],
  "data": { "count": 42 }
}
```

### Auth Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/auth/signup` | Register a new player (Cosmos signature) | None (public) |
| POST | `/api/auth/login` | Authenticate via Cosmos signature → `PHPSESSID` cookie | None (public) |
| POST | `/api/auth/logout` | Clear the current session | None (public prefix) |

Login body: `{address, signature, pubkey, guild_id, unix_timestamp}`; signed message `LOGIN_GUILD{guildId}ADDRESS{address}DATETIME{unix_timestamp}`. See [Webapp Authentication API Endpoints](webapp/auth.md).

### Struct Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/struct/player/{player_id}` | Get a player's structs |
| GET | `/api/struct/list/location/{location_id}/page/{page}` | Get structs at a location (planet or fleet) |
| GET | `/api/struct/list/owner/{owner}/page/{page}` | Get structs by owner |
| GET | `/api/struct/type` | Get struct types |
| GET | `/api/struct/{struct_id}` | Get struct by ID |

### Ledger Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/ledger/player/{player_id}/page/{page}` | Get ledger page for player |
| GET | `/api/ledger/player/{player_id}/count` | Get ledger count for player |
| GET | `/api/ledger/{tx_id}` | Get ledger entry by transaction ID |

### Infusion Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/infusion/player/{player_id}` | Get infusions for player |

### Timestamp Endpoint

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/timestamp` | Get current Unix timestamp |

Response schema: [API Response Schemas](../schemas/responses.md)

```json
// Example response (envelope; data key is unix_timestamp). Public route.
{
  "success": true,
  "errors": [],
  "data": { "unix_timestamp": 1704067200 }
}
```

---

## RPC Endpoints

RPC endpoints use `http://localhost:26657` locally and `https://public.testnet.structs.network:26657` on the public testnet.

| Method | Path | Description | Parameters |
|--------|------|-------------|------------|
| GET | `/status` | Get node status | None |
| GET | `/block` | Get block by height | `height` (integer, optional) |
| GET | `/block_results` | Get block results | `height` (integer, optional) |
| GET | `/commit` | Get commit for block | `height` (integer, optional) |
| GET | `/validators` | Get validators | `height` (integer, optional) |

Response schema: [API Response Schemas](../schemas/responses.md)

---

## Streaming Endpoints (GRASS via NATS)

### NATS Protocol (`grass-nats-protocol`)

- **Method**: NATS
- **URL**: `nats://localhost:4222`
- **Authentication**: Optional

GRASS uses NATS messaging system:
1. PostgreSQL NOTIFY events trigger GRASS
2. GRASS publishes to NATS subjects
3. Clients connect to NATS and subscribe to subjects

**Documentation**: [Streaming Protocol](../protocols/streaming.md), [GRASS Event Schemas](streaming/event-schemas.md), [GRASS Event Types](streaming/event-types.md), [Subscription Patterns](streaming/README.md)

#### Subject Patterns

| Pattern | Description | Example | Schema |
|---------|-------------|---------|--------|
| `structs.player.{guild_id}.{player_id}` | Player updates. Use `structs.player.>` for all players | `structs.player.0-1.1-11` | [GRASS Event Schemas](streaming/event-schemas.md) |
| `structs.planet.{planet_id}.{owner_player_id}` | Planet activity: raid_status, fleet arrivals and departures, struct status and health, shield changes. Subscribe with `structs.planet.2-1.*` (or `.>`); a bare `structs.planet.2-1` matches nothing | `structs.planet.2-1.1-11` | [GRASS Event Schemas](streaming/event-schemas.md) |
| `structs.guild.*` | Guild-specific updates | `structs.guild.0-1` | [GRASS Event Schemas](streaming/event-schemas.md) |
| `consensus` | New block (block height and time) | `consensus` | [GRASS Event Schemas](streaming/event-schemas.md) |

There are no `structs.struct.*`, `structs.fleet.*` or `structs.global` subjects: struct and fleet events arrive on the planet subject. Subject prefixes in use after `structs.`: address, agreement, grid, guild, influence, inventory, planet, player, provider (structs-pg `deploy/`, sync-state `internal/db/notify.go`).

```json
// Subscribe with a NATS client to:
//   structs.player.0-1.1-11
//   structs.planet.2-1.*

// Message example (the row's columns sit at the top level; there is no "data" wrapper):
{
  "subject": "structs.player.0-1.1-11",
  "category": "player_consensus",
  "id": "1-11",
  "guild_id": "0-1",
  "primary_address": "structs1...",
  "updated_at": "2026-12-22T00:00:00Z"
}
```

### NATS WebSocket (`grass-nats-websocket`)

- **Method**: WebSocket
- **URL**: `ws://localhost:1443` locally, `wss://crew.oh.energy:1443` for Orbital Hydro. The public port speaks TLS only, so `ws://` fails there
- **Authentication**: Optional

NATS WebSocket wrapper for browser compatibility. Requires NATS server WebSocket support.

Supports the same subject patterns and payloads as the NATS protocol endpoint. The socket carries the NATS protocol, not JSON subscribe frames, so use a NATS WebSocket client. See the [connection example](streaming/README.md#a-listener-in-ten-lines).

---

## Related Documentation

- [Structs Entity Definitions](../schemas/entities.md) - Entity definitions
- [Structs Action Definitions](../schemas/actions.md) - Action definitions
- [API Response Schemas](../schemas/responses.md) - Response definitions
- [API quick reference](../reference/api-quick-reference.md) - API quick reference
- [GRASS Event Types](streaming/event-types.md) - Event type definitions
- [Subscription Patterns](streaming/README.md) - Subscription patterns
- [Error codes](error-codes.md) - Error code catalog
- [API rate limits by endpoint](rate-limits.md) - Rate limit configuration
