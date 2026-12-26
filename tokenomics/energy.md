---
title: "Energy: turning Alpha into power"
description: "How Alpha becomes energy in Structs: reactors against generators, what each gram makes, the bonus for spreading stake, and what is lost along the way."
find: energy, power, watt, kilowatt, milliwatt, reactor, generator, staking, infuse, infusion, capacity, world engine
redirect_from:
  - /patterns/decision-tree-reactor-vs-generator
  - /patterns/decision-tree-reactor-vs-generator.html
  - /examples/economic-calculations
  - /examples/economic-calculations.html
---

# Energy

**Energy keeps your structs online.** Everything you have switched on draws power, block after block. If you use more than you have, you are offline and cannot give orders.

Energy is not a coin and has no balance. It exists for one block. What you do not use in that block is gone, so **a spare kilowatt is worth something only if you use it or [sell it](providers.md).**

The chain counts in milliwatts: 1,000 mW is 1 W, and 1,000,000 mW is 1 kW.

You can also [rent power](providers.md#why-rent-power-if-you-can-generate-it) with Alpha, a guild token or an IBC voucher if you find a matching offer. That lets you run a refinery while you are still working toward your first Alpha.

## Two ways to turn Alpha into power

| | Stake it in a reactor | Burn it in a generator |
|---|---|---|
| One gram makes | 1 kW, of which you keep 0.96 kW | 2, 5 or 10 kW |
| The Alpha | Still yours | Destroyed the moment you put it in. The power lasts as long as the generator does |
| Getting out | Unbonding takes time. Check the [withdrawal period](network.md#getting-your-stake-back) | You cannot |
| What you need first | Nothing. No planet, no struct | A generator on your planet, online |
| What can go wrong | The validator is jailed and power stops (check [before you stake](../reactor/index.md): the chain does not warn you), or is [slashed](network.md#when-a-validator-fails) and you lose a share | The generator is destroyed and its fuel is lost |

A reactor is not a building. It is a [validator](network.md), one of the machines that run the chain, and staking with it is what makes the power.

## Which one makes more

A generator needs power to run, so a small amount of fuel can leave you worse off than before.

| Source | One gram makes | It draws | Pays for itself at | Beats a reactor at |
|---|---:|---:|---:|---:|
| Reactor | 0.96 kW to you | Nothing | At once | |
| Field Generator | 2 kW | 500 W | 0.25 g | 0.48 g |
| Continental Power Plant | 5 kW | 10 kW | 2 g | 2.5 g |
| World Engine | 10 kW | 100 kW | 10 g | 11.1 g |
{: .by-row }

**Building a generator costs no Alpha,** only power and work. A Field Generator pays for its own 500 W after 0.25 g and beats a reactor after 0.48 g.

These compare power alone. They leave out the point that a staked gram can be withdrawn and a burned one cannot, and that a planet's structs are destroyed when you explore the next one, fuel included.

You also need enough power to **build** a generator, which reserves the same draw while the work is under way. A World Engine needs 100 kW free before it has made any.

**So stake first.** Burn Alpha in a generator only when you have enough power to build it, can guard it, and will stay on that planet long enough to use the fuel.

## The bonus for spreading stake

The chain pays extra power for staking with several reactors instead of one.

| Split evenly across | Extra power |
|---|---:|
| 1 reactor | None |
| 2 | 5.6% |
| 3 | 11.1% |
| 5 | 22.2% |
| 10 or more | 50%, the most you can get |

An uneven split earns less, so the next gram does most in the reactor where you have least. [The full formula](../knowledge/mechanics/energy.md) has the details.

There is a limit too. No reactor can take in stake that would put it above 30% of the total. The limit switches on for good once ten validators have been active.

## What is lost on the way

| Step | What gets through |
|---|---|
| Staking in a reactor | 96% to you, 4% to the reactor |
| Passing through a [substation](../knowledge/mechanics/energy.md#substations-connectioncapacity-dilutes) | 90% |
| Through two substations in a row | 81% |
| Sharing a substation | What is left, divided by the number connected |

The 4% is fixed when a reactor is created. It is not the commission a validator advertises on its staking page, which applies to [fees](alpha.md#fees) and not to power.

## Where a new player's power comes from

Most new players have staked nothing. They join a guild, connect to its substation, and get an equal share of whatever that guild feeds into it. A guild that takes in many members without adding Alpha gives each of them less.

<div data-tool="galaxy" data-limit="6"><p><strong>Power by guild</strong> In a browser, this reads every guild's members and power from the live network. By hand: see <a href="/guilds/live-data">live guild lookups</a>.</p></div>

To do it: [Get more power](/skills/structs-energy/SKILL.html).
