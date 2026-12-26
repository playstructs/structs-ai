---
title: "Defense card: ore, shields, posture"
description: "The survival card: what an attacker can actually take, what stops them, and the minimum defensive posture that keeps your ore yours."
find: planet safe, safe when i sleep, safe overnight, protect my planet
redirect_from:
  - /patterns/decision-tree-resource-security
  - /patterns/decision-tree-resource-security.html
---

# Defense

The survival card — what an attacker can actually take from you, what stops them, and the minimum posture that keeps you safe. For the full system — ambit targeting matrices, damage and evasion formulas, siege doctrine, attack resolution order — see [Combat](combat.md). For workflows (setting defenders, running attacks and raids) see the [structs-combat skill](/skills/structs-combat/SKILL.html).

**Raids steal ore. That's it. Your account is never at risk from raids.** [FAQ](/play/faq)

| Asset | At risk from a completed raid? |
|-------|--------------------------------|
| Stored ore (`storedOre` on the **player**) | **Yes — all of it.** The only raid loot. |
| Structs | Combat during the window can destroy them. Rebuild cost, not account damage. Raid completion itself does not delete structs. |
| Fleet | Attacker's Command Ship dying *away* = `attackerDefeated`. Defenders are killable in combat. |
| Account / wallet / keys / planet / guild membership | **Never.** The chain has no such rule. |

---

## The two rules that decide everything

**1. Stored ore is exposed until the payout step.** The final refinement credit consumes one ore and mints Alpha in the player vault. Progress alone leaves the ore available to a raider. The default schedule needs six consecutive daily credits per ore. Start as soon as you have stored ore, an available booking and power.

**2. Keep the fleet on station and the Command Ship online.** A missing or away fleet, or a missing, destroyed or offline Command Ship, puts your shields down. The shield number sets how quickly the raid target gets easier. While the shields are up, no raid can finish, whatever that number is.

<div data-tool="gate"><p><strong>Can your planet be raided now?</strong> In a browser, this checks your own planet. Your stored ore is exposed while your fleet is away or your Command Ship is offline or missing.</p></div>

## Two traps in rule 2

Overload can leave the Command Ship online while disabling your response, including attacks, defender actions and reactivation. Check your [power budget](energy.md) and the actual struct flag separately. Player inactivity alone tells you neither.

Sending your fleet away puts your shields down. An active planet with no buried ore still exposes its owner’s stored ore until exploration completes it. Check both the player and planet at one height.

## Minimum defensive posture

In priority order. The first two are worth more than everything below them combined.

1. **Keep the daily refinement streak going.** Activate when stored ore is available. Verify the payout at the final step. Budget for the full time your ore remains exposed.
2. **Keep the Command Ship online and the fleet on station.** Keeps shields up. Watch capacity headroom too: going over capacity does not switch the Command Ship off (only deactivation or destruction does), but an offline player cannot reactivate it, assign defenders or fire back.
3. **Assign same-ambit defenders** to the Command Ship — those are the only ones that can *block* damage aimed at it.
4. **Spread cross-ambit defenders** for counter coverage against attackers your same-ambit structs cannot reach.
5. **Ore Bunker** (raises planetary shield / raid PoW — does not vault ore) and a **PDC** (1 per player) for return fire when a struct on your planet is attacked. It does not fire for attacks on your fleet or Command Ship.

---

## Defenders: block vs. counter

Assign a built, online fleet unit to a different surviving target in its fleet or a planetary struct at the fleet’s location. A tradable hull (types 2–13) accepts up to 64 incoming assignments. Assignments survive fleet movement. Out-of-range defenders are skipped and can act again when back in range. Check the protected ID after destruction or a sale.

| | Block | Counter-attack |
|---|---|---|
| Ambit requirement | Defender must be in the **same ambit as the protected struct** | Independent of the protected struct's ambit, but the defender's weapons must be able to reach the **attacker's** ambit |
| Effect | Soaks a hit meant for the protected struct | Deals damage back to the attacker |
| Frequency | First eligible blocker takes the volley | **Once per `struct-attack` invocation**, per struct |
| Also requires | Shot not evaded; weapon is blockable; defender struct online **and its owner online** | Counterable weapon, both hulls alive, countering struct and owner online, attacker within reach |

Each eligible guard counters once while the attacker survives. The target can also counter if it survives and meets the same readiness and reach checks. Three guards can therefore cost an attacker up to four counters. **Defenders never take counter damage.** A fleet struct that is `away` cannot defend anything at its home planet.

Counter damage comes from two per-type fields — `counterAttackSameAmbit` and `counterAttack` — and is typically **1**. Treat counters as a backstop, not a damage plan: an attacker striking from an ambit none of your structs can reach takes no counter at all.

---

## Planetary defenses

| Struct | Effect |
|--------|--------|
| Planetary Defense Cannon (type 19, `PDC`) | Deals 1 damage to the surviving attacker after a counterable attack on a planetary struct, even on an evade or block. The cannon and its owner must be online when it fires. Fleet targets and Mobile Artillery attacks do not trigger it. |
| Jamming Satellite (type 17, `Jamming Sat.`) | An online satellite gives the owner’s planetary structs a one-in-three chance to evade **guided** fire on that planet. Source and target ambit are irrelevant. **Unguided ordnance passes through untouched.** The limit is one per player, so the chance does not stack. |

The interceptor needs the planet owner online. Unit `signalJamming` protects only the fleet hull that carries it.

---

## Reading a raid against you

| Status | What it means for you |
|--------|----------------------|
| `initiated` | A visitor is at the front. Mine and refine submissions and personal depot trades are blocked until the queue clears. |
| `shieldsVulnerable` | Your shields are down and the clock is running. Restore the Command Ship online with the fleet on station to reset it. |
| `ongoing` | You restored shields mid-raid. Completion is blocked. |
| `raidSuccessful` | You lost **all** stored ore. Nothing else. |
| `attackerDefeated` | The raider's Command Ship died while away; their fleet went home. |
| `attackerRetreated` | They withdrew. |
| `demilitarized` | The planet was completed: its owner explored away once its buried ore reached 0, and each visiting fleet was sent home. You cannot explore away from a raid while ore is still buried. |

A destroyed Command Ship can be rebuilt with type 1 once the sweep frees the position. Query the replacement’s `build-work` and use its own challenge. The earliest possible restoration is five cleanup blocks plus 93 blocks to eligibility for range 160. Confirm the replacement is online, then reassign defenders.

<a id="the-four-minute-clock"></a>
## Read the response window in blocks

Query `structsd query structs raid-work [visiting-fleet-id]` for the planet’s front visitor. The clock starts once that visitor is present and your shields are down. A promoted visitor can inherit the clock. While `waiting`, compare `firstLegalHeight` with `height`. An eligible visitor may already have the required score. At the base shield of 25 the first legal age is 18 blocks. A shield of 212 yields work range 165 and first legal age 96. A shield change can move this height in either direction. Respond to the arrival immediately. See [the work states](combat.md#what-a-raid-does).

## Under attack right now

Follow [the response procedure](../../playbooks/situations/under-attack.md). Restore power, recall a ready fleet and protect or rebuild the Command Ship. Destroying the visitor’s Command Ship sends its fleet home. Check for another visitor before submitting production.

A blockade leaves the daily challenge and original deadline intact. Activation and computation are possible. Preserve a valid solution. Recheck `production`, the queue, ore, power and deadline before submitting. Deactivation cancels the attempt and reactivation changes the challenge.

## See Also

- [Combat](combat.md) — full mechanics: ambit matrices, damage and evasion formulas, attack resolution, siege doctrine
- [Planets](planet.md) — shields, `blockStartRaid`, ore depletion
- [Struct types](../entities/struct-types.md) — per-type HP, counter values, and defensive properties
- [Spot threats](../../awareness/threat-detection.md) — spotting an attack forming before it lands
