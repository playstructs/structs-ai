// The hashing engine: finds the proof-of-work your player can do, waits until it is
// cheap (the way -D is meant to work), hashes on every core but one, and submits.
// Everything it does is reported, so the page can teach how hashing works.
//
// A job's `v` says which proof the chain takes. 1: text proofs, before structsd v0.24.0. 2: from
// v0.24.0, where the chain hands out a challenge for each job, and mining and refining take one
// step a day (`job.day`): switch the machine on, solve the day's puzzle, hand it in.

import { difficulty, ageFor, hashInput, sha256Hex, search, searchBinary, timedBits, ageForBits, raidRange, limitFor, binaryProof, OPENING_BITS } from "./pow.js";
import { CONFIG, lcd, lcdMaybe, height, netVersion, atLeast, structTypes, buildMsg, broadcast, landed, sleep, watts } from "./core.js";

export { difficulty, ageFor, sha256Hex };

export const THREADS = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 2) - 1));
// Hashes per second per thread, for each kind of proof. Measured once (best of three short runs after
// a warm-up), kept in this browser, and updated from real searches, so estimates don't jump between visits.
const RATE_KEY = { 1: "structs-lab-rate-v1", 2: "structs-lab-rate-v2" };
const RATE = { 1: Number(localStorage.getItem(RATE_KEY[1])) || 0, 2: Number(localStorage.getItem(RATE_KEY[2])) || 0 };
const ZERO = "00".repeat(32);
const burst = { 1: (at, n) => search("5-1MINE1NONCE", 64, at, 1, n), 2: (at, n) => searchBinary(ZERO, 0n, at, 1, n) };
const keepRate = (v, r) => { RATE[v] = Math.round(r); try { localStorage.setItem(RATE_KEY[v], String(RATE[v])); } catch { /* measured again next visit */ } };
export function measureRate(v = 1) {
  if (RATE[v]) return RATE[v];
  // This holds up the page, so it stops after a few hundredths of a second. Real proofs correct the figure (learnRate).
  burst[v](0, 4000); // warm-up
  let best = 0;
  for (let i = 1, end = performance.now() + 40; i <= 8 && performance.now() < end; i++) { const t = performance.now(); burst[v](i * 1e6, 8000); best = Math.max(best, 8000 / (Math.max(0.1, performance.now() - t) / 1000)); }
  keepRate(v, best);
  return RATE[v];
}
function learnRate(v, perThread) { if (perThread > 0) keepRate(v, RATE[v] ? RATE[v] * 0.7 + perThread * 0.3 : perThread); }
export const rate = (v = 1) => (RATE[v] || measureRate(v)) * THREADS;
/** Average tries for a target: hex zeros for a text proof, bits of work for a binary one. */
const tries = (v, target) => (v === 2 ? 2 ** target : 16 ** target);
/** Expected seconds to find a proof at this target with all threads. */
export const expectedSeconds = (target, v = 1) => tries(v, target) / rate(v);
/** The highest difficulty this machine clears in about `secs` seconds on average. */
export function comfortableDifficulty(secs = 5, v = 1) {
  if (v === 2) return Math.max(4, Math.min(OPENING_BITS, Math.floor(Math.log2(rate(2) * secs))));
  let d = 1;
  while (d < 12 && expectedSeconds(d + 1) <= secs) d++;
  return d;
}
/** How old a job must be before `target` is enough, in blocks. */
export const ageAt = (v, target, range) => (v === 2 ? ageForBits(target, range) : ageFor(target, range));
/** When this machine finds a job's proof in seconds, as a clock time. A daily step is there all day, once a day. */
/** How many blocks after the shields drop a raider's proof takes seconds: the soonest a raid can realistically finish. */
export const raidAge = (shield, daily) => (daily ? ageForBits(OPENING_BITS, raidRange(shield)) : ageFor(6, shield));
/** Seconds until a raider at your planet can finish, 0 when it can now, null when your shields are up or nobody is there. */
export function raidIn(state, open) {
  const pa = state.planet?.planetAttributes || {}, shield = Number(pa.planetaryShield || 0);
  if (!open || !shield || !state.planet?.Planet?.locationListStart) return null;
  const left = Number(pa.blockStartRaid || state.height) + raidAge(shield, state.daily) - state.height;
  return Math.max(0, left * CONFIG.blockSeconds);
}
export function easyAt(job, state, target = comfortableDifficulty(5, job.v)) {
  // A block's clock runs a little behind this one, so the new day is asked for a few seconds late.
  if (job.day) return job.day.solved ? job.day.ends + 5000 : state.at;
  return state.at + (ageAt(job.v, target, job.range) - Math.max(0, state.height - job.start)) * CONFIG.blockSeconds * 1000;
}

const KIND = {
  build: { label: "Finish a build", msg: "/structs.structs.MsgStructBuildComplete", key: "structId" },
  mine: { label: "Mine one ore", msg: "/structs.structs.MsgStructOreMinerComplete", key: "structId" },
  refine: { label: "Refine one ore", msg: "/structs.structs.MsgStructOreRefineryComplete", key: "structId" },
  raid: { label: "Raid a planet", msg: "/structs.structs.MsgPlanetRaidComplete", key: "fleetId" },
};
export { KIND };

/**
 * The proofs this player can work on right now, read from the chain: unfinished builds, mining
 * and refining, and a raid if the fleet sits on another player's planet. Read once per snapshot.
 */
export function findJobs(state) {
  if (!state.jobs) {
    state.jobs = (state.daily ? findJobs2 : findJobs1)(state);
    state.jobs.catch(() => { state.jobs = null; });
  }
  return state.jobs;
}
async function findJobs1(state) {
  const types = await structTypes();
  const jobs = [];
  const { planet, structs, fleet, player } = state;
  for (const s of structs) {
    const a = s.structAttributes || {}, t = types[s.Struct.type];
    if (!t) continue;
    if (!a.isBuilt && Number(a.blockStartBuild) > 0 && !a.isDestroyed) {
      jobs.push({ v: 1, kind: "build", id: s.Struct.id, type: t, start: Number(a.blockStartBuild), range: Number(t.buildDifficulty), prefix: hashInput.build(s.Struct.id, a.blockStartBuild), why: `${t.type} was started at block ${a.blockStartBuild}. It finishes when a proof clears the build difficulty.` });
    }
  }
  const pa = planet?.planetAttributes || {};
  const underRaid = !!planet?.Planet?.locationListStart;
  for (const s of structs) {
    const a = s.structAttributes || {}, t = types[s.Struct.type];
    if (!t || !a.isOnline || s.Struct.locationId !== planet?.Planet?.id) continue;
    if (Number(t.oreMiningDifficulty) > 0 && Number(pa.blockStartOreMine) > 0) {
      const buried = Number(planet.gridAttributes?.ore || 0);
      jobs.push({ v: 1, kind: "mine", id: s.Struct.id, type: t, start: Number(pa.blockStartOreMine), range: Number(t.oreMiningDifficulty), prefix: hashInput.mine(s.Struct.id, pa.blockStartOreMine),
        blocked: underRaid ? "Your planet is under raid: mining is paused until the raid ends." : buried < 1 ? "Your planet has no ore left to mine." : null,
        why: `The planet's mine clock started at block ${pa.blockStartOreMine}. A proof mines 1 ore and restarts the clock.` });
    }
    if (Number(t.oreRefiningDifficulty) > 0 && Number(pa.blockStartOreRefine) > 0) {
      const stored = Number(player?.gridAttributes?.ore || 0);
      jobs.push({ v: 1, kind: "refine", id: s.Struct.id, type: t, start: Number(pa.blockStartOreRefine), range: Number(t.oreRefiningDifficulty), prefix: hashInput.refine(s.Struct.id, pa.blockStartOreRefine),
        blocked: underRaid ? "Your planet is under raid: refining is paused until the raid ends." : stored < 1 ? "You have no stored ore yet. The clock still ages, so the proof will be cheap when ore arrives." : null,
        why: `The planet's refine clock started at block ${pa.blockStartOreRefine}. A proof turns 1 stored ore into 1 g of Alpha and restarts the clock.` });
    }
  }
  if (fleet && fleet.Fleet.locationId && fleet.Fleet.locationId !== planet?.Planet?.id) {
    const target = await lcdMaybe(`/structs/planet/${fleet.Fleet.locationId}`);
    const tp = target?.planetAttributes || {};
    if (target) {
      const start = Number(tp.blockStartRaid || 0);
      jobs.push({ v: 1, kind: "raid", id: fleet.Fleet.id, target: target.Planet.id, start, range: Number(tp.planetaryShield || 25), prefix: hashInput.raid(fleet.Fleet.id, target.Planet.id, tp.blockStartRaid),
        blocked: start === 0 ? "This planet is not raidable right now: its owner's Command Ship is home and online, so the raid clock is not running." : null,
        why: `Your fleet is at planet ${target.Planet.id}. Its raid clock started at block ${tp.blockStartRaid}; the range is the planet's shield (${tp.planetaryShield}).` });
    }
  }
  return jobs;
}


// ---- from structsd v0.24.0
const hexOf = (b64) => [...atob(b64 || "")].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
const workView = (kind, id) => lcd(`/structs/work/${kind}/${id}`);
const productionView = (id) => lcd(`/structs/production/struct/${id}`);
const RAID_PAUSE = "Your planet is under raid. A proof can't be handed in until the raider leaves.";
/** One machine's day: which step it is on, whether today's is done, and when the next day starts. */
function dayOf({ window: w, production: p }) {
  return { step: Number(p.nextStep || 0), done: Number(p.progress || 0), of: Number(p.required), solved: !!p.solvedToday, on: !!p.online, ends: Number(w.deadline) * 1000, work: Number(p.job?.work || w.work) };
}
/** Why a machine can't take today's step, or null when it can. */
function dayBlock(kind, { production: p }, type, room) {
  const why = { no_ore: kind === "mine" ? "Your planet has no ore left to mine." : "You have no stored ore yet.", invalid_location: "It is not standing on your home planet, so it can't work.", bound_elsewhere: `Another ${type.type} of yours holds this job.`, building: "It is not built yet.", destroyed: "It was destroyed." }[p.activationBlocker];
  if (why && !p.solvedToday) return why;
  if (p.underRaid) return RAID_PAUSE;
  if (!p.online && !p.solvedToday && Number(type.passiveDraw) > room) return `It needs ${watts(type.passiveDraw)} while it works, and you have ${watts(Math.max(0, room))} free.`;
  return null;
}
async function findJobs2(state) {
  const { structs, fleet, planet, types } = state, g = state.player.gridAttributes || {};
  const room = Number(g.capacity || 0) + Number(state.substation?.gridAttributes?.connectionCapacity || 0) - Number(g.load || 0) - Number(g.structsLoad || 0);
  const mine = structs.filter((s) => types[s.Struct.type] && !s.structAttributes?.isDestroyed);
  const builds = mine.filter((s) => !s.structAttributes?.isBuilt).map(async (s) => {
    const w = await workView("build", s.Struct.id), type = types[s.Struct.type];
    return w.status === "closed" ? null : { v: 2, kind: "build", id: s.Struct.id, type, start: Number(w.startHeight), range: Number(w.workRange), blocked: w.status === "invalid" ? "The chain has no valid puzzle for this build. Cancel it and start it again." : null,
      why: `${type.type} was started at block ${w.startHeight}. It finishes when a proof covers the work the build still needs.` };
  });
  const rigs = mine.filter((s) => s.structAttributes?.isBuilt && ["14", "15"].includes(String(s.Struct.type))).map(async (s) => {
    const d = await productionView(s.Struct.id), type = types[s.Struct.type], kind = Number(d.production.kind) === 1 ? "mine" : "refine", day = dayOf(d);
    return { v: 2, kind, id: s.Struct.id, type, start: Number(d.production.job?.startHeight || 0), range: 0, day, blocked: dayBlock(kind, d, type, room),
      why: kind === "mine" ? `Every ${day.of} solved days dig up 1 ore.` : `Every ${day.of} solved days turn 1 stored ore into 1 g of Alpha.` };
  });
  const raid = fleet?.Fleet.locationId && fleet.Fleet.locationId !== planet?.Planet?.id ? workView("raid", fleet.Fleet.id).then((w) => ({
    v: 2, kind: "raid", id: fleet.Fleet.id, target: w.planetId || fleet.Fleet.locationId, start: Number(w.startHeight || 0), range: Number(w.workRange || 25),
    blocked: w.status === "queued" ? "Another fleet is ahead of yours at this planet." : ["waiting", "eligible"].includes(w.status) ? null : "This planet is not raidable right now: its owner's Command Ship is home and online, so the raid clock is not running.",
    why: `Your fleet is at planet ${w.planetId}. The planet's shield is ${w.displayedShield}, so the raid's work falls over ${w.workRange} blocks.` })) : null;
  return (await Promise.all([...builds, ...rigs, raid])).filter(Boolean);
}

/** Live numbers for a job at this height: its age, its difficulty (hex zeros, or bits of work) and the seconds it takes here. */
export function jobNow(job, h) {
  const age = h - job.start;
  if (job.day) return { age, d: Math.log2(job.day.work), expect: job.day.work / rate(2) };
  const d = job.start > 0 ? (job.v === 2 ? timedBits(age, job.range) : difficulty(age, job.range)) : (job.v === 2 ? 256 : 64);
  return { age, d, expect: expectedSeconds(d, job.v) };
}

// ------------------------------------------------------------------ the search
let RUN = null;
export const running = () => RUN;

// Proofs take turns: each search uses every core but one, so two at once would only
// slow both. A queued search starts when the one before it finishes or is stopped.
let TURN = Promise.resolve();
/**
 * Hash until a nonce clears the target. spec: { id, prefix, target } for a text proof or
 * { id, challenge, limit } for a binary one. onProgress gets live stats.
 */
export function hash(spec, onProgress, aborted = () => false) {
  const mine = TURN.then(() => (aborted() ? Promise.reject(new Error("Stopped.")) : search1(spec, onProgress)));
  TURN = mine.catch(() => {});
  return mine;
}
function search1(spec, onProgress) {
  const { id, ...rule } = spec, v = rule.challenge ? 2 : 1;
  const workers = [];
  const per = new Array(THREADS).fill(null).map(() => ({ tried: 0, best: -1 }));
  const t0 = performance.now();
  const recent = [];
  let fail;
  const over = () => { for (const x of workers) x.terminate(); if (RUN?.workers === workers) RUN = null; };
  const promise = new Promise((resolve, reject) => {
    fail = (e) => { over(); reject(e); };
    for (let i = 0; i < THREADS; i++) {
      const w = new Worker("/assets/lab/hash-worker.js", { type: "module" });
      w.onmessage = (e) => {
        const m = e.data;
        per[i].tried = m.tried;
        if (m.best > per[i].best) Object.assign(per[i], { best: m.best, bestNonce: m.bestNonce, bestHex: m.bestHex });
        if (m.sample) { recent.unshift(m.sample); if (recent.length > 8) recent.pop(); }
        const tried = per.reduce((s, x) => s + x.tried, 0);
        const ms = performance.now() - t0;
        const best = per.reduce((b, x) => (x.best > (b?.best ?? -1) ? x : b), null);
        if (m.type === "found") {
          if (ms > 2000) learnRate(v, tried / (ms / 1000) / THREADS);
          over();
          resolve({ nonce: String(m.nonce), hex: m.hex, zeros: m.zeros, tried, ms });
        } else {
          onProgress?.({ tried, ms, rate: tried / (ms / 1000), best, recent: [...recent] });
        }
      };
      w.onerror = (e) => fail(new Error("The hashing worker failed: " + (e.message || "unknown error")));
      w.postMessage({ ...rule, start: i, stride: THREADS });
      workers.push(w);
    }
  });
  RUN = { workers, id, fail };
  return promise;
}
/** Stop the search that is running now (for this job, if one is named); queued searches then take their turn. */
export function stop(id, why = "Stopped.") {
  if (RUN && (!id || RUN.id === id)) RUN.fail(new Error(why));
}

/**
 * Do a job end to end: wait until its difficulty is at most `target` (spending no CPU), hash, check
 * the proof against the chain's rule, and submit it. One tab of this browser does a job at a time.
 */
export async function runJob(job, account, target, report) {
  const alone = globalThis.navigator?.locks;
  if (!alone) return (job.v === 2 ? run2 : run1)(job, account, target, report);
  return alone.request(`structs-lab-job:${job.kind}:${job.id}`, { ifAvailable: true }, (lock) => {
    if (!lock) { const e = new Error("Another tab of the Lab is already doing this one."); e.elsewhere = true; throw e; }
    return (job.v === 2 ? run2 : run1)(job, account, target, report);
  });
}
const halted = (job) => { if (job.aborted) throw new Error("Stopped."); };
/** Sleep until about `blocks` from now, at most a minute, and stop early when the job is stopped. */
async function doze(job, blocks) {
  const until = Date.now() + Math.min(60000, Math.max(1, blocks) * CONFIG.blockSeconds * 1000);
  while (Date.now() < until) { halted(job); await sleep(Math.min(1000, Math.max(50, until - Date.now()))); }
  halted(job);
}
async function submit(job, account, found, report) {
  halted(job);
  const payload = { [KIND[job.kind].key]: job.id, proof: found.hex, nonce: found.nonce };
  const msg = buildMsg(KIND[job.kind].msg, payload, account);
  report({ phase: "sending", payload });
  const res = await broadcast(account, msg);
  report({ phase: "sent", res, payload });
  return res;
}
const GONE = "This job is over: something else finished it, or it was cancelled.";

/** The clock a text proof is keyed on, as the chain has it now. A proof for an older one is refused. */
async function clockOf(job) {
  if (job.kind === "build") { const a = (await lcdMaybe(`/structs/struct/${job.id}`))?.structAttributes || {}; return a.isBuilt || a.isDestroyed ? { start: 0 } : { start: Number(a.blockStartBuild || 0), range: job.range }; }
  if (job.kind === "raid") { const p = (await lcdMaybe(`/structs/planet/${job.target}`))?.planetAttributes || {}; return { start: Number(p.blockStartRaid || 0), range: Number(p.planetaryShield || 25) }; }
  const planet = (await lcdMaybe(`/structs/struct/${job.id}`))?.Struct?.locationId, p = (planet && (await lcdMaybe(`/structs/planet/${planet}`)))?.planetAttributes || {};
  return { start: Number((job.kind === "mine" ? p.blockStartOreMine : p.blockStartOreRefine) || 0), range: job.range };
}
/** A proof for the old rules is worth nothing once the network has moved to the new ones. */
async function sameRules() {
  if (!atLeast(await netVersion(true), 0, 24)) return;
  const e = new Error("The network moved to new rules while this waited, so its old proof would be refused. Start it again."); e.moved = true; throw e;
}
async function run1(job, account, target, report) {
  let h = await height();
  for (let checked = false; ;) {
    const now = jobNow(job, h);
    report({ phase: "waiting", ...now, height: h });
    if (now.d > target) { checked = false; await doze(job, ageFor(target, job.range) - now.age); h = await height(); continue; }
    if (checked) break;
    await sameRules();
    // It may have waited for hours: another hand, or another machine, may have restarted the clock since.
    const { start, range } = await clockOf(job);
    if (!start) throw new Error(GONE);
    if (start !== job.start) job.prefix = job.kind === "raid" ? hashInput.raid(job.id, job.target, start) : hashInput[job.kind](job.id, start);
    Object.assign(job, { start, range }); checked = true;
  }
  halted(job);
  const { d } = jobNow(job, h), avg = 16 ** d;
  if (running() && running().id !== job.id) report({ phase: "queued", d, height: h });
  else report({ phase: "hashing", d, avg, height: h });
  const found = await hash({ id: job.id, prefix: job.prefix, target: d }, (p) => report({ phase: "hashing", d, avg, height: h, ...p }), () => job.aborted);
  const check = sha256Hex(job.prefix + found.nonce);
  const chainD = jobNow(job, await height()).d;
  report({ phase: "found", ...found, d, avg, check, chainD });
  if (check.hex !== found.hex || check.zeros < chainD) throw new Error("The proof did not check out against the chain's rule.");
  await sameRules();
  return submit(job, account, found, report);
}

/** Search one challenge, and check the result here before anything is sent. */
async function solve(job, challenge, work, report, extra) {
  const limit = limitFor(work), avg = Number(work), d = Math.log2(avg);
  if (running() && running().id !== job.id) report({ phase: "queued", d, ...extra });
  else report({ phase: "hashing", d, avg, ...extra });
  const found = await hash({ id: job.id, challenge, limit }, (p) => report({ phase: "hashing", d, avg, ...extra, ...p }), () => job.aborted);
  const check = binaryProof(challenge, found.nonce);
  if (check.hex !== found.hex || check.score > limit) throw new Error("The proof did not check out against the chain's rule.");
  report({ phase: "found", ...found, d, avg });
  return { ...found, score: check.score };
}
async function run2(job, account, target, report) {
  return job.day ? runDay(job, account, report) : runTimed(job, account, target, report);
}
/** A build or a raid: its work falls as it ages, and a raid's also moves with the shield. */
async function runTimed(job, account, target, report) {
  let found = null, challenge = "";
  for (;;) {
    const w = await workView(job.kind, job.id);
    if (!["waiting", "eligible"].includes(w.status)) throw new Error(w.status === "queued" ? "Another fleet is ahead of yours at this planet." : GONE);
    const now = hexOf(w.challenge);
    if (now !== challenge) { found = null; challenge = now; }
    const start = Number(w.startHeight), range = Number(w.workRange), next = Number(w.height) + 1;
    Object.assign(job, { start, range });
    const d = timedBits(next - start, range);
    if (found && d <= OPENING_BITS && found.score <= limitFor(2n ** BigInt(d))) return submit(job, account, found, report);
    report({ phase: "waiting", ...jobNow(job, next), height: Number(w.height) });
    if (d > Math.min(target, OPENING_BITS)) { await doze(job, ageForBits(target, range) - (next - start)); continue; }
    halted(job);
    found = await solve(job, challenge, 2n ** BigInt(d), report, { height: Number(w.height) });
  }
}
/** One day's step of mining or refining: switch the machine on if it is off, solve its puzzle, hand it in. */
async function runDay(job, account, report) {
  let d = await productionView(job.id);
  if (d.production.solvedToday) throw new Error("Today's step is already done.");
  if (!d.production.online) {
    report({ phase: "starting" });
    const res = await broadcast(account, buildMsg("/structs.structs.MsgStructActivate", { structId: job.id }, account));
    if (!landed(res)) { report({ phase: "sent", res }); return res; }
    d = await productionView(job.id);
  }
  const p = d.production, ends = Number(d.window.deadline) * 1000;
  if (!p.online || !p.job) throw new Error("The machine did not stay on, so there is no puzzle to solve.");
  if (p.submissionBlocker === "under_raid") throw new Error(RAID_PAUSE);
  Object.assign(job, { start: Number(p.job.startHeight), day: dayOf(d) });
  const late = "The day ended before the proof was found, so this step was not counted. The new day's puzzle is open.";
  const bell = setTimeout(() => stop(job.id, late), Math.max(0, ends - Date.now()));
  try {
    const found = await solve(job, hexOf(p.job.challenge), BigInt(p.job.work), report, { ends });
    if (Date.now() >= ends) throw new Error(late);
    return await submit(job, account, found, report);
  } finally { clearTimeout(bell); }
}

/** The structs behind these IDs. A failed read throws: leaving one out would draw it as an empty slot. */
export async function structsOf(ids) {
  return (await Promise.all(ids.filter(Boolean).map((id) => lcdMaybe(`/structs/struct/${id}`)))).filter(Boolean);
}
export { lcd };
