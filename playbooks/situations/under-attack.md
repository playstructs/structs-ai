---
title: "Under attack: immediate response protocol"
description: "Hostile action against your territory. Act in priority order: check power, deny the prize, stop the raid. Panic loses more than the attacker takes."
find: someone is raiding me, raid on me, im being raided, help im being attacked, my planet was raided, raided, being raided, being attacked, attacked, stealing my ore, stole my ore, being robbed, blown up, command ship destroyed, lost command ship, command ship died, stop a raid, stop people raiding, fleet at my planet, parked a fleet, visitor at my planet
---

# Under attack

**In a browser?** The [Lab](/lab/#war) shows whether your shields are down and gives you the quickest fix.

A raid takes your stored ore and nothing else, and it works only while your Command Ship is away, offline or gone. So first put the Command Ship back, then shoot theirs.

## Do this first

```sh
structsd query structs planet [planet-id]            # locationListStart is the visiting fleet
structsd query structs fleet [your-fleet-id]         # a line saying `status: away` is bad; none means home. commandStruct is your Command Ship
structsd query structs struct [command-ship-id]      # structAttributes.isOnline should be true
```

1. **Your fleet is away:** bring it home. `structsd tx structs fleet-move --from [key] --gas auto --gas-adjustment 1.5 -- [your-fleet-id] [planet-id]`
2. **Your Command Ship is offline:** switch it on. It needs 50 W free and 2 charge. `structsd tx structs struct-activate --from [key] --gas auto --gas-adjustment 1.5 -- [command-ship-id]`
3. **Your Command Ship is destroyed:** build another. Its place frees up about five blocks after it dies. `structsd tx structs struct-build-initiate --from [key] --gas auto --gas-adjustment 1.5 -- [player-id] 1 space 0`. If the chain says `already has a command struct`, wait a few seconds and send the same command again.

   It does not finish by itself. Start the worker at once: `structsd tx structs struct-build-compute --from [key] --gas auto --gas-adjustment 1.5 -- [new-command-ship-id]`. On v0.24.0 it works until the proof is accepted, 93 blocks after the start (a little over 2 minutes), then asks you to submit. The ship comes online by itself. Until then, your ore can be taken.
4. **Home and online:** your ore is safe, but mining and refining stay blocked until the visitor leaves. Read the visiting fleet's `commandStruct` and [shoot it](#stop-the-visitor). Destroying it sends the whole fleet home.

**Steps 1 and 2 need no approval, unless your operator chose `ask_first`.** The build worker in step 3 signs by itself, so it needs a yes before you start it, and attacking may too ([Safety](../../SAFETY.md)). Ask for a standing yes to restore your defense before you ever need it. **An agent with no terminal must add `-y` to each command it may send, or nothing is sent.**

## Read the raid clock


1. Check what is at stake: the player's stored `gridAttributes.ore`. At 0, a raid gets nothing.
2. Read `structsd query structs raid-work [visiting-fleet-id]`. (On a v0.23.0 network that query does not exist. Read the planet's `planetAttributes` instead: `blockStartRaid` is 0 while your shields hold, and otherwise it is the block the raider's clock started. **You have very little time from there:** a proof comes within reach after about 20 blocks (30 seconds) at `planetaryShield` 25, 70 blocks (under 2 minutes) at 100, and 140 blocks (3½ minutes) at 212. Restoring your Command Ship stops the clock, so do that before you read anything else.) A `waiting` job already has a challenge. Compare `height` and `firstLegalHeight`. An `eligible` attacker may already have a valid solution. `closed` means your shields are up; it opens if your Command Ship goes off.
3. Review your authority to fire. Without a standing grant, follow [SAFETY](../../SAFETY.md) for the proposed actions. Never enable autonomous combat merely because a visitor arrived.

## Restore power and home defense

Check the [power budget](../../knowledge/mechanics/energy.md). If over capacity, [shed load](offline.md) without disabling your Command Ship. A player may be offline while their Command Ship is still protecting home. Recheck both separately.

- **Fleet away** — if player and Command Ship are online, recall using `structsd tx structs fleet-move --from [key] --gas auto --gas-adjustment 1.5 -- [fleet-id] [home-planet-id]`.
- **Ship offline** — restore 50,000 mW of headroom and two charge, then use `struct-activate`. Confirm the ship is online on station.
- **Ship destroyed** — once the five-block sweep frees the position, rebuild type 1, then start `struct-build-compute` on the new ID straight away. Nothing finishes the build for you. On v0.24.0 the earliest finish is 93 blocks after you start it. Keep defending with surviving units. Reassign links to the replacement.

On v0.24.0, at base shield 25, the first legal raid age is just 18 blocks. At shield 212, range 165 gives 96 blocks. Either can be earlier than the first possible replacement. Recheck work after shield changes.

## Stop the visitor

Home units can reach the front visitor. Inspect its Command Ship, current ambit, health and eligible blockers. Use a ready hull with weapon reach and sufficient charge. Consider which defenders can counter before the volley lands.

```sh
structsd tx structs struct-attack --from [key] --gas auto --gas-adjustment 1.5 -- [attacker-id] [visitor-command-id] primaryWeapon
```

Check the result after each shot. Destroying the visitor’s Command Ship returns its fleet home. Verify the next front because another fleet may be promoted. Restoring home defense closes raid work but leaves the visitor in place.

## Preserve today's production

A visiting fleet blocks mine and refine submissions (`under_raid`). An eligible producer can still activate and compute. Preserve a solution for its original challenge and deadline. Avoid deactivating the rig unless the power is needed, because that cancels the attempt.

After **all** visitors leave, on v0.24.0 query `structsd query structs production-by-player [player-id]` and the rig's `production` view. Check the booking, challenge, first legal height, submission blocker, owner power and ore. If ore was stolen, a refinery proof can still work if ore is replaced before expiry. If the window expired, read the new eligibility before activating again.

## Confirm the outcome

Check committed raid events, player ore, remaining health and location. A successful theft leaves refined Alpha untouched. If any hulls are gone, inspect their defenders and power commitments before rebuilding. A counter-raid exposes your own home and requires its own authorization.

## See Also

- [Defense](../../knowledge/mechanics/defense.md) — Raid exposure and response timing
- [Early Game](../phases/early-game.md) — Why power and refinement matter from the start
- [Resource Rich](resource-rich.md) — Rich targets get attacked; prepare accordingly
- [Guild War](guild-war.md) — When attacks are coordinated
- [Counter-Strategies](../meta/counter-strategies.md) — Read the raider, then answer
- [Team Operations](../meta/team-operations.md) — the Response Order (`autoresponse`) / Standing Automation Grants
