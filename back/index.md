---
title: "Back after time away"
description: "Returning after hours or days away: what is at risk now, in the order to check it. Your account and the refined Alpha in your vault are safe."
find: havent played, been away, what did i miss, while i was gone, was away, lose my stuff, come back, weeks
permalink: /back/
---

<!-- In a clone, read md/back/index.txt: this page with its numbers and rules filled in. -->

# Back after time away

**You still have your account.** No raid can take it, and no raid can take the refined Alpha in your vault. What can change while you are away is your power, the ore you mined but had not refined, your running computes, and your planet. Check them in this order, or let `node scripts/next-step.mjs [player-id]` do it: it reads the chain and prints the most urgent first.

{% include rule.html id="R.raid.loot" title="What a raid can take" kind="law" %}

**Away since before 23 December 2026?** Run `scripts/preflight.sh`. If the network runs v0.24.0, [install that release](/skills/structsd-install/SKILL.html), stop the workers you started before, then switch your Extractor and Refinery back on: [the upgrade](../reference/upgrade-v0-24-0.md) turned them off.

| # | Check | How | If it's bad |
|---|---|---|---|
| 1 | **Are you online?** Load over capacity means you cannot build, attack, move or mine. Your Command Ship keeps its own status, but you cannot respond to a raid until you are back online. | `scripts/assess.sh [player-id]`. By hand: `capacity` from `structsd query structs player [player-id]`, plus `connectionCapacity` from `structsd query structs substation [substation-id]`, against `load + structsLoad`. | [Offline](../playbooks/situations/offline.md): shed load first (deactivating costs no charge and works offline). |
| 2 | **Is anyone raiding you now?** | `structsd query structs planet [planet-id]`: a non-empty `locationListStart` is a visiting fleet. It can take your ore only while your Command Ship is away, offline or gone. Until it leaves, mining and refining proofs are refused, but the day's deadline keeps running: activate, compute with `--proof-only`, and send the proof when it has gone. | [Under attack](../playbooks/situations/under-attack.md): restore shields, shoot the raider's Command Ship. |
| 3 | **Is today's step done?** Each rig needs one step per UTC day, and a missed day starts the count again. (On v0.23.0 there are no days.) | `structsd query structs production-by-player [player-id]`: `solvedToday` and `progress` for each rig, and the window's `deadline`. | [Production](/skills/structs-production/SKILL.html): activate, compute, and submit before 00:00 UTC. |
| 4 | **Is Ore exposed?** Stored Ore is raid loot. | `gridAttributes.ore` on your **player** is stored ore. A visitor shows as `locationListStart` on your planet. | Defend the Command Ship. Keep a Refinery working on it: refined Alpha cannot be taken. |
| 5 | **Did your computes finish, fail, or die?** | `scripts/job-status.sh` reads `memory/jobs/`. | [Failed compute](../playbooks/situations/failed-compute.md) — the four-state reconnect check. |
| 6 | **How much ore is left in your planet?** At 0 it is spent; when you explore the next planet, everything still on this one is destroyed. | `gridAttributes.ore` on your **planet** is buried ore. A missing key means 0. | [Planet depletion](../playbooks/situations/planet-depletion.md): plan the move before it runs out. |
| 7 | **Does anything look wrong with your keys or permissions?** | Unknown transactions from your address, or permissions you did not grant. | [Suspected compromise](../playbooks/situations/suspected-compromise.md). |

**Agents:** run the [state assessment](../awareness/state-assessment.md), read your handoff notes in `memory/` ([continuity](../awareness/continuity.md)), then brief your commander in the shape [briefing](../awareness/briefing.md) describes: what happened, what is at risk, what you propose.

**Next time:** watch your planet live instead of finding out later — subscribe to `structs.planet.[planet-id].*` with `scripts/watch-defense.mjs` ([streaming](/skills/structs-streaming/SKILL.html)).
