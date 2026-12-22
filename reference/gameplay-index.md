---
description: "An index of the gameplay documentation: schemas, protocols, strategy patterns, decision trees, and tasks."
---

# Gameplay Documentation Index

**Description**: Complete index of gameplay documentation for AI agents

---

## Schemas

| ID | Name | File | Description |
|----|------|------|-------------|
| gameplay-schema | Gameplay Schema | [Structs Gameplay Schema](../schemas/gameplay.md) | Complete gameplay mechanics schema (resources, combat, building, mining) |

**Definitions**: Resource, ResourceConversion, CombatAction, BuildingAction, MiningOperation, GameplayLoop, PowerManagement, PlanetCompletion, GameplayQuery

---

## Protocols

| ID | Name | File | Description |
|----|------|------|-------------|
| gameplay-protocol | Gameplay Protocol | [Gameplay Protocol](../protocols/gameplay-protocol.md) | How to interact with gameplay mechanics |

**Sections**: Resource Management, Mining Protocol, Power Management Protocol, Building Protocol, Combat Protocol, Exploration Protocol, Fleet Management Protocol, Guild Operations Protocol, Planet Management Protocol, Gameplay State Queries Protocol, 5X Framework Protocol

---

## Strategy Patterns

| ID | Name | File | Description |
|----|------|------|-------------|
| gameplay-strategies | Gameplay Strategy Patterns | [Gameplay Strategy Patterns](../patterns/gameplay-strategies.md) | Common gameplay strategy patterns |

**Patterns**: Resource Security, Power Management, Build Requirements, Mining Optimization, Combat Preparation, Defense, Expansion, 5X Framework

---

## Decision Trees

| ID | Name | File | Description |
|----|------|------|-------------|
| resource-security | Resource Security Decision Tree | [Resource Security Decision Tree](../patterns/decision-tree-resource-security.md) | Decision tree for securing resources by refining ore immediately |
| power-management | Power Management Decision Tree | [Power Management Decision Tree](../patterns/decision-tree-power-management.md) | Decision tree for managing power capacity and maintaining online status |
| build-requirements | Build Requirements Decision Tree | [Build Requirements Decision Tree](../patterns/decision-tree-build-requirements.md) | Decision tree for verifying all requirements before building structures |
| combat | Combat Decision Tree | [Combat Decision Tree](../patterns/decision-tree-combat.md) | Decision tree for scouting, assessing, preparing, and executing combat operations |
| 5x-framework | 5X Framework Decision Tree | [5X Framework Decision Tree](../patterns/decision-tree-5x-framework.md) | Decision tree for executing the 5X Framework gameplay loop |

---

## Tasks

| ID | Name | File | Description |
|----|------|------|-------------|
| onboarding | Player Onboarding Task | [Onboarding](/skills/structs-onboarding/SKILL.html) | Complete workflow for new player onboarding - first 1-2 days |
| building | Building Task | [Build and activate](/skills/structs-building/SKILL.html) | Complete workflow for building structures on planets or in fleets |
| exploration | Exploration Task | [Explore and move](/skills/structs-planets-fleet/SKILL.html) | Complete workflow for exploring and charting planets |
| resource-management | Resource Management Task | [Mine and refine](/skills/structs-production/SKILL.html) | Complete workflow for managing resources (mining, refining, converting) |

---

## Workflows

| ID | Name | File | Description |
|----|------|------|-------------|
| get-player-and-planets | Get Player and Planets Workflow | [Get Player and Planets](../examples/workflows/get-player-and-planets.md) | Multi-step workflow to get player information and all associated planets |
| mine-refine-convert | Mine, Refine, Convert Workflow | [Mine, Refine, Convert Workflow](../examples/workflows/mine-refine-convert.md) | Complete workflow for mining ore, refining to Alpha Matter, and converting to Watts |
| planet-setup | Planet Setup Workflow | [Planet Setup Workflow](../examples/workflows/planet-setup.md) | Complete workflow for setting up a new planet |

---

## Examples

| ID | Name | File | Workflow | Description |
|----|------|------|----------|-------------|
| mining-bot | Mining Bot Example | [Mining Bot Example](../examples/gameplay-mining-bot.md) | Resource Extraction Workflow | Example bot for mining Alpha Matter, refining ore, and converting to Watts |
| combat-bot | Combat Bot Example | [Combat Bot Example](../examples/gameplay-combat-bot.md) | Combat, Raid, Defense Workflows | Example bot for scouting, assembling forces, and executing attacks |

---

## Core Concepts

### Resources

| ID | Name | Security | Description | Schema |
|----|------|----------|-------------|--------|
| alphaMatter | Alpha Matter | Secure | Refined resource - cannot be stolen | [Structs Gameplay Schema](../schemas/gameplay.md#resource) |
| ore | Alpha Ore | Stealable | Raw ore - can be stolen, must be refined | [Structs Gameplay Schema](../schemas/gameplay.md#resource) |
| watts | Watts | Secure | Energy units - powers all operations | [Structs Gameplay Schema](../schemas/gameplay.md#resource) |

### Resource Conversion

| Method | Rate | Risk | Description | Schema |
|--------|------|------|-------------|--------|
| reactor | 1g:1kW | Low | Safe, reliable conversion | [Structs Gameplay Schema](../schemas/gameplay.md#resourceconversion) |
| planetaryGenerator | 1g:2kW | High | Efficient conversion, higher risk | [Structs Gameplay Schema](../schemas/gameplay.md#resourceconversion) |

### Combat Mechanics

| Mechanic | Description | Schema |
|----------|-------------|--------|
| Evasion | Structs can evade attacks | [Structs Gameplay Schema](../schemas/gameplay.md#evasion) |
| Blocking | Defenders can block attacks | [Structs Gameplay Schema](../schemas/gameplay.md#blocking) |
| Counter Attack | Each struct counter-attacks at most once per struct-attack invocation. Defender counter fires before block (even on evaded shots). Target counter fires after all shots resolve. | [Structs Gameplay Schema](../schemas/gameplay.md#counterattack) |

### Building

| Aspect | Description | Schema |
|--------|-------------|--------|
| Requirements | Building requirements checklist | [Structs Gameplay Schema](../schemas/gameplay.md#buildingaction-requirements) |
| Limits | Per-player build limits | [Structs Gameplay Schema](../schemas/gameplay.md#buildlimits) |

### 5X Framework

**Phases**: Explore, Extract, Expand, Exterminate, Exchange

Core gameplay loop. See: [Structs Gameplay Schema](../schemas/gameplay.md#gameplayloop)

---

## Quick Reference

### Resource Security

- **Principle**: Always refine ore to Alpha Matter immediately
- **Reason**: Ore can be stolen, Alpha Matter cannot
- **Pattern**: [gameplay-strategies.md#resource-security-pattern](../patterns/gameplay-strategies.md#resource-security-pattern)
- **Decision Tree**: [Resource Security Decision Tree](../patterns/decision-tree-resource-security.md)

### Power Management

- **Principle**: Stay online by maintaining power capacity above consumption
- **Formula**: `(capacity + capacitySecondary) - (load + structsLoad)`
- **Pattern**: [gameplay-strategies.md#power-management-pattern](../patterns/gameplay-strategies.md#power-management-pattern)
- **Decision Tree**: [Power Management Decision Tree](../patterns/decision-tree-power-management.md)

### Build Requirements

- **Principle**: Verify all requirements before attempting to build
- **Checklist**: playerOnline, fleetOnStation, commandShipOnline, sufficientPower, availableSlot, buildLimit
- **Pattern**: [gameplay-strategies.md#build-requirements-pattern](../patterns/gameplay-strategies.md#build-requirements-pattern)
- **Decision Tree**: [Build Requirements Decision Tree](../patterns/decision-tree-build-requirements.md)

### Combat Preparation

- **Principle**: Scout, assess, prepare, then execute
- **Workflow**: scout, assess, prepare, execute
- **Pattern**: [gameplay-strategies.md#combat-preparation-pattern](../patterns/gameplay-strategies.md#combat-preparation-pattern)
- **Decision Tree**: [Combat Decision Tree](../patterns/decision-tree-combat.md)

### Gameplay State Queries

| Query | Schema | Protocol | Formula |
|-------|--------|----------|---------|
| playerOnline | [Structs Gameplay Schema](../schemas/gameplay.md#playeronline) | [Gameplay Protocol](../protocols/gameplay-protocol.md#gameplay-state-queries-protocol) | `(load + structsLoad) <= (capacity + capacitySecondary)` |
| canBuild | [Structs Gameplay Schema](../schemas/gameplay.md#canbuild) | [Gameplay Protocol](../protocols/gameplay-protocol.md#gameplay-state-queries-protocol) | -- |
| canRaid | [Structs Gameplay Schema](../schemas/gameplay.md#canraid) | [Gameplay Protocol](../protocols/gameplay-protocol.md#gameplay-state-queries-protocol) | -- |
| canMine | [Structs Gameplay Schema](../schemas/gameplay.md#canmine) | [Gameplay Protocol](../protocols/gameplay-protocol.md#gameplay-state-queries-protocol) | -- |
| canExplore | [Structs Gameplay Schema](../schemas/gameplay.md#canexplore) | [Gameplay Protocol](../protocols/gameplay-protocol.md#gameplay-state-queries-protocol) | -- |

### Key Actions

| Category | Actions | Schema |
|----------|---------|--------|
| Fleet Management | MsgFleetMove | [Structs Action Definitions](../schemas/actions.md#msgfleetmove) |
| Guild Operations | MsgGuildCreate, MsgGuildMembershipJoin, MsgGuildMembershipKick, MsgGuildBankMint, MsgGuildBankRedeem | [Structs Action Definitions](../schemas/actions.md) |
