#!/usr/bin/env node
// next-step.mjs — reads your player from the public network and says what to do next, most urgent first.
//
// READ-ONLY: it needs no key and signs nothing. It prints commands for you to check, approve and run.
//
// Usage:   node scripts/next-step.mjs [player-id] [--json]     (no ID: the one in memory/player.json)
// Env:     STRUCTS_LCD  the chain's REST address (default https://public.testnet.structs.network)
//
// It works on structsd v0.23.0 and v0.24.0, and asks the network which one it runs. Needs Node 18+.
// The reader below is the one in patterns/README.md. Copy this file to start a bot of your own.

import { readFile } from "node:fs/promises";

const API = (process.env.STRUCTS_LCD || "https://public.testnet.structs.network").replace(/\/$/, "");
const args = process.argv.slice(2);
const json = args.includes("--json");
let id = args.find((a) => !a.startsWith("-"));
if (args.includes("--help") || args.includes("-h")) {
  console.log("usage: node scripts/next-step.mjs [player-id] [--json]");
  process.exit(0);
}
if (!id) {
  const saved = await readFile("memory/player.json", "utf8").then(JSON.parse).catch(() => null);
  id = saved?.player_id ?? saved?.playerId ?? saved?.id;
}
if (!/^1-\d+$/.test(id ?? "")) {
  console.error("Give a player ID, such as 1-42. No player yet? See join.md.");
  process.exit(2);
}

// ---------- reading ----------

let height = null; // every read after the first is of this block, so they agree with each other

async function get(path, tries = 4) {
  for (let i = 1; ; i++) {
    const headers = height ? { "x-cosmos-block-height": String(height) } : {};
    const res = await fetch(API + path, { headers, signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (res?.ok) return res.json();
    const error = res && (await res.json().catch(() => null));
    if (error?.message?.includes("code 1050")) return null; // no such object
    if (i === tries || (res && res.status < 500 && res.status !== 429)) throw new Error(error?.message ?? `no answer from ${API}`);
    await new Promise((r) => setTimeout(r, 500 * 2 ** i * (0.5 + Math.random())));
  }
}

const n = (o, key) => BigInt(o?.[key] ?? 0);
const watts = (mw) => `${(Number(mw) / 1000).toLocaleString("en-US", { maximumFractionDigits: 0 })} W`;
const tx = (command, ...ids) => `structsd tx structs ${command} --from [key] --gas auto --gas-adjustment 1.5 -- ${ids.join(" ")}`;

async function read() {
  const head = (await get("/cosmos/base/tendermint/v1beta1/blocks/latest")).block.header;
  const version = (await get("/cosmos/base/tendermint/v1beta1/node_info")).application_version.version.replace(/^v/, "");
  height = Number(head.height) - 1;
  const player = await get(`/structs/player/${id}`);
  if (!player) return null;
  const { planetId, fleetId, substationId } = player.Player;
  const [planet, fleet, substation, types] = await Promise.all([
    planetId ? get(`/structs/planet/${planetId}`) : null,
    fleetId ? get(`/structs/fleet/${fleetId}`) : null,
    substationId ? get(`/structs/substation/${substationId}`) : null,
    get("/structs/struct_type?pagination.limit=100"),
  ]);
  const slots = (o) => ["space", "air", "land", "water"].flatMap((ambit) => o?.[ambit] ?? []).filter(Boolean);
  const ids = [...new Set([...slots(planet?.Planet), ...slots(fleet?.Fleet), fleet?.Fleet.commandStruct].filter(Boolean))];
  const structs = (await Promise.all(ids.map((s) => get(`/structs/struct/${s}`)))).filter(Boolean);
  const [major, minor] = version.split(".").map(Number);
  const daily = major > 0 || minor >= 24;
  const production = daily ? await get(`/structs/production/player/${id}`) : null;
  return { version, daily, now: Date.parse(head.time) / 1000, player, planet, fleet, substation, structs, production,
    types: Object.fromEntries(types.StructType.map((t) => [t.id, t])) };
}

// ---------- deciding ----------
// Each finding is { level, what, why, run?, page }. Level: 0 act now, 1 do today, 2 when you can, 3 nothing to do.

function decide(s) {
  const out = [];
  const add = (level, what, why, run, page) => out.push({ level, what, why, ...(run && { run }), ...(page && { page }) });
  const { player, planet, fleet, structs, types } = s;
  const grid = player.gridAttributes;
  const stored = n(grid, "ore");
  const buried = n(planet?.gridAttributes, "ore");
  const free = n(grid, "capacity") + n(s.substation?.gridAttributes, "connectionCapacity") - n(grid, "load") - n(grid, "structsLoad");
  const name = (x) => types[x.Struct.type]?.class || types[x.Struct.type]?.type || `type ${x.Struct.type}`;
  const on = (x) => x.structAttributes.isOnline;
  const live = structs.filter((x) => !x.structAttributes.isDestroyed);
  const built = live.filter((x) => x.structAttributes.isBuilt);
  const rig = (type) => live.find((x) => x.Struct.type === type);

  if (free < 0n) {
    const spare = built.filter((x) => on(x) && x.Struct.type !== "1").sort((a, b) => Number(n(types[b.Struct.type], "passiveDraw") - n(types[a.Struct.type], "passiveDraw")))[0];
    const unbuilt = live.filter((x) => !x.structAttributes.isBuilt).sort((a, b) => Number(n(types[b.Struct.type], "buildDraw") - n(types[a.Struct.type], "buildDraw")))[0];
    const given = n(grid, "load");
    // An unfinished build goes first: dropping it costs nothing that works today.
    const [why, run] = unbuilt ? [`Your unfinished ${name(unbuilt)} holds ${watts(n(types[unbuilt.Struct.type], "buildDraw"))}. Dropping it is free and works while you are offline.`, tx("struct-build-cancel", unbuilt.Struct.id)]
      : given > 0n && given >= -free ? [`You have given ${watts(given)} to others. Lower a dynamic allocation, or connect yourself to the substation an automated one feeds.`, `structsd query structs allocation-all-by-source ${id}`]
      : spare ? ["You cannot act, but switching things off still works and is free.", tx("struct-deactivate", spare.Struct.id)]
      : ["You cannot act, and there is nothing to switch off. You need more power: a guild that has some, or Alpha staked in a reactor.", null];
    add(0, `You are offline: ${watts(-free)} over your capacity.`, why, run, "playbooks/situations/offline.md");
  }

  if (!planet) {
    add(free < 0n ? 1 : 0, "You have no planet.", free < 0n ? "You can explore once you are online." : "Exploring is free and gives you one with 5 ore, and a Command Ship.", free >= 0n && tx("planet-explore", id), "new/hour-1.md");
    return { out, free, stored, buried };
  }

  const away = fleet && fleet.Fleet.status !== "onStation";
  const flagship = live.find((x) => x.Struct.id === fleet?.Fleet.commandStruct); // the chain names it from the moment a rebuild starts
  const command = flagship?.structAttributes.isBuilt && flagship;
  const guarded = !away && command && on(command);
  const visitor = planet.Planet.locationListStart;
  const toBuild = [["14", buried > 0n], ["15", buried > 0n || stored > 0n]].some(([type, wanted]) => wanted && !rig(type));
  const risk = stored > 0n ? 0 : visitor || toBuild ? 1 : 2; // nothing on the planet can be built without the fleet home and the Command Ship on
  const stake = stored > 0n ? `Your ${stored} stored ore can be taken until you do.` : "You hold no ore, so nothing can be taken yet.";
  if (away) add(risk, `Your fleet is away, at ${fleet.Fleet.locationId}.`, stake, tx("fleet-move", fleet.Fleet.id, planet.Planet.id), "playbooks/situations/under-attack.md");
  if (flagship && !command) add(risk, "Your Command Ship is not finished.", `${stake} Its proof gets easier as it waits, for about four minutes.`,
    s.daily ? `structsd tx structs struct-build-compute --proof-only -- ${flagship.Struct.id}` : tx("struct-build-compute", flagship.Struct.id), "playbooks/situations/under-attack.md");
  else if (!command) add(risk, "You have no Command Ship.", stake, tx("struct-build-initiate", id, 1, "space", 0), "playbooks/situations/under-attack.md");
  else if (!on(command)) add(risk, "Your Command Ship is off.", `${stake} It needs 50 W free and 2 charge.`, tx("struct-activate", command.Struct.id), "playbooks/situations/under-attack.md");
  if (visitor) add(guarded ? 1 : risk, `Fleet ${visitor} is at your planet.`, `${guarded ? "Your guard is up, so it cannot take your ore." : "Your guard is down."} Mining and refining proofs are refused until it leaves.`, null, "playbooks/situations/under-attack.md");

  if (free >= 0n) for (const x of live.filter((x) => !x.structAttributes.isBuilt && x !== flagship)) {
    add(1, `${name(x)} ${x.Struct.id} is not finished.`, `Its proof gets easier as it waits.${s.daily ? " The worker says when it can be sent: then send it with struct-build-complete." : ""}`,
      s.daily ? `structsd tx structs struct-build-compute --proof-only -- ${x.Struct.id}` : tx("struct-build-compute", x.Struct.id), "new/hour-1.md");
  }

  let spare = free; // what is left once the rigs above it in the list are paid for
  const taken = new Set(); // so the Extractor and the Refinery are not both offered the same slot
  const rigs = [["14", "mine"], ["15", "refine"]];
  // With power for one rig only, refining comes first: it is what makes ore safe.
  if (stored > 0n && free < n(types[14], "passiveDraw") + n(types[15], "passiveDraw")) rigs.reverse();
  for (const [type, kind] of rigs) {
    const label = kind === "mine" ? "Extractor" : "Refinery";
    const x = rig(type);
    if (!x) {
      if (buried > 0n || (kind === "refine" && stored > 0n)) {
        const need = n(types[type], "buildDraw");
        const slot = ["land", "water"].flatMap((ambit) => planet.Planet[ambit].map((held, i) => (held ? null : `${ambit} ${i}`))).find((x) => x && !taken.has(x));
        if (slot) taken.add(slot);
        if (!slot) add(2, `You have no ${label}, and no free land or water slot for one.`, "Something has to go first.", null, "knowledge/mechanics/building.md");
        else if (spare >= need) {
          add(1, `You have no ${label}.`, `It needs ${watts(need)}. You have ${watts(spare)} free${spare < free ? " after the one above" : ""}.${guarded ? "" : " It also needs your fleet home and your Command Ship on, so do that first."}`, tx("struct-build-initiate", id, type, slot), "new/hour-1.md");
          spare -= need;
        } else add(1, `You have no ${label}, and not the power to build one${spare < free ? " as well" : ""}.`, `It needs ${watts(need)}. You have ${watts(spare > 0n ? spare : 0n)} free${spare < free ? " after the one above" : ""}.`, null, "playbooks/situations/resource-scarce.md");
      }
      continue;
    }
    if (!x.structAttributes.isBuilt) continue;
    const ore = kind === "mine" ? buried : stored;
    if (ore === 0n) {
      add(3, `Nothing to ${kind}.`, kind === "mine" ? "Your planet has no ore left." : "You hold no ore.");
      continue;
    }
    const compute = `struct-ore-${kind}-compute`;
    if (!s.daily) {
      if (on(x)) add(2, `The ${label} is on.`, `Its proof gets easier for hours. ${kind === "mine" ? "One proof digs up 1 ore." : "One proof makes 1 Alpha."} Check that a worker is running: scripts/job-status.sh`, tx(compute, x.Struct.id), "new/hour-1.md");
      else add(1, `The ${label} is off.`, "It earns nothing until you switch it on.", tx("struct-activate", x.Struct.id), "new/hour-1.md");
      continue;
    }
    const p = s.production[kind];
    const steps = `${p.progress} of ${p.required} steps in a row are done.`;
    if (p.solvedToday) add(3, `Today's ${kind} step is done.`, steps);
    else if (on(x)) add(visitor ? 1 : 0, `The ${label} is working on today's step.`, `${steps} Compute it, then send it with struct-ore-${kind}-complete${visitor ? " once the visitor has gone" : ""}.`, `structsd tx structs ${compute} --proof-only -- ${x.Struct.id}`, ".cursor/skills/structs-production/SKILL.md");
    else {
      const need = n(types[type], "passiveDraw");
      if (free < need) add(1, `The ${label} cannot start today's step.`, `${steps} It needs ${watts(need)}. You have ${watts(free)} free.`, null, "playbooks/situations/resource-scarce.md");
      else add(1, `The ${label} has not done today's step.`, `${steps} Switch it on, wait for that to commit, then run this script again.`, tx("struct-activate", x.Struct.id), ".cursor/skills/structs-production/SKILL.md");
    }
  }

  if (buried === 0n) {
    if (stored > 0n) add(2, "Your planet has no ore left.", `Refine your ${stored} stored ore before you explore. Exploring destroys the Refinery.`, null, "playbooks/situations/planet-depletion.md");
    else add(1, "Your planet has no ore left, and you hold none.", "Explore the next one. It destroys everything on this planet, so ask your operator first.", tx("planet-explore", id), "playbooks/situations/planet-depletion.md");
  }
  return { out: out.sort((a, b) => a.level - b.level), free, stored, buried };
}

// ---------- telling ----------

const state = await read().catch((e) => { console.error(`Could not read the network: ${e.message}`); process.exit(1); });
if (!state) { console.error(`There is no player ${id} on this network.`); process.exit(1); }
const { out, free, stored, buried } = decide(state);
const alpha = Number(state.player.playerInventory?.rocks?.amount ?? 0) / 1e6;
const left = state.production ? Math.max(0, Number(state.production.window.deadline) - state.now) : null;

if (json) {
  console.log(JSON.stringify({ player: id, network: state.version, height, headroomMilliwatts: String(free), storedOre: String(stored), buriedOre: String(buried), alpha,
    deadline: state.production?.window.deadline ?? null, steps: out }, null, 2));
} else {
  console.log(`Player ${id} at block ${height}, structsd v${state.version}`);
  console.log(`${watts(free)} free · ${stored} ore stored · ${buried} ore in the ground · ${alpha.toLocaleString("en-US", { maximumFractionDigits: 3 })} Alpha`);
  if (left !== null) console.log(`Today's steps close in ${Math.floor(left / 3600)} h ${Math.floor((left % 3600) / 60)} min`);
  for (const step of out) {
    console.log(`\n${["NOW  ", "TODAY", "LATER", "OK   "][step.level]}  ${step.what}\n       ${step.why}`);
    if (step.run) console.log(`       ${step.run}`);
    if (step.page) console.log(`       Read: ${step.page}`);
  }
  if (!out.length) console.log("\nNothing needs you.");
  console.log("\nThis read one block and signed nothing. Check SAFETY.md before you sign.");
}
