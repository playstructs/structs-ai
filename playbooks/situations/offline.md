---
title: "Offline: get back online"
description: "Your load is above your capacity, so nothing you send works. Switch something off, or drop an unfinished build, and you are back at once. It is free."
find: no power, out of energy, out of power, power gone, load over capacity, power go down, power went down, power dropped, lost power, less power, im offline, i am offline, player offline, offline, everything turned off, cannot act, nothing works
---

# Offline: get back online

You are offline when your load is above your capacity. Switching something off fixes it at once. It costs nothing, and it works while you are offline.

**In a browser?** [Fix it in the Lab](/lab/#power). It ticks the fewest structs that bring you back.

## Do this, in order

**1. See how far over you are.** The two loads must fit inside your `usablePrimaryCapacity` plus your substation's `connectionCapacity`.

```sh
structsd query structs player [player-id]                # load, structsLoad
structsd query structs owner-reactor-diversity [player-id] # usablePrimaryCapacity at the same height
structsd query structs substation [substation-id]        # connectionCapacity
```

**2. Drop an unfinished build.** It holds its full draw, and `struct-deactivate` refuses it.

```sh
structsd tx structs struct-build-cancel --from [key] --gas auto --gas-adjustment 1.5 -- [struct-id]
```

**3. Switch off what you need least.** Keep the Command Ship on: it guards your ore. Switching off a rig ends today's step.

```sh
structsd tx structs struct-deactivate --from [key] --gas auto --gas-adjustment 1.5 -- [struct-id]
structsd tx structs struct-deactivate-batch --from [key] --gas auto --gas-adjustment 1.5 -- [id1,id2,id3]
```

**4. Take back power you gave away.** Lower a dynamic allocation, or connect yourself to the substation an automated one feeds.

**5. Switch things back on one at a time** once you have the power. Each needs 2 charge. Command Ship first, then defenses, then rigs. Check that today's step is still open first: `structsd query structs production-by-player [player-id]`.

Then read the player again and confirm the loads fit.

## Why it happened

- **Someone joined your substation.** Everyone on it gets an equal share, so each new member makes yours smaller.
- **A source stopped.** An agreement ended, a generator was destroyed, or the reactor's validator was jailed. [Reactors, now](../../examples/workflows/stake-alpha.md)
- **You built more than you can run.** An unfinished build counts too.

To get more power instead: [the ways to do it](../../knowledge/mechanics/energy.md#ways-to-get-more). Stake you did not take back yourself may mean a [stolen key](suspected-compromise.md).

## What still works

| Works while offline | Refused until you are back |
|---|---|
| Every query | Exploring, moving the fleet |
| `struct-deactivate`, `struct-trash`, `struct-build-cancel` | Starting or finishing a build, `struct-activate` |
| `reactor-infuse`, `reactor-defuse` | Mining and refining proofs |
| Joining a substation or guild with more power | Attacking, moving the Command Ship to another ambit, setting defenders, stealth, finishing a raid |
| Sending Alpha or tokens, permissions, keys | |

A Command Ship that is on stays on, so your ore keeps its guard.
