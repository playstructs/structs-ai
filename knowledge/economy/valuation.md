---
title: Valuing planets, structs, and Alpha
description: A framework for valuing planets, structs, and whole positions, and using those numbers to make economic decisions.
---

# Valuing planets, structs, and Alpha

**Purpose**: AI-readable framework for valuing Structs game assets. Planets, structs, positions. Supports economic decision-making.

---

## Overview

Valuation in Structs is contextual—assets derive value from ore, location, infrastructure, defensive capability, and alliance position. This document provides a framework, not fixed formulas. Use for raid target selection, trade evaluation, and expansion planning.

---

## Planet Valuation

| Factor | Weight | Notes |
|--------|--------|-------|
| **Remaining ore** | High | 5 max at discovery; at 0 the planet is spent, and its structs are destroyed when the owner explores the next one |
| **Slot availability** | Medium | space/air/land/water slots (4 each default); constrains struct count |
| **Infrastructure** | High | Structs built, reactors, substations, defense |
| **Location** | Variable | Proximity to guild, raid targets, trade routes |
| **Raid exposure** | Medium | Whether the Command Ship is online and the fleet on station (that is what blocks a raid); the shield number only sets the raid's PoW difficulty — a timer, not resistance. PDC and defenders shape the fight |

**Depletion risk**: A planet with 0 ore produces nothing more. Its structs are destroyed when the owner explores a new planet, so their value drops to zero at that point.

---

## Struct Valuation

| Factor | Weight | Notes |
|--------|--------|-------|
| **Type** | High | Power producers > extractors > defense > utility (context-dependent) |
| **Power output** | High | Reactor 1g→1kW; World Engine 1g→10kW; see [struct-types.md](../entities/struct-types.md) |
| **Defensive value** | Medium | Planetary Defense Cannon (1 per player), combat structs |
| **Build cost** | Medium | Charge, power (build draw, then passive draw) and proof-of-work; no Alpha Matter. Sunk cost |
| **Status** | High | Online > built > building; offline structs have no operational value |

**Strategic role**: Ore Extractor enables mining; Refinery converts to Alpha Matter; Reactors produce power; Command Ship enables building/raiding. Value chain matters.

---

### Value a fleet ship

Use a live [Fleet Depot quote](../mechanics/fleet-depot.md) for the exact type, condition and location. A posted bid only represents a sale opportunity if intake, spendable funds and power support the trade. Include sale work, replacement time, defensive coverage and the value of the guild token. Stored hulls cost four times deployed passive draw.

## Position Valuation

| Factor | Weight | Notes |
|--------|--------|-------|
| **Territory** | High | Planets owned, struct count, fleet composition |
| **Resources** | High | Stored ore (raid-vulnerable), Alpha Matter (secure), energy capacity |
| **Alliances** | Medium | Guild membership, energy agreements, mercenary contracts |
| **Defensive posture** | Medium | Command Ship online, fleet on station, PDC count, defenders assigned |
| **Operational readiness** | High | Player online, power surplus, charge available |

---

## Economic Decision Framework

| Decision | Key Inputs |
|----------|-------------|
| **Raid target** | storedOre, Command Ship status and fleet position (raidable or not), shield level (raid duration), struct value |
| **Build priority** | Power capacity vs. load, ore availability, struct type ROI |
| **Trade evaluation** | Alpha Matter price, energy agreement terms, guild token credibility |
| **Expansion** | Planet ore remaining, slot availability, power headroom |

---

## Caveats

- **Ore vs. Alpha Matter**: Ore is stealable; Alpha Matter is not. Refine quickly.
- **Energy ephemerality**: Energy cannot be stored; value is in capacity agreements and conversion efficiency.
- **Guild tokens**: Value depends on collateral ratio; not guaranteed.
- **Staking is not a yield instrument**: infusing a reactor buys energy *capacity* (minus commission), not a passive income stream or APR. Alpha staked into a reactor returns value only when the resulting capacity is sold as energy — model it as capital converted to a productive asset, not as interest-bearing.

---

## See Also

- [struct-types.md](../entities/struct-types.md) — Struct stats, costs, strategic role
- [entity-relationships.md](../entities/entity-relationships.md) — Ownership and economic graphs
- [energy-market.md](energy-market.md) — Energy capacity value
- [guild-banking.md](guild-banking.md) — Token valuation
- [planet.md](../mechanics/planet.md) — Planet lifecycle, ore depletion
- [combat.md](../mechanics/combat.md) — Raid outcomes, loot
