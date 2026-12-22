---
title: "Early game: survive and start the pipeline"
description: "From first exploration to the first Alpha payout. Schedule construction, book production, defend stored ore and budget power."
---

# Early game

Your first goal is a repeatable daily routine that protects stored ore until the refinery pays out. Start by reading the player's current planet, fleet, grid and production slots. Budget for construction and active production separately.

> **Is the network on v0.23.0?** `scripts/preflight.sh` tells you. That release has no `build-work`, `production` queries, daily windows or Fleet Depots. Build and mine with [Hour 1's steps for v0.23.0](../../new/hour-1.md#on-v0230-steps-5-and-6); the priorities below still hold.
{: .cx-note }

## The Critical Window

With no stored ore, the earliest default route to a first payout takes **eight consecutive production windows**. Mine in windows one through three. Once the first ore credit commits, start refining in that same third window if there is time. The sixth consecutive refinery step then falls in window eight. This is an example using default rules and no interruptions. Check the chain's actual deadline and progress before scheduling any work.

```sh
structsd query structs production-window
structsd query structs production-by-player "$PLAYER_ID"
```

## Build Order

### Phase 1: Resource Pipeline

1. **Command Ship** (type 1, 50 W). Confirm the fleet is on station and its Command Ship is online after first exploration. Rebuild a missing ship only after verifying the slot and destruction cleanup. The build range is 160.
2. **Ore Extractor** (type 14, 500 W). Initiate in an empty land or water slot with buried ore available. Check `build-work` for the individual struct's timing. Complete construction and explicitly activate the built extractor.
3. **Ore Refinery** (type 15, 500 W). Reserve another compatible slot. Build it while the extractor progresses if power and charge permit. A completed refinery waits offline until you have stored ore and explicitly activate it.

Initiation reserves build draw. Completion releases it. A producer books its passive draw only during an active attempt. With 25 W base load and a 50 W Command Ship, one active rig needs 575 W total. Both active rigs need 1,075 W before any additional load. When headroom is tight, credit one step and verify its released draw before activating the other rig.

Start [daily production](#phase-4-production-cycle) as soon as the first producer is ready. Defenses and fleet expansion can proceed alongside production.

### Phase 2: Defense

| Type | Draw | Use |
| --- | --- | --- |
| 16 Orbital Shield Generator | 200 W | Raises displayed shield, affecting raid work |
| 17 Jamming Satellite | 600 W | Helps planetary targets evade guided ordnance |
| 19 Planetary Defense Cannon | 600 W | Hits back for 1 when someone attacks a struct on your planet. It does not stop a raid or protect the Command Ship |

Protect the Command Ship and keep the home fleet on station while ore is exposed. A visiting fleet can block production submissions even with shields up. Secure the area and check the current attempt before resuming.

### Phase 3: Fleet

Pick ships for the threats you actually face. Check [struct types](../../knowledge/entities/struct-types.md) for slot requirements and draw. An online, eligible fleet ship can defend another ship in the same fleet or a planetary struct at its location. Use `struct-defense-set [defender-id] [command-ship-id]` for a suitable defender. Confirm the assignment, power and location after movement.

If you have guild tokens, compare your build plan with a [Fleet Depot quote](../../knowledge/mechanics/fleet-depot.md). A purchase delivers an online ship. Check the additional draw immediately.

### Phase 4: Production Cycle

1. Check the current window, remaining ore, charge, projected headroom and `solvedToday` for each operation. Look up the individual producer if the player's slot is unbound.
2. Activate an eligible, idle rig. Wait for the activation to commit. Read `production [struct-id]` for the challenge, first legal height and exclusive deadline.
3. Use the [production skill](/skills/structs-production/SKILL.html) to solve and submit the step before rollover. Extraction needs buried ore and refining needs stored ore at activation and submission. Each operation can earn one credit per player per window.
4. Confirm committed success, production step credit and any payout separately. Each credited rig goes offline and releases draw. Activate again in the next window. Missing a window breaks that operation's streak.

### Total Power Budget

Reserve capacity for the next active rig before adding permanent load. Use the projected player query directly. Expired jobs have already released their effective draw. Check your share whenever a substation adds another player or depot.

## Power Discipline

If power falls short, pause expansion and follow the [offline recovery playbook](../situations/offline.md). Deactivating a producer cancels the attempt. Reactivation creates a different challenge. Verify the existing booking before cancelling work that could still finish in time.

Once the first Alpha reaches your vault, consider a reactor infusion if the operator approves. At 4% commission one gram supplies 960 W to the owner before any diversity bonus. Keep liquid reserves for other commitments.

## What Not to Do

- Do not count an intermediate step or a transaction hash as income.
- Do not leave home to raid without assessing the stored ore at risk.
- Do not switch guilds without checking the replacement substation and your own capacity.
- Do not explore a replacement planet without accounting for every planetary structure and streak you will lose.

## Success Criteria

- Fleet on station, Command Ship online and defense coverage verified.
- Both producers built. Each is either idle with a known reason or has a tracked attempt.
- First refinement payout confirmed in the vault and remaining stored ore protected.
- Power and charge available for the next window, with an explicit plan for blockers.

## Canonical Build Sequence (timing reference)

Assume default rules, no stored ore, no interruptions and an eligible refinery by the first extraction payout.

| Window | Extraction | Refinement |
| --- | --- | --- |
| 1–2 | Earn one credit in each window | Build the refinery if power allows |
| 3 | Step 3 credits one stored ore | Activate after the ore credit and earn step 1 before rollover |
| 4–7 | Continue if you can defend additional stored ore | Earn steps 2–5 in order |
| 8 | Check the current mining slot independently | Step 6 consumes one ore and credits 1,000,000 ualpha to the player vault |

A missed deadline, loss of stored ore or destroyed producer can change this plan. Requery the actual slots before each session.

## See Also

- [Mid Game](mid-game.md) — What comes next
- [Async Operations](../../awareness/async-operations.md) — Background PoW, pipeline strategy
- [Resource Scarce](../situations/resource-scarce.md) — When early game goes wrong
- [Tempo](../meta/tempo.md) — Why build order matters
- [Economy of Force](../meta/economy-of-force.md) — Allocating limited early resources
