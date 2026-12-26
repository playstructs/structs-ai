---
title: "Alpha and ualpha: units, supply, uses"
description: "What ualpha is: its units, the one way it is created, the ways it is burned, how the supply has grown, what it is for, and who gets the fees."
find: ualpha, malpha, alpha matter, supply, total supply, max supply, inflation, mint, burn, denom, microgram, gram, fees, gas price
---

# Alpha and ualpha

**Alpha Matter is the fuel, the money and the voting stake of Structs. `ualpha` is its smallest unit, and the name the chain uses for it.** Bank balances and payments in Alpha use whole numbers of `ualpha`. Staking shares can be fractional. Read the delegation balance for the corresponding coin amount.

## Units

| Unit | In `ualpha` | Also called |
|---|---:|---|
| `ualpha` | 1 | microgram |
| `malpha` | 1,000 | milligram |
| `alpha` | 1,000,000 | gram, or just "one Alpha" |

The `u` stands for micro, a millionth. A balance of `2500000` is 2.5 Alpha. There is nothing smaller than 1 `ualpha`.

The scale lines up with power: one `ualpha` staked makes one milliwatt, so **one gram makes about one kilowatt**.

## Where it comes from

It started with a fixed amount, and since then refining is the only source:

1. **Genesis.** The current test network started on 26 March 2026 with 18,340.53 Alpha.
2. **Refining.** When a refinery finishes an ore, the chain creates exactly 1,000,000 `ualpha` and puts it in that player's [vault](vaults.md). [How ore becomes Alpha](ore.md).

Validators earn a share of the power their reactors produce. They can [sell spare power](network.md#how-a-validator-can-earn-from-power) and share transaction fees. Neither source creates new Alpha.

## Where it goes

| It leaves for good when | How much |
|---|---|
| Someone fuels a [generator](energy.md#two-ways-to-turn-alpha-into-power) | All of it, the moment it goes in |
| Someone founds a guild | 1 Alpha burned. Another 1 Alpha becomes the new guild's [collateral](guild-tokens.md) |
| A validator is [slashed](network.md#when-a-validator-fails) | A share of everything staked with it |
| A governance proposal is vetoed, or withdrawn by its author | All of its deposit, or half |

It is locked, but still exists and still counts in the supply, when it is staked in a reactor, held as guild collateral, or paid in advance for an [energy agreement](providers.md).

## How the supply has grown

<div data-tool="supply" data-title="Alpha supply over time" data-history="2026-05-21:18405,2026-06-20:18467,2026-07-21:19716,2026-08-06:36746,2026-08-22:29421,2026-09-06:75347,2026-09-23:117359,2026-10-08:162236,2026-10-24:200989,2026-11-09:237606,2026-11-24:286817,2026-12-09:358397,2026-12-22:429868"><p><strong>Alpha supply over time</strong> In a browser, this draws the table below as a chart and adds the figure now.</p></div>

Read from the live chain at the block nearest each date:

| Date | Alpha in existence | Of it, staked |
|---|---:|---:|
| 21 May 2026 | 18,405 | 2,526 |
| 21 July 2026 | 19,716 | 3,813 |
| 6 August 2026 | 36,746 | 5,262 |
| 22 August 2026 | 29,421 | 7,254 |
| 6 September 2026 | 75,347 | 10,993 |
| 8 October 2026 | 162,236 | 16,499 |
| 9 November 2026 | 237,606 | 17,454 |
| 9 December 2026 | 358,397 | 32,889 |
| 22 December 2026 | 429,868 | 32,890 |

Each player can refine at most [one Alpha every six days](ore.md#how-long-it-takes). To estimate new supply, count the players completing their daily refining steps and account for burns.

## What it is for

| Use | What you get | Do you get the Alpha back? |
|---|---|---|
| Stake it in a [reactor](energy.md) | About 1 kW a gram | Yes, after a wait |
| Burn it in a generator | 2, 5 or 10 kW a gram | No |
| Convert it into [guild tokens](guild-tokens.md) | Tokens at the current ratio, less fees | Redemption depends on backing and fees when you redeem |
| Buy [power](providers.md) from someone | Energy for a set time | Only the unused part, less any penalty |
| Found a guild | A guild, and 1,000,000 base units of its token in its vault | No |
| Send it to another player | Whatever you agreed | No |
| Move it to another chain | [No approved Alpha route](ibc.md) | Unavailable |
| Vote on the network, by staking it | [A say](network.md#who-decides), in proportion to your stake. From a vault, your validator casts it | Yes. Voting does not spend it |
{: .by-row }

Building does **not** cost Alpha. A struct costs power, charge and proof-of-work.

## Fees

Almost everything in Structs is free to send. Game actions and staking pay no network fee at all. You need `ualpha` for a fee only when you:

- found a guild, resync a reactor, or send coins from a vault over IBC
- use a part of the chain that is not the game, such as voting or an ordinary bank transfer
- mix one of those with a game action in the same transaction

Fees go to validators and the people staked with them after 2% goes to a community pool. Fee income depends on how many paid transactions players send.

[Which transactions are free](../knowledge/mechanics/transactions.md) has the full list.

## Read it yourself

How much exists:

```bash
curl "https://public.testnet.structs.network/cosmos/bank/v1beta1/supply/by_denom?denom=ualpha"
```

How much you hold. `playerInventory.rocks` is the `ualpha` your vault can spend:

```bash
structsd query structs player [player-id]
```
