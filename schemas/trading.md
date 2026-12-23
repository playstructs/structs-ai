---
description: "Trading operations as schema: the operations available, strategies, the trading flow, and the errors each step can raise."
redirect_from:
  - /schemas/markets
  - /schemas/markets.html
---

# Structs Trading Operation Schemas

Use the message for the operation you intend. Structs supports domestic transfers, guild bank conversions, agreements for power and Fleet Depot trades. Each operation settles directly according to its own rules. There is no general order book for Alpha, ore or power.

## Trading Operations

These are message fields from `proto/structs/structs/tx.proto`. The type URL starts with `/structs.structs.`. Every message below includes `creator`, the signer's Bech32 address. Use decimal strings for uint64 fields in protobuf JSON, integer base units for amounts and a coin object such as `{"denom":"ualpha","amount":"1000000"}` where the message expects a coin. A coin list is an array of those objects.

### Transfers and conversions

| Message | Fields beyond `creator` | Settlement |
| --- | --- | --- |
| `MsgPlayerSend` | `from_address`, `to_address`, `amount` (coin list), optional `fromOwnerId` | Transfer between bank addresses. For a prefunded vault's first withdrawal, the derived owner address must match the source. |
| `MsgVaultSend` | `ownerId`, `recipientOwnerId`, `amount` (coin list) | Move funds between player and guild vaults. A depot treasury transfer can only link the depot and its parent guild. |
| `MsgGuildBankConvert` | `guildId`, `amountAlpha`, `minAmountToken` | Exchange player vault Alpha for the named guild's token. |
| `MsgGuildBankRedeem` | `amountToken` (coin), `minAmountAlpha` | Burn the guild token and pay net Alpha into the player's vault. |
| `MsgGuildBankConvertToken` | `amountToken` (source coin), `guildId` (target), `minAmountToken` | Convert between guild currencies atomically with both fees included. |
| `MsgGuildBankMint` | `amountAlpha`, `amountToken`, optional `guildId` | Authorized issuance from guild vault collateral. The tokens arrive in the guild vault. |

A domestic send pays the recipient without guaranteeing a reciprocal payment. For conversions, approve a positive minimum **net** output. Check [guild banking](../knowledge/economy/guild-banking.md) for the collateral, supply and fee calculation.

`MsgVaultIBCTransfer` takes `ownerId`, `sourceChannel`, `receiver`, `amount` (one coin), `timeoutHeight`, `timeoutRevision`, `timeoutTimestamp` and `packetMemo`. A player or guild vault can send a traced imported voucher for a fixed positive amount with paid gas. Supply an absolute counterparty height or Unix timestamp in nanoseconds, or both. Record the returned `sequence` and channel until acknowledgement or timeout. See [vault IBC settlement](../knowledge/economy/trading.md#vault-ibc-transfers).

### Energy agreements

| Message | Fields beyond `creator` |
| --- | --- |
| `MsgProviderCreate` | `substationId`, `rate` (coin), `accessPolicy`, `providerCancellationPenalty`, `consumerCancellationPenalty`, `capacityMinimum`, `capacityMaximum`, `durationMinimum`, `durationMaximum`, optional `ownerId` and `rateCapacity` |
| `MsgAgreementOpen` | `providerId`, `duration` in blocks, `capacity` in mW, optional `ownerId` |

The owner defaults to the signing player. Read the [provider](entities/provider.md) at the quote height. Capacity must be a positive multiple of `rateCapacity` (default 1 mW), even for a free agreement. The owner's vault prepays `(capacity / rateCapacity) × duration × rate.amount` in `rate.denom`. Billing starts at open. Confirm the [agreement](entities/agreement.md) and connect its allocation to a receiving substation.

### Fleet Depot trades

Prices use the supplying depot's guild token for purchases and imports. A sale pays in the buying depot's token. A type ID is an integer from 2 through 13. A struct ID such as `5-123` identifies a single deployed ship.

| Message | Fields beyond `creator` | Result |
| --- | --- | --- |
| `MsgFleetDepotUpdateListing` | `depotId`, `typeId`, `bid`, `ask`, `maximum` | Updates terms and preserves stock. Zero closes the corresponding price. |
| `MsgFleetDepotBuy` | `depotId`, `typeId`, `denom`, `maximumTotal`, `deliveryMode`, `operatingAmbit`, `slot`, `recipientDepotId`, `quantity` | Returns `total` and, on fleet delivery, `structId`. |
| `MsgFleetDepotSell` | `depotId`, `structId`, `denom`, `minimumTotal`, `referenceHeight`, `proof`, `nonce` | Returns `total`. The player's hull retires and the depot gains one stock unit. |

For `deliveryMode="fleet"`, set `quantity="1"`, a supported `operatingAmbit`, an empty slot and no recipient depot. For `deliveryMode="depot"`, supply a distinct receiving depot, positive quantity, `operatingAmbit="none"` and zero slot. The receiving depot pays in the source currency. Both modes check `maximumTotal` against the **whole payment**.

This unsigned message illustrates importing two Tanks from `12-42` into `12-9` with a maximum total of 200. Replace the signer placeholder and verify current terms before signing.

```json
{
  "@type": "/structs.structs.MsgFleetDepotBuy",
  "creator": "structs1...",
  "depotId": "12-42",
  "typeId": "9",
  "denom": "uguild.0-42",
  "maximumTotal": "200",
  "deliveryMode": "depot",
  "operatingAmbit": "none",
  "slot": "0",
  "recipientDepotId": "12-9",
  "quantity": "2"
}
```

For a sale, use a positive `minimumTotal`, the commercial proof as 64 lowercase hex characters and the nonce as a canonical unsigned decimal string. The hull must have existed at reference R. Submit for execution from R+1 through R+3,600 inclusive. [Fleet Depot trading and custody](../knowledge/mechanics/fleet-depot.md) covers eligibility, proof preparation and exact commands.

## Trading Strategies

Compare the net amount in the actual payment denomination. Two offers from different guilds expose you to different conversion fees and backing. Compare delivered power after routing losses and include cancellation costs. For a ship purchase, reserve passive draw and check build limits. For an import, reserve four times the deployed draw per stored hull.

## Trading Flow

1. Query the [paying vault](../api/queries/player.md#read-a-vault) and its bank balances. Verify spendable funds, signing authority and the intended recipient.
2. Read the [provider](../api/queries/provider.md) or [depot quote](../api/queries/guild.md#fleet-depot) at the same height. Check `blockedReason` even when the quote request succeeds. Quotes reserve nothing.
3. Review limits and sign only the approved transaction. A message fragment alone cannot be broadcast. Track the signed transaction by hash.
4. Inspect committed code and message events. For shipments, match `EventFleetDepotShipIn`, `EventFleetDepotShipOut` or `EventFleetDepotImport` with its bank transfer once. Requery stock, slots and vault balances. Track interchain delivery separately.

## Trading Errors

| Result | Next check |
| --- | --- |
| `structs` 1851 | Validate depot IDs, listing, amounts and grants. |
| `structs` 1852 | Refresh price, stock, intake, power and funds. Confirm a different bound before signing it. |
| `structs` 1853 | Inspect ownership, fleet position, damage and incoming defenders. |
| `structs` 1854 | Verify commercial proof, reference and execution window. |
| `structs` 1855–1857 | Check station link, vault custody or depot consistency. Stop on inconsistent state. |
| `expiration_height_full` | An expiry height can hold 256 agreements. Select an allowed term and recalculate the entire debit. |
| Unknown broadcast result | Resolve the original hash before considering another submission. |
