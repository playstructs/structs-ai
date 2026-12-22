---
description: "Query guilds on the consensus network: membership, ranks, the guild's reactor and substation, and its token."
---

# Guild Query Endpoints

- **Entity**: Guild
- **Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
- **Base Path**: `/structs`
{: .cx-spec}

---

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/guild/{id}` | Get guild by ID | No | No |
| GET | `/structs/guild` | List all guilds | No | Yes |
| GET | `/structs/fleet-depot` | Depot views and response height | No | Yes |
| GET | `/structs/fleet-depot/{depotId}` | One depot and its fill limits | No | No |
| GET | `/structs/fleet-depot/by-substation/{substationId}` | Connected depots | No | Yes |
| GET | `/structs/fleet-depot/{depotId}/quote` | Quote purchase, sale or import | No | No |
| GET | `/structs/fleet-depot/sell-work/{structId}` | Commercial work for a specific hull | No | No |
| GET | `/structs/guild_bank_collateral_address/{guildId}` | Guild bank collateral address | No | No |
| GET | `/structs/guild_bank_collateral_address` | List collateral addresses | No | Yes |

---

## Endpoint Details

### Get Guild by ID

`GET /structs/guild/{id}`

Returns a single guild by its entity ID.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `id` | string | Yes | entity-id (`^0-[0-9]+$`) | Guild identifier in format 'type-index' (e.g., '0-1' for guild type 0, index 1). Type 0 = Guild. |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [guild](../../schemas/entities/guild.md)

#### Example

**Request**: `GET /structs/guild/0-1`

**Response**:

```json
{
  "Guild": {
    "id": "0-1",
    "creator": "structs1...",
    "owner": "1-1",
    "primaryReactorId": "3-1",
    "entrySubstationId": "4-1",
    "joinInfusionMinimum": "0",
    "entryRank": "101"
  }
}
```

The `entryRank` field (uint64) is the default guild rank assigned to new members on join. Default is 101 on guild creation. Lower values = more privileged.

---

### List All Guilds

`GET /structs/guild`

Returns a paginated list of all guilds.

#### Response

- **Content-Type**: `application/json`
- **Schema**: [guild](../../schemas/entities/guild.md) (array)

---

### Guild Bank Collateral Address

`GET /structs/guild_bank_collateral_address/{guildId}` · `GET /structs/guild_bank_collateral_address`

Module account that holds the guild bank's Alpha collateral. **CLI**: `guild-bank-collateral-address` · `guild-bank-collateral-address-all`. Reverse lookup by address is **not** an active LCD RPC.

### Fleet Depot

The five Fleet Depot queries are new in [v0.24.0](../../reference/commands/index.md#versions). A v0.23.0 network answers them with HTTP 501.

For guild `0-N` query `12-N`. Confirm the parent `view.guildId`, token `denom` and restricted `vaultAddress`. `view.depot.listings` holds bid, ask, maximum and stock by type. `view.fills` contains current `bidQuantity` and `askQuantity`. Read `supply`, `draw`, `shortage`, `closing` and `height` alongside them. `balance` is spendable in the depot's own token, capped at uint64. List responses return `depots`, `pagination` and `height`.

| Request | Example query string |
| --- | --- |
| Deliver one Tank to a player's fleet | `?typeId=9&playerId=1-2&operatingAmbit=land&slot=0` |
| Sell an individual Tank | `?typeId=9&playerId=1-2&structId=5-123` |
| Import two Tanks into another depot | `?typeId=9&recipientDepotId=12-9&quantity=2` |

Use the source depot for imports and specify the traded type on every quote. A successful response can carry `blockedReason`. Check that field before accepting `unitPrice`, `total` or `requiredPower`. The sell-work endpoint accepts `referenceHeight` and returns a hex `challenge`, `header`, `limit`, `work`, `expiresAt` and current eligibility. Only the challenge and header here use hex. See [Fleet Depot trading and custody](../../knowledge/mechanics/fleet-depot.md) for the signing and settlement steps.
