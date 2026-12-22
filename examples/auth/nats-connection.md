---
description: "Connecting to NATS for streaming: native protocol and WebSocket, subscribing to subjects, handling messages, and reconnecting."
---

# NATS Streaming Connection

Connection, subscription, message handling, and reconnection examples for NATS

---

## Overview

Structs uses NATS messaging (via GRASS) for real-time game state streaming. Clients can connect using the native NATS protocol or NATS over a WebSocket. This document covers connection setup, subject subscription, message processing, and reconnection handling with code examples in JavaScript and Python.

## Connect via NATS Protocol

Connect directly to the NATS server using the native protocol. Authentication is optional.

Connection URL: `nats://localhost:4222`

JavaScript:

```javascript
import { connect } from 'nats';

const nc = await connect({ servers: ['nats://localhost:4222'] });
```

Python:

```python
import asyncio
from nats.aio.client import Client as NATS

async def main():
    nc = NATS()
    await nc.connect('nats://localhost:4222')

asyncio.run(main())
```

After connecting, subscribe to the desired subjects for real-time updates.

## Connect via WebSocket

Use a NATS client over a WebSocket in the browser. The game client uses `@nats-io/nats-core`. The socket carries the NATS protocol, so a plain `WebSocket` that sends JSON does not work.

Connection URL: `ws://localhost:1443` locally, `wss://crew.oh.energy:1443` for Orbital Hydro on the public testnet (TLS only)

```javascript
import { wsconnect } from '@nats-io/nats-core';

const nc = await wsconnect({ servers: 'wss://crew.oh.energy:1443' });

for await (const message of nc.subscribe('consensus')) {
  const { height } = message.json();
  console.log('block', height);
}
```

The public servers accept a connection without a user name or password.

## Subscribe to Subjects

Subscribe to NATS subjects to receive real-time updates for specific entities.

Available subjects:
- `structs.player.{guild_id}.{player_id}` -- Player-specific updates (e.g. `structs.player.0-1.1-11`)
- `structs.planet.{planet_id}.*` -- Planet activity, including raids, struct and fleet events (e.g. `structs.planet.2-1.*`)
- `consensus` -- New block

JavaScript:

```javascript
const playerSub = nc.subscribe('structs.player.0-1.1-11', {
  callback: (err, msg) => {
    if (err) {
      console.error('Error:', err);
      return;
    }
    handlePlayerUpdate(msg.json());
  }
});
```

Python:

```python
import json

async def player_handler(msg):
    data = json.loads(msg.data.decode())
    handle_player_update(data)

await nc.subscribe('structs.player.0-1.1-11', cb=player_handler)
```

## Handle NATS Messages

When a message arrives, it contains a subject and data payload. Process messages by parsing the data, validating the format, updating local game state, and then acting on the update.

Example message:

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

The fields are the row's snake_case columns at the top level. There is no `data` wrapper.

Message handling steps:
1. Parse message data from the raw payload
2. Validate the message format
3. Update local game state with the new data
4. Process the update (trigger any dependent logic)

JavaScript:

```javascript
function handlePlayerUpdate(data) {
  gameState.players[data.id] = data;
  processPlayerUpdate(data);
}
```

## Handle Reconnection

The NATS clients reconnect and restore subscriptions by themselves. Set the limits, then handle the case where they give up.

JavaScript:

```javascript
import { connect } from 'nats';

const nc = await connect({
  servers: ['nats://localhost:4222'],
  maxReconnectAttempts: -1, // keep trying
  reconnectTimeWait: 2000   // milliseconds between attempts
});

nc.closed().then((err) => {
  console.log('Connection closed for good', err ?? '');
});
```

Reconnection procedure:
1. Let the client reconnect
2. If the connection closes for good, connect again with a delay that grows on each failure
3. Subscribe again on the new connection
4. Read current state from the API. Events sent while you were away are not replayed
5. Resume message processing

## Cross-References

- Streaming protocol: [Streaming Protocol](../../protocols/streaming.md)
- Event types: [GRASS Event Types](../../api/streaming/event-types.md)
- Working API examples (streaming section): [Working API Examples](../working-api-examples.md)
- Event schemas: [GRASS Event Schemas](../../api/streaming/event-schemas.md)
