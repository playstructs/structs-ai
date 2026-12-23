---
title: "IBC and other chains: what can cross, and when"
description: "How Structs will connect to other blockchains at mainnet: Alpha leaving, outside coins arriving and paying for power, and what can never leave."
find: ibc, bridge, cosmos, osmosis, usdc, atom, mainnet, launch, withdraw, transfer out, voucher, exchange, other chains, external assets, cash out, for dollars, real money, real cash, usd
---

# IBC and other chains

**IBC comes with the Structs mainnet launch.** IBC is the standard way for Cosmos blockchains to send coins to each other. With it, `ualpha` will be able to leave Structs, and coins from other chains will be able to come in and be used here.

**On the test network it is off.** There are no channels to any other chain, and no outside coins. Nobody can bridge testnet Alpha today, so treat any offer as a scam.

## What changes at mainnet

| | Test network, today | With mainnet |
|---|---|---|
| Sending `ualpha` to another chain | Not possible | Possible, over approved routes |
| Bringing outside coins in | Not possible | Possible |
| Selling power for an outside coin | Not possible | A [provider](providers.md) can price in one |
| Buying power without owning Alpha | Only with a guild token | With any coin a provider accepts |

No launch date has been announced here. This page will change when there is one.

## Why it matters to the economy

Inside Structs, Alpha has one use at bottom: it becomes power. Once outside coins can pay for power, there is a second way in. Someone can arrive with a coin they already own, rent power from a guild, and play. For the seller, power made from staked Alpha can earn something from outside the game.

## What can cross

This is the policy in the v0.24.0 code:

| Thing | Leave Structs? | Why |
|---|---|---|
| `ualpha` | Over approved routes only | Each route is written into a release, with a cap on how much can be out and how much can leave in a rolling day. **v0.24.0 lists none yet** |
| An outside coin | Yes, back out again | It was never Structs' to keep |
| Guild tokens | **Never** | The issuing guild can take them back, which cannot work on another chain |
| Ore, structs, energy | **Never** | They are not coins |

The caps on Alpha are a safety limit. If something goes wrong on a route, the Alpha at risk stops at its cap. They do not protect the other side: if another chain fails, its coins here can become worthless. Because the list of routes is part of the software, adding one takes a new release that validators choose to run.

## How an outside coin looks here

It arrives as `ibc/` and a long code, called a voucher. The code stands for the exact path it took, so the same coin arriving by two routes is two different things. **Check the path, not the name.** Anyone can create a coin called `ualpha` on their own chain and send it over. It would not be Alpha.

Read where one came from with `structsd query ibc-transfer denom [ibc-denom]`.

## What an outside coin can and cannot do here

| It can | It cannot |
|---|---|
| Sit in a player or guild [vault](vaults.md) | Pay network fees, which are in `ualpha` |
| Be sent to other players | Be staked, or make power directly |
| Pay a provider that prices in it | Pay a provider that prices in something else |
| Go home again | Back a guild token. Only Alpha does that |

## If a transfer fails

A coin that does not arrive before its deadline comes back to the vault it left. A transfer is finished only when the other chain confirms it, not when your transaction goes through.

[Trading](../knowledge/economy/trading.md#vault-ibc-transfers) has the commands. From v0.24.0 a [vote](network.md#who-decides) can pause transfers. It takes at least a day.
