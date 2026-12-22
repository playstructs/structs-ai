---
description: A worked workflow for handling the attackerRetreated raid outcome, with the other outcome scenarios for comparison.
---

# Raid Attacker Retreated Workflow

**Description**: Detailed workflow for handling attackerRetreated raid outcome

`attackerRetreated` is a raid status. The chain emits it when the fleet at the head of a planet's visitor queue leaves with `fleet-move` before a raid is completed. There is no retreat message, no raid object on the planet and no win or loss field.

---

## Workflow: Handle Attacker Retreated Status

### Step 1: Initiate Raid

A raid starts when a fleet arrives at another player's active home planet. Send `MsgFleetMove` with the planet as the destination.

**Request**:

```json
{
  "@type": "/structs.structs.MsgFleetMove",
  "creator": "structs1...",
  "fleetId": "9-1",
  "destinationLocationId": "2-1"
}
```

The owner must be online and the fleet's Command Ship built and online. The first fleet in the queue is the raider, and the chain emits `initiated`.

### Step 2: Wait for Raid Completion

Watch the raid status. Use the stream, or poll.

| Parameter | Value |
|-----------|-------|
| Stream | GRASS subject `structs.planet.{planet_id}.*`, category `raid_status` |
| Endpoint | `GET /api/planet/{planet_id}/raid/active` on the Guild API (needs login) |
| Interval | About one block (1.5 seconds) at most |
| Check Field | `data.status` |

### Step 3: Check Raid Outcome

Read the last `raid_status` event for the planet, or the Guild API list of raids by status.

**Endpoint**: `GET /api/planet-raid/status/{status}/page/{page}` (needs login)

**Expected Fields**:

| Field | Expected Value |
|-------|----------------|
| `planet_id` | `2-1` |
| `fleet_id` | `9-1` |
| `status` | `attackerRetreated` |

### Step 4: Handle Attacker Retreated Status

A retreat ends the raid without a payout.

**Actions**:

1. No Ore moves
2. The fleet goes to the planet it was sent to
3. Damage from earlier fighting stays on both sides
4. The next fleet in the queue, if there is one, becomes the raider

### Step 5: Verify Fleet Status

Confirm where the fleet is.

**Endpoint**: `GET /structs/fleet/{fleetId}`

**Expected Fields**:

| Field | Expected Value |
|-------|----------------|
| `Fleet.status` | `onStation` at home, `away` at another planet |
| `Fleet.locationId` | The planet the fleet moved to |

### Step 6: Verify Resource Status

Confirm no Ore was transferred.

**Attacker Resources** -- `GET /structs/player/{attackerId}`, and **Defender Resources** -- `GET /structs/player/{defenderId}`:

| Field | Expected Value |
|-------|----------------|
| `gridAttributes.ore` | not changed by the retreat |
| `playerInventory.rocks` | not changed. A raid never takes Alpha Matter |

---

## Raid Outcome Scenarios

The chain uses these status values:

| Status | Meaning |
|--------|---------|
| `initiated` | A fleet became the raider |
| `ongoing` | The defender's Command Ship is online, so shields are up |
| `shieldsVulnerable` | The defender's Command Ship is offline, destroyed or missing. The raid can be completed |
| `raidSuccessful` | The raider completed the raid |
| `attackerDefeated` | The raider was beaten and its fleet sent home |
| `attackerRetreated` | The raider left |
| `demilitarized` | The defender completed the planet and explored a new one. Visiting fleets were sent home |

### attackerRetreated

The raider's fleet left before the raid was completed.

**Example Event Detail**:

```json
{
  "planet_id": "2-1",
  "fleet_id": "9-1",
  "status": "attackerRetreated",
  "seized_ore": "0"
}
```

### victory

The status is `raidSuccessful`. The attacker takes all the Ore the defender had stored, and the fleet goes home.

**Example Event Detail**:

```json
{
  "planet_id": "2-1",
  "fleet_id": "9-1",
  "status": "raidSuccessful",
  "seized_ore": "3"
}
```

### defeat

The status is `attackerDefeated`. The raider's Command Ship was destroyed and the fleet was sent home.

**Example Event Detail**:

```json
{
  "planet_id": "2-1",
  "fleet_id": "9-1",
  "status": "attackerDefeated",
  "seized_ore": "0"
}
```

---

## Retreat Handling Patterns

The chain records the same status whatever the reason.

### Pattern 1: Strategic Retreat

- **Description**: Leave when your forces are too weak to open the shields
- **Action**: `MsgFleetMove` to your home planet
- **Result**: `attackerRetreated` status

### Pattern 2: Tactical Withdrawal

- **Description**: Leave before you lose the Command Ship
- **Action**: `MsgFleetMove` while the Command Ship is still online. A fleet without an online Command Ship cannot move
- **Result**: `attackerRetreated` status

### Pattern 3: Change of Plans

- **Description**: Leave for another target
- **Action**: `MsgFleetMove` to the other planet. A new raid starts there
- **Result**: `attackerRetreated` status on the first planet

---

## Resource Management on Retreat

When an attacker retreats, no resources are transferred between attacker and defender.

### Attacker

| Resource | Status |
|----------|--------|
| Alpha Matter | unchanged |
| Ore | unchanged |
| Fleet | keeps any losses from the fight |

### Defender

| Resource | Status |
|----------|--------|
| Alpha Matter | unchanged |
| Ore | unchanged |
| Defenses | keep any losses from the fight |

### Outcome Comparison

| Outcome | Attacker Ore | Defender Ore | Alpha Matter | Attacker Fleet |
|---------|--------------|--------------|--------------|----------------|
| `raidSuccessful` | gains all the defender's stored Ore | drops to 0 | unchanged | goes home |
| `attackerDefeated` | unchanged | unchanged | unchanged | sent home without its Command Ship |
| `attackerRetreated` | unchanged | unchanged | unchanged | goes where you sent it |

---

## Status Checking

### Check Raid Status

**Endpoint**: `GET /api/planet/{planet_id}/raid/active` (needs login)

`data` is `null` when no raid is active. Otherwise it holds:

- `planet_id`
- `fleet_id`
- `fleet_owner`
- `status`
- `updated_at`

### Check if Attacker Retreated

```javascript
const isAttackerRetreated = (raid) => raid.status === 'attackerRetreated';
```

```python
def is_attacker_retreated(raid):
    return raid['status'] == 'attackerRetreated'
```

```go
func isAttackerRetreated(status string) bool {
    return status == "attackerRetreated"
}
```

### Handle All Outcomes

```javascript
switch (raid.status) {
  case 'raidSuccessful':
    handleSuccess(raid);
    break;
  case 'attackerDefeated':
    handleDefeat(raid);
    break;
  case 'attackerRetreated':
    handleRetreat(raid);
    break;
  case 'demilitarized':
    handlePlanetCompleted(raid);
    break;
}
```

```python
if raid['status'] == 'raidSuccessful':
    handle_success(raid)
elif raid['status'] == 'attackerDefeated':
    handle_defeat(raid)
elif raid['status'] == 'attackerRetreated':
    handle_retreat(raid)
elif raid['status'] == 'demilitarized':
    handle_planet_completed(raid)
```

---

## Streaming Events

### PlanetRaidStatusEvent

The chain event is `structs.structs.EventRaid`. GRASS sends it on `structs.planet.{planet_id}.{player_id}` with category `raid_status`.

| Field | Type | Values |
|-------|------|--------|
| `category` | string | `raid_status` |
| `detail.status` | string | One of the status values above |
| `detail.fleet_id` | string | The raiding fleet |
| `detail.planet_id` | string | The raided planet |
| `detail.seized_ore` | string | Ore taken |

**Example Event** (shortened):

```json
{
  "category": "raid_status",
  "planet_id": "2-1",
  "detail": {
    "planet_id": "2-1",
    "fleet_id": "9-1",
    "status": "attackerRetreated",
    "seized_ore": "0"
  }
}
```

The payload has no attacker player ID. Read `owner` from `GET /structs/fleet/{fleetId}`.

---

## Examples

### Scenario 1: Attacker Retreats Due to Strong Defenses

- **Workflow**: The fleet arrives, the defender's Command Ship stays online, and the fleet moves home
- **Outcome**: `attackerRetreated`

### Scenario 2: Attacker Retreats to Preserve Fleet

- **Workflow**: The fleet takes damage and moves home while its Command Ship is online
- **Outcome**: `attackerRetreated`

### Scenario 3: Attacker Retreats After Change of Plans

- **Workflow**: The fleet moves on to another planet
- **Outcome**: `attackerRetreated` on the first planet, `initiated` on the second if it heads the queue there
