---
title: "Set priorities: what to do first"
description: "Survival, security, economy, expansion, dominance: the order to work in when everything wants attention, how much to spend on each, and when to wait."
find: priority, priorities, what should i do first, what next, tempo, economy of force
redirect_from:
  - /playbooks/meta/tempo
  - /playbooks/meta/tempo.html
  - /playbooks/meta/economy-of-force
  - /playbooks/meta/economy-of-force.html
---

# Set priorities

Work down this list. Fix the first row that is failing, then start again from the top.

| | Tier | Ask | If the answer is no |
|---|---|---|---|
| 1 | **Survival** | Am I online, and are my keys my own? | [Offline](../playbooks/situations/offline.md), [suspected compromise](../playbooks/situations/suspected-compromise.md) |
| 2 | **Security** | Is my fleet home, my Command Ship on, and nobody visiting? | [Under attack](../playbooks/situations/under-attack.md) |
| 3 | **Economy** | Has each rig done today's step? | [Production](/skills/structs-production/SKILL.html) |
| 4 | **Expansion** | Do I have the power and Alpha for what I want next? | [Energy](/skills/structs-energy/SKILL.html), then [build](/skills/structs-building/SKILL.html) |
| 5 | **Dominance** | Is there a target worth leaving home for? | [Opportunities](opportunity-identification.md) |

**A higher tier comes first, but it does not stop the lower ones.** Holding ore is not a reason to stop refining. It is the reason to keep going: refining is what makes ore safe, and it takes six daily steps.

## Two things in the same tier

- **Survival:** power before anything else. You cannot do the rest without it.
- **Security:** a fleet at your planet before one that might come.
- **Economy:** if you can power only one rig at a time, refine first, then mine. On v0.24.0 a rig stops drawing once its step lands, so both usually fit in one day.
- **Expansion:** power before anything that uses it. A build reserves its draw from the moment you start.
- **Dominance:** the target that leaves your own ore open for the shortest time.

## Spend as little as each job needs

- **Size your defense to the ore you hold, not to your fears.** A fleet at home with its Command Ship on is most of it, and costs 50 W. Add same-ambit defenders next. An Ore Bunker draws 750 W, more than a working rig, and only buys time.
- **One cannon is the limit**, and it does not protect the Command Ship or stop a raid.
- **A raid costs you your guard for as long as you are away.** For one ore, that is rarely worth it if you hold two.
- **Do not build for a planet you are about to leave.** Exploring destroys everything on it.

## Do it now, or wait

| Job | When |
|---|---|
| Start a build | As soon as you have the slot, the charge and the watts. The proof gets easier as the build ages |
| Finish a build or a raid | When `build-work` or `raid-work` says it is eligible |
| Mine or refine, on v0.24.0 | Early in the UTC day. The work never gets easier, and it expires at 00:00 UTC |
| Mine or refine, on v0.23.0 | Late. The proof gets easier for hours, and there is no deadline |
| Restore your Command Ship | This second |
| Explore the next planet | Once your buried ore is 0 and your stored ore is refined. There is nothing to race for |
| Spend Alpha you do not need today | Wait. Nobody can take it from your vault |

**Waiting for one job is time for another.** While a build ages you can solve today's steps, and while a proof runs you can scout. Only signing is one at a time.

## Decide quickly

Ask the chain instead of reasoning about it. `scripts/power-budget.sh [player-id] --type 14`, `build-work`, `raid-work` and Desktop's `preview` and `simulate` each answer in a second. If the answer is no, take the next thing on the list.
