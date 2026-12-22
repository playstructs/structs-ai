---
description: "Subscription patterns for GRASS over NATS: connection types, the patterns worth copying, and practices that keep a listener stable."
---

# Subscription Patterns

- **Last Updated**: 2026-12-22
- **Description**: Subscription patterns for GRASS/NATS streaming
{: .cx-spec}

---

## Connection Types

| Protocol | URL | Use Case |
|----------|-----|----------|
| NATS | `nats://localhost:4222` | Server-side applications, bots, automated systems (recommended) |
| WebSocket | `ws://localhost:1443` | Browser applications, WebSocket-only clients (requires NATS server WebSocket support) |
| WebSocket, public testnet | `wss://crew.oh.energy:1443` | Orbital Hydro. TLS only, so `ws://` fails |

Both carry the NATS protocol. There are no JSON `subscribe` frames, so use a NATS client. The examples use a connection `nc` from the [connection example](../../examples/auth/nats-connection.md):

```javascript
const subscribe = async (subject, handle) => {
  for await (const message of nc.subscribe(subject)) handle(message.json());
};
```

---

## Patterns

> **Subjects carry the owner `player_id`, and NATS `*` matches exactly one token.** Grid and planet subjects end with the owning player id (`structs.grid.{object_type}.{object_id}.{player_id}`, `structs.planet.{planet_id}.{player_id}`; `noPlayer` when unresolved) as of 2026-07-07. The player subject is `structs.player.{guild_id}.{player_id}`. Match a variable trailing segment with a per-token `*` or the multi-token `>` — e.g. `structs.planet.2-1.*` (one planet, any owner), `structs.planet.>` (all planets), `structs.player.>` (all players). A bare `structs.planet.*` no longer matches anything.

### Subscribe to Player Updates

- **Subject**: `structs.player.>`
- **Example subject**: `structs.player.0-1.1-11`
- **Wildcard**: Yes

**Events**:

| Type | Schema |
|------|--------|
| player_consensus | [GRASS Event Schemas](event-schemas.md) |

```javascript
subscribe('structs.player.>', console.log);
```

Received message:

```json
{
  "subject": "structs.player.0-1.1-11",
  "category": "player_consensus",
  "id": "1-11",
  "guild_id": "0-1",
  "primary_address": "structs1...",
  "updated_at": "2026-12-22T00:00:00Z"
}
```

### Subscribe to Guild Updates

- **Subject**: `structs.guild.*`
- **Example subject**: `structs.guild.0-1`
- **Wildcard**: Yes

**Events**:

| Type | Schema |
|------|--------|
| guild_consensus | [GRASS Event Schemas](event-schemas.md) |
| guild_meta | [GRASS Event Schemas](event-schemas.md) |
| guild_membership | [GRASS Event Schemas](event-schemas.md) |

```javascript
subscribe('structs.guild.0-1', console.log);
```

### Subscribe to Planet Updates

- **Subject**: `structs.planet.2-1.*` (one planet, any owner) or `structs.planet.>` (all)
- **Example subject**: `structs.planet.2-1.1-11`
- **Wildcard**: Yes — note the trailing `player_id` segment

**Events**:

| Type | Schema |
|------|--------|
| raid_status | [GRASS Event Schemas](event-schemas.md) |
| fleet_arrive | [GRASS Event Schemas](event-schemas.md) |

```javascript
// The trailing * matches the owner player_id segment
subscribe('structs.planet.2-1.*', console.log);
```

### Subscribe to Multiple Entities

Subscribe to multiple entity types on a single connection.

**Subscriptions**:

| Subject | Description |
|---------|-------------|
| `structs.player.0-1.1-11` | Specific player |
| `structs.planet.2-1.*` | Specific planet (any owner) |
| `structs.guild.0-1` | Specific guild |

```javascript
for (const subject of ['structs.player.0-1.1-11', 'structs.planet.2-1.*', 'structs.guild.0-1']) {
  subscribe(subject, console.log);
}
```

### Subscribe to Block Updates

- **Subject**: `consensus` (there is no `structs.global` subject)

**Events**:

| Type | Schema |
|------|--------|
| block | [GRASS Event Schemas](event-schemas.md) |

```javascript
subscribe('consensus', ({ height, updated_at }) => console.log(height, updated_at));
```

---

## Best Practices

| Practice | Description | Recommendation |
|----------|-------------|----------------|
| Use wildcards for discovery | Start with wildcard subscriptions to discover available events | `structs.player.>` |
| Narrow to specific subjects | Once you know what you need, subscribe to specific subjects | `structs.player.0-1.1-11` |
| Mind the token count | `*` matches one token, `>` matches the rest; grid/planet subjects end in `player_id` | `structs.planet.2-1.*`; a bare `structs.planet.2-1` matches nothing |
| Limit subscriptions | Limit active subscriptions to avoid overwhelming your client | Maximum 10-20 concurrent subscriptions per connection |
| Implement reconnection | Implement automatic reconnection with exponential backoff | See reconnection config below |
| Validate messages | Check incoming messages before use | Check `category` and the fields you read; large planet messages can be [stubs](event-types.md#struct_attack-payload-stubbing) |
| Handle errors gracefully | Implement error handling for connection failures and invalid messages | Log errors, implement retry logic, handle edge cases |

### Reconnection Configuration

```json
{
  "reconnect": {
    "enabled": true,
    "maxAttempts": 10,
    "initialDelay": 1000,
    "maxDelay": 60000,
    "backoffMultiplier": 2
  }
}
```

---

## Related Documentation

- [GRASS Event Types](event-types.md) - Event type definitions
- [GRASS Event Schemas](event-schemas.md) - Event schema definitions
- [Streaming Protocol](../../protocols/streaming.md) - Streaming protocol
- [Live events](README.md) - Streaming overview
