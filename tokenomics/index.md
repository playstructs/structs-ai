---
title: "Tokenomics: Alpha, energy and guild money"
description: "What ualpha is, where it comes from and goes, how energy, guild tokens, vaults and providers fit together, with live numbers from the chain."
permalink: /tokenomics/
find: tokenomics, economy, economics, token, coin, crypto, currency, money, supply, ualpha, alpha price, what is alpha, inflation, investment, real money, real cash, worth, dollars, usd, price of alpha, cash out
redirect_from:
  - /patterns/decision-tree-resource-allocation
  - /patterns/decision-tree-resource-allocation.html
  - /visuals/graphs/gameplay-economics
  - /visuals/graphs/gameplay-economics.html
  - /schemas/economics
  - /schemas/economics.html
  - /protocols/economic-protocol
  - /protocols/economic-protocol.html
  - /knowledge/economy/valuation
  - /knowledge/economy/valuation.html
---

# Tokenomics

**Structs runs on one substance: Alpha Matter. On the chain it is a coin called `ualpha`.** Players dig up ore, refine it into Alpha, and turn Alpha into power. Power runs everything they own. Guilds lock Alpha away to back currencies of their own. This section covers all of it in one place: what each thing is, where it comes from, where it goes, and who can take it.

<ol class="cx-flow">
  <li><img src="/assets/sui/img/sui/icon/icon-undiscovered-ore.png" width="48" height="48" alt=""><b>Buried ore</b><span>5 in every new planet</span></li>
  <li><img src="/assets/sui/img/sui/icon/icon-alpha-ore.png" width="48" height="48" alt=""><b>Stored ore</b><span>Mined. A raid can take it</span></li>
  <li><img src="/assets/sui/img/sui/icon/icon-alpha-matter.png" width="48" height="48" alt=""><b>Alpha</b><span>Refined. New <code>ualpha</code></span></li>
  <li><img src="/assets/sui/img/sui/icon/icon-energy.png" width="48" height="48" alt=""><b>Energy</b><span>Staked or burned Alpha</span></li>
  <li><img src="/assets/sui/img/sui/icon/icon-deployed-structs.png" width="48" height="48" alt=""><b>Structs</b><span>Dig, refine, fight, defend</span></li>
</ol>

<div data-tool="supply"><p><strong>Alpha, now</strong> In a browser, this shows how much Alpha exists and where it sits, live. By hand: <code>curl "https://public.testnet.structs.network/cosmos/bank/v1beta1/supply/by_denom?denom=ualpha"</code>. Divide by 1,000,000 for Alpha.</p></div>

## The whole economy in seven lines

1. One Alpha is one gram, and one gram is 1,000,000 `ualpha`.
2. **New Alpha has one source**: a player's refinery turning one ore into one Alpha. There is no inflation and no block reward.
3. **There is no maximum supply.** What limits it is time, power and work: every Alpha has to be mined, defended and refined by somebody.
4. Alpha leaves for good when it is burned as generator fuel, burned to found a guild, or slashed from a failing validator. A few governance deposits burn too.
5. **Staking earns power, not interest.** One Alpha staked in a reactor gives its owner about 1 kW, for as long as it stays there and the validator behind it is active.
6. Energy cannot be saved. It is used in the block it is made, or it is lost.
7. A guild token is a claim on that guild's Alpha. The guild can print more of it, and can take it back.

## Everything that holds value

| Thing | Can someone take it? | Can you send it? | Where it comes from | On the chain |
|---|---|---|---|---|
| [Ore](ore.md) | **Yes.** A raid takes all of it | No | Mining your planet | A count on the player, not a coin |
| [Alpha](alpha.md) | Not by raiding. Staked Alpha can be [slashed](network.md#when-a-validator-fails) | Yes | Refining ore | `ualpha` |
| [Energy](energy.md) | It stops when its source stops | You can route it or sell it | Staked or burned Alpha | Milliwatts, not a coin |
| [Guild tokens](guild-tokens.md) | **Yes.** The guild that issued them | To players, guilds and their vaults | A guild minting them, or you converting Alpha | `uguild.0-N` |
| [Fleet ships](../knowledge/mechanics/fleet-depot.md) | They can be destroyed | Through a guild's depot (v0.24.0) | Building, or a depot | Structs, `5-N` |
| [Coins from other chains](ibc.md) | No. They arrive [with mainnet](ibc.md) | Yes | An IBC transfer | `ibc/…` |
{: .by-row }

## Find your question

| You want to know | Read |
|---|---|
| What `ualpha` is, how much there is, what it is for | [Alpha and ualpha](alpha.md) |
| How a new Alpha gets made, and what it costs to make | [Ore](ore.md) |
| How Alpha becomes power, and which way is best | [Energy](energy.md) |
| How much power a player, a ship or a planet needs | [What everything draws](power-costs.md) |
| Whose account holds what, and who can spend it | [Vaults](vaults.md) |
| What backs a guild's currency, and what can go wrong | [Guild tokens](guild-tokens.md) |
| How power is bought and sold | [Providers and agreements](providers.md) |
| How Alpha will leave, and outside coins arrive, at mainnet | [IBC and other chains](ibc.md) |
| Who runs the chain, what staking does, who votes | [The network](network.md) |

## Quick answers

### Is there a maximum supply?

No. The chain sets no cap and no schedule. Each refinery payout creates exactly 1,000,000 `ualpha`, and each player can run one refining job at a time.

### Does staking Alpha pay interest?

No. You get power, which you can use or sell. The chain creates no staking reward. Validators and their stakers do share transaction fees, but almost everything in the game is free to do, so [there is next to nothing to share](alpha.md#fees).

### Can a raid take my Alpha?

No. A raid takes stored ore only. Refined Alpha sits in your [vault](vaults.md), which nothing in the game can rob.

### Can I move ualpha to another chain?

Not on the test network, which has no connection to any other chain. **IBC comes with the mainnet launch.** Then `ualpha` will be able to leave, and coins from other chains will be usable here, to buy power for example. See [IBC and other chains](ibc.md).

### What is one Alpha worth in real money?

**You cannot cash it out today.** This is a test network with no link to an exchange or another chain, so treat an offer to buy or sell Alpha for real money as a scam. The chain has no price feed. What Alpha does inside the game is fixed: a gram makes about 1 kW staked, or 2 to 10 kW burned in a generator.

> **This is a test network.** The live chain is `structstestnet-111`. These pages explain how the system works. They are not financial advice, and they say nothing about what any token is or will be worth.
{: .cx-note }

## Where the numbers come from

The rules come from the source of [`structsd`](https://github.com/playstructs/structsd) v0.24.0. Until the network [upgrades](../reference/upgrade-v0-24-0.md) from v0.23.0, each page says where the two differ. Figures marked with a date were read from the live chain on that date. When pages disagree, [facts and rules](../reference/facts.md) win.
