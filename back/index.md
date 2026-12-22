---
title: "Back after time away"
description: "Returning after hours or days away: what is at risk now, in the order to check it. Your account and the refined Alpha in your vault are safe."
permalink: /back/
---

<!-- In a clone, read md/back/index.txt: this page with its numbers and rules filled in. -->

# Back after time away

**You still have your account.** No raid can take it, and no raid can take the refined Alpha in your vault. What can change while you are away is your power, the ore you mined but had not refined, your running computes, and your planet. Check them in this order.

{% include rule.html id="R.raid.loot" title="What a raid can take" kind="law" %}

**Away since before 23 December 2026?** The network was due to [upgrade to v0.24.0](../reference/upgrade-v0-24-0.md) then. Afterwards your Extractor and Refinery stay off until you switch them on.

| # | Check | How | If it's bad |
|---|---|---|---|
| 1 | **Are you online?** Load over capacity means you cannot build, attack, move or mine. Your Command Ship keeps its own status, but you cannot respond to a raid until you are back online. | `structsd query structs player [player-id]` — compare `capacity + capacitySecondary` with `load + structsLoad`. Or `scripts/assess.sh [player-id]`. | [Offline](../playbooks/situations/offline.md): shed load first (deactivating costs no charge and works offline). |
| 2 | **Is anyone raiding you now?** | `structsd query structs planet [planet-id]`: a non-empty `locationListStart` means a raider's fleet heads your planet's raid queue — a raid is live, and mining and refining are paused. Empty means no raid. | [Under attack](../playbooks/situations/under-attack.md): restore shields, shoot the raider's Command Ship. |
| 3 | **Is Ore exposed?** Stored Ore is raid loot. | `gridAttributes.ore` on your **player** is stored ore. A visitor shows as `locationListStart` on your planet. | Defend the Command Ship. Keep a Refinery working on it: refined Alpha cannot be taken. |
| 4 | **Did your computes finish, fail, or die?** | `scripts/job-status.sh` reads `memory/jobs/`. | [Failed compute](../playbooks/situations/failed-compute.md) — the four-state reconnect check. |
| 5 | **How much ore is left in your planet?** At 0 it is spent; when you explore the next planet, everything still on this one is destroyed. | `gridAttributes.ore` on your **planet** is buried ore. A missing key means 0. | [Planet depletion](../playbooks/situations/planet-depletion.md): plan the move before it runs out. |
| 6 | **Does anything look wrong with your keys or permissions?** | Unknown transactions from your address, or permissions you did not grant. | [Suspected compromise](../playbooks/situations/suspected-compromise.md). |

**Agents:** run the [state assessment](../awareness/state-assessment.md), read your handoff notes in `memory/` ([continuity](../awareness/continuity.md)), then brief your commander in the shape [briefing](../awareness/briefing.md) describes: what happened, what is at risk, what you propose.

**Next time:** watch your planet live instead of finding out later — subscribe to `structs.planet.[planet-id].*` with `scripts/watch-defense.mjs` ([streaming](/skills/structs-streaming/SKILL.html)).
