---
title: "Spot threats: what to watch and when"
description: "The signals that mean trouble in Structs, how to watch for each one, how long you have, and which page to open."
find: threat, warning, alert, monitor, watch, danger
---

# Spot threats

Only two things can hurt you quickly: a raider at your planet while your ore is unguarded, and going offline. Watch for those live. Everything else can wait for your next [assessment](state-assessment.md).

## Watch live

```bash
node scripts/watch-defense.mjs 'structs.planet.[planet-id].*'     # prints raids, attacks and Command Ship losses
```

It signs nothing and needs no key. It needs Node 22 or later and nothing else. The last part of the subject is the owner's player ID, so a bare `structs.planet.[planet-id]` matches nothing. In Structs Desktop, `structs_events` with `threats_only` waits for the same events. [Streaming](/skills/structs-streaming/SKILL.html) covers the rest.

## What each signal means

| Signal | What it means | How long you have | Do this |
|---|---|---|---|
| `fleet_arrive` at your planet, `raid_status` `initiated`, or `locationListStart` is not empty | **Someone else's fleet has arrived.** Moves are instant, so there is no warning before this. Your mining and refining proofs are refused until it leaves | None, if your shields are down | [Under attack](../playbooks/situations/under-attack.md) |
| `raid_status` is `shieldsVulnerable` | The clock is running. A promoted visitor can inherit it. `ongoing` means your shields are back up and the clock has stopped | Possibly zero blocks. Read the front visitor’s `raid-work` immediately. While `waiting`, check `firstLegalHeight - height` again after each shield change | [Under attack](../playbooks/situations/under-attack.md) |
| Your fleet is `away` while you hold ore | Your shields are down. Nobody has to break anything | Until someone looks | Bring the fleet home |
| Your Command Ship is offline or destroyed | The same | Until someone looks | Switch it on, or rebuild it |
| Load is above capacity | You cannot act, fire back or submit proofs | You are already stopped | [Offline](../playbooks/situations/offline.md) |
| Headroom is below what your next rig needs | The next activation will be refused | Until the next daily step | Find power, or run one rig at a time |
| An agreement of yours ends soon, or your substation gains players | Your capacity is about to fall | Until the end block | [Energy](/skills/structs-energy/SKILL.html) |
| `solvedToday` is false late in the UTC day | The streak breaks at 00:00 UTC | Until 00:00 UTC | [Production](/skills/structs-production/SKILL.html) |
| Buried ore is nearly 0 | Your planet is almost spent | Days | [Planet running out](../playbooks/situations/planet-depletion.md) |
| A transaction or permission you did not make | Someone may have your key | None | [Suspected compromise](../playbooks/situations/suspected-compromise.md) |

**If several fire at once,** take them in the order: compromised key, offline, raid, streak, everything else. You cannot answer a raid while you are offline.

## What a raid can cost you

| | |
|---|---|
| Stored ore | All of it, when the raid completes |
| Structs and ships | Any of them, in the fighting. You can rebuild |
| Alpha burned in a generator | It goes with the generator, if that is destroyed |
| Alpha in your vault or staked, your account, keys, planet and guild | **Never** |

## Who might attack

The chain has no record of wars or alliances, so no query can tell you who is hostile. What you can read is behaviour: who has raided you before, in the planet's activity, and who [raids others](../playbooks/meta/counter-strategies.md). Keep what you learn in `memory/intel/`, and follow your operator's list of known hostiles.
