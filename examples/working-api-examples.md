---
title: "Two programs: show a player, listen live"
description: "Two short programs you can run against the live network with no key and no packages: one player on one screen, and every live event as it happens."
find: get player state api, player state from a program, example program, sample code, show a player, player summary, list a player's structs, websocket without a package, nats by hand, curl examples
redirect_from:
  - /examples/workflows/get-player-and-planets
  - /examples/workflows/get-player-and-planets.html
  - /examples/workflows/query-guild-stats
  - /examples/workflows/query-guild-stats.html
---

# Two programs that work

Two read-only programs for the public testnet. They need no key, no login and no packages, and they change nothing.

## One player on one screen

Read a player and the related records at one height. Save it as `player.mjs`, then run `node player.mjs 1-1000`.

```javascript
// player.mjs: node player.mjs 1-1000        needs Node 18 or newer, no packages
const API = "https://public.testnet.structs.network";

let height;
async function get(path, tries = 4) {
  for (let i = 1; ; i++) {
    const headers = height ? { "x-cosmos-block-height": height } : {};
    const res = await fetch(API + path, { headers, signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (res?.ok) {
      const actual = res.headers.get("x-cosmos-block-height");
      if (height && actual !== height) throw new Error("Inconsistent height");
      return res.json();
    }
    const message = res && (await res.json().catch(() => null))?.message;
    if (message?.includes("code 1050")) return null;                      // no such object
    if (i === tries || res?.status === 501 || (res && res.status < 500)) throw new Error(message ?? `HTTP ${res?.status}`);
    await new Promise((r) => setTimeout(r, 500 * 2 ** i * (0.5 + Math.random())));
  }
}

const watts = (milliwatts) => `${(milliwatts / 1000n).toLocaleString("en")} W`;
const slots = (o) => (o ? [o.space, o.air, o.land, o.water, o.commandStruct].flat().filter(Boolean) : []);
const state = (bits) => (bits & 32 ? "destroyed" : !(bits & 2) ? "being built" : bits & 4 ? "online" : "offline") + (bits & 16 ? ", hidden" : "");

height = (await get("/cosmos/base/tendermint/v1beta1/blocks/latest")).block.header.height;
const me = await get(`/structs/player/${process.argv[2] ?? "1-1000"}`);
if (!me) throw new Error("No player has that ID");
const { Player: p, gridAttributes: grid, playerInventory: inventory } = me;

// Everything else hangs off IDs in the player. Any of them can be "".
const [guild, planet, fleet, substation, types, power] = await Promise.all([
  p.guildId && get(`/structs/guild/${p.guildId}`),
  p.planetId && get(`/structs/planet/${p.planetId}`),
  p.fleetId && get(`/structs/fleet/${p.fleetId}`),
  p.substationId && get(`/structs/substation/${p.substationId}`),
  get("/structs/struct_type?pagination.limit=1000"),
  get(`/structs/owner/${p.id}/reactor-diversity`),
]);
const typeName = Object.fromEntries(types.StructType.map((t) => [t.id, t.type]));

if (!power?.infusionInventoryComplete || power.stored?.ownerId !== p.id ||
    power.storedCapacity !== grid.capacity || (p.substationId && substation?.Substation?.id !== p.substationId))
  throw new Error("Incomplete power snapshot");
const capacity = BigInt(power.usablePrimaryCapacity) + (p.substationId ? BigInt(substation.gridAttributes.connectionCapacity) : 0n);
const load = BigInt(grid.load) + BigInt(grid.structsLoad);

console.log(`${p.name || "(no name)"} ${p.id}, guild ${guild?.Guild?.name || p.guildId || "none"}`);
console.log(`${load <= capacity ? "Online" : "OFFLINE"}: draws ${watts(load)} of ${watts(capacity)}`);
console.log(`Planet ${p.planetId || "none"}: ${planet?.gridAttributes?.ore ?? 0} ore buried. Fleet ${fleet?.Fleet?.status ?? "none"}`);
console.log(`Ore a raid could take: ${grid.ore}. Alpha in the vault: ${Number(inventory.rocks.amount) / 1e6} g`);
for (const id of [...slots(planet?.Planet), ...slots(fleet?.Fleet)]) {
  const s = await get(`/structs/struct/${id}`);
  if (s) console.log(`  ${id}  ${typeName[s.Struct.type]}, ${s.Struct.operatingAmbit}, ${state(Number(s.structAttributes.status))}, health ${s.structAttributes.health}`);
}
```

It prints something like this:

```text
Todd-Robinson 1-1000, guild 0-1
Online: draws 4,635 W of 7,359 W
Planet 2-124260: 0 ore buried. Fleet onStation
Ore a raid could take: 2. Alpha in the vault: 4 g
  5-1048425  Ore Extractor, land, online, health 6
  5-1048713  Ore Refinery, land, online, health 6
  5-20245  Command Ship, land, online, health 6
```

Four things in it are easy to get wrong:

| | The rule |
|---|---|
| **Online** | `load + structsLoad <= usablePrimaryCapacity + the substation's connectionCapacity`. No field says it for you. |
| **A player's structs** | No query lists them. They are the IDs in the home planet's four slot arrays, the fleet's four, and the fleet's `commandStruct` |
| **What a struct is doing** | `structAttributes.status` is a [bitmask](../schemas/records.md#struct). Check destroyed first: the ID can stay in its slot for a while |
| **Empty** | A player with no planet, fleet, substation or guild has `""` there, not null |

A guild's `name` can be empty too. Its real name is then in the JSON at the guild's `endpoint`: see [current guild details](../guilds/live-data.md).

**To find a player worth looking at,** take one from a guild's [roster](../api/webapp/guild.md), or watch who shows up in the program below.

## Every live event

Save it as `listen.mjs`, then run `node listen.mjs "structs.planet.>"`, or give it one planet: `"structs.planet.2-1.*"`.

```javascript
// listen.mjs: node listen.mjs "structs.planet.>"        needs Node 22 or newer, no packages
const socket = new WebSocket("wss://crew.oh.energy:1443");
socket.binaryType = "arraybuffer";
let buffer = Buffer.alloc(0), asked = false;

socket.onmessage = ({ data }) => {
  buffer = Buffer.concat([buffer, Buffer.from(data)]);              // a frame can arrive in pieces
  for (let end; (end = buffer.indexOf("\r\n")) >= 0; ) {
    const line = buffer.toString("utf8", 0, end), words = line.split(" ");
    if (words[0] === "MSG") {                                       // MSG subject sid [reply] bytes
      const start = end + 2, size = Number(words.at(-1));
      if (buffer.length < start + size + 2) return;                 // wait for the rest
      const event = JSON.parse(buffer.toString("utf8", start, start + size));
      buffer = buffer.subarray(start + size + 2);
      console.log(words[1], event.category, JSON.stringify(event.detail ?? event));
      continue;
    }
    buffer = buffer.subarray(end + 2);
    if (words[0] === "INFO" && !asked) { asked = true; socket.send(`CONNECT {"verbose":false}\r\nSUB ${process.argv[2] ?? "structs.planet.>"} 1\r\n`); }
    if (words[0] === "PING") socket.send("PONG\r\n");               // or the server hangs up
    if (words[0] === "-ERR") console.error(line);
  }
};
socket.onclose = () => process.exit(1);                             // connect again, then read what you missed
```

```text
structs.planet.2-127065.1-881 struct_health {"health":6,"struct_id":"5-1071577","health_old":0}
structs.planet.2-127065.1-881 struct_status {"status":1,"struct_id":"5-1071577","status_old":0}
structs.planet.2-127065.1-881 struct_block_build_start {"block":4747662,"struct_id":"5-1071577"}
```

Those three lines are one new build, not a repair. What each event means: [event types](../api/streaming/event-types.md).

For a listener that keeps running and connects again by itself, use [`grass.mjs` or `listen.py`](../api/streaming/README.md#listen-now). Events can be missed while you are away, so read the object again after you reconnect.

## Requests to paste

```bash
CHAIN=https://public.testnet.structs.network
curl -s $CHAIN/structs/player/1-1000
curl -s $CHAIN/structs/planet_by_player/1-1000             # every planet they have had: status is active or complete
curl -s $CHAIN/blockheight
curl -s "$CHAIN/structs/player?pagination.limit=1000"      # then pagination.key=, with next_key URL-encoded

GUILD=https://crew.oh.energy
curl -s $GUILD/api/guild/0-1/roster                        # members, by name
curl -s $GUILD/api/guild/0-1/power/stats
```

On your own node the chain is at `http://localhost:1317`, and a Guild Stack answers at `http://localhost:8080`.

## Next

| To | Read |
|---|---|
| Page through long lists, retry and read at one block | [Reading and sending from a program](../patterns/README.md) |
| Find any other address | [Queries](../reference/commands/queries.md) · [the page for each object](../api/endpoints.md#find-the-page-for-an-object) |
| Log in to a guild's API | [Sign in](auth/webapp-login.md) |
| Send a transaction | [Submit a transaction](../api/transactions/submit-transaction.md) |
