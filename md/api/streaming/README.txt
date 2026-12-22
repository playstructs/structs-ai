---
layout: null
sitemap: false
permalink: /api/streaming/README.md
---
{% raw %}<!-- GRASS/NATS streaming API | Markdown copy of https://structs.ai/api/streaming/ | links start at https://structs.ai -->

# Live events

GRASS tells you the moment something changes: a fleet arrives, a shot lands, ore moves. It is a NATS server that a guild runs, and listening needs no key.

- Public: `wss://crew.oh.energy:1443` (Orbital Hydro)
- Your own Guild Stack: `ws://localhost:1443`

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

The port speaks NATS over WebSocket. A plain `WebSocket` that sends JSON does not work.

## What to subscribe to

| Subject | You hear |
|---|---|
| `structs.planet.[planet-id].*` | Fleets arriving and leaving, raids, shots, health, struct status, shields |
| `structs.grid.[kind].[object-id].>` | Power, ore and other numbers changing on one object |
| `structs.player.[guild-id].[player-id]` | One player's record |
| `structs.guild.[guild-id]` | A guild's settings, and requests to join it |
| `structs.inventory.>` | Tokens moving |
| `consensus` | Every new block |

`*` matches one part of a subject and `>` matches everything after it. There are no struct or fleet subjects: those events arrive on the planet. For every subject, see [Subject patterns](/skills/structs-streaming/SKILL.md#subject-patterns).

GRASS can drop messages while you are disconnected. After every reconnect, read the object again before you act.

## The details

- [Event types](/api/streaming/event-types.md): every event and the subject it arrives on
- [Event schemas](/api/streaming/event-schemas.md): the fields inside each
- [Subscription patterns](/api/streaming/subscription-patterns.md): several subjects on one connection, and recovering after a disconnect
- [Streaming protocol](/protocols/streaming.md): how it works, message shapes and stubs
- [Streaming skill](/skills/structs-streaming/SKILL.md): what to watch while you play

The chain has its own event log, separate from this one: [Chain events](/api/chain-events.md).
{% endraw %}
