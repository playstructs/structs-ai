---
description: The complete catalog of API response formats, from general envelopes through authentication, player and planet responses.
---

# API Response Schemas

- **Schema**: JSON Schema Draft-07
- **Description**: Complete catalog of all API response formats for AI agents. See [Structs Data Format Specifications](formats.md) for format specifications.
{: .cx-spec}

---

## General Responses

### ApiResponseContentDto (webapp envelope)

Application `structs-webapp` JSON responses use this envelope; infrastructure failures may be non-JSON. PHP `App\Dto\ApiResponseContentDto` defines the fields. Clients must check `success`, then read `errors` or unwrap `data`.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| success | boolean | Yes | `true` on success, `false` on failure |
| errors | array or object | Yes | Empty `[]` on success; usually a keyed map on failure, e.g. `{"signature_validation_failed":"Invalid signature"}`. Preserve both forms. |
| data | object \| array \| null | Yes | Payload. Single-row reads → object; list/catalog reads → flat array; `null` on error or empty single lookup. |

Examples:

```json
{ "success": true, "errors": [], "data": { "id": "1-11" } }
```

```json
{ "success": true, "errors": [], "data": [ { "id": "3-1" }, { "id": "3-2" } ] }
```

```json
{ "success": false, "errors": { "player_address_does_not_exists": "Player address does not exist" }, "data": null }
```

> The consensus network (chain REST) API does NOT use this envelope — it returns Cosmos-SDK shapes with top-level `code`/`message` on error. See [Error Handling Protocol](../protocols/error-handling.md).

### Catalog pagination

Catalog list reads put rows **directly in `data` as a flat JSON array** — there is no `rows`/`page`/`page_size` wrapper. Default catalog page size is 100, with endpoint-specific `limit` support. Page numbers start at 1. Bespoke work/ledger reads can retain a fixed limit. Optional `total` and `meta` stay on the envelope; multi-page reads are not one fixed database snapshot. See [catalog conventions](../protocols/webapp-api-protocol.md#pattern-7-catalog-read).

### Consensus PaginationResponse

Key-based pagination used only by the consensus network API (`/structs/...`).

| Field | Type | Description |
|-------|------|-------------|
| pagination.next_key | string or null | Base64 key for the next page, null on the last page |
| pagination.total | string | Always `"0"`. The chain does not count |

---

## Authentication Responses

### AuthResponse

`POST /api/auth/login` returns HTTP 200, a session cookie and
`{"success":true,"errors":[],"data":null}`. `POST /api/auth/token` accepts the same
hex wallet proof and returns `data` with `access_token`, `token_type: "Bearer"`,
`expires_in: 86400` and `player_id`. The token is opaque, not a JWT. Failure is HTTP
401 with keyed errors. See [authentication](../api/webapp/auth.md) and the
[login example](../examples/auth/webapp-login.md).

### PlayerData

Short player shape. Current webapp reads return flat SQL rows instead; use the response tables below.

| Field | Type | Format | Description |
|-------|------|--------|-------------|
| id | string | entity-id | Player identifier in format `type-index` (e.g., `1-11`). Pattern: `^1-[0-9]+$`. Type 1 = Player. |
| username | string | | Player username |
| address | string | blockchain-address | Player blockchain address |

---

## Player Responses

> Webapp note: all webapp response bodies below are carried inside the `data` field of the `ApiResponseContentDto` envelope (`{ "success": true, "errors": [], "data": ... }`). Bespoke endpoints return SQL column names (snake_case) from their backing query unless otherwise noted. Always unwrap `data` after checking `success`.

### WebappPlayerResponse

Web application player response (`data` payload of `GET /api/player/{player_id}`). `data` is a **single flat object** whose keys are the SQL columns from `PlayerManager::getPlayer` (snake_case) — not nested `{player, guild, stats}`.

| Field | Type | Description |
|-------|------|-------------|
| id | string | Player identifier (e.g. `1-11`) |
| primary_address | string | Player's primary signing address |
| vault_address | string or null | Canonical economic address, independently verified |
| spendable_alpha_p | string or null | Exact spendable vault ualpha; unknown is not zero |
| available_alpha_p | string or null | Vault spendability plus verified retained funding window |
| retained_alpha_p | string or null | Verified retained total; null when unavailable |
| retained_sources | array | Verified `{address, spendable_alpha_p}` candidates |
| retained_funds_meta | object | ready, height, source_limit (16), exact candidate_count, complete, reason |
| alpha | string or null | Floored available Alpha display |
| funds_meta | object | Funds height/readiness/source/provisioning/reason |
| guild_id | string | Guild identifier (e.g. `0-1`) |
| guild_name | string | Guild name |
| substation_id | string | Connected substation |
| planet_id | string | Current planet |
| fleet_id | string | Fleet identifier |
| fleet | object | `row_to_json` of the fleet row |
| username | string | Player UGC username |
| pfp | string | Player UGC profile picture |
| pfp_client_render_attributes | string | Client-side PFP render hints |

The column set may grow; treat unknown response keys as forward-compatible.
Keep envelope readiness metadata with the object. See the [player contract](../api/webapp/player.md)
for funds semantics, exact grid fields and separate history/statistic responses.

### PlayerIdResponse

Player ID response.

| Field | Type | Format | Description |
|-------|------|--------|-------------|
| player_id | string | entity-id | Player identifier in format `type-index` (e.g., `1-11`). Pattern: `^1-[0-9]+$`. Type 1 = Player. |
| address | string | blockchain-address | Player blockchain address |
| guild_id | string | entity-id | Guild identifier in format `type-index` (e.g., `0-1`). Pattern: `^0-[0-9]+$`. Type 0 = Guild. |

### ActivationCodeResponse

Activation creation returns `code` and `activation_id`; the UUID must accompany
subsequent consent, status and cleanup. Public lookup returns scoped activation/player
and guild display context, not a universal `valid` flag or a credential. Do not infer
approval from code existence. Exact request/response shapes and owner checks are in
the [device API](../api/webapp/player-address.md).

---

## Planet Responses

### ShieldHealthResponse

Planetary shield health response.

| Field | Type | Format | Description |
|-------|------|--------|-------------|
| planet_id | string | entity-id | Planet identifier in format `type-index` (e.g., `2-1`). Pattern: `^2-[0-9]+$`. Type 2 = Planet. |
| health | integer | | Percent of the shield left, 0 to 100 |

### ShieldResponse

Planetary shield information response.

| Field | Type | Format | Description |
|-------|------|--------|-------------|
| planet_id | string | entity-id | Planet identifier in format `type-index` (e.g., `2-1`). Pattern: `^2-[0-9]+$`. Type 2 = Planet. |
| planetary_shield | integer or null | | Shield value |
| block_start_raid | integer or null | | Height the raid clock started, `0` or null when no raid is running |

---

## Guild Responses

### GuildNameResponse

`GET /api/guild/{guild_id}/name`. The ID is not repeated in the reply.

| Field | Type | Format | Description |
|-------|------|--------|-------------|
| name | string | | Guild name |

### GuildNameListResponse

`GET /api/guild/name`. `data` is an array of objects, one for each guild that has members:

| Field | Type | Format | Description |
|-------|------|--------|-------------|
| id | string | entity-id | Guild identifier in format `type-index` (e.g., `0-1`). Pattern: `^0-[0-9]+$`. Type 0 = Guild. |
| name | string | | Guild name |

### GuildRosterResponse

`GET /api/guild/{guild_id}/roster`. `data` is a flat array with one row per member. There is no `members` wrapper and no count; use `/api/guild/{guild_id}/members/count`.

| Field | Type | Format | Description |
|-------|------|--------|-------------|
| id | string | entity-id | Player ID (e.g., `1-11`) |
| guild_id | string | entity-id | Guild ID (e.g., `0-1`) |
| username | string or null | | Player name |
| pfp | string or null | | Profile picture reference |
| pfp_client_render_attributes | string or null | | Avatar recipe, a JSON string |
| guild_name | string or null | | Guild name |
| tag | string or null | | Guild tag |
| alpha | string | grams | Liquid, infused and defusing Alpha, for display |
| alpha_p | string | ualpha | The same total in ualpha |

### PowerStatsResponse

Power statistics response.

| Field | Type | Format | Description |
|-------|------|--------|-------------|
| guild_id | string | entity-id | Guild identifier in format `type-index` (e.g., `0-1`). Pattern: `^0-[0-9]+$`. Type 0 = Guild. |
| total_fuel, total_fuel_p | string | g, ualpha | Alpha the members infused in the guild's primary reactor |
| total_load, total_load_p | string | W, mW | Sum of member load |
| total_capacity, total_capacity_p | string | W, mW | Sum of member capacity |
| avg_connection_capacity, avg_connection_capacity_p | string | W, mW | Average substation share |

---

## Ore and Stats Responses

### OreStatsResponse

`GET /api/player/{player_id}/ore/stats` returns one object with `player_id`,
`forfeited`, `mined` and `seized`, or null. These are historical ore-action totals
from the indexed ledger; there is no `ore_by_type` or iron/copper/silver split.
They are separate from current spendable funds.

### BlockHeightResponse

Player last-action block height response. `data` is a single row; the value is an exact SQL numeric string, or `data` is null when no row exists.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| last_action_block_height | string | Yes | Block height of the player's last action (exact SQL numeric string) |

### CountResponse

Count response.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| count | integer | Yes | Count value |

### TimestampResponse

Unix timestamp response. The webapp returns this inside `data` as `{ "unix_timestamp": <int> }` (no `iso` field). The fields below describe the `data` payload.

| Field | Type | Required | Format | Description |
|-------|------|----------|--------|-------------|
| unix_timestamp | integer | Yes | | Current server time in unix seconds |

---

## Transaction Responses

### TransactionResponse

Transaction submission response (Cosmos SDK format).

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| tx_response | object | Yes | Transaction response envelope |

The `tx_response` object:

| Field | Type | Description |
|-------|------|-------------|
| code | integer | Result code. In the reply to a broadcast, 0 means admitted to the mempool, not executed |
| txhash | string | Transaction hash |
| height | string | Block height. `"0"` in the reply to a broadcast |
| raw_log | string | Raw log output |

### RPCStatusResponse

RPC node status response.

| Field | Type | Description |
|-------|------|-------------|
| result.node_info | object | Node information |
| result.sync_info | object | Sync information |


## Snapshot metadata

Converted player/infusion/ledger/work/generator/catalog responses retain `meta` with
chain/protocol/epoch, exact heights, required model evidence and separate data versus
transaction readiness. `funds_meta`, `positions_meta` and `meta.transfer_source` add
read-specific evidence. Generic height-only catalog stamps do not imply this contract.
The authoritative field descriptions are in the
[webapp protocol](../protocols/webapp-api-protocol.md#snapshot-metadata).

*Envelope, auth, activation, player funds, ore and metadata sections reviewed against
webapp `43bc1086` and structs-pg `400e1c1`. Other response summaries retain their
independent earlier scope; consult their specific endpoint before using a payload.*
