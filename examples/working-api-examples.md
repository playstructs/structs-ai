---
description: API examples verified against the actual repositories and live deployments, covering the consensus network, the web application, and RPC.
redirect_from:
  - /examples/workflows/get-player-and-planets
  - /examples/workflows/get-player-and-planets.html
  - /examples/workflows/query-guild-stats
  - /examples/workflows/query-guild-stats.html
---

# Working API Examples

**Verified**: All examples verified against actual code repositories and live deployments

---

## Overview

These are working API examples for all Structs APIs: the consensus network API, the web application API, the RPC API, NATS streaming, and client libraries in TypeScript and Python. Each example has been verified against real deployments.

## Consensus Network API

Base URL: `http://localhost:1317`
Base path: `/structs`

### Query Player (Direct HTTP)

```json
{
  "method": "GET",
  "url": "http://localhost:1317/structs/player/1-1",
  "headers": {
    "Accept": "application/json"
  }
}
```

Response:

```json
{
  "Player": {
    "id": "1-1",
    "index": "1",
    "guildId": "0-1",
    "substationId": "4-1",
    "primaryAddress": "structs1...",
    "planetId": "2-1",
    "fleetId": "9-1",
    "name": ""
  },
  "gridAttributes": {
    "capacity": "0",
    "load": "0",
    "structsLoad": "25000"
  },
  "playerInventory": {
    "rocks": { "denom": "ualpha", "amount": "0" }
  }
}
```

The example is shortened. Every uint64 is a string. There is no online field: a player is online when `load + structsLoad <= capacity + the substation's connectionCapacity`.

### Query Player (curl)

```bash
curl -s http://localhost:1317/structs/player/1-1 | jq
```

### Query Planets by Player

```json
{
  "method": "GET",
  "url": "http://localhost:1317/structs/planet_by_player/1-1",
  "headers": {
    "Accept": "application/json"
  }
}
```

Response:

```json
{
  "Planet": [
    {
      "id": "2-1",
      "owner": "1-1",
      "maxOre": "5",
      "space": ["", "", "", ""],
      "status": "active"
    }
  ],
  "pagination": { "next_key": null, "total": "0" }
}
```

### Query Block Height

```json
{
  "method": "GET",
  "url": "http://localhost:1317/blockheight",
  "headers": {
    "Accept": "application/json"
  }
}
```

Response:

```json
{
  "blockHeight": "12345"
}
```

### List Players (Paginated)

```json
{
  "method": "GET",
  "url": "http://localhost:1317/structs/player?pagination.key=&pagination.limit=100",
  "headers": {
    "Accept": "application/json"
  }
}
```

Response:

```json
{
  "Player": [],
  "pagination": {
    "next_key": null,
    "total": "0"
  }
}
```

## Web Application API

Base URL: `http://localhost:8080`
Base path: `/api`

### Query Player (Webapp)

```json
{
  "method": "GET",
  "url": "http://localhost:8080/api/player/1-1",
  "headers": {
    "Accept": "application/json"
  }
}
```

### Query Guild (Webapp)

```json
{
  "method": "GET",
  "url": "http://localhost:8080/api/guild/0-1",
  "headers": {
    "Accept": "application/json"
  }
}
```

### Query Planet Shield Health

```json
{
  "method": "GET",
  "url": "http://localhost:8080/api/planet/2-1/shield/health",
  "headers": {
    "Accept": "application/json"
  }
}
```

### Login (Webapp — Cosmos signature)

Sign the message `LOGIN_GUILD{guildId}ADDRESS{address}DATETIME{unix_timestamp}` with the address's key; there is no username/password.

```json
{
  "method": "POST",
  "url": "http://localhost:8080/api/auth/login",
  "headers": {
    "Content-Type": "application/json"
  },
  "body": {
    "address": "structs1...",
    "signature": "[128 hex characters]",
    "pubkey": "[66 hex characters]",
    "guild_id": "0-1",
    "unix_timestamp": "1715000000"
  }
}
```

Response:

```json
{
  "status": 200,
  "headers": {
    "Set-Cookie": "PHPSESSID=..."
  },
  "body": {
    "success": true,
    "errors": [],
    "data": null
  }
}
```

## RPC API

Base URL: `http://localhost:26657`

### RPC Status

```json
{
  "method": "GET",
  "url": "http://localhost:26657/status",
  "headers": {
    "Accept": "application/json"
  }
}
```

Response:

```json
{
  "jsonrpc": "2.0",
  "id": -1,
  "result": {
    "node_info": {},
    "sync_info": {},
    "validator_info": {}
  }
}
```

### RPC Block by Height

```json
{
  "method": "GET",
  "url": "http://localhost:26657/block?height=12345",
  "headers": {
    "Accept": "application/json"
  }
}
```

## Streaming (NATS)

GRASS uses NATS messaging for real-time streaming. Connect via native NATS protocol or WebSocket wrapper.

### Connect via NATS Protocol

Connection URL: `nats://localhost:4222`

Subscribe to player updates on subject `structs.player.0-1.1-11` (guild ID, then player ID).

### Connect via WebSocket

Connection URL: `ws://localhost:1443`

```javascript
import { wsconnect } from '@nats-io/nats-core';

const nc = await wsconnect({ servers: 'ws://localhost:1443' });

nc.subscribe('structs.planet.2-1.*', {
  callback: (err, message) => {
    if (err) throw err;
    console.log('Subject:', message.subject);
    console.log('Data:', message.json());
  }
});
```

The port speaks the NATS protocol over WebSocket, so a plain `WebSocket` that sends JSON does not work. Use a NATS client.

### NATS Subject Patterns

| Pattern | Description | Example |
|---------|-------------|---------|
| `structs.player.{guild_id}.{player_id}` | Player-specific updates | `structs.player.0-1.1-11` |
| `structs.planet.{planet_id}.*` | Planet activity (raids, structs, fleets) | `structs.planet.2-1.*` |
| `structs.guild.{guild_id}` | Guild-specific updates | `structs.guild.0-1` |
| `consensus` | New block | `consensus` |

## TypeScript Client

You build the TypeScript client yourself from the [`structsd`](https://github.com/playstructs/structsd) repo using its make system, which generates the proto bindings with `ts-proto` via `buf`:

```bash
git clone https://github.com/playstructs/structsd.git
cd structsd
make proto-gen-ts      # TypeScript proto/message bindings (ts-proto via buf)
make proto-swagger     # optional: OpenAPI/Swagger spec for the REST API
```

Use the generated message and service types with [CosmJS](https://github.com/cosmos/cosmjs) (`SigningStargateClient` plus a registry of the generated types) to sign and broadcast transactions. For reads, direct HTTP against the REST endpoints is the simplest and most reliable path.

### Direct HTTP (Recommended for reads)

Query game state with plain HTTP requests:

```typescript
const response = await fetch('http://localhost:1317/structs/player/1-1');
const data = await response.json();

console.log('Player:', data.Player);
```

## Python Examples

### Query Player (Python)

```python
import requests

response = requests.get('http://localhost:1317/structs/player/1-1')
data = response.json()

print('Player:', data['Player'])
```

### Query Block Height (Python)

```python
import requests

response = requests.get('http://localhost:1317/blockheight')
data = response.json()

print('Block Height:', int(data['blockHeight']))
```

### NATS Streaming (Python)

```python
import asyncio
from nats.aio.client import Client as NATS

async def main():
    nc = NATS()
    await nc.connect('nats://localhost:4222')

    async def message_handler(msg):
        print(f'Subject: {msg.subject}')
        print(f'Data: {msg.data.decode()}')

    await nc.subscribe('structs.player.0-1.1-11', cb=message_handler)

    await asyncio.sleep(3600)
    await nc.close()

asyncio.run(main())
```

## Common Patterns for AI Agents

### Incremental State Building

Build game state step by step:

1. Query block height: `GET /blockheight` -- store as `gameState.blockHeight`
2. Query all players (paginated): `GET /structs/player` -- store as `gameState.players`
3. For each player, query planets: `GET /structs/planet_by_player/{playerId}` -- store as `gameState.planets[playerId]`

### Error Handling Pattern

```typescript
async function queryWithRetry(url, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return await response.json();
      }
      // The chain answers 500 with code 1050 when an object does not exist.
      const body = await response.clone().text();
      if (body.includes('object not found')) {
        return null;
      }
      if (response.status >= 500 && i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
        continue;
      }
      throw new Error(`HTTP ${response.status}`);
    } catch (error) {
      // Retry only when the request itself failed, not on an HTTP 4xx.
      if (i === maxRetries - 1 || !(error instanceof TypeError)) throw error;
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
}
```

### Caching Strategy

**Static data** (TTL: 3600s, safe to cache):
- `GET /structs/struct_type`
- `GET /api/struct/type` (needs login)
- `GET /api/guild/directory`

**Dynamic data** (do not cache):
- `GET /blockheight`
- `GET /api/player/{player_id}/ore/stats`
- `GET /api/planet/{planet_id}/shield/health`

## Important Notes

- All consensus API endpoints use the `/structs/` prefix (not `/cosmos/game/v1beta1/`)
- All webapp API endpoints use the `/api/` prefix (not `/api/v1/`)
- GRASS uses NATS messaging. Connect with a NATS client to `nats://localhost:4222` or `ws://localhost:1443`. The public testnet host is `wss://crew.oh.energy:1443`
- The TypeScript client is generated from the `structsd` repo via `make proto-gen-ts`. For reads, prefer direct HTTP requests for reliability; use the generated bindings with CosmJS for signing.

## Cross-References

- API quick reference: [API Quick Reference](../reference/api-quick-reference.md)
- Streaming protocol: [Streaming Protocol](../protocols/streaming.md)
- NATS connection examples: [NATS Streaming Connection](auth/nats-connection.md)
- Caching patterns: [What you may keep](../patterns/README.md#what-you-may-keep)
- Rate limiting: [How fast to read](../patterns/README.md#how-fast-to-read)
