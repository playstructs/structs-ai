---
description: "Provider pricing, access policy, pool accounting and recovery fields in the consensus query response."
---

# Provider Entity Schema

`GET /structs/provider/{id}` returns `Provider` and its sibling `gridAttributes`. The list endpoint returns a `Provider` array with pagination. The chain schema is defined by `proto/structs/structs/provider.proto` and `query.proto`.

## Properties

| Field | JSON type | Meaning |
| --- | --- | --- |
| `id`, `index` | strings | Provider ID `10-N` and unsigned sequence number |
| `creator` | string | Creating signer's Bech32 address |
| `owner` | string | [Player](player.md) `1-N` or [guild](guild.md) `0-N` |
| `substationId` | string | Supplying [substation](substation.md) `4-N` |
| `rate` | object | Coin containing `denom` and integer string `amount` |
| `rateCapacity` | uint64 string | mW covered by one rate payment for one block. Zero or omission means 1 mW. |
| `accessPolicy` | enum | `openMarket`, `guildMarket` or `closedMarket` |
| `capacityMinimum`, `capacityMaximum` | uint64 strings | Inclusive mW bounds. A valid quantity is a positive whole multiple of the rate increment. |
| `durationMinimum`, `durationMaximum` | uint64 strings | Inclusive duration bounds in blocks |
| `providerCancellationPenalty`, `consumerCancellationPenalty` | decimal strings | Fractions used to settle early termination |
| `closing` | boolean | Closure is in progress. Remaining contracts continue service. |
| `collateralReserve` | decimal string | Protected principal and holdbacks at checkpoint, with 18 fractional digits |
| `pendingEarnings` | integer string | Whole units owed to the earnings pool |
| `reserveSetAside` | boolean | New commitments and revenue transfers are blocked pending settlement |

Empty ledger amounts mean zero. Protect the ceiling of the aggregate reserve. Only use exact decimal and integer arithmetic. Read [agreement](agreement.md) and [provider settlement](../../knowledge/economy/energy-market.md#provider-settlement) for the price calculation and accounting rules.

## Recovery

`GET /structs/provider-recovery/{providerId}` returns `recovery` with `providerId`, `ownerId` and `rateDenom`, plus `collateralAddress` and `earningsAddress`. These identify an outstanding payout to the original owner after deletion. See [provider queries](../../api/queries/provider.md).
