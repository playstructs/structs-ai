---
title: "Providers and agreements: how power is sold"
description: "How power is sold in Structs: providers, agreements, how a price is worked out, what you pay up front, what you get back, and what can cut you off."
find: provider, agreement, buy energy, sell energy, energy market, price, rate, contract, cancel, refund, rent power
---

# Providers and agreements

**A provider is an offer to sell power. An agreement is somebody taking it up.** You pay for the whole period up front, and the seller earns it block by block as the power is delivered.

It is how staked Alpha earns anything. Staking pays [power, not interest](alpha.md#where-it-comes-from), so an income comes from selling the power.

## How it works

1. A player or guild with spare power on a substation **creates a provider**: a price, a currency, how much, how long, and who may buy.
2. A buyer **opens an agreement** and pays the full cost from their [vault](vaults.md).
3. The money waits in the provider's pool. Each block, one block's worth becomes the seller's.
4. The buyer **connects the power** to a substation. **The clock runs from opening, connected or not.**
5. It ends at its last block, or when someone closes it early.

## What it costs

On v0.24.0 a price is for a **bundle** of power for one block. The seller sets the size of the bundle.

```
cost = power ÷ bundle × blocks × price
```

Say a seller asks 1 `ualpha` for each 1 kW, each block. You want 2 kW for 50,000 blocks, a little under a day at 1.5 seconds a block. That costs 2 × 50,000 × 1 = 100,000 `ualpha`, or 0.1 Alpha.

You can buy only whole bundles. From that seller, 1.5 kW is refused.

<div data-tool="rent"><p><strong>What would it cost?</strong> In a browser, this works out the price of an agreement in Alpha, and what the same power would take to make yourself. By hand: cost = (power ÷ bundle size) × blocks × price.</p></div>

### On v0.23.0, prices cannot go low enough

Before [v0.24.0](../reference/upgrade-v0-24-0.md) the bundle was always 1 milliwatt and the lowest price, short of free, 1 unit, and offers made then keep those terms. At 1 `ualpha`, 1 kW for one day costs about **58,000 Alpha**. No agreement was open anywhere on the network on 22 December 2026. Larger bundles in v0.24.0 are what make a sensible price possible.

## If it ends early

Each provider sets two penalties when it is created. Read them before you buy.

| Who ends it | The buyer gets back | The seller |
|---|---|---|
| **Nobody**: it runs its course | Nothing. It was all used | Keeps everything |
| **The buyer** | The unused part, less the buyer's penalty | Keeps what was used, plus the penalty |
| **The seller**, or their power fails | The unused part, plus the seller's penalty on what was already used | Keeps the rest |

The unused money is safe while it waits. It sits in a pool the seller cannot withdraw from, and even the guild that issued the currency [cannot confiscate it](guild-tokens.md#a-guild-can-take-its-tokens-back).

## What a price can be in

A provider names one currency, and that is the only one it accepts:

- **Alpha**
- **A guild token**, usually the seller's own guild. Every sale then puts that token to use
- **A coin from another chain**, once [IBC opens with mainnet](ibc.md). A seller could then be paid in an outside currency, and a player could arrive with one and buy power without owning any Alpha

## What to check before you buy

| Check | Why |
|---|---|
| Is the seller's power real? | If the seller loses power, the chain ends agreements one by one until the rest fit. Yours may be one |
| Is the price in Alpha, or in a token? | [Check what backs the token](guild-tokens.md#backing-now-guild-by-guild) |
| How is the power reaching you? | A substation passes on only 90% of it |
| What do both penalties say? | They decide what leaving early costs |
| Would staking be cheaper? | Staked Alpha comes back. Rent does not |

[Energy market](../knowledge/economy/energy-market.md) has every rule. To do it: [Sell, buy, stake](/skills/structs-commerce/SKILL.html).
