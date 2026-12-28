#!/usr/bin/env node
// next-step.mjs — reads your player from the public network and says what to do next, most urgent first.
//
// READ-ONLY: it needs no key and signs nothing. It prints commands for you to check, approve and run.
//
// Usage:   node scripts/next-step.mjs [player-id] [--json]     (no ID: the one in memory/player.json)
// Env:     STRUCTS_LCD  the chain's REST address (default https://public.testnet.structs.network)
//
// Uses the structsd v0.24.0 daily production snapshot. Needs Node 18+.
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
    if (res?.ok) {
      const actual = res.headers.get("x-cosmos-block-height");
      if (height && actual !== String(height)) throw new Error("Height changed during the read.");
      return res.json();
    }
    const error = res && (await res.json().catch(() => null));
    if (error?.message?.includes("code 1050")) return null; // no such object
    if (i === tries || (res && res.status < 500 && res.status !== 429)) throw new Error(error?.message ?? `no answer from ${API}`);
    await new Promise((r) => setTimeout(r, 500 * 2 ** i * (0.5 + Math.random())));
  }
}

const n = (o, key) => BigInt(o?.[key] ?? 0);
const watts = (value) => {
  const mw = BigInt(value);
  const abs = mw < 0n ? -mw : mw;
  const fraction = String(abs % 1000n).padStart(3, "0").replace(/0+$/, "");
  return `${mw < 0n ? "-" : ""}${(abs / 1000n).toLocaleString("en-US")}${fraction && "." + fraction} W`;
};
const tx = (command, ...ids) => `structsd tx structs ${command} --from [key] --gas auto --gas-adjustment 1.5 -- ${ids.join(" ")}`;

// Only suggest shutting down a generator when all its live output belongs to
// this player. A partial page or a failed optional read gives no safe estimate.
async function generatorOutput(structId) {
  const page = await get(`/structs/infusion_by_destination/${structId}?pagination.limit=100`, 1).catch(() => null);
  if (!Array.isArray(page?.Infusion) || !page.pagination || page.pagination.next_key || page.pagination.nextKey) return null;
  let output = 0n;
  for (const row of page.Infusion) {
    if (row?.destinationId !== structId || !/^\d+$/.test(row.power)) return null;
    const power = BigInt(row.power);
    if (power && (row.ownerId || row.playerId) !== id) return null;
    output += power;
  }
  return output;
}

async function read() {
  const head = (await get("/cosmos/base/tendermint/v1beta1/blocks/latest")).block.header;
  const version = (await get("/cosmos/base/tendermint/v1beta1/node_info")).application_version.version.replace(/^v/, "");
  if (version !== "0.24.0" || head.chain_id !== "structstestnet-111") throw new Error("Expected structstestnet-111 running structsd v0.24.0. Check the endpoint.");
  height = Number(head.height);
  if (!Number.isSafeInteger(height) || height < 4796000) throw new Error("Cannot verify the current protocol at this height.");
  const player = await get(`/structs/player/${id}`);
  if (!player) return null;
  const { planetId, fleetId, substationId } = player.Player;
  const [planet, fleet, substation, types, diversity, production] = await Promise.all([
    planetId ? get(`/structs/planet/${planetId}`) : null,
    fleetId ? get(`/structs/fleet/${fleetId}`) : null,
    substationId ? get(`/structs/substation/${substationId}`) : null,
    get("/structs/struct_type?pagination.limit=100"),
    get(`/structs/owner/${id}/reactor-diversity`),
    get(`/structs/production/player/${id}`),
  ]);
  const grid = player.gridAttributes;
  if (player.Player.id !== id || diversity?.stored?.ownerId !== id || diversity.infusionInventoryComplete !== true ||
      grid?.capacity !== diversity.storedCapacity || (substationId && substation?.Substation?.id !== substationId) ||
      ![grid?.capacity, grid?.load, grid?.structsLoad, grid?.lastAction, grid?.ore, diversity.usablePrimaryCapacity,
        substationId ? substation.gridAttributes?.connectionCapacity : "0"].every((v) => /^\d+$/.test(v))) {
    throw new Error("Incomplete power snapshot. Check infusion inventory and substation.");
  }
  if ((planetId && (planet?.Planet?.id !== planetId || !/^\d+$/.test(planet.gridAttributes?.ore))) ||
      (fleetId && fleet?.Fleet?.id !== fleetId)) throw new Error("Missing planet or fleet data.");
  const sameBlock = (view) => view?.window?.height === String(height) && view.window.chainId === head.chain_id;
  if (!sameBlock(production) || production.window.version !== 1 || !(Number(production.window.deadline) > Date.parse(head.time) / 1000) ||
      [production.mine, production.refine].some((p) => p?.playerId !== id)) throw new Error("Production and player snapshots must agree. Retry the read.");
  const typesById = Object.fromEntries(types.StructType.map((t) => [t.id, t]));
  const free = n(diversity, "usablePrimaryCapacity") + n(substation?.gridAttributes, "connectionCapacity") - n(grid, "load") - n(grid, "structsLoad");
  const slots = (o) => ["space", "air", "land", "water"].flatMap((ambit) => o?.[ambit] ?? []).filter(Boolean);
  const ids = [...new Set([...slots(planet?.Planet), ...slots(fleet?.Fleet), fleet?.Fleet.commandStruct].filter(Boolean))];
  const structs = await Promise.all(ids.map(async (structId) => {
    const x = await get(`/structs/struct/${structId}`);
    if (x?.Struct?.id !== structId || x.Struct.owner !== id || !x.structAttributes) throw new Error(`Missing or mismatched struct ${structId}.`);
    if (x.structAttributes.isDestroyed) return x;
    const type = typesById[x.Struct.type];
    if (free < 0n && x.structAttributes.isBuilt && x.structAttributes.isOnline && type) {
      const output = n(type, "generatingRate") > 0n || ["20", "21", "22"].includes(x.Struct.type) ? await generatorOutput(structId) : 0n;
      if (output !== null) {
        x.output = output;
        x.netRelief = n(type, "passiveDraw") - output;
      }
    }
    if (!x.structAttributes.isBuilt) {
      x.work = await get(`/structs/work/build/${structId}`);
      if (x.work?.height !== String(height) || x.work.proofVersion !== 1 || x.work.category !== "build" || x.work.objectId !== structId) throw new Error("Inconsistent build snapshot.");
    } else if (["14", "15"].includes(x.Struct.type)) {
      const view = await get(`/structs/production/struct/${structId}`);
      const p = view?.production;
      if (!sameBlock(view) || p?.structId !== structId || p.playerId !== id || p.kind !== (x.Struct.type === "14" ? 1 : 2) ||
          view.window.day !== production.window.day || view.window.version !== production.window.version || p.online !== x.structAttributes.isOnline) throw new Error("Inconsistent rig snapshot.");
      x.production = p;
    }
    return x;
  }));
  return { version, now: Date.parse(head.time) / 1000, player, planet, fleet, substation, structs, production, free, types: typesById };
}

// ---------- deciding ----------
// Each finding is { level, what, why, run?, page }. Level: 0 act now, 1 do today, 2 when you can, 3 nothing to do.

function decide(s) {
  const out = [];
  const add = (level, what, why, run, page) => out.push({ level, what, why, ...(run && { run }), ...(page && { page }) });
  const { player, planet, fleet, structs, types, free } = s;
  const grid = player.gridAttributes;
  const stored = n(grid, "ore");
  const buried = n(planet?.gridAttributes, "ore");
  const name = (x) => types[x.Struct.type]?.class || types[x.Struct.type]?.type || `type ${x.Struct.type}`;
  const on = (x) => x.structAttributes.isOnline;
  const live = structs.filter((x) => !x.structAttributes.isDestroyed);
  const built = live.filter((x) => x.structAttributes.isBuilt);
  const rig = (type) => live.find((x) => x.Struct.type === type);

  if (free < 0n) {
    // Preserve active production, assigned guards and hidden units. Prefer a single
    // sufficient shutdown that doesn't remove generation, then the smallest excess.
    const active = built.filter(on);
    const threatened = planet?.Planet.locationListStart || n(planet?.Planet, "locationListCount") > 0n ||
      fleet?.Fleet.status === "away" || (fleet && fleet.Fleet.locationId !== planet?.Planet.id);
    const options = active.filter((x) => x.Struct.type !== "1" && !x.production && x.netRelief >= -free &&
      !n(x.structAttributes, "protectedStructIndex") && !x.structAttributes.isHidden);
    const spare = options.sort((a, b) => Number(a.output > 0n) - Number(b.output > 0n) || Number(a.netRelief - b.netRelief))[0];
    const jobs = active.filter((x) => x.production);
    const why = [];
    let run;
    if (threatened) {
      why.push("A visitor is present or your fleet is away. Ask which defenses to keep before shedding load. Visitors block production submissions until they leave.");
    } else if (spare) {
      const lost = spare.output ? ` after losing ${watts(spare.output)} of generation` : "";
      why.push(`If you can spare the ${name(spare)} ${spare.Struct.id}, switching it off frees ${watts(spare.netRelief)}${lost}, leaving ${watts(free + spare.netRelief)} free. Check defense and approval first. Read again after it commits.`);
      run = tx("struct-deactivate", spare.Struct.id);
    } else {
      why.push("No single unassigned unit I can verify covers the gap without risking ongoing work. Review a combination with your commander.");
    }
    if (!run) {
      why.push("Keep the Command Ship on. Check for extra supply or unused allocations before sacrificing defense or work.");
      if (n(grid, "load") > 0n) run = `structsd query structs allocation-all-by-source ${id}`;
      const build = live.find((x) => !x.structAttributes.isBuilt && x.Struct.type !== "1");
      if (build && types[build.Struct.type]?.buildDraw != null) why.push(`Cancelling ${name(build)} ${build.Struct.id} frees ${watts(n(types[build.Struct.type], "buildDraw"))} but permanently discards the build. Get explicit approval first.`);
    }
    if (jobs.length) {
      const pending = jobs.map((x) => `${name(x)} ${x.Struct.id} (${x.production.progress ?? 0}/${x.production.required ?? "?"} credits)`);
      const seconds = Math.floor(Number(s.production.window.deadline) - s.now);
      why.push(`Protect ${pending.join(" and ")}. ${seconds} seconds remain before the UTC deadline. Deactivation cancels the attempt and invalidates its proof. Prior credits survive a restart within the window, but missing the window breaks the streak.`);
    }
    add(0, `You are offline: ${watts(-free)} over your capacity.`, why.join(" "), run, "playbooks/situations/offline.md");
    return { out, free, stored, buried };
  }

  if (!planet) {
    add(0, "You have no planet.", "Confirm the player, signer, authorization and absence of a pending exploration with the human. Recheck the planet after commitment.", tx("planet-explore", id), "new/hour-1.md");
    return { out, free, stored, buried };
  }

  // All activations and builds draw from one budget, including the Command Ship.
  // One charge-consuming action empties the player's entire charge slot.
  let spare = free, charge = BigInt(height) > n(grid, "lastAction") ? BigInt(height) - n(grid, "lastAction") : 0n;
  const offer = (level, what, why, type, build, run, page) => {
    const draw = types[type]?.[build ? "buildDraw" : "passiveDraw"];
    const cost = types[type]?.[build ? "buildCharge" : "activateCharge"];
    if (draw == null || cost == null) return add(level, what, "Check this struct's power and charge costs.", null, page);
    if (BigInt(draw) > spare) return add(level, what, `It needs ${watts(draw)}. You have ${watts(spare)} left for this action.`, null, "playbooks/situations/resource-scarce.md");
    if (BigInt(cost) > charge) return add(level, what, `It needs ${cost} charge. Wait for charge and read again.`, null, page);
    add(level, what, why, run, page);
    spare -= BigInt(draw);
    charge = 0n;
  };
  const away = !fleet || fleet.Fleet.status !== "onStation" || fleet.Fleet.locationId !== planet.Planet.id;
  const commandId = fleet?.Fleet.commandStruct;
  const flagship = live.find((x) => x.Struct.id === commandId);
  const command = flagship?.structAttributes.isBuilt && flagship;
  const guarded = !away && command && on(command);
  const visitor = planet.Planet.locationListStart;
  const toBuild = [["14", buried > 0n], ["15", buried > 0n || stored > 0n]].some(([type, wanted]) => wanted && !rig(type));
  const risk = stored > 0n ? 0 : visitor || toBuild ? 1 : 2;
  const stake = stored > 0n ? `Your ${stored} stored ore can be taken until you are guarded.` : "You hold no ore, so nothing can be taken yet.";
  const defense = "playbooks/situations/under-attack.md";
  if (away) add(risk, "Your fleet is away.", `${stake} Check any raid in progress before recalling. Returning abandons it. Verify the Command Ship is online and check home visitors separately.`, command && on(command) && tx("fleet-move", fleet.Fleet.id, planet.Planet.id), defense);
  if (commandId && !flagship) add(risk, "Your Command Ship is destroyed.", `${stake} Wait for the destruction sweep, normally five blocks. Recheck that the fleet command slot is empty before rebuilding.`, null, defense);
  if (!commandId && !away) offer(risk, "You have no Command Ship.", stake, "1", true, tx("struct-build-initiate", id, 1, "space", 0), defense);
  if (command && !on(command)) offer(risk, "Your Command Ship is off.", `${stake} Switch it on, then read again.`, "1", false, tx("struct-activate", command.Struct.id), defense);
  if (visitor) add(guarded ? 1 : risk, `Fleet ${visitor} is at your planet.`, `${guarded ? "Your guard is up, so it cannot take your ore." : "Your guard is down."} Mining and refining proofs are refused until it leaves.`, null, defense);
  for (const x of live.filter((x) => !x.structAttributes.isBuilt)) {
    const valid = ["waiting", "eligible"].includes(x.work.status);
    add(x === flagship ? risk : 1, `${name(x)} ${x.Struct.id} is not finished.`, valid ? `Prepare a local proof. Recheck build-work, the challenge and approval before signing struct-build-complete. First legal height is ${x.work.firstLegalHeight}.` : "No valid build challenge is available.",
      valid && `structsd tx structs struct-build-compute --proof-only -- ${x.Struct.id}`, "new/hour-1.md");
  }

  const rigs = [["14", "mine"], ["15", "refine"]];
  if (stored > 0n) rigs.reverse(); // Refining secures the ore that can be stolen.
  for (const [type, kind] of rigs) {
    const label = kind === "mine" ? "Extractor" : "Refinery";
    const x = rig(type);
    if (!x) {
      if (buried > 0n || (kind === "refine" && stored > 0n)) {
        const slot = ["land", "water"].flatMap((ambit) => (planet.Planet[ambit] || []).map((held, i) => held ? null : `${ambit} ${i}`)).find(Boolean);
        if (!slot) add(2, `You have no ${label}, and no free land or water slot for one.`, "Something has to go first.", null, "knowledge/mechanics/building.md");
        else if (!guarded) add(1, `You have no ${label}.`, "Bring the fleet home and switch on the Command Ship first.", null, "knowledge/mechanics/building.md");
        else offer(1, `You have no ${label}.`, "Start the build, wait for it to commit and read again.", type, true, tx("struct-build-initiate", id, type, slot), "new/hour-1.md");
      }
      continue;
    }
    if (!x.structAttributes.isBuilt) continue;
    const p = x.production;
    const steps = `${p.progress} of ${p.required} steps in a row are done.`;
    const page = ".cursor/skills/structs-production/SKILL.md";
    const blocker = p.online ? p.submissionBlocker : p.activationBlocker;
    if (p.solvedToday) add(3, `Today's ${kind} step is done.`, steps);
    else if (!p.online && blocker !== "" && blocker !== "no_ore") {
      add(1, `The ${label} cannot start today's step.`, `${steps} Activation is blocked (${blocker || "unknown"}).`, null, page);
    } else if (!p.hasOre || blocker === "no_ore" || (kind === "mine" ? buried : stored) === 0n) {
      const atRisk = p.online || p.progress > 0;
      const what = kind === "mine" ? "Your planet has no ore left." : "You hold no ore.";
      add(atRisk ? 0 : 3, `Nothing to ${kind}.`, atRisk ? `${what} ${steps} Keep any proof. Restore the input and check again before the UTC deadline or the streak resets.` : what, null, page);
    } else if (p.online) {
      if (!["", "under_raid", "activation_block"].includes(blocker) || !p.job?.challenge || Buffer.from(p.job.challenge, "base64").length !== 32 ||
          p.job.version !== s.production.window.version || p.job.day !== s.production.window.day || p.job.work !== s.production.window.work ||
          Number(p.firstLegalHeight) !== Number(p.job.startHeight) + 1 || !/^\d+$/.test(p.attempt)) {
        add(0, `Check the ${label}'s production job.`, `${steps} Submission is blocked (${blocker || "invalid job"}). Read again before computing.`, null, page);
        continue;
      }
      const wait = p.underRaid || blocker === "under_raid" ? "Wait for the visitor to leave." :
        blocker === "activation_block" || BigInt(height) < n(p, "firstLegalHeight") ? `Wait until block ${p.firstLegalHeight}.` : "";
      add(wait ? 1 : 0, `The ${label} is working on today's step.`, `${steps} Keep the proof for attempt ${p.attempt}.${wait ? " " + wait : ""} Recheck the challenge and submission blocker before struct-ore-${kind}-complete.`,
        `structsd tx structs struct-ore-${kind}-compute --proof-only -- ${x.Struct.id}`, page);
    } else offer(1, `The ${label} has not done today's step.`, `${steps} Switch it on, wait for that to commit, then run this script again.`, type, false, tx("struct-activate", x.Struct.id), page);
  }

  if (buried === 0n) {
    const atRisk = [s.production.mine, s.production.refine].some((p) => p.online || p.progress > 0);
    const why = stored > 0n ? `Refine your ${stored} stored ore before you explore. Exploring destroys the Refinery.`
      : atRisk ? "Exploration destroys your rigs and any production progress. Check your active jobs and streaks first."
      : away ? "Bring the fleet home before you explore."
      : "Exploring destroys every struct on this planet. Ask your operator first.";
    add(stored > 0n ? 2 : 1, "Your planet has no ore left.", why,
      stored === 0n && !atRisk && !away && tx("planet-explore", id), "playbooks/situations/planet-depletion.md");
  }
  return { out: out.sort((a, b) => a.level - b.level), free, stored, buried };
}

// ---------- telling ----------

const state = await read().catch((e) => { console.error(`Could not read the network: ${e.message}`); process.exit(1); });
if (!state) { console.error(`There is no player ${id} on this network.`); process.exit(1); }
const { out, free, stored, buried } = decide(state);
const alpha = Number(state.player.playerInventory?.rocks?.amount ?? 0) / 1e6;
const left = Math.max(0, Number(state.production.window.deadline) - state.now);

if (json) {
  console.log(JSON.stringify({ player: id, network: state.version, height, headroomMilliwatts: String(free), storedOre: String(stored), buriedOre: String(buried), alpha,
    deadline: state.production.window.deadline, steps: out }, null, 2));
} else {
  console.log(`Player ${id} at block ${height}, structsd v${state.version}`);
  console.log(`${watts(free)} free · ${stored} ore stored · ${buried} ore in the ground · ${alpha.toLocaleString("en-US", { maximumFractionDigits: 3 })} Alpha`);
  console.log(`Today's steps close in ${Math.floor(left / 3600)} h ${Math.floor((left % 3600) / 60)} min`);
  for (const step of out) {
    console.log(`\n${["NOW  ", "TODAY", "LATER", "OK   "][step.level]}  ${step.what}\n       ${step.why}`);
    if (step.run) console.log(`       ${step.run}`);
    if (step.page) console.log(`       Read: ${step.page}`);
  }
  if (!out.length) console.log("\nNothing needs you.");
  console.log("\nThis read one block and signed nothing. Check SAFETY.md before you sign.");
}
