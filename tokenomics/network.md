---
title: "The Structs network: validators, stake, votes"
description: "What runs under the game: validators and why each one is a reactor, what staking does, slashing and waiting times, who votes, and what they can change."
find: staking rewards, apr, apy, yield, interest, network, blockchain, cosmos, validator, staking, delegate, unbonding, slashing, jailed, governance, vote, proposal, chain, testnet, mainnet, commission, how many players, number of players, player count
---

# The network

**Structs is its own blockchain, and the game is what it runs.** There is no server deciding who won. A group of independent machines called validators each hold a full copy of the galaxy and agree on every block. A block took about 1.5 seconds in December 2026.

It is built with the Cosmos SDK and CometBFT, like many other chains. The rules of the game are part of the chain's own software.

## Every validator is a reactor

On most chains you stake a coin to help secure it, and are paid in more of the coin. On Structs you stake Alpha to help secure it, and are paid in **power**.

That joins two things that are usually separate. Players need power, so they stake, and that stake is what protects the chain. A guild that runs a good validator gives its members a reliable reactor.

| In the game | On the chain |
|---|---|
| Reactor | Validator |
| Infuse a reactor | Delegate stake |
| Defuse | Unbond |
| Migrate to another reactor | Redelegate |
| The reactor's energy commission, fixed at 4% | Separate from the validator's own commission, which applies to fees |

On 22 December 2026 ten validators were active, holding 32,890 Alpha between them. That is about 8% of all Alpha.

## Getting your stake back

Withdrawing takes time. Until it finishes, the Alpha makes no power and cannot be spent. The wait was **4 days** on the test network on 22 December 2026. A withdrawal can be cancelled while it is under way, and stake can move straight to another reactor without waiting. During the redelegation period, stake cannot move on again and remains liable for the source validator's earlier faults. If a penalty applies to the moved stake, pending withdrawals pay first. The active delegation can pay at most the unpaid portion of that penalty.

## When a validator fails

| What happens | What it costs |
|---|---|
| It is offline too long | 1% of everything staked with it is burned, and it is jailed |
| It signs two different blocks at the same height | 5% is burned, and it is jailed **for good**. Move your stake |
| It is jailed | Its reactor makes no power until it is released and active again |

This applies to **your** stake, not only the operator's. The percentages are the test network's settings on 22 December 2026. Spreading stake over several reactors limits the loss, and earns [extra power](energy.md#the-bonus-for-spreading-stake).

## No one reactor can take over

A reactor that would go above 30% of all stake refuses more. Those already above it are not cut down, but cannot grow. The rule switches on for good once ten validators have been active.

## Who decides

Staked Alpha votes, in proportion to its size. Alpha staked from a [vault](vaults.md), which is the usual way, is voted by the validator it is staked with, because a vault has no key to vote with. So choosing a reactor is also choosing who speaks for you. Alpha staked straight from your own key can vote for itself. If you do not, your validator's vote counts for you.

A governance proposal can ask for one of three kinds of action.

1. Ask a question, with no effect on the chain
2. Schedule or cancel a software upgrade
3. Pause or resume [IBC transfers](ibc.md)

A proposal cannot mint Alpha, spend community funds or change game and network parameters directly. An upgrade must be scheduled at least **100,000 blocks after the vote passes**. Validators need the matching software at the scheduled height.

A proposal needs a deposit of 10 Alpha, and the vote lasts 2 days (test network, 22 December 2026).

## What it costs to use

Game actions and staking are free, which is unusual. The chain limits them in other ways: [charge](../knowledge/mechanics/building.md), proof-of-work, and a cap on how many messages a player can send in a block. [Transactions](../knowledge/mechanics/transactions.md) has the detail.

## Test network and mainnet

The test network is `structstestnet-111`. Its application is `structsd` v0.24.0. Verify the chain ID and running version before signing. Check [IBC policy](ibc.md) separately from the network name.

Do not assume a test network balance carries over to mainnet. Nothing here says it will.

Deeper: [Reactor](../reactor/index.md) at five depths, and how to [run one](../run/reactor-node.md).
