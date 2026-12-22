---
title: "Guild war: coordinated conflict"
description: "Coordinated conflict between guilds: combined arms, target prioritisation, economic warfare, and coordinating with allies."
---

# Guild war: coordinated conflict

**Situation**: Coordinated conflict between guilds  
**Goal**: Cripple enemy economy, protect allies, achieve strategic objectives  
**Principle**: Combined arms beat solo play. Target the weak link. Economic warfare wins wars.

---

## Coordinated Conflict

Guild war is not a raid. It is sustained, multi-player, multi-planet conflict. Solo tactics fail. The guild that coordinates—target selection, timing, economic pressure—prevails. The one that fights as individuals loses.

---

## Combined Arms Strategy

Coordinate scouts, combat pilots, home defenders and energy operators around specific approved objectives. A player can spend charge only once in a block. Each current weapon takes one target, so verify every volley and wait for the owner's charge to recover. Players have independent charge bars, but the destination's visitor capacity still limits who can participate.

## Target Prioritization

- Read stored `gridAttributes.ore` on the player and confirm the active home planet. A planet with zero buried ore can remain vulnerable until the owner explores.
- Check visitor count against `1 + locationListExtra`. A foreign fleet occupies a visitor slot even when its commander intends to help. The default allows one visitor.
- Only the front visitor can complete a raid. Check `raid-work` for the specific fleet, opening and live first legal height. A defending Command Ship online at home blocks settlement.
- Decide whether the ore offsets your home exposure, possible hull loss and the cost of clearing blockers. Avoid leaving valuable stored ore unprotected.

## Economic Warfare

An occupied queue blocks production submissions and personal depot trades. Computation can continue through a blockade and the original production deadline still applies. Destroying a producer erases its streak. Attacks can target built generators and refineries. Reactors and agreements are outside struct combat.

A connected depot takes one station share and needs four times each stocked hull's passive draw. A station shortage halts trades and exposes inventory to sabotage. Review the effect on allies before moving any connection. Sabotage is irreversible and requires a separate Tier 2 decision.

## Coordination with Allies

Share height-stamped observations, target IDs, retreat conditions and power commitments under the commander's authorization. Verify the actual queue and weapon reach before promising support. A visiting fleet at an ally's home can obstruct their production. Home fleet support, replacement power and agreed limits may be more useful than an extra visitor.

## When to Negotiate Peace

Fight until:

- **Objectives achieved**—you've crippled their economy, recovered ore or met a negotiated condition
- **Stalemate**—both sides are bleeding; neither can win
- **Cost exceeds benefit**—the war is draining you more than it's hurting them
- **External threat**—a third guild or depletion makes peace rational

Peace from strength is favorable. Peace from weakness is surrender. Know which you're offering.

---

## See Also

- [Under Attack](under-attack.md) — When guild war comes to your territory
- [Mid Game](../phases/mid-game.md) — Guild formation and positioning
- [Late Game](../phases/late-game.md) — Guild politics at endgame
- [Resource Rich](resource-rich.md) — Guild wars often fight over abundance
- [Counter-Strategies](../meta/counter-strategies.md) — Countering enemy soul types in formation
- [Tempo](../meta/tempo.md) — Initiative in coordinated conflict
