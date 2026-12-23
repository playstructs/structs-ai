---
description: "Query players on the consensus network: inventory, capacity and load, charge, guild membership, and current status."
---

# Player Query Endpoints

- **Entity**: Player
- **Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
- **Base Path**: `/structs`
{: .cx-spec}

---

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/player/{id}` | Get player by ID | No | No |
| GET | `/structs/player` | List all players | No | Yes |
| GET | `/structs/vault/{ownerId}` | Owner ID, deterministic address and provisioning status | No | No |

---

## Endpoint Details

### Get Player by ID

`GET /structs/player/{id}`

Returns a single player by their entity ID.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `id` | string | Yes | entity-id (`^1-[0-9]+$`) | Player identifier in format 'type-index' (e.g., '1-11' for player type 1, index 11). Type 1 = Player. |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [player](../../schemas/entities/player.md)

#### Example

**Request**: `GET /structs/player/1-11`

**Response**:

```json
{
  "Player": {
    "id": "1-11",
    "index": "11",
    "guildId": "0-1",
    "substationId": "",
    "creator": "structs1...",
    "primaryAddress": "structs1...",
    "planetId": "2-1",
    "fleetId": "9-11",
    "guildRank": "101"
  },
  "gridAttributes": {
    "capacity": "50000000",
    "load": "0",
    "structsLoad": "50000000",
    "connectionCapacity": "0",
    "lastAction": "12345",
    "ore": "0"
  },
  "playerInventory": {
    "rocks": { "denom": "ualpha", "amount": "2500000" }
  }
}
```

`playerInventory.rocks` reports spendable native `ualpha` in the player vault. Stored ore belongs to `gridAttributes.ore`. For charge, subtract `gridAttributes.lastAction` from the queried height. A player is online when `load + structsLoad <= capacity + connectionCapacity`, where the first three are the player's and `connectionCapacity` is their substation's (0 if they have none). Reads already leave out the draw of production that has expired.

**No query lists a player's structs.** Read their planet and fleet, and take the IDs in each one's `space`, `air`, `land` and `water`, plus the fleet's `commandStruct`. [A program that does it](../../examples/working-api-examples.md).

### Read a vault

`GET /structs/vault/{ownerId}` returns `ownerId`, `address` and `provisioned`. Reading an existing player or guild derives the address without creating the account. A prefunded address can hold coins with `provisioned=false`. Query bank balances at that Bech32 address for guild tokens and traced vouchers. Use `--from-owner-id` on a first `player-send` from an unindexed vault, with the matching source address and a nonempty Bech32 recipient.

A provisioned depot (`12-N`) has restricted custody. Never treat the vault as a player signing key. See [Fleet Depots](guild.md#fleet-depot) and [transfers](../../knowledge/economy/trading.md).

---

### List All Players

`GET /structs/player`

Returns a paginated list of all players.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `pagination.key` | string | No | - | Pagination key |
| `pagination.limit` | integer | No | - | Page size |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [player](../../schemas/entities/player.md) (array)
