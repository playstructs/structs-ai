---
title: "Energy market: providers and pricing"
description: "How energy flows between players: providers, agreements, pricing dynamics, supply and demand, and provider configuration."
---

# Energy market

Every rule for selling power (a provider) and renting it (an agreement). New to it? Start with [Providers and agreements](../../tokenomics/providers.md).

---

## What it costs

```
price = (capacity / rateCapacity) × duration × rate
```

You pay it all when you open the agreement, from your vault. Capacity is in mW and duration in blocks. For 2 kW over 50,000 blocks, about a day, at a rate of 1 ualpha:

| `rateCapacity` | You pay |
|---:|---:|
| 1,000,000 | 0.1 Alpha |
| 1 | **100,000 Alpha** |

**So read `rateCapacity` before you compare rates.** Capacity must be a whole multiple of this number of milliwatts.

**Price the power you can use.** The purchase feeds the receiving substation. It keeps `floor(9 × incoming / 10)` mW across all inputs. Subtract outgoing load, clamp at zero, divide by the connected players and depots, round down and apply any nonzero per-connection cap. A sole player on an otherwise empty station gets 900 W from one 1 kW bundle. To cover 1 kW of demand in whole bundles, buy two. On a shared station compare your share before and after the purchase.

Compare prices in the exact `rate.denom`. A zero rate is free. A missing rate or unavailable quote is unknown. A guild token’s redeemable value depends on backing, rounding and fees. An IBC voucher has no automatic Alpha conversion.

| You want to | Do |
|---|---|
| Buy | `agreement-open`, then connect the allocation it makes. [Steps](/skills/structs-commerce/SKILL.html) |
| Sell | `provider-create` on a substation with power to spare. [Steps](/skills/structs-commerce/SKILL.html) |
| Make the power first | [Reactor or generator](../../tokenomics/energy.md) |

---

## Entity Relationships

| Entity | ID Format | Role |
|--------|-----------|------|
| **Provider** | `10-{index}` | Offers energy capacity; owned by a player or guild and linked to a substation |
| **Agreement** | `11-{index}` | Binds provider to consumer; defines capacity, duration, rate |
| **Allocation** | `6-{index}` | Distributes energy from source to destination |

### Flow

```
Provider → Agreement → Consumer (Player)
     ↓
Allocation: sourceId (the provider's substation) → destinationId (a substation the buyer connects)
```

- **Provider**: Player creates via `provider-create`. Provider exposes capacity from substation.
- **Agreement**: Consumer opens via `agreement-open`. Links provider to consumer; specifies capacity, blocks, rate.
- **Allocation**: On-chain record of energy flow. Valid sources are a guild, a player, a reactor or a substation (an agreement's allocation is sourced from the provider's substation); providers, structs and generators are never sources. The destination is always a substation; players draw power by connecting to one. The `controller` is a player or guild id (not an address).

---

## Provider Configuration

The provider fixes `rate` and `rateCapacity` at creation. Choose `--rate-capacity` in mW. Zero or omission means 1 mW. A different price requires a separate provider.

Each provider takes one exact `rate.denom`. Match `ualpha`, the specific `uguild.0-N` token or the full `ibc/<hash>` voucher. A buyer cannot substitute a different coin at checkout. Check the [voucher trace](../../tokenomics/ibc.md) or [guild backing](../../tokenomics/guild-tokens.md) before accepting payment. [Validator example](../../tokenomics/network.md#how-a-validator-can-earn-from-power).

> **Read `rateCapacity` before you compare prices.** The price is for that many mW, for one block. At 1 `ualpha` per 1 mW, a 1 kW agreement costs 57,600 Alpha for 57,600 blocks (about one day at 1.5 seconds per block). The same 1 `ualpha` at `--rate-capacity 1000000` is under 0.06 Alpha. Set `--rate-capacity` on every new offer.
{: .cx-note }

| Chain field | Decision |
| --- | --- |
| `rate.amount`, `rate.denom` | Integer price and payment currency per increment per block |
| `rateCapacity` | Physical mW per increment |
| `capacityMinimum`, `capacityMaximum` | Inclusive limits must contain a positive whole increment. Endpoints need not align. |
| `durationMinimum`, `durationMaximum` | Inclusive term in blocks |
| `accessPolicy` | Open market, restricted by provider-open authority, or closed to all |
| `providerCancellationPenalty`, `consumerCancellationPenalty` | Settlement fractions for each exit path |
| `closing`, `reserveSetAside` | Stop new commitments when either flag is set |

---

## Query Patterns

| Need | Endpoint |
|------|----------|
| Provider by ID | `GET /structs/provider/{id}` |
| Agreements by provider | `GET /structs/agreement_by_provider/{providerId}` |
| Allocations by source | `GET /structs/allocation_by_source/{sourceId}` |
| Allocations by destination | `GET /structs/allocation_by_destination/{destinationId}` |

---

## Infusions vs Allocations

| Concept | Purpose |
|---------|---------|
| **Infusion** | Record of energy production -- who put Alpha Matter into which conversion struct |
| **Allocation** | Routing of energy capacity from source to Substations. A substation passes on only **90%** of what it receives, so price the loss into chained routes |

An allocation's controller may be a player or a **guild** (`--controller`, `allocation-transfer -- [allocation-id] [new-controller-owner-id]`); allocations sourced from a guild or a guild-owned substation are guild-controlled by default. Admission validates the whole upstream supply chain (`unsupported_supply` on cycles, overloaded or jailed ancestors, or more than 2,048 objects).

**Allocation types**:

| Type | Behavior | Updatable | Deletable | Limit |
|------|----------|-----------|-----------|-------|
| `static` | Fixed capacity amount | No | No (a guild admin can delete a guild-sourced one) | Unlimited |
| `dynamic` | Can be manually updated | Yes | Yes | Unlimited |
| `automated` | Auto-grows with source capacity | No | No (a guild admin can delete a guild-sourced one) | One per source; the source must have no other load |
| `provider-agreement` | System-created when agreements open | System | System | System |

To sell energy from your own player, use `dynamic` and keep back what your structs draw. Raise it as you infuse more.

**Do not use `automated` on your own player.** It takes the source's whole capacity, so your own structs have none and you go offline unless another substation powers you. A player cannot change or delete it.

---

## Agreement Payment Flow

1. Read the provider and paying owner vault at one height. Require positive capacity divisible by `rateCapacity`, including on free offers. Confirm the physical amount and duration fit limits and upstream power is available.
2. Compute the upfront debit with integers as `(capacity / rateCapacity) × duration × rate.amount` in `rate.denom`. With `rateCapacity` 1,000,000 and a rate of 1 ualpha, 2,000,000 mW for 50,000 blocks costs 100,000 ualpha. With `rateCapacity` 1 the same order costs 100,000 Alpha. A request for 1,500,000 mW fails.
3. `agreement-open [provider-id] [duration] [capacity]` debits the player vault or selected `--owner-id` vault into provider collateral. An expiry height holds at most 256 agreements. For `expiration_height_full`, choose another term within limits and reprice it.
4. Connect the returned allocation with `substation-allocation-connect [allocation-id] [substation-id]`. Billing starts at open. Deleting the receiving substation detaches the allocation and billing continues. Losing the supplying station triggers settlement.
5. Recheck the allocation, destination, connection share and `endBlock`. Expiry releases capacity. Remember that a player's connected substation share cannot be allocated out as personal primary capacity.

### Agreement lifecycle

| Operation | Settlement at execution height |
| --- | --- |
| Increase duration | Pay for extra blocks at the same rate. Check the whole term and expiry height. |
| Increase or decrease capacity | Keep a positive whole multiple. Divide remaining prepaid capacity-blocks by the requested capacity, rounding the new remaining duration down. Exact resizes have no fee. |
| Cancel a resize remainder or close as consumer | Charge `min(cancelled, ceil(cancelled × consumer penalty))` separately for each action. Refund the net amount to the owner vault. |
| Provider cancellation | Refund unused collateral plus the provider penalty on served blocks, rounded down per agreement. |

For example, resizing 19 remaining increment-blocks at 1 ualpha to ten increments keeps one block if the term is allowed. Nine ualpha are cancelled. At 25%, the fee rounds up to three and the vault receives six. A later close prices only the remaining contract.

### Provider settlement

At a checkpoint the chain protects the ceiling of the combined `collateralReserve` for unused principal and exact provider holdbacks. A drop in that ceiling funds earnings. `pendingEarnings` tracks whole coins due after an incomplete transfer. A later checkpoint retries them unless `reserveSetAside` holds revenue. Donations are separate. Use `provider-withdraw-balance` to withdraw earnings to a permitted destination.

`provider-delete --batch-size 16 -- [provider-id]` settles up to 16 agreements per call. Zero or omission selects the maximum of 32 agreements. Closure is irreversible. While `closing` is true, remaining contracts accrue service and can expire, but opens, extensions and resizes fail. A customer closing during this phase receives provider-cancellation terms.

Requery after every batch. The last call pays both pools to the owner's vault. An incomplete payout can outlive the offering. Query `provider-recovery` and inspect both pools with `sweep-preview`. Repeat `provider-recover-balance` with current token-transfer authority on the original owner until the committed result is complete and the recovery entry is gone. Provider collateral and earnings pools reject confiscation through final payout.

---

## See Also

- [Central Banks](guild-banking.md) — Guild economic context
- [Trading](trading.md) — Alpha Matter exchange
- [Entity Relationships](../entities/entity-relationships.md) — Provider/Agreement/Allocation graph
- [Resource Mechanics](../mechanics/resources.md) — Alpha Matter → energy conversion
- [Objects and their fields](../../schemas/records.md) — Provider, Agreement, Allocation definitions
- [Provider Query Endpoints](../../api/queries/provider.md), [Agreement Query Endpoints](../../api/queries/agreement.md), [Allocation Query Endpoints](../../api/queries/allocation.md)
