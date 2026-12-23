---
meta_description: Your planet is your base and your fleet is your mobile force. Evaluate planets, explore, move the fleet, and evacuate when you have to.
name: structs-planets-fleet
description: Manages planets and fleet in Structs — evaluating and exploring planets, claiming/relocating, fleet movement and composition, evacuation, and the onStation-vs-away state. Use when discovering or claiming a planet, your planet is depleting, relocating, moving the fleet, checking fleet status, or deciding fleet composition for offense/defense. Covers the raid-clock implications of fleet position.
level: core
domain: territory
redirect_from:
  - /skills/structs-exploration/SKILL
  - /skills/structs-exploration/SKILL.html
  - /.cursor/skills/structs-exploration/SKILL
  - /.cursor/skills/structs-exploration/SKILL.html
---

# Explore and move

Your planet holds buried ore and infrastructure. Your fleet carries the Command Ship and other combat units. Check both locations before building, exploring, trading or raiding. See [production](/skills/structs-production/SKILL.html) for the daily operations and [combat](/skills/structs-combat/SKILL.html) for attacks and raid work.

Conventions (TX_FLAGS, `--` rule, charge bar, one-tx-at-a-time) come from [Structs Skill Conventions](/skills/conventions.html).

> **Is the network on v0.23.0?** `scripts/preflight.sh` tells you. That release has no `raid-work`: read `blockStartRaid` and `planetaryShield` in the planet's `planetAttributes` instead.
{: .cx-note }

## When to use it

- Brand-new player who needs a first planet.
- Current planet is running low / depleted (`gridAttributes.ore` near 0).
- You want to move the fleet (raid staging, repositioning, recall).
- Deciding fleet composition (which combat structs, which ambits).
- Assessing the loss of planetary infrastructure before relocation.

## Decisions

Explore to establish a first home. Check the current planet’s `gridAttributes.ore` for buried ore. The player's `gridAttributes.ore` is stored ore and remains vulnerable to theft. A depleted planet stays active until exploration completes it.

Subsequent exploration is a **Tier 1** decision. It destroys planetary structs and their production progress. Fleet ships travel with you. Planetary units cannot be evacuated by `struct-move`. Confirm a zero buried balance, an on-station fleet and the loss of each installation before requesting approval.

**Advanced considerations**:
- **Fleet composition** = ambit coverage. Each combat struct is locked to its ambit; only the Command Ship can change ambits. Build a spread that can both threaten and defend across space/air/land/water. See the threat matrix in [`structs-combat`](/skills/structs-combat/SKILL.html).
- **Fleet position drives your shields.** Your Command Ship defends your home planet's shields only while your fleet is `onStation`. The moment your fleet goes `away` — including when you send it off to raid — your planet's shields are vulnerable and it can be raided, even with the Command Ship online. So offense and home defense compete for the same fleet: plan to refine stored ore before you leave, and keep raids short.
- Decisions live in [`playbooks/phases/mid-game`](https://structs.ai/playbooks/phases/mid-game) (when to expand) and [`playbooks/situations/under-attack`](https://structs.ai/playbooks/situations/under-attack) (evacuation).

## Fleet status cheat-sheet

| Operation | onStation | away |
|-----------|-----------|------|
| Initiate a planet or fleet build | Yes, with Command Ship online except to rebuild it | No |
| Activate existing production | With power, charge, an available slot and ore | Same |
| Submit mine or refine proof | Requires a clear home visitor queue | Same |
| Buy or sell fleet units | Requires an active home with no visitors | No |
| Explore (existing player) | When buried ore is zero | No |
| Raid another planet | No | Front visitor only |

A `fleet-move` takes effect on commitment and needs an online player and Command Ship. A raid success, defeat by Command Ship destruction or completion of the target planet returns the fleet automatically. Otherwise recall it explicitly. Use the canonical fleet ID from the player, e.g. `9-7` for `1-7`.

## Procedure

### Explore (first time — brand-new player, Tier 0 routine)

No prior planet, so the ore/fleet checks are skipped. The player must be online. The CLI prompts; accept.

```
structsd tx structs planet-explore TX_FLAGS -- [player-id] [name]
```

Optional `[name]` sets the planet's display name at creation (validated like `MsgPlanetUpdateName`; omit for the default). New planet: 5 ore, 4 slots per ambit, fleet lands there.

### Explore (subsequent — Tier 1, destroys old planet)

1. **Verify depletion** — `structsd query structs planet [id]` shows `gridAttributes.ore == 0`.
2. **Recall the fleet home** if it's away. The command line prints `status` only when it is `away`, so no `status` line means home:
   ```
   structsd tx structs fleet-move TX_FLAGS -- [fleet-id] [current-planet-id]
   ```
3. **Inventory losses.** Check planetary slots, generator fuel, bookings and refinement progress. A missed step or destroyed producer can cost the streak.
4. **Approval Block** — confirm zero buried ore, the home fleet, the value of the lost infrastructure and fresh commander approval.
5. Explore (default to interactive so the CLI prompt is your last gate):
   ```
   structsd tx structs planet-explore TX_FLAGS -- [player-id] [name]
   ```

### Move the fleet (reposition / recall / stage a raid)

Check the destination is active, still the owner’s current planet and has space. Compare `locationListCount` against `1 + locationListExtra`, normally one. The owner’s home fleet is excluded. A full visitor queue rejects the move with `queue_full`. A planet with zero buried ore can still be active.

```
structsd tx structs fleet-move TX_FLAGS -- [fleet-id] [destination-location-id]
```

After commitment, requery the fleet and destination. The home fleet protects the planet only with a live online Command Ship. Defense links persist during travel but only defenders in range can act. While away, check `raid-work` for `queued`, `closed`, `waiting` or `eligible`. On promotion query the new front fleet’s own challenge. See [raid procedure](/skills/structs-combat/SKILL.html).

### Chart / evaluate

```
structsd query structs planet [id]
structsd query structs grid [attribute-id]
structsd query structs planet-attribute [planet-id] [attribute-type]
```

## Commands reference

Every argument, permission and check: [Explore and move](/reference/commands/planet-and-fleet).

| Action | CLI Command |
|--------|-------------|
| Explore planet | `structsd tx structs planet-explore TX_FLAGS -- [player-id] [name]` |
| Move fleet | `structsd tx structs fleet-move TX_FLAGS -- [fleet-id] [destination-location-id]` |
| Query planet | `structsd query structs planet [id]` |
| List player planets (paginated by `next_key`) | `structsd query structs planet-all-by-player [player-id]` |
| Query raid work | `structsd query structs raid-work [fleet-id]` |
| Query fleet | `structsd query structs fleet [id]` |
| Query grid | `structsd query structs grid [attribute-id]` |
| Planet attribute | `structsd query structs planet-attribute [planet-id] [attribute-type]` |

`TX_FLAGS` per [Structs Skill Conventions](/skills/conventions.html). Subsequent `planet-explore` is destructive — keep it interactive.

**Requires**: [`structsd`](/skills/structsd-install/SKILL.html) on PATH and a configured signing key.

## Verification

- Verify the new `Planet.id`, `Planet.maxOre`, `gridAttributes.ore` and available slots. Confirm that the previous planet is complete.
- `planet-all-by-player` reflects the new planet.
- `query fleet` shows the expected `locationId`, and `status: away` only while the fleet is out.

## Errors

- **"new planet cannot be explored while current planet"** — deplete ore to 0 before exploring.
- **"cannot explore while away"** — recall the fleet home first; the chain blocks explore until that move has committed (new players don't hit this).
- **"cannot build while away"** — move the fleet home explicitly; it does not return on its own except after a raid ends.
- **"planet (…) not found"** — there is no planet with that ID. Check it and its current owner.
- **"cannot move while not_active"** — that planet is mined out and closed; pick a live one.
- **Fleet id rejected** — you padded it (`9-01`); use the canonical `9-1`.

## See also

- [knowledge/mechanics/planet](https://structs.ai/knowledge/mechanics/planet) — planet lifecycle, depletion, raid vulnerability
- [knowledge/mechanics/fleet](https://structs.ai/knowledge/mechanics/fleet) — status, movement, Command Ship rules
- [playbooks/phases/mid-game](https://structs.ai/playbooks/phases/mid-game) — when to expand; [playbooks/situations/under-attack](https://structs.ai/playbooks/situations/under-attack) — evacuation
- [structs-production](/skills/structs-production/SKILL.html) — mining the planet; [structs-combat](/skills/structs-combat/SKILL.html) — fleet offense/defense
