---
title: "Providers and agreements: how power is sold"
description: "How power is sold in Structs: providers, agreements, how a price is worked out, what you pay up front, what you get back, and what can cut you off."
find: provider, agreement, buy energy, sell energy, energy market, price, rate, contract, cancel, refund, rent power, rent energy, guild token, IBC voucher
---

# Providers and agreements

**A provider is an offer to sell power. An agreement is somebody taking it up.** You pay for the whole period up front, and the seller earns it block by block from the moment the agreement opens.

## Why rent power if you can generate it?

You can need power long before you have Alpha to spare. Your first refinery needs power to produce the very Alpha you could stake. A guild can also take on enough members to stretch its grid thin, even in peacetime.

Suppose your guild pays you in its tokens and you need extra power for a few days of construction. A seller who accepts those tokens lets you buy just that time. You can leave your Alpha in your vault, avoid the wait to withdraw stake and keep the fuel you would otherwise burn. If you need the power indefinitely, compare the ongoing rent with [making it yourself](energy.md).

## How it works

1. A player or guild with spare power on a substation **creates a provider** and chooses the price, currency, capacity, duration and who may buy.
2. A buyer **opens an agreement** and pays the full cost from their [vault](vaults.md).
3. The money waits in the provider's pool. Service accrues by the block. At settlement the chain reserves unused payments and the seller's cancellation liability before releasing earnings.
4. The buyer **connects the power** to a substation. **The clock runs from opening, connected or not.**
5. It ends at its last block, or when someone closes it early.

## What it costs

The seller sets a **bundle** of power and its price per block in whole base units. Both stay fixed for that provider. A price of zero means free power. If a rate is missing, check the chain before buying.

```
cost = gross power ÷ bundle × blocks × price
```

Say a seller asks 1 `ualpha` for each 1 kW, each block. You buy 2 kW for 50,000 blocks, a little under a day at 1.5 seconds a block. That costs 2 × 50,000 × 1 = 100,000 `ualpha`, or 0.1 Alpha.

You can buy only whole bundles. From that seller, 1.5 kW is refused.

**2 kW bought gives you 1.8 kW usable** on a new substation with just you connected. The station keeps 90% of all incoming power, rounded down to whole mW. It subtracts outgoing allocations, divides the remainder among connected players and Fleet Depots, rounds down and applies any per-connection cap. Moving to a new station replaces your old share. To get at least 2 kW usable alone from this seller, buy three bundles for 0.15 Alpha.

<div data-tool="rent"><p><strong>What would it cost?</strong> Compare the up-front rent with a stake that delivers the same usable power. One reactor at 4% commission produces 1.8 kW for you from 1.875 Alpha without a diversity bonus.</p></div>

### Check the bundle before signing

Read `rateCapacity` in milliwatts alongside `rate`. A provider quoting 1 `ualpha` per **1 mW** charges 100,000 Alpha for the same 2 kW and 50,000 blocks. Both prices use the same number of coins per bundle. The bundle size makes one a million times more expensive.

Resizing spreads the unused payment across whole blocks at the requested capacity. More power shortens the term and less power extends it. If the payment leaves a remainder, you get that remainder back less the buyer's cancellation penalty. Check the updated end block.

## If it ends early

Each provider sets two penalties when it is created. Read them before you buy.

| Who ends it | The buyer gets back | The seller |
|---|---|---|
| **Nobody**: it runs its course | Nothing. It was all used | Keeps everything |
| **The buyer** | The unused part, less the buyer's penalty | Keeps what was used, plus the penalty |
| **The seller**, or their power fails | The unused part, plus the seller's penalty on what was already used | Keeps the rest |

The buyer's penalty rounds up to the next whole base unit, capped at the cancelled amount. The seller's penalty rounds down per agreement. When a provider is closing, an early exit by the buyer gets the seller-cancellation terms.

The seller cannot withdraw reserved money. The guild that issued the currency [cannot confiscate it](guild-tokens.md#a-guild-can-take-its-tokens-back) from either provider pool. Protection lasts through final payout.

## What a price can be in

Each provider accepts **one exact denomination**. A seller who wants to accept several currencies sets up a separate offer for each one.

- **Alpha**
- **A guild token** such as `uguild.0-5`. The seller decides whose backing and policies they trust
- **An [IBC voucher](ibc.md)** with the exact denomination in the offer. Verify its channel and full trace before paying

An Alpha holder can already stake to make power. Quoting in a guild token or an IBC voucher also reaches buyers who have little Alpha. A seller paid in guild tokens can keep them, swap them for another guild's tokens or redeem them for Alpha. [Follow a validator's sale](network.md#how-a-validator-can-earn-from-power).

## What to check before you buy

| Check | Why |
|---|---|
| Is the seller's power real? | If the seller loses power, the chain ends agreements one by one until the rest fit. Yours may be one |
| Which coin does the provider accept? | Match the exact denomination. Check [guild backing](guild-tokens.md#backing-now-guild-by-guild) or the [voucher's trace](ibc.md) |
| How is the power reaching you? | Check your share after station losses, outgoing allocations, other connections and caps |
| What do both penalties say? | They decide what leaving early costs |
| Would staking be cheaper? | Compare the cost of the same usable output. Stake takes time to withdraw and can be slashed |

[Energy market](../knowledge/economy/energy-market.md) has every rule. To do it: [Sell, buy, stake](/skills/structs-commerce/SKILL.html).
