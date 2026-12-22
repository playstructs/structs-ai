---
title: "Alpha and ualpha: units, supply, uses"
description: "What ualpha is: its units, the one way it is created, the ways it is burned, how the supply has grown, what it is for, and who gets the fees."
find: ualpha, malpha, alpha matter, supply, total supply, max supply, inflation, mint, burn, denom, microgram, gram, fees, gas price
---

# Alpha and ualpha

**Alpha Matter is the fuel, the money and the voting stake of Structs. `ualpha` is its smallest unit, and the name the chain uses for it.** Every balance, price and stake you read from the chain is a whole number of `ualpha`.

## Units

| Unit | In `ualpha` | Also called |
|---|---:|---|
| `ualpha` | 1 | microgram |
| `malpha` | 1,000 | milligram |
| `alpha` | 1,000,000 | gram, or just "one Alpha" |

The `u` stands for micro, a millionth. A balance of `2500000` is 2.5 Alpha. There is nothing smaller than 1 `ualpha`.

The scale lines up with power: one `ualpha` staked makes one milliwatt, so **one gram makes about one kilowatt**.

## Where it comes from

There are only two sources in the chain's code:

1. **Genesis.** The current test network started on 26 March 2026 with 18,340.53 Alpha.
2. **Refining.** When a refinery finishes an ore, the chain creates exactly 1,000,000 `ualpha` and puts it in that player's [vault](vaults.md). [How ore becomes Alpha](ore.md).

Most proof-of-stake chains also create new coins for their validators in every block. Structs does not. It has no minting module at all, so there is no inflation rate to look up.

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

The dip in August is real: more Alpha was burned than refined in those two weeks. The steep part is refining at the pace v0.23.0 allows, where a player can finish an Alpha in hours. On v0.24.0 each player finishes at most [one every six days](ore.md#how-long-it-takes), however much hardware they have.

## What it is for

| Use | What you get | Do you get the Alpha back? |
|---|---|---|
| Stake it in a [reactor](energy.md) | About 1 kW a gram | Yes, after a wait |
| Burn it in a generator | 2, 5 or 10 kW a gram | No |
| Back a [guild's token](guild-tokens.md) | Tokens you can redeem | At that guild's rate, which can change |
| Buy [power](providers.md) from someone | Energy for a set time | Only the unused part, less any penalty |
| Found a guild | A guild, and 1,000,000 base units of its token in its vault | No |
| Send it to another player | Whatever you agreed | No |
| Move it to another chain | [Comes with mainnet](ibc.md) | It stays yours |
| Vote on the network, by staking it | [A say](network.md#who-decides), in proportion to your stake. From a vault, your validator casts it | Yes. Voting does not spend it |
{: .by-row }

Building does **not** cost Alpha. A struct costs power, charge and proof-of-work.

## Fees

Almost everything in Structs is free to send. Game actions and staking pay no network fee at all. You need `ualpha` for a fee only when you:

- found a guild, resync a reactor, or send coins from a vault over IBC (v0.24.0)
- use a part of the chain that is not the game, such as voting or an ordinary bank transfer
- mix one of those with a game action in the same transaction

Fees go to validators and the people staked with them, after 2% goes to a community pool. On 22 December 2026 that pool held 571 `ualpha`, which puts all the fees ever paid at about 0.03 Alpha.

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

Next: [how ore becomes Alpha](ore.md), or [what Alpha turns into](energy.md).
