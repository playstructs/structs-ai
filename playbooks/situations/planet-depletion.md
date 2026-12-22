---
title: "Situation: Planet running out of ore"
description: "Plan for the final extraction and any remaining refinery credits. How to diagnose it and how to plan the handoff to your next base."
---

# Planet running out

**Triggers** include low buried ore, a final extraction payout or a planet with zero buried ore.

Remember: **one planet per player**. Exploring a subsequent planet destroys the current one
(structs gone; visiting fleets scatter). It is a deliberate act (Tier 1 in [Safety and approval](../../SAFETY.md)) — see
[planets & fleet](/skills/structs-planets-fleet/SKILL.html).

## 60-second diagnosis

```
structsd query structs planet [planet-id]     # remaining ore / status
```

- **Ore low but present** → keep mining and refining, and plan the rebuild: power, slots and charge. There is nothing to scout. Exploring creates your next planet, always with 5 ore and the same slots.
- **Ore exhausted (0 buried)** → you may explore once the fleet is `onStation`. The planet stays `active` until you do; exploring is what marks it `complete`.

## Do this, in order

1. Read `production-by-player` and the current planet. Track remaining buried ore, stored ore and both progress counters separately.
2. Finish extraction as planned. The default third consecutive mining credit produces one stored ore. Confirm zero buried ore before attempting a move.
3. Protect stored ore and complete any feasible refinery payout. The default sixth consecutive refinery credit consumes one ore. Verify the vault payment. Completing a planet need not mean the refinery is finished.
4. Recall the fleet if it is away. Assess replacement power and the effects of losing existing planetary defenses.
5. Explore only with approval. Surviving stored ore remains on the player. Planetary structs and their production streaks are lost. Rebuilding cannot give the same player another credit in an already solved operation that window.
6. Confirm the new home and fleet, rebuild and explicitly activate each eligible producer. Use the [early-game schedule](../phases/early-game.md) as a guide.

## Stop / escalate

- Don't explore “early” to keep production continuous — the chain forbids it, and a mistaken
  explore wipes the base.
- Don't abandon with unrefined ore still stored — refine or accept the theft risk consciously.
- Relocation into contested space → check [threat detection](../../awareness/threat-detection.md) first.

## See also

- Mechanics: [planet](../../knowledge/mechanics/planet.md) · [fleet](../../knowledge/mechanics/fleet.md)
- Skills: [planets & fleet](/skills/structs-planets-fleet/SKILL.html) · [production](/skills/structs-production/SKILL.html)
