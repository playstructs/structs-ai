---
description: "How GRASS works: the path from the chain to NATS, the shape of every message, stubs, and what happens to messages you miss."
---

# Streaming Protocol

GRASS (Guild Rapid Alert System Stream) sends game events over NATS. This page covers how it works and what a message looks like.

- **Subjects, code and what to do with each event:** [Watch events live](/skills/structs-streaming/SKILL.html)
- **Fields in each event:** [Event schemas](../api/streaming/event-schemas.md)

## Architecture

```text
structsd (chain)
    |
structs-sync-state  --->  PostgreSQL
                              |  NOTIFY 'grass'
                              v
                        structs-grass  --->  NATS  --->  you
```

1. The indexer reads each block and writes it to PostgreSQL.
2. Database triggers announce each changed row.
3. `structs-grass` publishes it on a NATS subject.

So an event means the change is **indexed**. GRASS does not carry every chain event. For the originals, see [Chain events](../api/chain-events.md).

## Connection Methods

| Method | Your own Guild Stack | Public testnet |
|---|---|---|
| NATS over WebSocket | `ws://localhost:1443` | `wss://crew.oh.energy:1443`, TLS only |
| NATS | `nats://localhost:4222` | Not offered |

Both need a NATS client. A plain `WebSocket` that sends JSON does not work. Listening needs no login. For client code, see [Write your own listener](/skills/structs-streaming/SKILL.html#write-your-own-listener).

## Message Format

Every message is one flat JSON object. `subject` and `category` say what it is. Keys are snake_case, except inside `struct_attack` details, which are camelCase. There is no `data` wrapper.

### A changed row

Player, guild, provider, agreement and address messages contain the whole database row:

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

### Something that happened at a planet

Every planet, fleet and struct event has this shape. `detail` holds its own fields:

```json
{
  "subject": "structs.planet.2-1.1-11",
  "category": "struct_health",
  "planet_id": "2-1",
  "player_id": "1-11",
  "seq": 42,
  "time": "2026-12-22T12:00:00.123456Z",
  "block_height": 4730294,
  "detail": { "struct_id": "5-42", "health": 4, "health_old": 6 }
}
```

`player_id` is the planet's owner, not the player who acted. `seq` counts up for each planet, so a jump means you missed something.

From the [planet activity API](../api/webapp/planet-activity.md), `detail` can be a JSON string that you must parse. See [the two forms](../api/integration-notes.md#event-detail-has-two-representations).

### A number that changed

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

`value_p` is the exact chain number, here mW. `value` is rounded for display, here watts. Values can be larger than a JavaScript number holds exactly.

### Tokens that moved

An inventory message is the ledger row plus its owner:

| Field | Meaning |
|---|---|
| `category` | The ledger action, such as `mined` or `sent` |
| `owner_type`, `owner_id`, `is_vault` | Who holds the address. If ownership is unknown, both owner fields are null and `is_vault` is `false` |
| `counterparty_owner_type`, `counterparty_owner_id` | The other side |
| `amount_p_exact`, `id_exact`, `block_height_exact` | Exact numbers, as strings |

The subject is `structs.inventory.{denom}.{guild_id}.{player_id}.{address}`. An unowned address uses `structs.inventory.{denom}.noGuild.noPlayer.{address}`. A missing address uses `noAddress` in the final position. Read the last three tokens from the right because a denomination such as `uguild.0-42` contains a dot. Depot ship counts stay in the ledger and have no inventory notification.

### A new block

`consensus` reports the latest indexed height. Catch-up can publish only the final height of a batch. Reconcile any gap against committed history before advancing a durable cursor.

```json
{ "subject": "consensus", "category": "block", "height": 4730294, "updated_at": "2026-12-22T19:19:21Z" }
```

### Read it again

Some messages only tell you that a balance is out of date. They have `invalidates`, set to `infusion` or `inventory`, and `notification_owner_id`. They arrive on `structs.grid.player.{id}` or `structs.grid.guild.{id}`, with no owner at the end. If a stake changes owner, both owners get one.

## Stubs

PostgreSQL limits a notification to about 8,000 bytes. A larger planet event, usually a big `struct_attack`, arrives without `detail`:

```json
{
  "subject": "structs.planet.2-1.1-11",
  "category": "struct_attack",
  "planet_id": "2-1",
  "player_id": "1-11",
  "seq": 43,
  "time": "2026-12-22T12:00:01.654321Z",
  "stub": "true"
}
```

Fetch the full event by planet, `seq` and the exact `time`. See [exact event lookup](../api/webapp/planet-activity.md#fetch-one-exact-event). Large inventory and infusion messages have stubs too, with `stub` as the boolean `true`, so accept both forms.

## Missed messages

- **Nothing is replayed.** A message sent while you are disconnected is gone. Reconnect, subscribe, then read the current state from the [API](../api/webapp/README.md) or the database.
- **The indexer goes quiet while it catches up.** It holds back planet, grid and inventory messages until it is near the newest block.
- **Influence is different.** Its frames are complete, numbered and sent in parts. See the [Influence contract](../api/webapp/influence.md#grass-loading-and-recovery).
