---
description: "Query addresses on the consensus network: registration state, which player an address belongs to, and its permissions."
---

# Address Query Endpoints

- **Entity**: Address
- **Base URL**: local devnet `http://localhost:1317`; public testnet `https://public.testnet.structs.network` (HTTPS, no port — there is no `:1317` on the public host)
- **Base Path**: `/structs`
{: .cx-spec}

---

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/address/{address}` | Get address by blockchain address | No | No |
| GET | `/structs/address` | List all addresses | No | Yes |
| GET | `/structs/address_by_player/{playerId}` | Get addresses by player | No | Yes |
| GET | `/structs/sweep-preview/{address}` | Preview a bounded coin sweep | No | No |

---

## Endpoint Details

### Get Address by Blockchain Address

`GET /structs/address/{address}`

Returns address information for a specific blockchain address.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `address` | string | Yes | blockchain-address | Blockchain address |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [Address](../../schemas/entities/address.md)

The response is a **flat** object with `playerId` at the top level (camelCase) — not nested under an `Address` wrapper. `permissions` is a `uint64` and is serialized as a **string** in proto JSON:

```json
{
  "address": "structs1...",
  "playerId": "1-11",
  "permissions": "1",
  "proofNonce": "1"
}
```

(Verified in `proto/structs/structs/query.proto` `QueryAddressResponse`.) A common polling bug is looking for the player id under a nested `Address` key; it is top-level `playerId`.

---

### List All Addresses

`GET /structs/address`

Returns a paginated list of all addresses.

#### Response

- **Content-Type**: `application/json`
- **Schema**: [Address](../../schemas/entities/address.md) (array)

---

### Get Addresses by Player

`GET /structs/address_by_player/{playerId}`

The `address` array contains verified signing addresses for this player. The default page size is 100 and the maximum is 1,000. Use the same `--height` throughout a walk and pass the continuation key to `--page-key` until empty. On v0.23.0 a page can be empty and still carry a continuation key, so keep going until the key is empty. Offsets count only this player's addresses. For registration, read `proofNonce` from the single-address query even if `playerId` is empty. Revocation preserves this per-address nonce.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `playerId` | string | Yes | entity-id (`^1-[0-9]+$`) | Player identifier in format 'type-index' (e.g., '1-11' for player type 1, index 11). Type 1 = Player. |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [Address](../../schemas/entities/address.md) (array)

### Preview a sweep

New in [v0.24.0](../../reference/commands/index.md#versions); a v0.23.0 network answers HTTP 501.

`GET /structs/sweep-preview/{address}`

```sh
structsd query structs sweep-preview "$ADDRESS" --priority-denoms "$DENOM1,$DENOM2"
```

Read `coins`, `incomplete`, `ownerId` and `providerId`. The selected coins reflect current spendable balances. Staking settlement, provider checkpoints and other transactions can change them before execution. An incomplete result can mean locked coins, an exhausted denomination allowance or unscanned balances.

Registration, primary rotation and revocation sweep spendable Alpha and up to 100 other denominations per source. For revocation select up to 100 distinct priorities with `--priority-denoms`. Alpha has its own slot. Missing and locked choices use no slot. Check `EventSweepIncomplete` and requery the source after committing. Residual balances at a revoked address remain under that key.
