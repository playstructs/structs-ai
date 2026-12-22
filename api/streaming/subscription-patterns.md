---
description: "Subscription patterns for GRASS over NATS: several subjects on one connection, and how to recover after a disconnect."
---

# Subscription Patterns

Two patterns for a listener that stays up. For subjects and a first listener, see [Watch events live](/skills/structs-streaming/SKILL.html).

## Several subjects on one connection

```js
import { wsconnect } from "@nats-io/nats-core";

const nc = await wsconnect({ servers: "wss://crew.oh.energy:1443" });

const listen = async (subject, handle) => {
  for await (const msg of nc.subscribe(subject)) handle(msg.json());
};

listen("structs.planet.2-1.*", (e) => console.log(e.category, e.detail ?? "stub"));
listen("structs.player.*.1-11", (e) => console.log(e.category));
listen("consensus", (e) => console.log("block", e.height));
```

Do not `await` a `listen` call. It runs until the connection closes.

## Recover after a disconnect

GRASS never sends a missed message again. The client reconnects and subscribes again by itself, so your part is to read what changed:

```js
for await (const s of nc.status()) {
  if (s.type === "reconnect") await readCurrentState();
}
```

`readCurrentState` is yours to write. Read the planet, its structs and its recent activity from the [API](../webapp/README.md).

To start without a gap, do it in this order:

1. Subscribe, and hold the events that arrive.
2. Read the current state.
3. Drop held events that are older than what you read, then handle the rest.

For one planet, compare `seq`. A jump in `seq` means you missed an event.

## Related Documentation

- [Event types](event-types.md)
- [Event schemas](event-schemas.md)
- [Streaming protocol](../../protocols/streaming.md)
