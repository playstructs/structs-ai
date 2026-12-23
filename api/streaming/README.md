---
title: "Live events: listen to the game"
description: "Hear raids, shots, fleets and power changes the moment they happen: a working listener in JavaScript and Python, the subjects, and how to recover."
find: stream, listen, python, websocket, nats, grass, raid events, real time, monitor a planet
permalink: /api/streaming/
redirect_from:
  - /api/streaming/README
  - /api/streaming/README.html
  - /api/streaming/subscription-patterns
  - /api/streaming/subscription-patterns.html
  - /examples/auth/nats-connection
  - /examples/auth/nats-connection.html
  - /examples/workflows/query-and-monitor-planet
  - /examples/workflows/query-and-monitor-planet.html
  - /examples/workflows/monitor-planet-shield
  - /examples/workflows/monitor-planet-shield.html
---

# Live events

GRASS tells you the moment something changes: a fleet arrives, a shot lands, ore moves. It is a NATS server that a guild runs, and listening needs no key.

- Public: `wss://crew.oh.energy:1443` (Orbital Hydro)
- Your own Guild Stack: `ws://localhost:1443`, or `nats://localhost:4222` for a client that speaks plain NATS

## A listener in ten lines

```bash
npm install @nats-io/nats-core
```

```js
// listen.mjs: node listen.mjs 2-1
import { wsconnect } from "@nats-io/nats-core";

const nc = await wsconnect({ servers: "wss://crew.oh.energy:1443" });
const sub = nc.subscribe(`structs.planet.${process.argv[2]}.*`);
console.log("listening to planet", process.argv[2]);
for await (const m of sub) {
  const event = m.json();
  console.log(m.subject, event.category, event.detail ?? "");
}
```

The same in Python:

```python
# listen.py: python listen.py 2-1
# pip install "nats-py[aiohttp]"       aiohttp is what lets it speak wss://
import asyncio, json, sys, nats

async def main():
    nc = await nats.connect("wss://crew.oh.energy:1443")
    sub = await nc.subscribe(f"structs.planet.{sys.argv[1]}.*")
    async for msg in sub.messages:
        print(json.loads(msg.data))

asyncio.run(main())
```

The port speaks NATS over WebSocket. A plain `WebSocket` that sends JSON does not work, but one that writes NATS lines does: [a listener with no packages](../../examples/working-api-examples.md#every-live-event).

## What to subscribe to

| Subject | You hear |
|---|---|
| `structs.planet.[planet-id].*` | Fleets arriving and leaving, raids, shots, health, struct status, shields |
| `structs.grid.[kind].[object-id].>` | Power, ore and other numbers changing on one object |
| `structs.player.[guild-id].[player-id]` | One player's record |
| `structs.guild.[guild-id]` | A guild's settings, and requests to join it |
| `structs.inventory.>` | Tokens moving |
| `consensus` | Every new block |

`*` matches one part of a subject and `>` matches everything after it. There are no struct or fleet subjects: those events arrive on the planet. For every subject, see [Subject patterns](/skills/structs-streaming/SKILL.html#subject-patterns).

## Several subjects on one connection

```js
const listen = async (subject, handle) => {
  for await (const m of nc.subscribe(subject)) handle(m.json());
};

listen("structs.planet.2-1.*", (e) => console.log(e.category, e.detail ?? "stub"));
listen("structs.player.*.1-11", (e) => console.log(e.category));
listen("consensus", (e) => console.log("block", e.height));
```

Do not `await` a `listen` call: it runs until the connection closes.

## After a disconnect

**A missed message never comes again.** The client reconnects and subscribes by itself. Your part is to read what changed:

```js
for await (const s of nc.status()) {
  if (s.type === "reconnect") await readCurrentState();   // yours to write
}
```

To start without a gap: subscribe and hold what arrives, read the current state, drop held events older than that, then handle the rest. For one planet compare `seq`: a jump means you missed one.

## The details

- [Event types](event-types.md): every event and the subject it arrives on
- [Event schemas](event-schemas.md): the fields inside each
- [Streaming protocol](../../protocols/streaming.md): how it works, message shapes and stubs
- [Streaming skill](/skills/structs-streaming/SKILL.html): what to watch while you play

The chain has its own event log, separate from this one: [Chain events](../chain-events.md).
