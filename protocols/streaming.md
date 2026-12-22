---
description: "Connect to real-time game events through GRASS over NATS: architecture, connection methods, subject patterns, and worked examples."
---

# Streaming Protocol

**Status**: Stable

---

## Overview

The Streaming Protocol defines how AI agents should connect to and consume real-time game state updates from GRASS (Guild Rapid Alert System Stream) via NATS messaging.

**Key Principles**:
1. **GRASS uses NATS** — Not direct WebSocket connections
2. **Sync-state writes game state** — The `structs-sync-state` indexer commits chain events to PostgreSQL; PG triggers fire `NOTIFY 'grass'`
3. **Subject-based subscriptions** — Subscribe to specific entity subjects
4. **Handle reconnections** — Implement robust reconnection logic
5. **Process messages efficiently** — Handle high message volumes

The original structsd events (Tendermint `tx.events` / `block_events`) are catalogued in [Chain events (Cosmos / Tendermint)](../api/chain-events.md). GRASS is not a 1:1 mirror of that log.

**Last Updated**: 2026-12-22

---

## Architecture

### How GRASS Works

```
structsd (chain RPC)
    ↓
structs-sync-state → PostgreSQL (structs.* tables)
    ↓ (NOTIFY 'grass' via PG triggers)
structs-grass Service
    ↓ (publishes to NATS)
NATS Server
    ↓ (subscribes)
AI Agent / Client
```

**Flow**:
1. `structs-sync-state` ingests chain events and writes game state to PostgreSQL
2. PG triggers on `structs.*` tables fire `NOTIFY` on channel `'grass'`
3. `structs-grass` listens to PostgreSQL NOTIFY and publishes to NATS subjects
4. Clients connect to NATS and subscribe to subjects
5. Clients receive real-time updates via NATS messages

Each new block is published on the `consensus` subject with category `block`. The indexed height is also in `sync_state.sync_cursor` and `structs.current_block`.

---

## Connection Methods

### Method 1: NATS Protocol (Recommended)

**URL**: `nats://localhost:4222`  
**Protocol**: NATS  
**Use Case**: Server-side applications, high performance

**Connection**:
```json
{
  "connection": {
    "url": "nats://localhost:4222",
    "protocol": "NATS",
    "authentication": "optional"
  }
}
```

### Method 2: NATS WebSocket (Browser-Compatible)

**URL**: `ws://localhost:1443` locally, `wss://crew.oh.energy:1443` for Orbital Hydro on the public testnet (TLS only)  
**Protocol**: NATS over WebSocket  
**Use Case**: Browser applications, WebSocket compatibility

**Connection**:
```json
{
  "connection": {
    "url": "ws://localhost:1443",
    "protocol": "NATS",
    "transport": "WebSocket",
    "authentication": "optional"
  }
}
```

---

## Subject Patterns

### Subject Structure

**Format**: `structs.{entity}.{...ids}`. The number of parts depends on the entity.

**Examples**:
- `structs.player.0-1.1-11` - Player 1-11 in guild 0-1 updates (guild-scoped)
- `structs.planet.2-1.1-11` - Planet 2-1 updates (owner player 1-11)
- `structs.guild.0-1` - Guild 0-1 updates
- `consensus` - New block

There are no `structs.struct.*`, `structs.fleet.*` or `structs.global` subjects: struct and fleet events arrive as `planet_activity` on `structs.planet.{planet_id}.{owner_player_id}`, and blocks arrive on `consensus`.

> **Grid and planet subjects end with the owning `player_id`** (added 2026-07-07): `structs.grid.{objectType}.{objectId}.{playerId}` and `structs.planet.{planetId}.{playerId}` (the literal `noPlayer` when unresolved), and the payloads include a `player_id` field. NATS `*` matches exactly one token and `>` matches the rest — so subscribe with `structs.planet.{planetId}.*` (one planet) or `structs.planet.>` (all); a bare `structs.planet.*` no longer matches. The player subject is likewise three tokens, so use `structs.player.>`.

### Available Subjects

**Player Subjects**:
- `structs.player.>` - All player updates (wildcard; the subject is three tokens)
- `structs.player.{guildId}.{playerId}` - Specific player updates (guild-scoped, uses entity-id format)
- Example: `structs.player.0-1.1-11` - Player 1-11 in guild 0-1

**Planet Subjects**:
- `structs.planet.>` - All planet updates (wildcard)
- `structs.planet.{planetId}.{playerId}` - Specific planet updates (owner-suffixed; subscribe `structs.planet.{planetId}.*`)
- Example: `structs.planet.2-1.1-11` - Planet 2-1 owned by player 1-11

**Grid Subjects**:
- `structs.grid.>` - All grid attribute changes (wildcard)
- `structs.grid.{objectType}.{objectId}.{playerId}` - Specific object's attribute changes (owner-suffixed)
- Example: `structs.grid.struct.5-1.1-11` - Struct 5-1 (owner 1-11) attribute changes

**Guild Subjects**:
- `structs.guild.*` - All guild updates (wildcard)
- `structs.guild.{guildId}` - Specific guild updates (uses entity-id format)
- Example: `structs.guild.0-1` - Guild 0-1 (type 0, index 1)

**Block Subject**:
- `consensus` - New block (height, time)

Struct and fleet events have no subjects of their own: they arrive as `planet_activity` on the planet subject.

---

## Connection Examples

### JavaScript/TypeScript (NATS Protocol)

```typescript
import { connect } from 'nats';

async function connectToGRASS() {
  // Connect to NATS
  const nc = await connect({
    servers: ['nats://localhost:4222']
  });

  // Subscribe to player updates
  const playerSub = nc.subscribe('structs.player.0-1.1-11', {
    callback: (err, msg) => {
      if (err) {
        console.error('Error:', err);
        return;
      }
      
      const data = msg.json();
      console.log('Player update:', data);
      
      // Process update
      handlePlayerUpdate(data);
    }
  });

  // Subscribe to planet updates
  const planetSub = nc.subscribe('structs.planet.2-1.*', {
    callback: (err, msg) => {
      if (err) {
        console.error('Error:', err);
        return;
      }
      
      const data = msg.json();
      console.log('Planet update:', data);
      
      // Process update
      handlePlanetUpdate(data);
    }
  });

  // Subscribe to global updates
  const globalSub = nc.subscribe('consensus', {
    callback: (err, msg) => {
      if (err) {
        console.error('Error:', err);
        return;
      }
      
      const data = msg.json();
      console.log('Global update:', data);
      
      // Process update
      handleGlobalUpdate(data);
    }
  });

  // Keep connection alive
  console.log('Connected to GRASS. Listening for updates...');
  
  // Handle connection close
  nc.closed().then(() => {
    console.log('Connection closed');
  });
}

function handlePlayerUpdate(data: any) {
  // Update local game state
  gameState.players[data.id] = data;
}

function handlePlanetUpdate(data: any) {
  // Update local game state
  // Planet messages are events, not planet rows: read category and detail
  applyPlanetEvent(data.planet_id, data.category, data.detail);
}

function handleGlobalUpdate(data: any) {
  // Update global state
  gameState.global = data;
}

connectToGRASS();
```

### JavaScript/TypeScript (NATS WebSocket)

```typescript
// The socket carries the NATS protocol, so use a NATS client, not a raw WebSocket
import { wsconnect } from '@nats-io/nats-core';

const nc = await wsconnect({ servers: 'wss://crew.oh.energy:1443' });

const handlers: Record<string, (data: any) => void> = {
  'structs.player.0-1.1-11': handlePlayerUpdate,
  'structs.planet.2-1.*': handlePlanetUpdate,
  'consensus': handleGlobalUpdate
};

for (const [subject, handle] of Object.entries(handlers)) {
  nc.subscribe(subject, {
    callback: (err, msg) => {
      if (err) {
        console.error('Error:', err);
        return;
      }
      handle(msg.json());
    }
  });
}
```

### Python (NATS Protocol)

```python
import asyncio
from nats.aio.client import Client as NATS
import json

async def connect_to_grass():
    nc = NATS()
    
    # Connect to NATS
    await nc.connect('nats://localhost:4222')
    
    print('Connected to GRASS')
    
    # Subscribe to player updates
    async def player_handler(msg):
        data = json.loads(msg.data.decode())
        print(f'Player update: {data}')
        handle_player_update(data)
    
    await nc.subscribe('structs.player.0-1.1-11', cb=player_handler)
    
    # Subscribe to planet updates
    async def planet_handler(msg):
        data = json.loads(msg.data.decode())
        print(f'Planet update: {data}')
        handle_planet_update(data)
    
    await nc.subscribe('structs.planet.2-1.*', cb=planet_handler)
    
    # Subscribe to global updates
    async def global_handler(msg):
        data = json.loads(msg.data.decode())
        print(f'Global update: {data}')
        handle_global_update(data)
    
    await nc.subscribe('consensus', cb=global_handler)
    
    # Keep connection alive
    try:
        await asyncio.sleep(3600)  # Run for 1 hour
    except KeyboardInterrupt:
        pass
    finally:
        await nc.close()

def handle_player_update(data):
    # Update local game state
    game_state['players'][data['id']] = data

def handle_planet_update(data):
    # Update local game state
    # Planet messages are events, not planet rows: read category and detail
    apply_planet_event(data['planet_id'], data['category'], data.get('detail'))

def handle_global_update(data):
    # Update global state
    game_state['global'] = data

# Run
asyncio.run(connect_to_grass())
```

---

## Message Format

### Message Structure

Every message is one flat JSON object. `subject` and `category` say what it is. There is no `data` wrapper, and keys are snake_case.

```json
{
  "subject": "structs.player.0-1.1-11",
  "category": "player_consensus",
  "id": "1-11",
  "guild_id": "0-1",
  "primary_address": "structs1abc...",
  "updated_at": "2026-12-22T12:00:00Z"
}
```

### Entity Update Messages

**Player Update**: the `structs.player` row, as above. The row has more columns than the example.

**Planet Activity Event** (struct health):
```json
{
  "subject": "structs.planet.2-1.1-11",
  "category": "struct_health",
  "planet_id": "2-1",
  "player_id": "1-11",
  "seq": 42,
  "time": "2026-12-22T12:00:00.123456Z",
  "block_height": 4730294,
  "detail": {
    "struct_id": "5-42",
    "health": 4,
    "health_old": 6
  }
}
```

**Note**: Every row written to the `planet_activity` table is published this way. `category` names the event and `detail` holds its fields. A large event can arrive as a stub without `detail`. See [Event Types](../api/streaming/event-types.md#struct_attack-payload-stubbing).

**Grid Update**:
```json
{
  "subject": "structs.grid.player.1-11.1-11",
  "category": "structsLoad",
  "object_type": "player",
  "object_id": "1-11",
  "player_id": "1-11",
  "value": 50,
  "value_old": 0,
  "value_p": 50000,
  "value_old_p": 0,
  "updated_at": "2026-12-22T12:00:00Z"
}
```

`value_p` is the raw chain value (mW for power). `value` is the display value (whole watts).

**Global Update**:
```json
{
  "subject": "consensus",
  "category": "block",
  "height": 4730294,
  "updated_at": "2026-12-22T19:19:21Z"
}
```

---

## Subscription Patterns

### Pattern 1: Single Entity Subscription

**Use Case**: Monitor a specific entity

```json
{
  "pattern": "single-entity",
  "subscription": {
    "subject": "structs.player.0-1.1-11",
    "description": "Monitor player 1-11 in guild 0-1"
  }
}
```

### Pattern 2: Multiple Entity Subscriptions

**Use Case**: Monitor multiple specific entities

```json
{
  "pattern": "multiple-entities",
  "subscriptions": [
    {
      "subject": "structs.player.0-1.1-11",
      "description": "Monitor player 1-11 in guild 0-1"
    },
    {
      "subject": "structs.planet.2-1.*",
      "description": "Monitor planet 2-1"
    },
    {
      "subject": "structs.guild.0-1",
      "description": "Monitor guild 0-1"
    }
  ]
}
```

### Pattern 3: Wildcard Subscription

**Use Case**: Monitor all entities of a type

```json
{
  "pattern": "wildcard",
  "subscription": {
    "subject": "structs.player.>",
    "description": "Monitor all players (the player subject is three tokens, so use > not *)"
  }
}
```

### Pattern 4: Global Subscription

**Use Case**: Monitor global game state

```json
{
  "pattern": "global",
  "subscription": {
    "subject": "consensus",
    "description": "Monitor global game state"
  }
}
```

---

## Error Handling

### Connection Errors

**Connection Failed**:
```json
{
  "error": "connection-failed",
  "recovery": {
    "step1": "wait",
    "step2": "retry-connection",
    "step3": "exponential-backoff"
  }
}
```

**Connection Lost**:
```json
{
  "error": "connection-lost",
  "recovery": {
    "step1": "detect-disconnect",
    "step2": "reconnect",
    "step3": "re-subscribe",
    "step4": "resume-processing"
  }
}
```

### Message Errors

**Invalid Message Format**:
```json
{
  "error": "invalid-message",
  "recovery": {
    "step1": "log-error",
    "step2": "skip-message",
    "step3": "continue-processing"
  }
}
```

**Message Processing Error**:
```json
{
  "error": "processing-error",
  "recovery": {
    "step1": "log-error",
    "step2": "handle-gracefully",
    "step3": "continue-processing"
  }
}
```

### Reconnection Strategy

```json
{
  "reconnection": {
    "maxRetries": 10,
    "initialDelay": 1000,
    "maxDelay": 30000,
    "backoff": "exponential",
    "onReconnect": [
      "re-subscribe-to-all-subjects",
      "resume-processing"
    ]
  }
}
```

---

## Best Practices

### Performance

1. **Batch Processing** - Process multiple messages in batches
2. **Async Processing** - Use async/await for non-blocking processing
3. **Message Queuing** - Queue messages if processing is slow
4. **Selective Subscriptions** - Only subscribe to needed subjects

### Reliability

1. **Handle Reconnections** - Implement robust reconnection logic
2. **Gap Recovery** - Plain NATS subjects are not replayed. After a disconnect, read current state from the API
3. **Error Logging** - Log all errors for debugging
4. **Health Monitoring** - Monitor connection health

### State Management

1. **Update Local State** - Keep local state synchronized
2. **Handle Conflicts** - Resolve state conflicts gracefully
3. **State Validation** - Validate state updates
4. **State Persistence** - Persist state for recovery

---

## Configuration

### Connection Configuration

```json
{
  "streaming": {
    "nats": {
      "url": "nats://localhost:4222",
      "reconnect": true,
      "maxReconnectAttempts": 10,
      "reconnectTimeWait": 2000
    },
    "natsWebSocket": {
      "url": "ws://localhost:1443",
      "reconnect": true,
      "maxReconnectAttempts": 10,
      "reconnectTimeWait": 2000
    }
  }
}
```

### Subscription Configuration

```json
{
  "subscriptions": {
    "players": [
      "structs.player.0-1.1-11",
      "structs.player.0-1.1-12"
    ],
    "planets": [
      "structs.planet.2-1.*",
      "structs.planet.2-2.*"
    ],
    "global": [
      "consensus"
    ]
  }
}
```

---

## Examples

### Complete Streaming Example

```json
{
  "example": "complete-streaming-setup",
  "steps": [
    {
      "step": 1,
      "action": "connect",
      "url": "nats://localhost:4222",
      "store": "connection"
    },
    {
      "step": 2,
      "action": "subscribe",
      "subject": "structs.player.0-1.1-11",
      "handler": "handlePlayerUpdate"
    },
    {
      "step": 3,
      "action": "subscribe",
      "subject": "structs.planet.2-1.*",
      "handler": "handlePlanetUpdate"
    },
    {
      "step": 4,
      "action": "subscribe",
      "subject": "consensus",
      "handler": "handleGlobalUpdate"
    },
    {
      "step": 5,
      "action": "listen",
      "duration": "indefinite"
    }
  ]
}
```

---

*Last Updated: December 2026*
