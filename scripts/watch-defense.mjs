#!/usr/bin/env node
// watch-defense.mjs — real-time defense alerts via GRASS (NATS WebSocket).
//
// Watches your planet/struct/player subjects and prints a line every time
// something defense-relevant happens: a raid against you, an attack on your
// struct, or your Command Ship going offline/destroyed (which drops your
// home shields and makes the planet raidable; an away fleet does the same).
//
// READ-ONLY: it never signs or submits anything. It only observes and alerts.
//
// Usage:
//   node scripts/watch-defense.mjs 'structs.planet.2-117.*' [more.subjects ...]
//   GRASS_URL=wss://crew.oh.energy:1443 node scripts/watch-defense.mjs 'structs.planet.2-117.*'
//
// Planet subjects are structs.planet.{planet_id}.{owner_player_id}; a bare
// structs.planet.2-117 matches nothing, so pass the trailing .* (quote it in the shell).
//
// Find your GRASS endpoint from your guild config (services.grass_nats_websocket);
// see the structs-streaming skill. Public endpoints speak TLS only, so use wss://.
// Needs Node 22+ and one NATS client: npm install @nats-io/nats-core (or nats.ws).

const GRASS_URL = process.env.GRASS_URL || "wss://crew.oh.energy:1443";
const subjects = process.argv.slice(2);

if (subjects.length === 0) {
  console.error("usage: node scripts/watch-defense.mjs <subject> [<subject> ...]");
  console.error("example: node scripts/watch-defense.mjs 'structs.planet.2-117.*' structs.player.0-1.1-42");
  process.exit(1);
}

let connect;
try {
  ({ wsconnect: connect } = await import("@nats-io/nats-core"));
} catch {
  try {
    ({ connect } = await import("nats.ws"));
  } catch {
    console.error("Missing a NATS client. Install one: npm install @nats-io/nats-core");
    process.exit(1);
  }
}

// Categories worth waking a human (or the agent) for.
const ALERT = new Set([
  "raid_status",
  "block_raid_start", // the raid clock started on this planet
  "shield_change",
  "struct_attack",
  "struct_status",
  "struct_health",
  "fleet_arrive",
  "fleet_depart", // leaving home drops shields — same priority as arrivals
]);

// Struct status is a bitfield, sent as numbers in detail.status and
// detail.status_old. Oversized messages arrive as stubs with no detail; the
// caller raises those to ALERT so you refetch instead of assuming safety.
const ONLINE = 4;
const DESTROYED = 32;

function wentDown(ev) {
  const d = ev.detail || {};
  if (ev.category !== "struct_status" || d.status == null) return false;
  const now = Number(d.status);
  const old = Number(d.status_old ?? 0);
  if (now & DESTROYED) return !(old & DESTROYED);
  return Boolean(old & ONLINE) && !(now & ONLINE);
}

function stamp() {
  return new Date().toISOString();
}

const nc = await connect({ servers: GRASS_URL });
console.error(`[watch-defense] connected to ${GRASS_URL}; watching: ${subjects.join(", ")}`);

for (const subject of subjects) {
  (async () => {
    const sub = nc.subscribe(subject);
    for await (const msg of sub) {
      let ev;
      try {
        ev = JSON.parse(new TextDecoder().decode(msg.data));
      } catch {
        continue;
      }
      const cat = ev.category || ev.type || "";
      if (!ALERT.has(cat)) continue;

      let level = "INFO";
      // block_raid_start also fires when the raid clock clears (0).
      const clockCleared = cat === "block_raid_start" && Number(ev.detail?.block_start_raid) === 0;
      if (cat === "raid_status" || (cat === "block_raid_start" && !clockCleared)) level = "ALERT";
      if (!ev.detail && (cat === "struct_status" || cat === "struct_health")) level = "ALERT"; // stub: refetch
      if (cat === "struct_attack") level = "ALERT";
      if (wentDown(ev)) {
        level = "CRITICAL";
      }

      console.log(
        JSON.stringify({
          ts: stamp(),
          level,
          subject: msg.subject,
          category: cat,
          event: ev,
        })
      );

      if (level === "CRITICAL") {
        console.error(`[watch-defense] CRITICAL: struct ${ev.detail.struct_id} went offline or was destroyed on ${msg.subject}. If it is your Command Ship, your shields are down: reactivate it, or rebuild it if destroyed.`);
      }
    }
  })();
}

process.on("SIGINT", async () => {
  console.error("\n[watch-defense] closing");
  await nc.close();
  process.exit(0);
});
