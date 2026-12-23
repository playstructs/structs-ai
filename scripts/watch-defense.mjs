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
// Needs Node 22 or newer. Nothing to install.

import { events, STREAM } from "./lib/grass.mjs";

const GRASS_URL = process.env.GRASS_URL || STREAM;
const subjects = process.argv.slice(2);

if (subjects.length === 0) {
  console.error("usage: node scripts/watch-defense.mjs <subject> [<subject> ...]");
  console.error("example: node scripts/watch-defense.mjs 'structs.planet.2-117.*' structs.player.0-1.1-42");
  process.exit(1);
}

if (typeof WebSocket === "undefined") {
  console.error("This needs Node 22 or newer. With an older Node, use: python3 scripts/listen.py");
  process.exit(1);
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

const stop = new AbortController();
process.on("SIGINT", () => {
  console.error("\n[watch-defense] closing");
  stop.abort();
});
console.error(`[watch-defense] watching: ${subjects.join(", ")}`);

try {
  for await (const { subject, event: ev, reconnected } of events(subjects, { url: GRASS_URL, signal: stop.signal, log: (line) => console.error(`[watch-defense] ${line}`) })) {
    if (reconnected) {
      // Whatever happened while the line was down is not sent again.
      console.log(JSON.stringify({ ts: stamp(), level: "ALERT", category: "missed_events", message: "The stream was down. Read your planet and Command Ship now: node scripts/next-step.mjs [player-id]" }));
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
    if (wentDown(ev)) level = "CRITICAL";

    console.log(JSON.stringify({ ts: stamp(), level, subject, category: cat, event: ev }));

    if (level === "CRITICAL") {
      console.error(`[watch-defense] CRITICAL: struct ${ev.detail.struct_id} went offline or was destroyed on ${subject}. If it is your Command Ship, your shields are down: reactivate it, or rebuild it if destroyed.`);
    }
  }
} catch (e) {
  console.error(`[watch-defense] ${e.message}`);
  process.exit(1);
}
