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

**Alpha Matter powers the game and backs the currencies that guilds issue.** Players mine ore and refine it into Alpha. You can stake that Alpha to power your fleet, burn it in a generator, spend it on a temporary power supply or exchange it for a guild's currency. The chain counts Alpha in `ualpha`.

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
2. **Refining creates new Alpha.** A refinery turns one ore into one Alpha. The chain mints no Alpha for validating blocks or staking.
3. **There is no maximum supply.** Power, ore, time and work limit how quickly players can complete refining cycles.
4. Alpha leaves for good when it is burned as generator fuel, burned to found a guild, or slashed from a failing validator. A few governance deposits burn too.
5. **Staking produces power.** At a 4% energy commission, one Alpha staked with an active reactor gives you 960 W before any diversity bonus. The reactor's share is 40 W.
6. Energy cannot be saved. It is used in the block it is made, or it is lost.
7. A guild token can be redeemed against the guild’s Alpha collateral when supply and backing are positive and the payout clears fees and the minimum. The guild controls issuance and can confiscate its tokens outside protected provider pools.

## Everything that holds value

| Thing | Can someone take it? | Can you send it? | Where it comes from | On the chain |
|---|---|---|---|---|
| [Ore](ore.md) | A successful raid takes all **stored** ore. Buried ore stays on the planet | No | Mining or a successful raid | Counts on the planet and player |
| [Alpha](alpha.md) | Not by raiding. Staked Alpha can be [slashed](network.md#when-a-validator-fails) | Yes | Initial allocation and refining payouts | `ualpha` |
| [Energy](energy.md) | It stops when its source stops | You can route it or sell it | Staked or burned Alpha | Milliwatts, not a coin |
| [Guild tokens](guild-tokens.md) | The issuer can confiscate them outside protected provider pools | To eligible addresses, vaults and pools | Guild issuance or player conversion | `uguild.0-N` |
| [Fleet ships](../knowledge/mechanics/fleet-depot.md) | They can be destroyed | Types 2–13 can trade through a guild depot. Command Ships cannot | Building or a depot | Structs, `5-N` |
| [Coins from other chains](ibc.md) | No raid can take them | Locally to eligible recipients. Crossing chains needs an open channel and a recognized trace | An IBC transfer | `ibc/…` |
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
| What can cross a channel and how to verify a voucher | [IBC and other chains](ibc.md) |
| Who runs the chain, what staking does, who votes | [The network](network.md) |

## Quick answers

### What can I do with Alpha besides generating power?

You can [found a guild](guild-tokens.md#a-guild-starts-at-one-for-one), pay another player or convert Alpha into guild tokens. Depending on the guild, those tokens can buy a ship from its [Fleet Depot](../knowledge/mechanics/fleet-depot.md), a rank or a supply of power.

### Does more Alpha mean more guild tokens?

**A guild sets its own issuance.** It chooses how many tokens to mint and how much Alpha to add as backing. If you're converting your own Alpha, more Alpha buys more tokens at a given ratio, subject to fees and rounding. Adding Alpha directly to the collateral pool creates no tokens. [Compare the three actions](guild-tokens.md#what-moves-the-backing).

### Why buy energy if I can make my own?

You might need power to run your refinery before it pays out, or want extra capacity for a short building project. A [provider](providers.md) can quote power in Alpha, a guild token or a specific IBC voucher. You can spend a currency you already hold and keep your Alpha available for other uses.

### Why run a validator if staking creates no new Alpha?

An active validator's reactor earns a share of the power generated by its stake. Its operator can sell spare capacity, then decide whether to hold the proceeds or use them to produce more power. [Follow a validator's sale from power to stake](network.md#how-a-validator-can-earn-from-power).

### Does the chain launch random attacks to create demand?

No. Players can run [Replicants](../agentic-gaming.md#how-is-this-different-from-a-bot-or-an-npc) that mine, build or raid. Their operators choose how they behave. The chain applies the same rules to their orders as to yours.

### Is there a maximum supply?

No. The chain sets no cap and no schedule. Each refinery payout creates exactly 1,000,000 `ualpha`, and each player can run one refining job at a time.

### Does staking Alpha pay interest?

No. You get power, which you can use or sell. Validators and their delegators can also share [transaction fees](alpha.md#fees). Most game actions carry no network fee.

### Can a raid take my Alpha?

No. A raid takes stored ore only. Your [vault](vaults.md) is safe from raiders. Check who has permission to spend from it and which guilds can confiscate tokens you hold.

### Can I move ualpha to another chain?

No. Native Alpha has no approved outbound route. An imported voucher can pay for power if the provider lists its exact denomination. See [IBC and other chains](ibc.md).

### What is one Alpha worth in real money?

The game sets no cash price for Alpha and offers no cash withdrawal. An [imported voucher](ibc.md) can pay for power without giving native Alpha a route out of Structs. Treat promises of guaranteed cash returns on testnet assets as a warning sign.

> **This is a test network.** The live chain is `structstestnet-111`. These pages explain how the system works. They are not financial advice, and they say nothing about what any token is or will be worth.
{: .cx-note }

## Where the numbers come from

The rules come from [`structsd` v0.24.0](https://github.com/playstructs/structsd/tree/v0.24.0). Check [facts and rules](../reference/facts.md) for the formulas and read the network for live balances, prices and available capacity.
