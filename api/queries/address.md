---
title: "Read an address (chain API)"
description: "Query addresses on the consensus network: registration state, which player an address belongs to, and its permissions."
---

# Read an address

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address. Every field: [Address](../../schemas/records.md#address).

| `GET` | Gives |
|---|---|
| `/structs/address/{address}` | Address by blockchain address |
| `/structs/address` | Every address, in pages |
| `/structs/address_by_player/{playerId}` | Addresses by player, in pages |
| `/structs/sweep-preview/{address}` | Preview a bounded coin sweep |

## Get Address by Blockchain Address

`GET /structs/address/{address}`

The response is a **flat** object with `playerId` at the top level (camelCase) — not nested under an `Address` wrapper. `permissions` is a `uint64` and is serialized as a **string** in proto JSON:

```json
{
  "address": "structs1...",
  "playerId": "1-11",
  "permissions": "1",
  "proofNonce": "1"
}
```

A common polling bug is looking for the player id under a nested `Address` key; it is top-level `playerId`.

## Get Addresses by Player

`GET /structs/address_by_player/{playerId}`

The `address` array contains verified signing addresses for this player. The default page size is 100 and the maximum is 1,000. Use the same `--height` throughout a walk and pass the continuation key to `--page-key` until empty. On v0.23.0 a page can be empty and still carry a continuation key, so keep going until the key is empty. Offsets count only this player's addresses. For registration, read `proofNonce` from the single-address query even if `playerId` is empty. Revocation preserves this per-address nonce.

## Preview a sweep

New in [v0.24.0](../../reference/commands/index.md#versions); a v0.23.0 network answers HTTP 501.

`GET /structs/sweep-preview/{address}`

```sh
structsd query structs sweep-preview "$ADDRESS" --priority-denoms "$DENOM1,$DENOM2"
```

Read `coins`, `incomplete`, `ownerId` and `providerId`. The selected coins reflect current spendable balances. Staking settlement, provider checkpoints and other transactions can change them before execution. An incomplete result can mean locked coins, an exhausted denomination allowance or unscanned balances.

Registration, primary rotation and revocation sweep spendable Alpha and up to 100 other denominations per source. For revocation select up to 100 distinct priorities with `--priority-denoms`. Alpha has its own slot. Missing and locked choices use no slot. Check `EventSweepIncomplete` and requery the source after committing. Residual balances at a revoked address remain under that key.
