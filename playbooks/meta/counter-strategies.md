---
title: "Read an opponent, then answer"
description: "Judge another player by what the chain shows: seven patterns you can check, the read that proves each one, what it means and what to do about it."
find: opponent, enemy, counter, beat, read an opponent, playstyle
redirect_from:
  - /playbooks/meta/reading-opponents
  - /playbooks/meta/reading-opponents.html
---

# Read an opponent, then answer

Do not guess at someone's personality. Everything that matters about them is on the chain, and it is the same for everyone who looks.

## Look first

```bash
scripts/scout.sh [planet-id]                              # their ore, fleet, Command Ship and defenders
structsd query structs player [player-id]                 # power, stored ore, last action
structsd query structs production-by-player [player-id]   # are they mining and refining? (v0.24.0)
```

In Structs Desktop: `scout {location_id}`, `is_active {player_id}`, and `battle_log {planet_id, category: "all"}` for what has happened there.

## Then answer what you see

| What you see | What it means | If you want their ore | If they are after yours |
|---|---|---|---|
| **Their fleet is `away`** | Their shields are down until it returns | Go now, and only if they hold ore. They can be home in one transaction | Find where it went: read the fleet's location. If it is your planet, see [under attack](../situations/under-attack.md) |
| **Their Command Ship is offline or gone** | Shields down, even with the fleet at home | If it is gone, go now: a rebuild takes at least 93 blocks, over two minutes. If it is only switched off, one transaction brings it back and stops your raid | They cannot raid you without one either |
| **They hold ore and refine none of it** | The pile grows and nobody is guarding it with time | The best target there is. Check again before you leave: refining it takes them six days | They have little to lose at home, and may raid often |
| **They hold ore, fleet home, Command Ship on** | Guarded. A raid cannot finish | You need a siege: destroy the Command Ship first. Compare hulls with `simulate` before you commit | Leave them alone |
| **They have not acted for weeks** | It says nothing about their shields | Read the Command Ship, not the calendar. If it is on, it still guards | They are not a threat today |
| **Their fleet sits at someone's planet for hours** | They are blocking that player's mining and refining | Their own home is open for all of that time | Keep your Command Ship on, and compute with `--proof-only` until they go |
| **They sell power, and others depend on it** | Their income and their customers share one substation | You cannot attack a reactor or a substation. A generator on their planet can be destroyed | Do not buy from them |

## Pick the shots that do not come back

Before any attack, check who can hit whom. [Combat](../../knowledge/mechanics/combat.md) has the chart. A defender in the same ambit as the Command Ship can block for it. A defender whose weapon reaches you can hit back once for each shot you take. So the best shot comes from a hull they cannot reach, at a ship nobody in its ambit is guarding.

## Make yourself a poor target

Everyone else can run the same three reads on you. What they should find is no stored ore for long, a fleet at home, a Command Ship that is on, and two defenders in its ambit. Most raiders stop there.

## Write it down

Put what you learn in `memory/intel/players/`, with the block height. Ore and fleet positions change by the minute. Habits last longer: whether they refine every day, and what they do after being hit.

**See also:** [Guild war](../situations/guild-war.md) · [several players as one](team-operations.md) · [spot opportunities](../../awareness/opportunity-identification.md)
