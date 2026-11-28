// The hashing engine: finds the proof-of-work your player can do, waits until it is
// cheap (the way -D is meant to work), hashes on every core but one, and submits.
// Everything it does is reported, so the page can teach how hashing works.

import { difficulty, ageFor, hashInput, sha256Hex, search } from "./pow.js";
import { CONFIG, lcd, lcdOr, height, structTypes, buildMsg, broadcast, sleep } from "./core.js";

export { difficulty, ageFor, sha256Hex };

export const THREADS = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 2) - 1));
// Hashes per second per thread. Measured once (best of three short runs after a warm-up),
// kept in this browser, and updated from real searches, so time estimates don't jump between visits.
const RATE_KEY = "structs-lab-rate-v1";
let RATE = Number(localStorage.getItem(RATE_KEY)) || 0;
export function measureRate() {
  if (RATE) return RATE;
  search("5-1MINE1NONCE", 64, 0, 1, 50000); // warm-up
  let best = 0;
  for (let i = 0; i < 3; i++) { const t = performance.now(); search("5-1MINE1NONCE", 64, i * 1e6, 1, 100000); best = Math.max(best, 100000 / ((performance.now() - t) / 1000)); }
  RATE = Math.round(best);
  localStorage.setItem(RATE_KEY, String(RATE));
  return RATE;
}
function learnRate(perThread) {
  if (!(perThread > 0)) return;
  RATE = Math.round(RATE ? RATE * 0.7 + perThread * 0.3 : perThread);
  localStorage.setItem(RATE_KEY, String(RATE));
}
export const rate = () => (RATE || measureRate()) * THREADS;
/** Expected seconds to find a proof at difficulty d with all threads. */
export const expectedSeconds = (d) => 16 ** d / rate();
/** The highest difficulty this machine clears in about `secs` seconds on average. */
export function comfortableDifficulty(secs = 5) {
  let d = 1;
  while (d < 12 && expectedSeconds(d + 1) <= secs) d++;
  return d;
}

const KIND = {
  build: { label: "Finish a build", msg: "/structs.structs.MsgStructBuildComplete", key: "structId" },
  mine: { label: "Mine one ore", msg: "/structs.structs.MsgStructOreMinerComplete", key: "structId" },
  refine: { label: "Refine one ore", msg: "/structs.structs.MsgStructOreRefineryComplete", key: "structId" },
  raid: { label: "Raid a planet", msg: "/structs.structs.MsgPlanetRaidComplete", key: "fleetId" },
};
export { KIND };

/**
 * The proofs this player can work on right now, read from the chain:
 * unfinished builds, active mine and refine clocks, and a raid if the fleet sits on
 * another player's raidable planet.
 */
export async function findJobs(state) {
  const types = await structTypes();
  const jobs = [];
  const { planet, structs, fleet, player } = state;
  for (const s of structs) {
    const a = s.structAttributes || {}, t = types[s.Struct.type];
    if (!t) continue;
    if (!a.isBuilt && Number(a.blockStartBuild) > 0 && !a.isDestroyed) {
      jobs.push({ kind: "build", id: s.Struct.id, type: t, start: Number(a.blockStartBuild), range: Number(t.buildDifficulty), prefix: hashInput.build(s.Struct.id, a.blockStartBuild), why: `${t.type} was started at block ${a.blockStartBuild}. It finishes when a proof clears the build difficulty.` });
    }
  }
  const pa = planet?.planetAttributes || {};
  const underRaid = !!planet?.Planet?.locationListStart;
  for (const s of structs) {
    const a = s.structAttributes || {}, t = types[s.Struct.type];
    if (!t || !a.isOnline || s.Struct.locationId !== planet?.Planet?.id) continue;
    if (Number(t.oreMiningDifficulty) > 0 && Number(pa.blockStartOreMine) > 0) {
      const buried = Number(planet.gridAttributes?.ore || 0);
      jobs.push({ kind: "mine", id: s.Struct.id, type: t, start: Number(pa.blockStartOreMine), range: Number(t.oreMiningDifficulty), prefix: hashInput.mine(s.Struct.id, pa.blockStartOreMine),
        blocked: underRaid ? "Your planet is under raid: mining is paused until the raid ends." : buried < 1 ? "Your planet has no ore left to mine." : null,
        lastOre: buried === 1,
        why: `The planet's mine clock started at block ${pa.blockStartOreMine}. A proof mines 1 ore and restarts the clock.` });
    }
    if (Number(t.oreRefiningDifficulty) > 0 && Number(pa.blockStartOreRefine) > 0) {
      const stored = Number(player?.gridAttributes?.ore || 0);
      jobs.push({ kind: "refine", id: s.Struct.id, type: t, start: Number(pa.blockStartOreRefine), range: Number(t.oreRefiningDifficulty), prefix: hashInput.refine(s.Struct.id, pa.blockStartOreRefine),
        blocked: underRaid ? "Your planet is under raid: refining is paused until the raid ends." : stored < 1 ? "You have no stored ore yet. The clock still ages, so the proof will be cheap when ore arrives." : null,
        why: `The planet's refine clock started at block ${pa.blockStartOreRefine}. A proof turns 1 stored ore into 1 g of Alpha and restarts the clock.` });
    }
  }
  if (fleet && fleet.Fleet.locationId && fleet.Fleet.locationId !== planet?.Planet?.id) {
    const target = await lcdOr(`/structs/planet/${fleet.Fleet.locationId}`);
    const tp = target?.planetAttributes || {};
    if (target) {
      const start = Number(tp.blockStartRaid || 0);
      jobs.push({ kind: "raid", id: fleet.Fleet.id, target: target.Planet.id, start, range: Number(tp.planetaryShield || 25), prefix: hashInput.raid(fleet.Fleet.id, target.Planet.id, tp.blockStartRaid),
        blocked: start === 0 ? "This planet is not raidable right now: its owner's Command Ship is home and online, so the raid clock is not running." : null,
        why: `Your fleet is at planet ${target.Planet.id}. Its raid clock started at block ${tp.blockStartRaid}; the range is the planet's shield (${tp.planetaryShield}).` });
    }
  }
  return jobs;
}

/** Live numbers for a job at this height. */
export function jobNow(job, h) {
  const age = h - job.start;
  const d = job.start > 0 ? difficulty(age, job.range) : 64;
  return { age, d, expect: expectedSeconds(d) };
}

// ------------------------------------------------------------------ the search
let RUN = null;
export const running = () => RUN;

// Proofs take turns: each search uses every core but one, so two at once would only
// slow both. A queued search starts when the one before it finishes or is stopped.
let TURN = Promise.resolve();
/** Hash `prefix` until a nonce clears `target` zeros. onProgress gets live stats. */
export function hash(prefix, target, onProgress, aborted = () => false) {
  const mine = TURN.then(() => (aborted() ? Promise.reject(new Error("Stopped.")) : search1(prefix, target, onProgress)));
  TURN = mine.catch(() => {});
  return mine;
}
function search1(prefix, target, onProgress) {
  const workers = [];
  const per = new Array(THREADS).fill(null).map(() => ({ tried: 0, best: -1 }));
  const t0 = performance.now();
  const recent = [];
  const promise = new Promise((resolve, reject) => {
    queueMicrotask(() => { if (RUN) RUN.reject = reject; });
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
          if (ms > 2000) learnRate(tried / (ms / 1000) / THREADS);
          for (const x of workers) x.terminate(); if (RUN?.workers === workers) RUN = null;
          resolve({ nonce: String(m.nonce), hex: m.hex, zeros: m.zeros, tried, ms });
        } else {
          onProgress?.({ tried, ms, rate: tried / (ms / 1000), best, recent: [...recent], target });
        }
      };
      w.onerror = (e) => { for (const x of workers) x.terminate(); if (RUN?.workers === workers) RUN = null; reject(new Error("The hashing worker failed: " + (e.message || "unknown error"))); };
      w.postMessage({ prefix, target, start: i, stride: THREADS });
      workers.push(w);
    }
  });
  RUN = { workers, prefix, target, reject: null };
  return promise;
}
/** Stop the search that is running now; queued searches then take their turn. */
export function stop(prefix) {
  if (RUN && (!prefix || RUN.prefix === prefix)) { for (const w of RUN.workers) w.terminate(); const r = RUN; RUN = null; r.reject?.(new Error("Stopped.")); }
}

/**
 * Do a job end to end: wait until difficulty ≤ target (spending no CPU), hash,
 * check the proof against the chain's rule, and submit the complete message.
 */
export async function runJob(job, account, target, report) {
  let h = await height();
  for (;;) {
    const now = jobNow(job, h);
    report({ phase: "waiting", ...now, height: h });
    if (now.d <= target) break;
    if (job.aborted) throw new Error("Stopped.");
    // Sleep until about when the target is reached (at most a minute at a time), instead of asking every block.
    const blocksLeft = Math.max(1, ageFor(target, job.range) - now.age);
    const until = Date.now() + Math.min(60000, blocksLeft * CONFIG.blockSeconds * 1000);
    while (Date.now() < until && !job.aborted) await sleep(1000);
    h = await height();
  }
  const { d } = jobNow(job, h);
  report({ phase: "hashing", d, height: h });
  if (running() && running().prefix !== job.prefix) report({ phase: "queued", d, height: h });
  const found = await hash(job.prefix, d, (p) => report({ phase: "hashing", d, height: h, ...p }), () => job.aborted);
  const check = sha256Hex(job.prefix + found.nonce);
  const chainD = jobNow(job, await height()).d;
  report({ phase: "found", ...found, d, check, chainD });
  if (check.hex !== found.hex || check.zeros < chainD) throw new Error("The proof did not check out against the chain's rule.");
  const payload = { [KIND[job.kind].key]: job.id, proof: found.hex, nonce: found.nonce };
  const msg = buildMsg(KIND[job.kind].msg, payload, account);
  report({ phase: "sending", payload });
  const res = await broadcast(account, msg);
  report({ phase: "sent", res, payload });
  return res;
}

export async function structsOf(ids) {
  return (await Promise.all(ids.filter(Boolean).map((id) => lcdOr(`/structs/struct/${id}`)))).filter(Boolean);
}
export { lcd };
