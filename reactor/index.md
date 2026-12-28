---
title: "Reactor: story, rules, moves, data, machine"
description: "The reactor at every depth: why machines burn Alpha slowly, the power rules, the commands, the data, and the validator node behind it."
permalink: /reactor/
---

<!-- In a clone, read md/reactor/index.txt: this page with its numbers and rules filled in. -->

# Reactor

<p class="cx-label">THE GRID · ENTITY · ID PREFIX <code>3-</code></p>

**A reactor turns staked Alpha Matter into power. Every reactor is a real validator on the Structs chain: infusing a reactor is delegating stake to that validator.** This page reads at five depths; stop at the one you need.

<nav class="cx-depths" aria-label="Depth">
  <a class="story" href="#story">STORY</a>
  <a class="rules" href="#rules">RULES</a>
  <a class="moves" href="#moves">MOVES</a>
  <a class="data" href="#data">DATA</a>
  <a class="machine" href="#machine">MACHINE</a>
</nav>

## Story

*The slow fire.* No Struct can make Alpha Matter. It is found only as ore, a little in each world, and an empty world ends when its owner leaves it. Everything a Struct does, it does by burning what it has taken.

There are hotter ways to burn it. A World Engine wrings ten kilowatts from a gram, but the hot fires are fragile, and what goes into them never comes back out. The reactor is the slow fire: a gram gives about a kilowatt, and the gram is still yours. You can draw it back out, if you are willing to wait.

A reactor is not a building on a planet. It is a pledge kept by a validator, one of the machines that keep the galaxy's shared record, the chain every Struct trusts because no Struct controls it. Its keeper takes a small share for the keeping. When a keeper falters and is jailed, its fire goes dark, and every Struct that drew from it goes dark too. So the wise spread their Alpha across many fires, and the galaxy rewards them for it.

*Each line is a rule:* a planet ends when you explore away from it at 0 ore ([planet](../knowledge/mechanics/planet.md)) · generator fuel is gone for good · reactor stake comes back after a cooldown · a reactor is a validator · a jailed validator makes no power · spreading stake earns a bonus. The canonical world is the [Codex](https://www.playstructs.com/codex); where a story line and a rule disagree, the rule wins.

## Rules

{% include rule.html id="R.reactor.is-validator" title="A reactor is a validator" kind="law" %}

**Power.** Stake converts one to one: {% include fact.html id="F.energy.unit" %}. The reactor keeps a commission of {% include fact.html id="F.reactor.commission" %} and the rest goes to the staker while the validator is active. Its Cosmos commission applies separately to transaction fees. Staking creates no new Alpha. Before diversity bonuses, infuse 3,000,000 ualpha at 4% and you gain 2.88 kW; the reactor gains 0.12 kW.

**Limits.**
- Once ten validators bond simultaneously, the {% include fact.html id="F.reactor.stake_cap" %} limit stays active. The chain rejects inflows that would leave the target over it (`1613`). Check [deposit and redelegation headroom](../knowledge/mechanics/energy.md#the-reactor-stake-cap) separately.
- Spreading stake across reactors earns an owner diversity bonus of up to {% include fact.html id="F.reactor.diversity_max" %}. Stake added to your largest reactor earns less than the same stake spread out.
- Stake comes from your [vault](../knowledge/mechanics/energy.md#vaults-where-game-alpha-lives) by default. You can also select an authorized guild vault or registered delegator address.
- You cannot create a player by infusing a reactor (the chain rejects it with `2010`); a fresh key uses a native staking delegation or guild signup.

<div class="cx-rule warn"><div class="cx-rule-head"><span>A COMMON MISTAKE</span><code>energy.md</code></div><div class="cx-rule-body"><p>Infusing your guild's reactor does not power your guild's substation. It changes only the reactor's share and yours. Someone must also route an allocation into the substation.</p></div></div>

**When it goes dark.** A jailed or missing validator produces no power; everyone drawing from that reactor loses that capacity until the operator unjails it. Unjailing restores power automatically when the validator re-enters the bonded set. Outside the active set the reactor produces nothing, however it got there; once the validator is bonded again, power returns automatically. `reactor-restart` only re-syncs the reactor's stored state with staking when no bonded hook fired; it cannot make an unbonded validator produce power.

Deeper: [energy](../knowledge/mechanics/energy.md) (the full grid) · [energy market](../knowledge/economy/energy-market.md).

## Moves

<div data-tool="reactors"><p><strong>Reactors, now.</strong> In a browser, this lists every reactor on the live network, whether it makes power, and the room it has left.</p></div>

Step by step, with checks and every error: [Stake Alpha](../examples/workflows/stake-alpha.md).

| Move | Command | Pays from | Tier | Undo |
|---|---|---|---|---|
| Infuse | `structsd tx structs reactor-infuse --from [key] --gas auto --gas-adjustment 1.5 -- [validator-address] [amount]ualpha` | your vault | 1 | `reactor-defuse` (tier 2) |
| Defuse | `structsd tx structs reactor-defuse --from [key] --gas auto --gas-adjustment 1.5 -- [validator-address] [amount]ualpha` | — (returns after a cooldown; the Alpha is in neither the reactor nor your vault meanwhile) | 2 | `reactor-cancel-defusion -- [validator-address] [amount]ualpha [creation-height]` |
| Migrate | `structsd tx structs reactor-begin-migration --from [key] --gas auto --gas-adjustment 1.5 -- [source-validator-address] [destination-validator-address] [amount]ualpha` | — | 2 | None. That Alpha cannot move again until the wait has passed |
| Resync | `structsd tx structs reactor-restart --from [key] --gas auto --gas-adjustment 1.5 -- [validator-address]` | ordinary paid gas | 1 | — |

The "reactor address" in these commands is the validator's operator address (`structsvaloper1…`), the `validator` field of the reactor. Before infusing, check two things. `structsd query staking validator [validator-address]` must say `BOND_STATUS_BONDED` with no `jailed: true`: **the chain accepts stake on a jailed validator, and it makes no power**. `structsd query structs reactor-stake-share [reactor-id]` shows the headroom under the cap. Read your bonus with `structsd query structs owner-reactor-diversity [owner-id]`. Tiers and approval: [SAFETY](../SAFETY.md). Full procedure: [structs-energy](../skills/structs-energy/SKILL.md).

## Data

- Query one reactor: `structsd query structs reactor [reactor-id]` — the `validator` field is the `structsvaloper1…` address you infuse to. REST: `GET /structs/reactor/{id}` on `https://public.testnet.structs.network` ([endpoints](../api/endpoints.md)).
- Reactor shape and fields: [api/queries/reactor](../api/queries/reactor.md) · grid attributes (capacity, load) live in the grid store ([integration notes](../api/integration-notes.md)).
- Live events: power changes arrive on `structs.grid.reactor.{reactor_id}.{player_id}` ([subscription patterns](../api/streaming/README.md)).
- Look up any reactor's live state in the guild directory's records: each guild lists its `primaryReactorId` ([guilds](../guilds/live-data.md)).

## Machine

A reactor exists because a validator does. Creating a validator (`cosmos.staking.v1beta1.MsgCreateValidator`, on the free gas path) makes the chain initialize its reactor, and every staking delegation to that validator becomes an infusion. Running a reactor therefore means running a Cosmos validator node for {% include fact.html id="F.chain.id" %} and keeping it signing so it is never jailed. The step-by-step guide: [Run a reactor](../run/reactor-node.md).

- **Run the node.** The [Guild Stack](../knowledge/infrastructure/guild-stack.md) runs `structsd` with PostgreSQL, the indexer, GRASS and the webapp; its `compose-reactor.yaml` is a legacy validator-only configuration. Installing the binary: [structsd-install](../skills/structsd-install/SKILL.md).
- **Anchor a guild.** `guild-create` needs a non-jailed validator's reactor and costs {% include fact.html id="F.guild.create_cost" %} ([guild banking](../knowledge/economy/guild-banking.md)).
- **Keep it lit.** A jailed reactor darkens everyone who draws from it. Unjail it; power returns when the validator is bonded again.

The whole operator path, step by step: [run the network](../run/index.md).
