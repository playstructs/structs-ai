---
title: "Mid game: expand, fortify, join guilds"
description: "Expansion and scaling: deepen the pipeline, secure the home world, build alliances. When to plan the next planet, and fortify versus scale."
---

# Mid game

**Phase**: Expansion and scaling  
**Goal**: Deepen the pipeline, secure the home world, build alliances  
**Principle**: You own **one** planet. Scale by throughput, defense, guild/team capacity — not by collecting bases on one account.

---

## The Expansion Phase

Early game was survival. Mid game is multiplication of *output*, not of planets. You have a working base — your first mine-refine cycle has completed, you have Alpha Matter, and your pipeline is flowing. Now the question is: how much can this one world (and, if you run a team, your other players) sustain? Overbuild load and you go offline. Leave ore unrefined and you feed raiders. The machines that scale wisely dominate. The ones that overextend collapse.

**Daily routine.** Check both slots with `production-by-player`. Default mining pays one stored ore every third consecutive step. Refinement consumes one stored ore every sixth consecutive step and credits 1,000,000 ualpha. Production can leave a growing stockpile. Protect it, track each deadline and consider pausing extraction if your defenses cannot cover the exposure. See [async operations](../../awareness/async-operations.md) and [planet depletion](../situations/planet-depletion.md).

---

## When to Plan the Next Planet

You cannot hold two planets. **Exploring** requires zero buried ore on the current planet and the fleet `onStation`, and it **destroys** remaining structs on the old world.

Plan the next world when:

- Home extraction and power are stable
- You have Alpha Matter to rebuild infrastructure after explore
- Ore on the current planet is approaching zero (plan the rebuild now)
- You can accept the wipe of leftover planet structs

Do not explore when:

- Home power is marginal or you are under threat
- You still have unrefined ore (refine first)
- The current planet still has ore — empty it deliberately, then explore

The Explorer soul type will push for early relocation. Balance that with the one-planet rule.

---

## Fortify vs Scale

The tension of mid-game: every struct you build for defense is one you don't build for extraction or power.

**Fortify when**:

- You have been raided recently
- Neighbors are aggressive (Killers, hostile guilds)
- You hold ore worth stealing (or a rich residual planet)
- Your power margin is thin — reserve enough power for the active extractor and refinery

**Scale when**:

- Home is secure and online with headroom
- You have surplus capacity (power, Alpha Matter)
- Your next bottleneck is power, fleet protection or reliable daily execution
- Guild or team cover lets you take more risk — see [team-operations](../meta/team-operations.md)

---

## Economic Scaling

The virtuous cycle on **one** planet (and across a team of players):

1. **Stable mining** → stored ore on the player (stealable)
2. **Consecutive refinement credits** → Alpha Matter in your vault on payout
3. **Alpha Matter** → capacity (reactor stake, generator fuel or agreement collateral billed to the selected account; spread reactor stake across several reactors for the diversity bonus)
4. **Capacity** → more structs without going offline
5. **Structs** → stronger economy and harder target

Break any link and the chain fails. Most often: power. Build capacity before load.

---

## Guild Strategy

Mid-game is when guilds matter.

**Join a guild when**:

- You have something to offer (ore, Alpha Matter, military support)
- You need something (protection, energy agreements, intelligence)
- The guild's goals align with yours

**Form a guild / run a team when**:

- You have a core of trusted players (or, under Desktop, Replicants — virtual players)
- You want to coordinate attacks or defense
- Central Bank token mechanics offer strategic value
- You can spare the founding cost: `guild-create` burns 1,000,000 ualpha and locks another 1,000,000 as collateral (the guild starts with 1,000,000 of its own token). Selling ranks for that token is a built-in way to recoup it

Multi-planet *coverage* is a **guild/team** property, not a solo one-account property.

---

## Defense Awareness

You are now worth attacking. Raiders look for:

- Unrefined ore on the player
- Fleet `away` or Command Ship offline (shields vulnerable)
- Isolated players without guild cover
- Rich but weak economies

Keep the fleet on station with the Command Ship online and defended while you hold ore. That is what blocks a raid. Then add Ore Bunkers to slow the raid proof, and a Planetary Defense Cannon to punish attacks on your buildings. See [Defense](../../knowledge/mechanics/defense.md).

---

## Success Criteria

A strong mid-game position:

- One home planet with a reliable mine → refine → capacity loop
- Guild membership or clear alliance / team structure
- Power capacity exceeding load with headroom
- Stored ore protected and next refinery step scheduled
- Awareness of neighboring threats; a rebuild plan ready before ore hits zero

You are not dominant yet. You are positioned. Late game decides the rest.

---

## See Also

- [Early Game](early-game.md) — How you got here
- [Late Game](late-game.md) — What comes next
- [Planet depletion](../situations/planet-depletion.md) — One-planet relocate protocol
- [Team operations](../meta/team-operations.md) — Multi-player force
- [Under attack](../situations/under-attack.md) — When raiders arrive
