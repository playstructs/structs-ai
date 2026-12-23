---
title: "Read a guild or Fleet Depot (chain API)"
description: "Query guilds on the consensus network: membership, ranks, the guild's reactor and substation, and its token."
---

# Read a guild or Fleet Depot

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address. Every field: [Guild](../../schemas/records.md#guild).

| `GET` | Gives |
|---|---|
| `/structs/guild/{id}` | One guild |
| `/structs/guild` | Every guild, in pages |
| `/structs/fleet-depot` | Depot views and response height, in pages |
| `/structs/fleet-depot/{depotId}` | One depot and its fill limits |
| `/structs/fleet-depot/by-substation/{substationId}` | Connected depots, in pages |
| `/structs/fleet-depot/{depotId}/quote` | Quote purchase, sale or import |
| `/structs/fleet-depot/sell-work/{structId}` | Commercial work for a specific hull |
| `/structs/guild_bank_collateral_address/{guildId}` | Guild bank collateral address |
| `/structs/guild_bank_collateral_address` | Collateral addresses, in pages |

## Get Guild by ID

`GET /structs/guild/{id}`

```bash
curl https://public.testnet.structs.network/structs/guild/0-1
```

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

## Guild Bank Collateral Address

`GET /structs/guild_bank_collateral_address/{guildId}` · `GET /structs/guild_bank_collateral_address`

Module account that holds the guild bank's Alpha collateral. **CLI**: `guild-bank-collateral-address` · `guild-bank-collateral-address-all`. Reverse lookup by address is **not** an active LCD RPC.

## Fleet Depot

The five Fleet Depot queries are new in [v0.24.0](../../reference/commands/index.md#versions). A v0.23.0 network answers them with HTTP 501.

For guild `0-N` query `12-N`. Confirm the parent `view.guildId`, token `denom` and restricted `vaultAddress`. `view.depot.listings` holds bid, ask, maximum and stock by type. `view.fills` contains current `bidQuantity` and `askQuantity`. Read `supply`, `draw`, `shortage`, `closing` and `height` alongside them. `balance` is spendable in the depot's own token, capped at uint64. List responses return `depots`, `pagination` and `height`.

| Request | Example query string |
| --- | --- |
| Deliver one Tank to a player's fleet | `?typeId=9&playerId=1-2&operatingAmbit=land&slot=0` |
| Sell an individual Tank | `?typeId=9&playerId=1-2&structId=5-123` |
| Import two Tanks into another depot | `?typeId=9&recipientDepotId=12-9&quantity=2` |

Use the source depot for imports and specify the traded type on every quote. A successful response can carry `blockedReason`. Check that field before accepting `unitPrice`, `total` or `requiredPower`. The sell-work endpoint accepts `referenceHeight` and returns a hex `challenge`, `header`, `limit`, `work`, `expiresAt` and current eligibility. Only the challenge and header here use hex. See [Fleet Depot trading and custody](../../knowledge/mechanics/fleet-depot.md) for the signing and settlement steps.
