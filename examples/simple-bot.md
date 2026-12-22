---
description: A minimal bot that monitors player state and performs basic actions. Configuration, state handling, and behaviours.
---

# Simple Bot Example

Monitor player state and perform basic actions

---

## Overview

SimpleBot is a minimal bot implementation for Structs that demonstrates core patterns: periodic state monitoring and conditional action execution. It polls game state on a fixed interval and builds structs when resource thresholds are met.

## Configuration

The bot connects to the consensus network API and operates on behalf of a single player. Actions can be individually enabled or disabled.

```json
{
  "baseUrl": "http://localhost:1317",
  "playerId": "1-11",
  "updateFrequency": 10000,
  "actions": {
    "enabled": ["monitor", "build"],
    "disabled": ["attack", "raid"]
  }
}
```

## Bot State

The bot maintains local state that is refreshed each monitoring cycle:

| Field | Type | Description |
|-------|------|-------------|
| `blockHeight` | number | Current chain block height |
| `lastSyncTime` | number | Timestamp of last state sync |
| `player` | object | Player entity data |
| `planets` | array | Player's planets |
| `structs` | array | Player's structs |

## Behaviors

### Monitor Game State

Runs every 10 seconds. Queries the chain for the player's current game state.

**Step 1** -- Query current block height:

```json
{
  "action": "query",
  "endpoint": "GET /blockheight",
  "store": "state.blockHeight"
}
```

**Step 2** -- Query player data:

```json
{
  "action": "query",
  "endpoint": "GET /structs/player/{playerId}",
  "store": "state.player"
}
```

**Step 3** -- Query player's planets:

```json
{
  "action": "query",
  "endpoint": "GET /structs/planet_by_player/{playerId}",
  "store": "state.planets"
}
```

**Step 4** -- Query each of the player's structs. The planet and fleet records hold struct IDs in their `space`, `air`, `land` and `water` arrays, and the fleet's `commandStruct` field. There is no owner filter on `/structs/struct`.

```json
{
  "action": "query",
  "endpoint": "GET /structs/struct/{structId}",
  "store": "state.structs"
}
```

### Build Struct When Possible

Triggered when the player has the power and charge for it. Building costs no Alpha. This is a two-step build process: initiate the build, then complete it with proof-of-work.

**Precondition checks** (abort if any fail):

1. Player must be online (`(load + structsLoad) <= (capacity + capacitySecondary)`)
2. Free capacity must cover the struct type's `buildDraw`, and charge must cover its `buildCharge`
3. Player must own at least one planet

**Step 1** -- Submit build initiation transaction:

```json
{
  "action": "transaction",
  "type": "MsgStructBuildInitiate",
  "params": {
    "creator": "{playerAddress}",
    "playerId": "{playerId}",
    "structTypeId": "14",
    "operatingAmbit": "land",
    "slot": "0"
  }
}
```

**Step 2** -- Wait for transaction confirmation.

**Step 3** -- Read the new struct ID from slot 0 of the planet's `land` array.

**Step 4** -- Compute proof-of-work for the struct.

**Step 5** -- Submit build completion transaction:

```json
{
  "action": "transaction",
  "type": "MsgStructBuildComplete",
  "params": {
    "creator": "{playerAddress}",
    "structId": "{structId}",
    "proof": "{proofOfWorkHash}",
    "nonce": "{proofOfWorkNonce}"
  }
}
```

## Error Handling

| Error | Action | Retry |
|-------|--------|-------|
| `500` with `object not found` (code 1050) | The ID does not exist. Log the error | No |
| Any other `500` | Retry with exponential backoff | Up to 3 attempts |
| `PLAYER_OFFLINE` | Wait until the player comes online | N/A |
| `INSUFFICIENT_RESOURCES` | Wait until resources are available | N/A |

For retryable server errors, the bot uses exponential backoff starting at 1 second, doubling each attempt up to a maximum of 3 retries.

## Cross-References

- Action protocol: [Action protocol for submitting transactions](../protocols/action-protocol.md)
- Entity schemas: [Structs Entity Definitions](../schemas/entities.md)
- Error handling patterns: [Error Handling Protocol](../protocols/error-handling.md)
- Retry strategies: [Retry Strategies Pattern](../patterns/retry-strategies.md)
