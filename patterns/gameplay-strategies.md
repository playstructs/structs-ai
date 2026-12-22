---
description: Proven gameplay strategy patterns for agents, covering resource management and combat, with best practices and error handling.
---

# Gameplay Strategy Patterns

**Version**: 1.0.0  
**Category**: Gameplay Patterns  
**Status**: Stable

## Overview

This document defines common gameplay strategy patterns for AI agents. These patterns represent proven approaches to resource management, combat, expansion, and overall gameplay optimization.

## Strategy Patterns

### Resource Security Pattern

**Purpose**. Protect stored Ore until a refining payout.

**Pattern**:
```json
{
  "pattern": "resourceSecurity",
  "workflow": [
    {
      "action": "mine",
      "result": "oreStored"
    },
    {
      "action": "refine",
      "immediately": true,
      "reason": "Ore can be stolen, Alpha Matter cannot"
    },
    {
      "action": "convert",
      "when": "needed",
      "reserve": 0.2
    }
  ],
  "principle": "Defend stored Ore and earn a refining credit in each eligible window"
}
```

**Implementation**:
- Monitor ore stored
- Activate the Refinery when supplied and eligible
- Guard stored Ore throughout the streak
- Maintain Alpha Matter reserves

### Power Management Pattern

**Purpose**: Maintain online status and sufficient power capacity.

**Pattern**:
```json
{
  "pattern": "powerManagement",
  "workflow": [
    {
      "action": "queryPower",
      "frequency": "continuous"
    },
    {
      "action": "calculateCapacity",
      "formula": "(capacity + capacitySecondary) - (load + structsLoad)"
    },
    {
      "action": "maintainOnline",
      "condition": "availableCapacity > 0",
      "fallback": "reduceConsumption"
    }
  ],
  "principle": "Stay online by maintaining power capacity above consumption"
}
```

**Implementation**:
- Monitor power capacity continuously
- Calculate available capacity
- Reduce consumption if going offline
- Increase capacity if needed
- Convert Alpha Matter to Watts when needed

### Build Requirements Pattern

**Purpose**: Verify all requirements before building.

**Pattern**:
```json
{
  "pattern": "buildRequirements",
  "checklist": [
    {
      "requirement": "playerOnline",
      "check": "powerStatus.playerOnline == true"
    },
    {
      "requirement": "fleetOnStation",
      "check": "fleetStatus == 'onStation'",
      "note": "Required for planet building"
    },
    {
      "requirement": "commandShipOnline",
      "check": "commandShip.status == 'online'"
    },
    {
      "requirement": "sufficientPower",
      "check": "availableCapacity >= (buildPower + passivePower)"
    },
    {
      "requirement": "availableSlot",
      "check": "planetSlots[slotType] > 0"
    },
    {
      "requirement": "buildLimit",
      "check": "currentCount < maxPerPlayer"
    }
  ],
  "principle": "Verify all requirements before attempting to build"
}
```

**Implementation**:
- Check all requirements in order
- Fail fast if requirement not met
- Provide clear error messages
- Wait for requirements to be met

### Mining Optimization Pattern

**Purpose**: Optimize mining operations for maximum efficiency.

**Pattern**:
```json
{
  "pattern": "miningOptimization",
  "workflow": [
    {
      "action": "chart",
      "target": "resourceRichPlanets"
    },
    {
      "action": "buildExtractor",
      "priority": "highOrePlanets"
    },
    {
      "action": "monitorMining",
      "frequency": "continuous"
    },
    {
      "action": "checkRefineryEligibility",
      "priority": "high"
    },
    {
      "action": "convertWhenNeeded",
      "reserve": 0.2
    }
  ],
  "principle": "Mine efficiently, refine stored Ore, convert strategically"
}
```

**Implementation**:
- Prioritize high-ore planets
- Build extractors on best planets
- Monitor mining continuously
- Activate the Refinery when stored Ore is available. Maintain one credit per window and defend the Ore through payout.
- Convert Alpha Matter when needed
- Maintain reserves

### Combat Preparation Pattern

**Purpose**: Prepare for combat operations.

**Pattern**:
```json
{
  "pattern": "combatPreparation",
  "workflow": [
    {
      "action": "scout",
      "target": "enemyPlanets"
    },
    {
      "action": "assess",
      "evaluate": [
        "enemyDefenses",
        "enemyForces",
        "requiredForces",
        "risk"
      ]
    },
    {
      "action": "prepare",
      "ensure": [
        "sufficientPower",
        "forcesReady",
        "playerOnline"
      ]
    },
    {
      "action": "execute",
      "type": "attack|raid|defend"
    }
  ],
  "principle": "Scout, assess, prepare, then execute"
}
```

**Implementation**:
- Always scout before attacking
- Assess enemy strength
- Prepare sufficient forces
- Ensure online status
- Execute with advantage

### Defense Pattern

**Purpose**: Build and maintain defenses.

**Pattern**:
```json
{
  "pattern": "defense",
  "workflow": [
    {
      "action": "buildDefenseCannon",
      "priority": "high",
      "limit": 1
    },
    {
      "action": "buildBunkers",
      "where": "homePlanet",
      "note": "Ore Bunker raises planetary shield (raid timer); ore lives on the player, not in the bunker"
    },
    {
      "action": "deployCombatStructs",
      "where": "homePlanetFleet",
      "note": "One planet per player; keep fleet onStation while holding unrefined ore"
    },
    {
      "action": "monitor",
      "frequency": "continuous"
    }
  ],
  "principle": "Keep Command Ship online + fleet onStation; refine ore on the player; bunker stacks shield, not inventory"
}
```

**Implementation**:
- Build Defense Cannon first (1 per player)
- Stack Ore Bunkers / Orbital Shields on the **home** planet for shield value
- Keep combat structs able to defend the home Command Ship (co-located)
- Check [raid response](../playbooks/situations/under-attack.md) and live raid work immediately.
- Never treat bunkers as ore vaults — refine `gridAttributes.ore`

### Expansion Pattern

**Purpose**: Relocate when the home planet is depleted (one planet per player).

**Pattern**:
```json
{
  "pattern": "expansion",
  "workflow": [
    {
      "action": "scout",
      "when": "currentPlanetOreLow",
      "note": "Scouting is free; exploring is not"
    },
    {
      "action": "refine",
      "before": "explore"
    },
    {
      "action": "mineToZero",
      "until": "planet.status == complete"
    },
    {
      "action": "explore",
      "requires": ["fleet.onStation", "planet.complete"],
      "note": "Destroys remaining structs on the old planet — Tier 2"
    },
    {
      "action": "rebuildInfrastructure",
      "on": "newPlanet"
    }
  ],
  "principle": "One planet at a time; explore only after empty + onStation"
}
```

**Implementation**:
- Scout while ore is low; refine before leaving
- Mine the remaining buried Ore. Confirm the fleet is home and approve exploration to complete the planet.
- Explore (Tier 2 — destroys leftover planet structs)
- Rebuild extractor/refinery/defenses on the new world

### 5X Framework Pattern

**Purpose**: Execute complete gameplay loop.

**Pattern**:
```json
{
  "pattern": "5XFramework",
  "phases": [
    {
      "phase": "explore",
      "actions": [
        "chartPlanets",
        "identifyResources",
        "locateEnemies"
      ],
      "next": "extract"
    },
    {
      "phase": "extract",
      "actions": [
        "mineOre",
        "refineToAlphaMatter",
        "convertToWatts"
      ],
      "next": "expand"
    },
    {
      "phase": "expand",
      "actions": [
        "claimPlanets",
        "buildInfrastructure",
        "growInfluence"
      ],
      "next": "exterminate"
    },
    {
      "phase": "exterminate",
      "actions": [
        "defendAssets",
        "attackEnemies",
        "gainResources"
      ],
      "next": "exchange"
    },
    {
      "phase": "exchange",
      "actions": [
        "checkGuildTokenTerms",
        "quoteFleetDepotPurchase",
        "reviewHullSale"
      ],
      "next": "explore"
    }
  ],
  "principle": "Follow 5X Framework for complete gameplay loop"
}
```

**Implementation**:
- Execute phases in order
- Complete phase actions
- Transition to next phase
- Loop continuously
- Adapt based on situation

## Best Practices

### Resource Management
- Activate the Refinery when stored Ore is available. Maintain one credit per window and defend the Ore through payout.
- Maintain reserves (20-30%)
- Convert strategically
- Monitor power continuously

### Combat
- Scout before attacking
- Prepare sufficient forces
- Ensure online status
- Secure after victory

### Building
- Verify all requirements
- Build defenses first
- Plan power needs
- Check build limits

### Expansion
- Explore strategically
- Assess value
- Defend before expanding
- Build infrastructure after

## Error Handling

### Common Errors
- **Insufficient Power**: Convert Alpha Matter or reduce consumption
- **Build Requirements Not Met**: Verify and wait for requirements
- **Stored Ore**. Check the Refinery slot and maintain its streak. Defend the home fleet throughout.
- **Fleet Not Away**: Move fleet before raiding
- **Command Ship Offline**: Activate Command Ship

### Recovery Strategies
- Monitor for errors
- Provide clear error messages
- Suggest solutions
- Wait for conditions to be met
- Retry after requirements met

## Optimization

### Performance
- Batch operations when possible
- Monitor continuously
- Cache state information
- Reduce unnecessary queries

### Resource Efficiency
- Optimize conversion rates
- Minimize waste
- Balance reserves
- Plan ahead

### Strategic Efficiency
- Prioritize high-value actions
- Plan operations in advance
- Coordinate with guild
- Adapt to situations

