---
description: "The gameplay systems an agent operates through: state queries, the 5X framework, and the error cases each one can return."
---

# Gameplay Protocol

## Overview

Use these examples to plan actions, reconcile committed results and choose the next check. The JSON objects are internal agent records. Use the named chain queries and messages for live operations. Keep actor addresses, player IDs (`1-n`), planet IDs (`2-n`), struct IDs (`5-n`) and fleet IDs (`9-n`) distinct.

## Gameplay Systems

### Resource Management

**Purpose**: Manage Alpha Matter, Watts, and other resources for gameplay operations.

**Resource Types**:
- **Alpha Matter** (grams): Secure, refined resource - cannot be stolen
- **Ore** (grams): Raw, stealable resource - must be refined to Alpha Matter
- **Power** (stored in milliwatts on chain; 1 W = 1,000 units, 1 kW = 1,000,000): powers all operations. See [power.md](../knowledge/mechanics/power.md)

**Resource Flow**:
1. Mine ore from planets (stealable)
2. Refine ore to Alpha Matter (secure)
3. Convert Alpha Matter to Watts (power)
4. Use Watts for operations

**Conversion Rates**:
- **Reactor**: 1g Alpha Matter = 1kW (safe, low risk)
- **Planetary Generator**: 1g Alpha Matter = 2kW (efficient, high risk)

### Mining Protocol

Read [production queries](../api/queries/production.md) at one committed height. Record the owner, home planet, both slots, available Ore, power and the deadline. Use the occupied planet slots to find rigs, including built producers with an unbound owner slot.

| Observed state | Decision |
|----------------|----------|
| No built rig | Find pending construction before initiating a build |
| `solvedToday` | Wait for the next window for this operation |
| Idle rig | Check activation blocker, input, player charge and available power. Activate only when ready |
| Active job | Resume the same attempt. Save challenge, step, window, version and first legal height |
| `under_raid` or `no_ore` | Hold the candidate until the input and visitor checks pass, subject to the original deadline |
| Job expires or changes | Discard the candidate and requery the slot |
| Broadcast | Record the transaction hash and check the committed result before retrying |

An extractor needs buried Ore on the active home planet. A refinery needs stored Ore on its owner. Both need that input on activation and submission. A visiting fleet permits activation and proof preparation but blocks submission even behind shields. Each producer finishes construction offline. `MsgStructActivate` starts a job and reserves passive draw. Use the job only after activation commits.

Each owner can earn one mining and one refining credit per window. The work is fixed. Submit `MsgStructOreMinerComplete` or `MsgStructOreRefineryComplete` from the next block onward, before the exclusive deadline. Confirmation requires a committed credit. For example, this record reports an intermediate mining step.

```json
{
  "playerId": "1-318",
  "structId": "5-9002",
  "operation": "mine",
  "action": "credited",
  "creditedStep": 2,
  "required": 3,
  "payout": false,
  "online": false,
  "nextAction": "check next window"
}
```

A credit releases the draw. Activate again next window. The default three consecutive mining credits move one buried Ore to storage. Six consecutive refining credits consume one stored Ore and deposit 1,000,000 ualpha into the player vault. Verify `EventProduction` and the corresponding inventory event on payout. A zero-credit repair does not advance progress. Missing a full window breaks the streak. See the [mining bot example](../examples/gameplay-mining-bot.md).

### Power Management Protocol

**Purpose**: Monitor and manage power capacity and consumption.

**Query**: `GET /structs/player/{playerId}` — read `gridAttributes` (`capacity`, `load`, `structsLoad`, `connectionCapacity`). There is no `queryPower` LCD action.

**Derived power status** (conceptual; not a wire response):
```json
{
  "powerStatus": {
    "capacity": 1000000,
    "capacitySecondary": 0,
    "load": 500000,
    "structsLoad": 500000,
    "playerOnline": true
  },
  "requirements": {
    "playerOnline": "(load + structsLoad) <= (capacity + capacitySecondary)",
    "offline": "(load + structsLoad) > (capacity + capacitySecondary)",
    "note": "capacitySecondary is connected substation connectionCapacity — not an LCD gridAttributes key"
  }
}
```

**Infuse (not “convertPower”)**: use `MsgReactorInfuse` (validator + `ualpha` Coin) or `MsgStructGeneratorInfuse` (`structId` + `infuseAmount`). There is no `convertPower` message.
```json
{
  "action": "MsgReactorInfuse",
  "method": "reactor",
  "amount": { "denom": "ualpha", "amount": "100000000" }
}
```

Check the committed infusion and current usable capacity before scheduling additional draw. Include the effective production load at the query height.

### Building Protocol

1. Check the player's power, one charge, the type's build limit and an open compatible slot. The fleet must be on station. For planet builds, confirm the Command Ship is online. Rebuilding the fleet's missing Command Ship is allowed.
2. Submit `MsgStructBuildInitiate` with player ID, type ID, operating ambit and optional slot. Verify the assigned struct ID and reserved power.
3. Read `build-work` for that ID. Save the challenge, proof version, start and first legal heights. The helper can compute while waiting. Recheck the live target before submitting `MsgStructBuildComplete`.
4. Verify the committed struct status, full health and effective load. Construction releases build draw. A nonproducer goes online. An extractor or refinery waits offline for a separate activation.

See [building mechanics](../knowledge/mechanics/building.md) and [work queries](../api/queries/production.md).

### Combat Protocol

**Purpose**: Execute combat actions (attack, defend, raid).

**Attack Request**:
```json
{
  "action": "attack",
  "type": "attack",
  "target": "2-1",
  "structs": ["struct-id-1", "struct-id-2"],
  "verify": {
    "playerOnline": true,
    "sufficientPower": true,
    "structsOnline": true,
    "validTarget": true
  }
}
```

**Raid completion.** Read `raid-work` for the attacking fleet. Confirm this fleet is away, first in the queue, and faces a vulnerable defender. Check the opening and current target. A shield change can move eligibility in either direction. A promoted fleet needs its own challenge. Submit `MsgPlanetRaidComplete` only while eligible and authorized. Confirm transferred stored Ore in the committed result.

**Combat Response**:
```json
{
  "status": "resolved",
  "outcome": {
    "status": "victory",
    "victory": true,
    "storedOreSeized": 5,
    "unitsDestroyed": ["enemy-struct-id"],
    "resourcesLost": {
      "ore": 0
    }
  },
  "battleDetails": {
    "shots": [
      {
        "projectile": 1,
        "evaded": false,
        "blocked": false,
        "damageDealt": 50,
        "targetDestroyed": false
      },
      {
        "projectile": 2,
        "evaded": true,
        "blocked": false,
        "damageDealt": 0,
        "targetDestroyed": false
      }
    ],
    "defenderCounter": {
      "fired": true,
      "damageDealt": 20,
      "note": "Fires once per struct-attack, before block, even on evaded shots"
    },
    "targetCounter": {
      "fired": true,
      "damageDealt": 30,
      "note": "Fires once per struct-attack, after all shots resolve"
    },
    "recoilDamage": 0
  }
}
```

**Raid Outcome Statuses**:
- `raidSuccessful` means the attacker took the defender’s stored Ore
- `attackerDefeated` means the attacking fleet was defeated
- `"attackerRetreated"`: Attacker retreated from the raid before completion

**Defeat by Destruction**:
- Defeat can be triggered when the attacker Command Ship is destroyed
- This is governed by the `TriggerRaidDefeatByDestruction` flag on the Command Ship

**AttackerRetreated Status**:
The `attackerRetreated` status indicates that the attacker chose to retreat from a raid before it was completed. This can occur when:
- Attacker decides to withdraw during the raid
- Attacker's forces are insufficient to continue
- Strategic decision to preserve forces

When `attackerRetreated` status is returned:
- No resources are gained by the attacker
- No resources are lost by the defender
- Attacker's fleet remains intact
- Raid is considered incomplete

**Combat Mechanics**:
- **Evasion**: Based on weapon type (guided vs unguided). Each projectile is evaluated independently.
- **Defender Counter-Attack**: Fires once per struct-attack invocation, before block check, even on evaded shots.
- **Blocking**: Defenders can block for other structs. Block does NOT fire on evaded shots.
- **Damage**: Applied per-projectile after evasion and block checks.
- **Target Counter-Attack**: Fires once per struct-attack invocation, after all shots resolve.
- **Multi-Shot**: Weapons fire multiple shots. Each projectile gets its own EventAttackShotDetail.
- **Recoil**: Some weapons damage attacker.
- **Resolution Order**: Evasion → Defender counter (once, before block, even on evaded) → Block (only if not evaded) → Damage → Target counter (once, after all shots).

### Exploration Protocol

**Purpose**: Explore and chart planets.

Read the [planet](../api/queries/planet.md) for remaining buried Ore, owner and occupied slots. A first exploration creates the player's home. For a replacement, confirm that the current home has zero buried Ore and the fleet is on station. Verify the consequences before signing. Exploration completes the exhausted home, destroys its planetary structs and sends visitors away. Requery the player for the new planet ID and inspect the new slots.

## Gameplay State Queries Protocol

**Purpose**: Query gameplay-specific state information for AI agents.

### Player Online Status Query

**Request Format**:
```json
{
  "action": "queryGameplayState",
  "queryType": "playerOnline",
  "playerId": "structs1...",
  "parameters": {}
}
```

**Response Format**:
```json
{
  "status": "success",
  "queryType": "playerOnline",
  "result": {
    "value": true,
    "status": "online",
    "canAct": true,
    "formula": "(load + structsLoad) <= (capacity + capacitySecondary)",
    "calculation": {
      "capacity": 1000000,
      "capacitySecondary": 0,
      "load": 500000,
      "structsLoad": 500000,
      "availableCapacity": 0,
      "playerOnline": true
    },
    "description": "Player is online - can perform actions"
  }
}
```

### Can Build Query

Check charge, supply, build draw, player limit, on-station fleet, command requirements and slot together. For an existing build, check `build-work` and the current owner state before completing.

### Can Raid Query

A visiting fleet may be queued or face a protected defender. Only an eligible `raid-work` opening for that fleet can accept a proof. `displayedShield` and `workRange` can differ. For example, a shield of 212 gives a range of 165.

### Can Mine Query

Use `production-by-player` and `production` with the specific producer. Track activation and submission independently. An active rig with `activationBlocker=active` can still submit if `submissionBlocker` is empty and the same job remains live. Check the owner’s power separately. For mining read planet Ore, for refining read player Ore.

### Can Explore Query

For an existing home, zero buried Ore allows exploration if the fleet is on station and the other action checks pass. A zero-Ore home stays active and exposed to raids until replacement.

### Fleet Management Protocol

**Purpose**: Manage fleet movement and status.

**Fleet Status**:
- **On Station**: Fleet is at planet - can build on planets, cannot raid
- **Away**: Fleet is away from planet - can raid, cannot build

**Move Fleet Request**:
```json
{
  "action": "moveFleet",
  "fleetId": "9-1",
  "destinationType": 1,
  "destinationId": "2-1",
  "verify": {
    "playerOnline": true,
    "commandShipOnline": true,
    "validDestination": true
  }
}
```

**Move Fleet Response**:
```json
{
  "status": "moved",
  "fleetId": "9-1",
  "newStatus": "onStation",
  "locationId": "2-1",
  "canBuild": true,
  "canRaid": false
}
```

**Fleet Status Query**:
```json
{
  "action": "queryFleetStatus",
  "fleetId": "9-1"
}
```

**Fleet Status Response**:
```json
{
  "status": "success",
  "fleetId": "9-1",
  "fleetStatus": "onStation",
  "canBuild": true,
  "canRaid": false,
  "commandShipOnline": true,
  "requirements": {
    "commandShip": true,
    "commandShipOnline": true,
    "playerOnline": true
  }
}
```

**Fleet Requirements**:
- **Command Ship**: Fleet must have Command Ship to operate
- **Command Ship Online**: Command Ship must be online for fleet operations
- **Player Online**: Player must be online (sufficient power) to control fleet

### Guild Operations Protocol

**Purpose**: Manage guild membership and operations.

Founding a guild requires a reactor with a non-jailed validator, an endpoint, a substation and two Alpha from the player vault. The chain burns one Alpha and uses the other as backing for the initial guild token. Check the signed action and committed guild and vault records. See the [guild skill](/skills/structs-guild/SKILL.html).

**Join Guild Request**:
```json
{
  "action": "joinGuild",
  "guildId": "0-1",
  "verify": {
    "playerOnline": true,
    "notInGuild": true,
    "guildExists": true
  }
}
```

**Join Guild Response**:
```json
{
  "status": "joined",
  "guildId": "0-1",
  "playerId": "structs1...",
  "memberCount": 2
}
```

**Leave Guild Request**:
```json
{
  "action": "leaveGuild",
  "verify": {
    "playerOnline": true,
    "inGuild": true
  }
}
```

**Leave Guild Response**:
```json
{
  "status": "left",
  "playerId": "structs1...",
  "guildId": null
}
```

**Guild Token Operations**:
```json
{
  "action": "mintGuildTokens",
  "guildId": "0-1",
  "amount": "1000000",
  "verify": {
    "playerOnline": true,
    "inGuild": true,
    "guildPermission": true
  }
}
```

**Guild Requirements**:
- **Player Online**: Required for all guild operations
- **Not In Guild**: Required for create/join (player must not be in a guild)
- **In Guild**: Required for leave/token operations (player must be in a guild)
- **Guild Permission**: Required for token operations (trust-based system)

### Planet Management Protocol

**Purpose**: Manage planet ownership and operations beyond exploration.

**Claim Planet**:
Successful exploration establishes the home planet. Read its ID from the player.

**Planet Status Query**:
```json
{
  "action": "queryPlanetStatus",
  "planetId": "2-1"
}
```

**Planet Status Response**:
```json
{
  "status": "success",
  "planetId": "2-1",
  "owner": "structs1...",
  "currentOre": 3,
  "maxOre": 5,
  "isComplete": false,
  "structs": {
    "space": 2,
    "air": 1,
    "land": 1,
    "water": 0
  },
  "slots": {
    "space": 2,
    "air": 3,
    "land": 3,
    "water": 4
  }
}
```

**Planet Completion Check**:
```json
{
  "action": "checkPlanetCompletion",
  "planetId": "2-1"
}
```

**Planet Completion Response**:
```json
{
  "status": "success",
  "planetId": "2-1",
  "isComplete": false,
  "currentOre": 3,
  "consequences": {
    "structsDestroyed": false,
    "fleetsSentAway": false,
    "planetStatus": "active"
  },
  "warning": "When ore is 0 and you explore a new planet, this planet is completed: all its structs are destroyed and fleets sent away"
}
```

**Planet Management Rules**:
- **One Planet at a Time**: You can only own one planet at a time
- **Exploration** establishes ownership before construction
- **Completion Consequences**: When the owner explores with ore at 0, the old planet is completed: all its structs destroyed, fleets sent away
- Protect stored Ore until the refining payout, including while a depleted home is active.

## 5X Framework Protocol

**Purpose**: Execute gameplay loop following 5X Framework.

**Gameplay Loop State**:
```json
{
  "currentPhase": "extract",
  "actions": [
    {
      "actionType": "mine",
      "target": "2-1",
      "status": "active"
    },
    {
      "actionType": "refine",
      "target": "2-1",
      "status": "pending"
    }
  ],
  "nextPhase": "expand",
  "loop": {
    "explore": "Discover galaxy, find resources",
    "extract": "Mine Alpha Matter, convert to Watts",
    "expand": "Control planets, build infrastructure",
    "exterminate": "Defend assets, attack enemies",
    "exchange": "Trade resources, buy/sell equipment"
  }
}
```

**Phase Transitions**:
1. **EXPLORE** → **EXTRACT**: After finding resource-rich planet
2. **EXTRACT** → **EXPAND**: After establishing resource flow
3. **EXPAND** → **EXTERMINATE**: After expanding, defend/attack
4. **EXTERMINATE** → **EXCHANGE**: After combat, trade resources
5. **EXCHANGE** → **EXPLORE**: After trading, explore for more

## Error Cases

**Insufficient Power**:
```json
{
  "error": "insufficientPower",
  "message": "Player offline - insufficient power capacity",
  "required": {
    "capacity": 1000000,
    "consumption": 1500000,
    "shortfall": 500000
  },
  "solution": "Reduce consumption or increase capacity"
}
```

**Build Requirements Not Met**:
```json
{
  "error": "buildRequirementsNotMet",
  "message": "Cannot build - requirements not met",
  "missing": {
    "fleetOnStation": false,
    "commandShipOnline": false
  },
  "solution": "Ensure fleet is on station and Command Ship is online"
}
```

**Resource Security Warning**:
```json
{
  "warning": "resourceSecurity",
  "message": "Ore stored - can be stolen in raids",
  "oreStored": 10,
  "solution": "Start refining when possible and protect stored Ore until the payout"
}
```

## Best Practices

1. **Resource Security**: Protect stored Ore throughout the refining streak
2. **Power Management**: Monitor power capacity to stay online
3. **Build Requirements**: Verify all requirements before building
4. **Combat Preparation**: Ensure sufficient power and online status
5. **Planet Completion**: Plan for planet depletion consequences
6. **Fleet Management**: Keep Command Ship online for operations
7. **Defense First**: Build defenses before expanding

## Examples

See the [production loop](../examples/gameplay-mining-bot.md).

