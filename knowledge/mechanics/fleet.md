---
title: "Fleet mechanics: ships and movement"
description: Fleet status, ID mapping, Command Ship rules, movement, and which operations are available on-station versus away.
---

# Fleet mechanics: ships and movement

**Purpose**: AI-readable reference for Structs fleet system. Status, movement, Command Ship rules.

---

## Fleet Status

| Status | Can Build on Planets | Can Raid |
|--------|----------------------|----------|
| onStation | Yes | No |
| away | No | Yes |

---

## Fleet ID Mapping

```
fleetId = "9-{index}"
```

Fleet index matches player index: player `1-N` has fleet `9-N`. The id is canonical decimal with no padding — `9-7`, never `9-07`; a padded fleet id is rejected by `fleet-move` and raid messages.

| Player ID | Fleet ID |
|-----------|----------|
| 1-11 | 9-11 |
| 1-18 | 9-18 |

---

## Command Ship

| Rule | Description |
|------|-------------|
| Limit | 1 per player |
| Planet building | Required online |
| Home defense | Defends the home planet's shields only while the fleet is on station — an off-station fleet leaves the planet's shields vulnerable |
| Raids | Fleet away; raider's player online |
| Grant | Gifted, already built, when your fleet is first created (normally at your first explore; `FleetCache` in `x/structs/keeper/fleet_cache.go`) |

---

## Operations by Fleet Status

| Operation | onStation | away |
|-----------|-----------|------|
| Build on planet | ✓ | ✗ |
| Build in fleet | ✓ | ✗ (`fleet (9-X) away, cannot build`) |
| Raid planet | ✗ | ✓ |
| Mine/refine on planet | ✓ | ✗ |
| Explore new planet (existing players) | ✓ | ✗ |
| Explore first planet (no current planet yet) | n/a | n/a |

For an existing planet owner, `planet-explore` requires the fleet to be `onStation` at the current planet. Brand-new players exploring for the first time skip this check.

**Trade-off**: an `away` fleet is what lets you raid, but while it is away the Command Ship is not defending home — your own planet's shields are vulnerable until the fleet returns. You cannot simultaneously raid with your fleet and keep your home shields up.

---

## Fleet Movement

- **Fleet movement is instant** — a single transaction with no transit time. The fleet's location updates immediately.
- Fleet moves with player between planets
- Exploration: new planet created, fleet moves to new planet, old planet released
- One planet ownership at a time
- **Planet completion**: When a planet's ore depletes, all fleets are automatically sent away (peace deal)
- Fleet movement validation does not block moves based on fleet-away state
- Visiting a foreign planet consumes a **raid-queue slot**. Capacity is `1 + locationListExtra` (default extra **0** → one visitor). The owner's home fleet does not count. A move onto a full foreign planet is rejected (`queue_full`).

### Fleet Return Conditions

Fleets stay "away" until one of these triggers:
1. **Explicit move** — The player issues `fleet-move` to return home
2. **Command Ship destroyed** — If the fleet's Command Ship is destroyed, the fleet auto-returns
3. **Planet completed** — If the defending planet's owner depletes all ore and explores a new planet, visiting fleets are sent away. A completed planet is also **not a valid `fleet-move` destination** and can never be raided again.
4. **Queue overflow** — Fleets beyond `1 + locationListExtra` are sent home (the upgrade path that seeded the limit did this; live moves simply reject `queue_full`)

Fleets do **not** auto-return on a timer. For raids, you have until one of the above triggers to complete the raid PoW and submit `planet-raid-complete`.

## Command Ship Details

| Property | Value |
|----------|-------|
| Power requirement | 50 W (`PassiveDraw` 50,000 mW) |
| Location type | Fleet only (locationType = 2) |
| Initial grant | The fleet and its Command Ship are created the first time the player's fleet is used — normally the first `planet-explore`. The Command Ship starts online only if the player can carry its 50 W draw (`x/structs/keeper/fleet_cache.go`, `struct_context.go`) |
| Common mistake | Trying to build Command Ship on planet -- must be in fleet |

---

## See Also

- [building.md](building.md) — Fleet on station requirement
- [combat.md](combat.md) — Raid requirements (fleet away, shields vulnerable)
- [planet.md](planet.md) — Exploration, planet ownership
- `schemas/entities/fleet.md` — Fleet entity definition
- `knowledge/entities/entity-relationships.md` — Fleet entity relationships
- `reference/api-quick-reference.md` — Fleet query endpoints
