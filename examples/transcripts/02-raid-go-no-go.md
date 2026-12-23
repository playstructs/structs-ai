---
title: "Transcript 02 — Raid Go/No-Go"
description: A full transcript of deciding whether to raid a neighbour for ore. The agent scouts before committing, and a variant covers dormant targets.
---

# Transcript 02 — Raid Go/No-Go

This example uses illustrative IDs and readings. Run the [intel](/skills/structs-intel/SKILL.html) and [combat](/skills/structs-combat/SKILL.html) checks against the current chain before committing your fleet.

**Commander** — Is planet `2-117` worth raiding? Scout only.

**Agent** — I’ll check the target and our own exposure at one height.

```sh
structsd query structs planet 2-117 -o json
structsd query structs player 1-204 -o json
structsd query structs fleet 9-204 -o json
structsd query structs struct 5-7001 -o json
structsd query structs player 1-318 -o json
structsd query structs fleet 9-318 -o json
```

| Observation | Result |
|---|---|
| Target | Active, current home of 1-204 |
| Planet’s buried ore | 0 |
| Owner’s stored ore | 2 |
| Visiting fleets | 0 of 1 |
| Defender | Fleet on station, Command Ship 5-7001 online with 6 HP |
| Our home | 3 stored ore and a refinery on step 2 |

**Agent** — **No-go.** We would expose three ore to pursue two. Their Command Ship keeps raid work closed. A siege would need separate approval and enough firepower to remove that ship. Their zero buried ore gives them another option, exploring to complete the planet and send visitors home. I have not moved or signed.

**Commander** — Their owner has been idle all day. Does that open the raid?

**Agent** — No. The Command Ship is still online at home. Even an overloaded owner can retain that protection. We should watch the fleet and Command Ship and verify fresh state if an alert comes in.

## Variant — an opening appears

**Commander** — Reassess after a fleet departure alert.

```sh
structsd query structs fleet 9-204
structsd query structs player 1-204
structsd query structs planet 2-117
structsd query structs production-by-player 1-318
```

**Agent** — Their fleet is away. The owner still holds two ore and the visitor queue is empty. So the shields are down, and a raid can start once a visitor arrives. We cannot time a proof from the departure alert. We still have three ore exposed, and our next refinement credit will not consume any of it. I recommend holding.

**Commander** — What would you check if our home risk fell and I approved the raid?

**Agent** — I would recheck the planet, queue, stored balance, both Command Ships and our authority. After the approved move commits, I would query our own fleet’s job.

```sh
structsd query structs raid-work 9-318
```

**Agent** — A queued or closed response has no usable challenge. For a waiting job I can prepare a local proof. I would refresh the opening and score limit before signing, and withdraw under the agreed conditions if the defender returns. See the [combat and raid transcript](03-combat-and-raid.md) for the execution path.
