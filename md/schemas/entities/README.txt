---
layout: null
sitemap: false
permalink: /schemas/entities/README.md
---
{% raw %}<!-- Entity schemas split one file per type | Markdown copy of https://structs.ai/schemas/entities/ | links start at https://structs.ai -->

# Entity schemas split one file per type

Individual entity schema files extracted from `game-state.md` for context window efficiency.

**Use Case**: Load specific entity schemas when you need complete entity data, instead of loading the entire `game-state.md`.

---

## Available Entity Schemas

### Core Entities

- [Player Entity Schema](/schemas/entities/player.md) — Player
- [Planet Entity Schema](/schemas/entities/planet.md) — Planet
- [Struct Entity Schema](/schemas/entities/struct.md) — Struct
- [Fleet Entity Schema](/schemas/entities/fleet.md) — Fleet
- [StructType Entity Schema](/schemas/entities/struct-type.md) — StructType
- [Guild Entity Schema](/schemas/entities/guild.md) — Guild
- [Address Entity Schema](/schemas/entities/address.md) — Address (type code 8)
- [Permission Entity Schema](/schemas/entities/permission.md) — Permission and guild-rank records

### Resource Entities

- [Reactor Entity Schema](/schemas/entities/reactor.md) — Reactor
- [Substation Entity Schema](/schemas/entities/substation.md) — Substation

### Economic Entities

- [Provider Entity Schema](/schemas/entities/provider.md) — Provider
- [Agreement Entity Schema](/schemas/entities/agreement.md) — Agreement
- [Allocation Entity Schema](/schemas/entities/allocation.md) — Allocation
- [Infusion Entity Schema](/schemas/entities/infusion.md) — Infusion (type code 7)

---

## Loading Strategy

### When to Use Entity Schemas

✅ **Use entity schemas when**:
- You need complete entity data (all fields)
- Working with entity resources/attributes
- Verifying entity state for actions
- Building complex workflows involving the entity

❌ **Don't use entity schemas when**:
- Simple existence check (use `schemas/minimal/*-essential.md` instead)
- ID format verification (use [Structs Data Format Specifications](/schemas/formats.md) instead)
- Basic status check (use minimal schema instead)

---

## Context Window Savings

### Before (Loading game-state.md)

**To get Player data**:
- Load: [Structs Game State Schema](/schemas/game-state.md) (698 lines)
- Contains: Combined entity dump
- **Waste**: unused types when you only needed one

### After (Loading entity schema)

**To get Player data**:
- Load: [Player Entity Schema](/schemas/entities/player.md) (~150 lines)
- Contains: Only Player definition
- **Savings**: 78% reduction (550 lines saved)

---

## Relationship to Other Schemas

### Minimal Schemas

Entity schemas are the "complete" version. For simple operations, use minimal schemas:
- [Player Essential Schema](/schemas/minimal/player-essential.md) (30 lines) - Basic info only
- [Player Entity Schema](/schemas/entities/player.md) (150 lines) - Complete data

### Game State Schema

The `game-state.md` file still contains all definitions for reference, but AI agents should prefer loading individual entity schemas when possible.

---

## Migration Path

Split files are the preferred load. `game-state.md` remains a combined dump.

---

## Best Practices

1. ✅ **Start with minimal** - Use minimal schemas for simple operations
2. ✅ **Upgrade to entity** - Load entity schema when you need complete data
3. ✅ **Load only what you need** - Don't load all entity schemas at once
4. ✅ **Cache entity schemas** - They rarely change, safe to cache

---

## Verification Status

Split pages exist for player, planet, struct, fleet, struct-type, guild, reactor, substation, provider, agreement, allocation, infusion, permission, and address. Prefer these over `game-state.md`. Cross-check live LCD against [api/queries/](/api/queries/README.md).

**Note**: These schemas represent API response structures. For code-based field definitions with formulas and calculated fields, see [Structs Entity Definitions](/schemas/entities/README.md).

---

*Last Updated: September 15, 2026*
{% endraw %}
