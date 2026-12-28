---
title: "Offline: get back online"
description: "Check your power deficit, reduce demand safely and verify that your capacity covers your load."
find: no power, out of energy, out of power, power gone, load over capacity, power go down, power went down, power dropped, lost power, less power, im offline, i am offline, player offline, offline, everything turned off, cannot act, nothing works
---

# Offline: get back online

You are offline when your load is above your capacity. You can switch off structs while offline for no charge. Check how much power each one consumes and produces first.

**In a browser?** [Fix it in the Lab](/lab/#power). Review its selection against active jobs and defense assignments before acting.

## Do this, in order

**1. See how far over you are.** The two loads must fit inside your `usablePrimaryCapacity` plus your substation's `connectionCapacity`.

```sh
structsd query structs player [player-id]                # load, structsLoad
structsd query structs owner-reactor-diversity [player-id] # usablePrimaryCapacity at the same height
structsd query structs substation [substation-id]        # connectionCapacity
```

**2. Switch off what you need least.** Keep the Command Ship on and at home to guard your ore. Read `production-by-player`, the home visitor queue and defense assignments. Confirm the player agrees to the trade before switching anything off.

If you are 25 W short with a safe home, an idle 75 W Tank leaves 50 W free and preserves the active Refinery. If a visitor arrives or that Tank guards the base, pause and ask whether to prioritize defense or today's step. Seek extra supply first. Visitors block production submissions even with shields up.

Switching off a rig cancels its attempt and invalidates the proof. Prior credits survive reactivation in the same window. Missing the UTC window breaks the streak. Check time for reactivation, new work and inclusion before the deadline.

For a generator, subtract the output you would lose from the passive draw you would save. A generator drawing 500 W and supplying you with 600 W makes your deficit 100 W worse if you switch it off. Check `infusion-all-by-destination` for other owners who rely on it, too.

```sh
structsd tx structs struct-deactivate --from [key] --gas auto --gas-adjustment 1.5 -- [struct-id]
structsd tx structs struct-deactivate-batch --from [key] --gas auto --gas-adjustment 1.5 -- [id1,id2,id3]
```

**3. Review power you gave away.** Check the effect on recipients before reducing a dynamic allocation. Connecting to a station an automated allocation feeds can reduce everyone else's share. Confirm scope and approval first.

**4. Consider cancelling an unfinished build.** It holds its full draw, and `struct-deactivate` refuses it. Get [Tier 2 approval](../../SAFETY.md#tier-2--irreversible--identity) first. Cancellation releases the draw immediately and permanently destroys the build. The wreck holds its slot until the sweep, normally five blocks later.

```sh
structsd tx structs struct-build-cancel --from [key] --gas auto --gas-adjustment 1.5 -- [struct-id]
```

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
