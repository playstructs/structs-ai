---
title: "The Structs network: validators, stake, votes"
description: "What runs under the game: validators and why each one is a reactor, what staking does, slashing and waiting times, who votes, and what they can change."
find: staking rewards, apr, apy, yield, interest, network, blockchain, cosmos, validator, staking, delegate, unbonding, slashing, jailed, governance, vote, proposal, chain, testnet, mainnet, commission, how many players, number of players, player count, validator incentives, validator rewards, selling power
---

# The network

**Structs is its own blockchain.** Independent machines called validators each hold a copy of the galaxy and agree on every block. Their operators can participate in the economy without fighting a battle.

It is built with the Cosmos SDK and CometBFT, like many other chains. The rules of the game are part of the chain's own software.

## Every validator is a reactor

Players stake Alpha with validators to secure the network and generate **power**. The chain mints no new Alpha as a staking reward. Validators and delegators can share [transaction fees](alpha.md#fees).

Players have a reason to choose reliable operators. When a validator falls out of the active set or gets jailed, its reactor stops producing power.

| In the game | On the chain |
|---|---|
| Reactor | Validator |
| Infuse a reactor | Delegate stake |
| Defuse | Unbond |
| Migrate to another reactor | Redelegate |
| The reactor's energy commission, fixed at 4% | Separate from the validator's own commission, which applies to fees |

## How a validator can earn from power

Suppose players stake 100 Alpha with your active validator. That generates 100 kW before diversity bonuses. At a 4% energy commission your reactor gets **4 kW** and the stakers share the other 96 kW. You can put your share to work even if you never mine ore yourself.

1. **Route the power.** Feed your reactor's capacity into a substation you control. Allow for [routing losses](energy.md#what-is-lost-on-the-way) and existing commitments.
2. **Find a buyer.** Offer spare capacity through a [provider](providers.md). A guild expanding its grid might pay in its own tokens. Another buyer might have an [IBC voucher](ibc.md). Each offer takes one currency.
3. **Collect earnings.** For this example, you own the provider as a player and charge in guild tokens. Withdraw available earnings to your player vault. The buyer's unused payment and required reserves stay protected.
4. **Choose what to do with the tokens.** Hold them, swap them for another guild's currency or [redeem them for Alpha](guild-tokens.md#turning-alpha-into-tokens-and-back). Check backing and fees first. If you redeem, you can stake the Alpha to generate more power.

Redemption draws on the issuing guild's collateral. Once you withdraw its tokens, the guild can [confiscate them](guild-tokens.md#a-guild-can-take-its-tokens-back). Check who controls the guild before choosing its currency.

Suppose the sale earns you 10 guild tokens backed by 0.1 Alpha each. With no redemption fee, that gives you 1 Alpha to stake. At a 4% commission you gain **960 W** before any diversity bonus. The reactor you choose gets the other 40 W.

Only Alpha can be staked. A guild bank cannot redeem IBC vouchers. If a guild owns the provider, withdrawals go to its guild vault by default. Redemption and swaps use a player vault.

**Running a validator can be a way to play.** You can negotiate supply agreements, choose which guilds to trust and automate monitoring and authorized transactions. The chain does not automatically reinvest your earnings. Sales depend on buyers and may fall short of the cost of running a validator.

## Getting your stake back

On the test network, unbonding takes **4 days**. Check `structsd query staking params` for the current period. While waiting, the amount produces no power and cannot be spent. You can ask to cancel part or all of an unexpired entry using its creation height. A jailed validator or insufficient [deposit headroom](#how-much-stake-a-reactor-can-accept) can block cancellation. Confirm the transaction and the resulting delegation before counting on power.

Redelegation moves stake directly. During the redelegation period that stake cannot move on again and remains liable for earlier faults at the source. If a penalty applies to moved stake, eligible pending withdrawals pay first. The active delegation can pay at most the unpaid portion of that penalty.

## When a validator fails

| What happens | What it costs |
|---|---|
| It is offline too long | A 1% slash and jail |
| It signs two different blocks at the same height | A 5% slash and permanent jail. Move your stake |
| It is jailed | Its reactor makes no power until it is released and active again |

The chain calculates the penalty from **consensus power at the infraction**. Eligible unbondings and redelegations can be slashed. The remaining penalty can come from tokens still at the validator. The loss on an individual balance can differ from the headline percentage. Check the testnet rates with `structsd query slashing params`. Spreading stake limits exposure to one operator and can earn [extra power](energy.md#the-bonus-for-spreading-stake).

## How much stake a reactor can accept

Once ten validators are bonded at the same time, the **30% cap on inflows** stays active. The chain checks the share after adding stake. Existing balances can exceed 30% without being reduced. Even a reactor below 30% can reject a large deposit.

Run `structsd query structs reactor-stake-share [reactor-id]`. With `capActive` true, compare whole `ualpha` against `externalDepositHeadroom` for a new deposit or cancelled withdrawal and `bondedRedelegationHeadroom` for a move from a bonded validator. A deposit adds to the bonded total at an active destination. Moving existing bonded stake between active validators leaves that total unchanged. [How the cap is calculated](../knowledge/mechanics/energy.md#the-reactor-stake-cap).

## Who decides

Staked Alpha votes, in proportion to its size. Alpha staked from a [vault](vaults.md), which is the usual way, is voted by the validator it is staked with, because a vault has no key to vote with. So choosing a reactor is also choosing who speaks for you. Alpha staked straight from your own key can vote for itself. If you do not, your validator's vote counts for you.

A governance proposal can ask for one of three kinds of action.

1. Ask a question, with no effect on the chain
2. Schedule or cancel a software upgrade
3. Pause or resume [IBC transfers](ibc.md)

A proposal cannot mint Alpha, spend community funds or change game and network parameters directly. An upgrade must be scheduled at least **100,000 blocks after the vote passes**. Validators need the matching software at the scheduled height.

On the test network a regular proposal needs **10 Alpha** in deposits and has a **2-day** vote. An expedited proposal needs **50 Alpha** and has a **1-day** vote. An unsuccessful expedited tally can continue under the regular voting rules. Check the proposal status before assuming a final result.

## What it costs to use

Most game actions and staking carry no network fee. The chain limits activity through [charge](../knowledge/mechanics/building.md), proof-of-work and a cap on how many messages a player can send in a block. See [transactions](../knowledge/mechanics/transactions.md) for exceptions.

## Test network and mainnet

The test network is `structstestnet-111`. Its application is `structsd` v0.24.0. Verify the chain ID and running version before signing. Check [IBC policy](ibc.md) separately from the network name.

Do not assume a test network balance carries over to mainnet. Nothing here says it will.

Deeper: [Reactor](../reactor/index.md) at five depths, and how to [run one](../run/reactor-node.md).
