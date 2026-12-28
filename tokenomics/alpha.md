---
title: "Alpha and ualpha: units, supply, uses"
description: "What ualpha is: its units, the one way it is created, the ways it is burned, where the supply sits, what it is for, and who gets the fees."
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

**Total supply = initial allocation + refining payouts − burns.** Only the final refining credit creates Alpha. It pays exactly 1,000,000 `ualpha` into the player's [vault](vaults.md) for one ore. The earlier credits pay nothing. Count that mint once, even when you can also see the transfer into the vault. [How ore becomes Alpha](ore.md).

Validators earn a share of the power their reactors produce. They can [sell spare power](network.md#how-a-validator-can-earn-from-power) and share transaction fees. Neither source creates new Alpha.

## Where it goes

| It leaves for good when | How much |
|---|---|
| Someone fuels a [generator](energy.md#two-ways-to-turn-alpha-into-power) | All of it, the moment it goes in |
| Someone founds a guild | 1 Alpha burned. Another 1 Alpha becomes the new guild's [collateral](guild-tokens.md) |
| A validator is [slashed](network.md#when-a-validator-fails) | A penalty based on consensus power at the infraction |
| A governance proposal is vetoed, or withdrawn by its author | All of its deposit, or half |

It is locked, but still exists and still counts in the supply, when it is staked in a reactor, held as guild collateral, or paid in advance for an [energy agreement](providers.md).

## Where the supply sits

<div data-tool="supply"><p><strong>Alpha supply</strong> In a browser, this reads the current supply and its distribution from the chain.</p></div>

The total includes locked Alpha. A balance outside the displayed pools can still be committed, for example in escrow, governance deposits or protocol accounts. Check a specific owner's spendable balance before planning a payment.

Each player can refine at most [one Alpha every six days](ore.md#how-long-it-takes). Estimate issuance from completed refining cycles and subtract burns to estimate the net change.

## What it is for

| Use | What you get | Do you get the Alpha back? |
|---|---|---|
| Stake it in a [reactor](energy.md) | About 1 kW a gram | Remaining principal after unbonding, subject to slashing |
| Burn it in a generator | 2, 5 or 10 kW a gram | No |
| Convert it into [guild tokens](guild-tokens.md) | Tokens at the current ratio, less fees | Redemption depends on backing and fees when you redeem |
| Buy [power](providers.md) from someone | Energy for a set time | Buyer cancellation returns unused payment less a penalty. Seller cancellation or exit during provider closing returns unused payment plus the seller penalty on served blocks |
| Found a guild | For 2 Alpha from the founder’s vault plus the network fee, a guild with 1,000,000 token base units in its vault | No |
| Send it to another player | Whatever you agreed | No |
| Move it to another chain | [No approved Alpha route](ibc.md) | Unavailable |
| Vote on the network, by staking it | [A say](network.md#who-decides), in proportion to your stake. From a vault, your validator casts it | Voting does not spend it. Staking risks still apply |
{: .by-row }

Building does **not** cost Alpha. A struct costs power, charge and proof-of-work.

## Fees

A transaction is free if it contains only eligible game actions or only eligible native staking messages. **Mixing those two classes in one transaction takes the normal fee path.** Staking limits still apply.

Guild creation, a reactor restart, a vault IBC transfer, a governance vote and an ordinary bank send also use the normal fee path. Budget `ualpha` separately for the fee payer or an authorized fee granter. A fee can be charged even when execution fails.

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
