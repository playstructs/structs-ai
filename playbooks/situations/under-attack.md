---
title: "Under attack: immediate response protocol"
description: "Hostile action against your territory. Act in priority order: check power, deny the prize, stop the raid. Panic loses more than the attacker takes."
find: my planet was raided, raided, being raided, being attacked, attacked
---

# Under attack: immediate response protocol

A visitor can block production and trading even when it cannot steal ore. Act on arrival. A raid takes all the defender's stored ore at execution, including zero. Direct fire can destroy structures separately.

## Immediate Response Protocol

1. Read the active planet, owner, home fleet and first visitor at one committed height. Check `Planet.locationListStart` and the player's stored `gridAttributes.ore`.
2. Read `structsd query structs raid-work [visiting-fleet-id]`. A `waiting` job already has a challenge. Compare `height` and `firstLegalHeight`. An `eligible` attacker may already have a valid solution. A `closed` opening can become vulnerable if your Command Ship goes down.
3. Review your authority to fire. Without a standing grant, follow [SAFETY](../../SAFETY.md) for the proposed actions. Never enable autonomous combat merely because a visitor arrived.

## Restore power and home defense

Check the [power budget](../../knowledge/mechanics/power.md). If over capacity, [shed load](offline.md) without disabling your Command Ship. A player may be offline while their Command Ship is still protecting home. Recheck both separately.

- **Fleet away** — if player and Command Ship are online, recall using `structsd tx structs fleet-move --from [key] --gas auto --gas-adjustment 1.5 -- [fleet-id] [home-planet-id]`.
- **Ship offline** — restore 50,000 mW of headroom and two charge, then use `struct-activate`. Confirm the ship is online on station.
- **Ship destroyed** — once the five-block sweep frees the position, rebuild type 1 and query the new ID’s `build-work`. Earliest eligibility is 93 blocks after initiation. Keep defending with surviving units. Reassign links to the replacement.

At base shield 25, the first legal raid age is just 18 blocks. At shield 212, range 165 gives 96 blocks. Either can be earlier than the first possible replacement. Recheck work after shield changes.

## Stop the visitor

Home units can reach the front visitor. Inspect its Command Ship, current ambit, health and eligible blockers. Use a ready hull with weapon reach and sufficient charge. Consider which defenders can counter before the volley lands.

```sh
structsd tx structs struct-attack --from [key] --gas auto --gas-adjustment 1.5 -- [attacker-id] [visitor-command-id] primaryWeapon
```

Check the result after each shot. Destroying the visitor’s Command Ship returns its fleet home. Verify the next front because another fleet may be promoted. Restoring home defense closes raid work but leaves the visitor in place.

## Preserve today's production

A visiting fleet blocks mine and refine submissions (`under_raid`). An eligible producer can still activate and compute. Preserve a solution for its original challenge and deadline. Avoid deactivating the rig unless the power is needed, because that cancels the attempt.

After **all** visitors leave, query `structsd query structs production-by-player [player-id]` and the rig's `production` view. Check the booking, challenge, first legal height, submission blocker, owner power and ore. If ore was stolen, a refinery proof can still work if ore is replaced before expiry. If the window expired, read the new eligibility before activating again.

## Confirm the outcome

Check committed raid events, player ore, remaining health and location. A successful theft leaves refined Alpha untouched. If any hulls are gone, inspect their defenders and power commitments before rebuilding. A counter-raid exposes your own home and requires its own authorization.

## See Also

- [Defense](../../knowledge/mechanics/defense.md) — Raid exposure and response timing
- [Early Game](../phases/early-game.md) — Why power and refinement matter from the start
- [Resource Rich](resource-rich.md) — Rich targets get attacked; prepare accordingly
- [Guild War](guild-war.md) — When attacks are coordinated
- [Counter-Strategies](../meta/counter-strategies.md) — Beating the Killer and other aggressors
- [Tempo](../meta/tempo.md) — When to counter-raid
- [Team Operations](../meta/team-operations.md) — the Response Order (`autoresponse`) / Standing Automation Grants
