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

## Listen now

From a [clone](https://github.com/playstructs/structs-ai), with nothing to install:

```bash
python3 scripts/listen.py "structs.planet.2-1.>"        # Python 3.8 or newer
node scripts/watch-defense.mjs 'structs.planet.2-1.*'   # Node 22 or newer: only raids, attacks and losses
```

`listen.py` prints one JSON object a line and connects again by itself. Stop it on what you are waiting for:

```bash
python3 scripts/listen.py "structs.planet.2-1.>" --category raid_status --count 1 --seconds 600
```

It exits 0 when it has seen the event, 3 when the time ran out, and 1 when it never reached the stream.

## In your own program

Copy [`grass.mjs`](https://github.com/playstructs/structs-ai/blob/main/scripts/lib/grass.mjs) or [`listen.py`](https://github.com/playstructs/structs-ai/blob/main/scripts/listen.py): each is one file with no packages.

```js
import { events } from "./grass.mjs";

for await (const { subject, event, reconnected } of events(["structs.planet.2-1.>", "structs.player.*.1-11"])) {
  if (reconnected) { await readCurrentState(); continue; }   // yours to write
  console.log(subject, event.category, event.detail ?? "stub");
}
```

The port speaks NATS over WebSocket, so a NATS client works too: [`@nats-io/nats-core`](https://www.npmjs.com/package/@nats-io/nats-core), with `wsconnect({ servers: "wss://crew.oh.energy:1443" })`. A plain `WebSocket` that sends JSON does not.

## What to subscribe to

| Subject | You hear |
|---|---|
| `structs.planet.[planet-id].*` | Fleets arriving and leaving, raids, shots, health, struct status, shields |
| `structs.grid.[kind].[object-id].>` | Power, ore and other numbers changing on one object |
| `structs.player.[guild-id].[player-id]` | One player's record |
| `structs.guild.[guild-id]` | A guild's settings, and requests to join it |
| `structs.inventory.>` | Tokens moving |
| `consensus` | Latest indexed height. A catch-up batch can report only its final block. Reconcile skipped heights from history |

`*` matches one part of a subject and `>` matches everything after it. There are no struct or fleet subjects: those events arrive on the planet. For every subject, see [Subject patterns](/skills/structs-streaming/SKILL.html#subject-patterns).

## After a disconnect

**A missed message never comes again.** After every reconnect, read what changed before you act. `grass.mjs` tells you when with `reconnected`, and `listen.py` says so on stderr.

To start without a gap: subscribe and hold what arrives, read the current state, drop held events older than that, then handle the rest. For one planet compare `seq`: a jump means you missed one.

## The details

- [Event types](event-types.md): every event and the subject it arrives on
- [Event schemas](event-schemas.md): the fields inside each
- [Streaming protocol](../../protocols/streaming.md): how it works, message shapes and stubs
- [Streaming skill](/skills/structs-streaming/SKILL.html): what to watch while you play

The chain has its own event log, separate from this one: [Chain events](../chain-events.md).
