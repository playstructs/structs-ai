---
title: State assessment of your position
description: "How to evaluate your position in Structs: what to check, in what order, and what the numbers actually mean. Includes a quick assessment script."
---

# Assess your position

How to evaluate your current position in Structs. What to check, in what order, what the numbers mean.

> Tool names below are from the `structs-desktop` MCP catalog (see [Tools and MCP](../TOOLS.md)). `structs_dashboard` is the fastest one-call self-snapshot (power, charge, resources, structs + HP); `structs_intel` looks up any single entity via its `query` mode (the entity is named in the Check column) and also covers scouting, simulation, and power forecasts; `structs_action` runs preflight checks.

---

## Assessment Order

Run these checks in sequence. Each layer builds on the previous. Stop and act if any critical issue appears.

### 1. Survival (Do I exist?)

| Check | MCP Tool | What to Look For |
|-------|----------|------------------|
| Player online | `structs_intel` / `structs_dashboard` | Native usable-capacity check; there is no `halted` field |
| Power status | `structs_intel` | Stored margin = `(capacity + capacitySecondary) - (load + structsLoad)`; a positive value alone does not prove live eligibility |
| Command Ship | `structs_intel` | Fleet has Command Ship struct, online |

**Stored power formula**: `storedMargin = (capacity + capacitySecondary) - (load + structsLoad)`. Native readiness checks usable capacity, including current source eligibility; bounded repairs can leave stored accounting behind. Use the stored margin to diagnose load, then verify the proposed action against native preflight and its committed result.

**Critical**: If offline, nothing else matters. Recovery actions are **not** gated by being offline — `struct-deactivate` (single or batch, no charge) and reactor infusion always work, so you can shed load or add capacity to climb back online. Fix power, then resume.

---

### 2. Resources

| Check | MCP Tool | What to Look For |
|-------|----------|------------------|
| Alpha Matter | `structs_intel` / player `playerInventory.rocks` | Spendable `ualpha` in your **vault** (`query structs vault [id]` → bank balance). The signing key's own balance is not your game Alpha |
| Ore (unrefined) | `structs_dashboard` / player `gridAttributes.ore` | Stealable stored ore on the **player**, not in the Ore Bunker (bunker only adds planetary shield) |
| Charge | `structs_dashboard` / player | `charge = blockHeight − lastAction` at the query height; an omitted `lastAction` inside valid grid data defaults to zero |

**Ore rule**: Ore is stealable. Alpha Matter is not. Keep the fleet home and the Command Ship online while you hold ore. As soon as ore lands, activate the Refinery and earn one step a day until the sixth step pays. Unrefined ore = raid target.

---

### 3. Power Headroom

| Metric | Interpretation |
|--------|-----------------|
| Available power > 20% of capacity | Healthy. Room to build. |
| Available power 5–20% | Warning. One new struct could tip you offline. |
| Available power < 5% | Critical. Deactivate non-essential structs or add capacity. |

Use `structs_intel` before building to ensure new struct's passive draw fits. Use `structs_action` with `struct_build_initiate` to pre-check build feasibility.

---

### 4. Military Strength

| Check | MCP Tool | What to Look For |
|-------|----------|------------------|
| Fleet status | `structs_intel` | `onStation` vs `away` — raids require fleet away |
| Command Ship | `structs_intel` | Online, present |
| Defensive structs | `structs_intel` (filter by planet) | PDC, jammers, bunkers; planetary `shield` is a raid-timer value, not HP |
| Damage potential | `structs_intel` | Model attack outcomes before committing |

**Fleet rule**: Building on planet requires fleet on station. Raiding requires fleet away. Command Ship must be online for both.

---

### 5. Diplomatic Standing

| Check | MCP Tool | What to Look For |
|-------|----------|------------------|
| Guild membership | `structs_intel` → guild ref | Guild ID, member count |
| Guild power | `structs_intel` | Guild capacity, alliances |
| Alliances | `structs_intel` | Allied guilds, hostile guilds |

---

### 6. Expansion Progress

| Check | MCP Tool | What to Look For |
|-------|----------|------------------|
| Current planet | `structs_intel` → planet ref | Planet ID, ore remaining |
| Structs on planet | `structs_intel` (by planet) | Miner, Refinery, Bunker, defense |
| Planet ore | `structs_intel` | `maxOre`, remaining ore |
| Exploration readiness | `structs_intel` | Current planet empty (0 ore) before exploring |

**Exploration rule**: You can only own one planet. Must empty current planet before exploring new one.

---

## Quick Assessment Script

`scripts/assess.sh [player-id]` uses Python 3 and the configured `STRUCTSD` binary.
`STRUCTS_NODE` applies to status and every query; `STRUCTS_CHAIN_ID` optionally
requires a network. It pins related reads to one height, prints exact stored values,
and exits without a partial assessment when required evidence fails. It does not
sign, read local keys or prove action eligibility.

```
1. structs_intel({ player_id }) → survival, resources, power
2. structs_intel({ fleet_id }) → military readiness
3. structs_intel({ planet_id }) → expansion state
4. structs_intel({ guild_id }) → if guild member
5. structs_intel (by planet) → struct inventory
```

---

## Interpreting Numbers

| Field | Meaning |
|-------|---------|
| `capacity` + `capacitySecondary` | Total stored power accounting; usable supply is checked separately |
| `load` + `structsLoad` | Total power you consume |
| `storedMargin` | Signed stored headroom; nonnegative accounting is not a live permission check |
| Stored ore | Stealable; refine ASAP |
| `alphaMatter` | Safe; cannot be stolen |
| `onStation` | Fleet at planet (for building) |
| `away` | Fleet at another planet (for raids). Moves are immediate; there is no transit |

---

## See Also

- [Threat Detection](threat-detection.md) — What to monitor after assessment
- [Priority Framework](priority-framework.md) — What to do when multiple issues appear
- [Game Loop](game-loop.md) — How often to re-assess
- [Power card](../knowledge/mechanics/power.md) — Online/offline math
- [Defense](../knowledge/mechanics/defense.md) — Raid survival card
