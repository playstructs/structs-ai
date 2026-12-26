// The hashing engine: finds the proof-of-work your player can do, waits until it is
// cheap (the way -D is meant to work), hashes on every core but one, and submits.
// Everything it does is reported, so the page can teach how hashing works.
//
// The chain supplies each job's challenge. Mining and refining take one step a day.

import { difficulty, ageFor, sha256Hex, search, searchBinary, timedBits, ageForBits, raidRange, limitFor, binaryProof, OPENING_BITS } from "./pow.js";
import { CONFIG, lcd, lcdMaybe, netVersion, supportedVersion, readPlayerPower, buildMsg, broadcast, landed, sleep, watts } from "./core.js";

export { difficulty, ageFor, sha256Hex };

export const THREADS = Math.max(1, Math.min(8, (navigator.hardwareConcurrency || 2) - 1));
// Hashes per second per thread, for each kind of proof. Measured once (best of three short runs after
// a warm-up), kept in this browser, and updated from real searches, so estimates don't jump between visits.
const RATE_KEY = { 1: "structs-lab-rate-v1", 2: "structs-lab-rate-v2" };
const RATE = { 1: Number(localStorage.getItem(RATE_KEY[1])) || 0, 2: Number(localStorage.getItem(RATE_KEY[2])) || 0 };
// A fixed binary job for both the Lab's short sample and the planners' one-core worker.
export const BINARY_BENCHMARK = { challenge: "00".repeat(32), limit: 0n };
const burst = { 1: (at, n) => search("5-1MINE1NONCE", 64, at, 1, n), 2: (at, n) => searchBinary(BINARY_BENCHMARK.challenge, BINARY_BENCHMARK.limit, at, 1, n) };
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
/** A daily step has a fixed amount of work, independent of its age. */
export const dailySeconds = (day) => day.work / rate(2);
/** The highest difficulty this machine clears in about `secs` seconds on average. */
export function comfortableDifficulty(secs = 5, v = 1) {
  if (v === 2) return Math.max(4, Math.min(OPENING_BITS, Math.floor(Math.log2(rate(2) * secs))));
  let d = 1;
  while (d < 12 && expectedSeconds(d + 1) <= secs) d++;
  return d;
}
/** How old a job must be before `target` is enough, in blocks. */
export const ageAt = (v, target, range) => (v === 2 ? ageForBits(target, range) : ageFor(target, range));
// A manual start threshold belongs to this opening, including while the board is redrawn.
const targets = new Map();
export function jobTarget(job) {
  const saved = targets.get(job.id);
  return saved && saved.start === job.start && saved.kind === job.kind ? saved.bits : comfortableDifficulty(5, job.v);
}
function checkTarget(bits) {
  if (!Number.isInteger(bits) || bits < 4 || bits > OPENING_BITS) throw new RangeError("Choose a whole number of bits from 4 to 31.");
}
export function setJobTarget(job, bits) {
  checkTarget(bits);
  targets.set(job.id, { kind: job.kind, start: job.start, bits });
}
/** Earliest eligible age in blocks for a fresh raid clock. */
export const raidAge = (shield, daily) => (daily ? ageForBits(OPENING_BITS, raidRange(shield)) : ageFor(6, shield));
/** Seconds until a raider at your planet can finish, 0 when it can now, null when your shields are up or nobody is there. */
export function raidIn(state, open) {
  const pa = state.planet?.planetAttributes || {}, shield = Number(pa.planetaryShield || 0);
  const start = Number(pa.blockStartRaid);
  if (!open || !shield || !state.planet?.Planet?.locationListStart || !(start > 0 && start <= state.height)) return null;
  const left = start + raidAge(shield, state.daily) - state.height;
  return Math.max(0, left * CONFIG.blockSeconds);
}
export function easyAt(job, state, target = jobTarget(job)) {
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
  if (!state.workReady) return Promise.resolve([]);
  if (!state.jobs) {
    state.jobs = readJobs(state);
    state.jobs.catch(() => { state.jobs = null; });
  }
  return state.jobs;
}

const hexOf = (b64) => [...atob(b64 || "")].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
const workView = (kind, id) => lcd(`/structs/work/${kind}/${id}`, { signal: AbortSignal.timeout(10000) });
const productionView = (id) => lcd(`/structs/production/struct/${id}`);
const RAID_PAUSE = "Your planet is under raid. A proof can't be handed in until the raider leaves.";
const OFFLINE = "Your load exceeds your capacity. Restore power before continuing.";
const CHANGED = "The production job changed. Read it again.";
const blocked = (why) => Object.assign(new Error(why), { blocked: true });
const heldProofs = new Map(); // At most one proof per player and production kind, in this tab only.
const slot = (p) => `${p.playerId}:${p.kind}`;
const proofKey = ({ window: w, production: p }) => JSON.stringify([w.chainId, w.day, w.deadline, p.playerId, p.kind, p.structId, p.planetId, p.attempt, p.job?.startHeight, p.job?.work, p.job?.challenge]);
/** One machine's day: which step it is on, whether today's is done, and when the next day starts. */
function dayOf({ window: w, production: p }) {
  return { step: Number(p.nextStep || 0), done: Number(p.progress || 0), of: Number(p.required), solved: !!p.solvedToday, on: !!p.online, underRaid: !!p.underRaid || p.submissionBlocker === "under_raid", ends: Number(w.deadline) * 1000, work: Number(p.job?.work || w.work), day: w.day, attempt: p.attempt };
}
/** Activation and hand-in have different blockers. A visitor only blocks hand-in. */
function dayBlock(kind, view, type, budget, sending = false) {
  const { production: p, window: w } = view;
  if (p.solvedToday) return "Today's step is already done.";
  if (w.chainId !== CONFIG.chainId || w.version !== 1 || !/^\d+$/.test(p.attempt) || !(Number(w.deadline) * 1000 > Date.now())) return "Today's production window is unavailable.";
  const why = p.online ? p.submissionBlocker : p.activationBlocker;
  if (why === "no_ore" || (p.online && p.hasOre === false)) return kind === "mine" ? "Your planet has no ore left to mine." : "You have no stored ore yet.";
  if (!Number.isFinite(budget.margin) || !Number.isFinite(budget.charge)) return "Could not verify power and charge.";
  if (budget.margin < 0) return OFFLINE;
  if (!p.online) {
    if (sending) return CHANGED;
    if (why !== "") return ({ invalid_location: "It is not standing on your home planet.", bound_elsewhere: "Another machine holds this job.", building: "It is not built yet.", destroyed: "It was destroyed." })[why] || "The chain has blocked activation.";
    if (p.hasOre !== true) return CHANGED;
    const draw = Number(type?.passiveDraw), charge = Number(type?.activateCharge);
    if (!Number.isFinite(draw) || !Number.isFinite(charge)) return "Could not verify this machine's costs.";
    if (draw > budget.margin) return `It needs ${watts(draw)} while it works, and you have ${watts(Math.max(0, budget.margin))} free.`;
    if (charge > budget.charge) return `It needs ${charge} charge to switch on. Wait for charge and check again.`;
    return null;
  }
  if (!["", "under_raid", "activation_block"].includes(why)) return `The chain has blocked this proof (${why || "unknown reason"}).`;
  const j = p.job;
  if (p.hasOre !== true || !j?.challenge || hexOf(j.challenge).length !== 64 || j.version !== w.version || j.day !== w.day ||
      j.work !== w.work || !(Number(j.work) > 0) || String(limitFor(j.work)) !== w.limit ||
      j.step !== p.nextStep || Number(p.firstLegalHeight) !== Number(j.startHeight) + 1) return CHANGED;
  const held = heldProofs.get(slot(p))?.key === proofKey(view);
  if (sending || held) {
    if (p.underRaid || why === "under_raid") return RAID_PAUSE;
    if (why === "activation_block" || Number(w.height) < Number(p.firstLegalHeight)) return "Wait for the block after activation.";
  }
  return null;
}
async function readJobs(state) {
  const { structs, fleet, planet, types, effectivePower } = state;
  const mine = structs.filter((s) => types[s.Struct.type] && !s.structAttributes?.isDestroyed);
  const builds = mine.filter((s) => !s.structAttributes?.isBuilt).map(async (s) => {
    const w = await workView("build", s.Struct.id), type = types[s.Struct.type];
    return w.status === "closed" ? null : { v: 2, kind: "build", id: s.Struct.id, type, start: Number(w.startHeight), range: Number(w.workRange), blocked: !["waiting", "eligible"].includes(w.status) ? "The chain has no valid puzzle for this build." : effectivePower.margin < 0 ? OFFLINE : null,
      why: `${type.type} was started at block ${w.startHeight}. It finishes when a proof covers the work the build still needs.` };
  });
  const rigs = mine.filter((s) => s.structAttributes?.isBuilt && ["14", "15"].includes(String(s.Struct.type))).map(async (s) => {
    const d = await productionView(s.Struct.id), type = types[s.Struct.type], kind = String(s.Struct.type) === "14" ? "mine" : "refine", day = dayOf(d);
    if (d.production.playerId !== state.player.Player.id || d.production.structId !== s.Struct.id || d.production.kind !== (kind === "mine" ? 1 : 2)) throw blocked(CHANGED);
    return { v: 2, kind, id: s.Struct.id, type, start: Number(d.production.job?.startHeight || 0), range: 0, day, view: d,
      why: kind === "mine" ? `Every ${day.of} solved days dig up 1 ore.` : `Every ${day.of} solved days turn 1 stored ore into 1 g of Alpha.` };
  });
  const raid = fleet?.Fleet.locationId && fleet.Fleet.locationId !== planet?.Planet?.id ? workView("raid", fleet.Fleet.id).then((w) => ({
    v: 2, kind: "raid", id: fleet.Fleet.id, target: w.planetId || fleet.Fleet.locationId, start: Number(w.startHeight || 0), range: Number(w.workRange || 25),
    blocked: w.status === "queued" ? "Another fleet is ahead of yours at this planet." : ["waiting", "eligible"].includes(w.status) ? null : "This planet is not raidable right now: its owner's Command Ship is home and online, so the raid clock is not running.",
    why: `Your fleet is at planet ${w.planetId}. The planet's shield is ${w.displayedShield}, so the raid's work falls over ${w.workRange} blocks.` })) : null;
  const jobs = (await Promise.all([...builds, ...rigs, raid])).filter(Boolean);
  const budget = { margin: effectivePower.margin, charge: effectivePower.charge };
  // A paid action consumes the whole charge slot. Secure stored ore first.
  for (const job of jobs.filter((j) => j.day).sort((a, b) => Number(b.kind === "refine") - Number(a.kind === "refine"))) {
    job.blocked = job.day.solved ? null : dayBlock(job.kind, job.view, job.type, budget);
    if (!job.blocked && !job.day.on && !job.day.solved) {
      budget.margin -= Number(job.type.passiveDraw);
      budget.charge = 0;
    }
    delete job.view;
  }
  return jobs;
}

/** Live numbers for a job at this height: its age, its difficulty (hex zeros, or bits of work) and the seconds it takes here. */
export function jobNow(job, h) {
  const age = h - job.start;
  if (job.day) return { age, d: Math.log2(job.day.work), expect: dailySeconds(job.day) };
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
  const { id, watch, ...rule } = spec, v = rule.challenge ? 2 : 1;
  const workers = [];
  const per = new Array(THREADS).fill(null).map(() => ({ tried: 0, best: -1 }));
  const t0 = performance.now();
  const recent = [];
  let fail, timer, closed = false, relaxedBits;
  const over = () => {
    closed = true;
    clearTimeout(timer);
    for (const x of workers) x.terminate();
    if (RUN?.workers === workers) RUN = null;
  };
  const promise = new Promise((resolve, reject) => {
    fail = (e) => { over(); reject(e); };
    const stats = () => ({
      tried: per.reduce((s, x) => s + x.tried, 0), ms: performance.now() - t0,
      best: per.reduce((b, x) => (x.best > b.best ? x : b)),
    });
    const finish = (nonce, hex, zeros, { tried, ms }) => {
      if (ms > 2000) learnRate(v, tried / (ms / 1000) / THREADS);
      over();
      resolve({ nonce: String(nonce), hex, zeros, tried, ms });
    };
    // Timed work uses whole bits. The best candidate each worker already reports
    // can qualify as soon as a new block lowers the required bit count.
    const ready = (s) => {
      if (relaxedBits == null || s.best.best < relaxedBits) return false;
      finish(s.best.bestNonce, s.best.bestHex, s.best.best, s);
      return true;
    };
    const poll = async () => {
      try {
        const bits = await watch();
        if (closed) return;
        if (bits == null) { over(); resolve(null); return; } // the opening changed
        relaxedBits = bits;
        if (!ready(stats())) timer = setTimeout(poll, CONFIG.blockSeconds * 1000);
      } catch (e) { if (!closed) fail(e); }
    };
    if (watch) timer = setTimeout(poll, CONFIG.blockSeconds * 1000);
    for (let i = 0; i < THREADS; i++) {
      const w = new Worker("/assets/lab/hash-worker.js", { type: "module" });
      w.onmessage = (e) => {
        if (closed) return;
        const m = e.data;
        per[i].tried = m.tried;
        if (m.best > per[i].best) Object.assign(per[i], { best: m.best, bestNonce: m.bestNonce, bestHex: m.bestHex });
        if (m.sample) { recent.unshift(m.sample); if (recent.length > 8) recent.pop(); }
        const s = stats();
        if (m.type === "found") finish(m.nonce, m.hex, m.zeros, s);
        else if (!ready(s)) onProgress?.({ ...s, rate: s.tried / (s.ms / 1000), recent: [...recent] });
      };
      w.onerror = (e) => fail(new Error("The hashing worker failed: " + (e.message || "unknown error")));
      w.postMessage({ ...rule, start: i, stride: THREADS });
      workers.push(w);
    }
  });
  RUN = { workers, id, fail };
  return promise.finally(() => { if (!closed) over(); });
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
  if (!alone) return run2(job, account, target, report);
  return alone.request(`structs-lab-job:${job.kind}:${job.id}`, { ifAvailable: true }, (lock) => {
    if (!lock) { const e = new Error("Another tab of the Lab is already doing this one."); e.elsewhere = true; throw e; }
    return run2(job, account, target, report);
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
  const res = await broadcast(account, msg, { check: () => halted(job) });
  report({ phase: "sent", res, payload });
  return res;
}
const GONE = "This job is over: something else finished it, or it was cancelled.";

async function verifyRules(job) {
  if (!supportedVersion(await netVersion(true))) {
    throw Object.assign(new Error("Could not verify structsd v0.24.0 on this network. Work is paused."), { moved: true });
  }
  halted(job);
}

/** Search one challenge, and check the result here before anything is sent. */
async function solve(job, challenge, work, report, extra, refresh = null) {
  let avg = Number(work), d = Math.log2(avg);
  const watch = refresh && (async () => {
    const next = await refresh();
    if (!next) return null;
    d = next.bits;
    avg = 2 ** d;
    extra.height = next.height;
    return d;
  });
  if (running() && running().id !== job.id) report({ phase: "queued", d, ...extra });
  else report({ phase: "hashing", d, avg, ...extra });
  const found = await hash({ id: job.id, challenge, limit: limitFor(work), watch }, (p) => report({ phase: "hashing", d, avg, ...extra, ...p }), () => job.aborted);
  if (!found) return null;
  const check = binaryProof(challenge, found.nonce);
  if (check.hex !== found.hex || check.score > limitFor(refresh ? avg : work)) throw new Error("The proof did not check out against the chain's rule.");
  report({ phase: "found", ...found, d, avg });
  return { ...found, score: check.score };
}
async function run2(job, account, target, report) {
  if (job.v !== 2) throw Object.assign(new Error("Unsupported work format."), { moved: true });
  if (job.day) return runDay(job, account, report);
  checkTarget(target);
  await verifyRules(job);
  return runTimed(job, account, target, report);
}
function timedView(job, w) {
  if (!["waiting", "eligible"].includes(w.status)) throw new Error(w.status === "queued" ? "Another fleet is ahead of yours at this planet." : GONE);
  const challenge = hexOf(w.challenge);
  if (w.proofVersion !== 1 || w.category !== job.kind || w.objectId !== job.id || challenge.length !== 64 || (job.target && w.planetId !== job.target)) throw new Error(GONE);
  const start = Number(w.startHeight), range = Number(w.workRange), height = Number(w.height);
  const bits = timedBits(height - start, range);
  if (w.status === "eligible" && (bits > OPENING_BITS || height < Number(w.firstLegalHeight) || bits !== Number(w.requiredBits) ||
      w.work !== String(2n ** BigInt(bits)) || w.limit !== String(limitFor(w.work)))) throw blocked("Could not verify this proof target.");
  return { challenge, start, range, height, bits };
}
/** A build or a raid: its work falls as it ages, and a raid's also moves with the shield. */
async function runTimed(job, account, target, report) {
  let found = null, challenge = "";
  for (;;) {
    const reread = () => workView(job.kind, job.id);
    // A long wait costs only the work query. Recheck the player's power in
    // the same block as the final challenge and target before submitting.
    const power = found && await readPlayerPower(account.playerId, null, reread);
    const w = power ? power.related : await reread();
    if (power && (power.margin < 0 || power.height !== Number(w.height))) throw blocked(power.margin < 0 ? OFFLINE : GONE);
    const { challenge: now, start, range, height: h, bits: d } = timedView(job, w);
    if (now !== challenge) { found = null; challenge = now; }
    Object.assign(job, { start, range });
    if (w.status === "eligible" && found && found.score <= BigInt(w.limit)) {
      await verifyRules(job);
      return submit(job, account, found, report);
    }
    report({ phase: "waiting", ...jobNow(job, h), height: h });
    if (w.status !== "eligible" || d > Math.min(target, OPENING_BITS)) { await doze(job, ageForBits(target, range) - (h - start)); continue; }
    await verifyRules(job);
    const refresh = async () => {
      const next = await reread();
      const live = timedView(job, next);
      if (live.challenge !== now || live.start !== start || next.status !== "eligible" || live.bits > d) return null;
      return live;
    };
    found = await solve(job, challenge, BigInt(w.work), report, { height: h }, d > 4 ? refresh : null);
  }
}
/** Read the rig and the owner's actual headroom together, including after a long search. */
async function productionCheck(job, account, sending = false) {
  const [power] = await Promise.all([
    readPlayerPower(account.playerId, null, () => productionView(job.id)),
    verifyRules(job),
  ]);
  halted(job);
  const view = power.related, { window: w, production: p } = view;
  if (p.playerId !== account.playerId || p.planetId !== power.player.Player.planetId || p.structId !== job.id ||
      p.kind !== (job.kind === "mine" ? 1 : 2) || Number(w.height) !== power.height || (job.day.day && job.day.day !== w.day)) throw blocked(CHANGED);
  const why = dayBlock(job.kind, view, job.type, power, sending);
  if (why) throw blocked(why);
  return view;
}
/** One day's step of mining or refining: switch the machine on if it is off, solve its puzzle, hand it in. */
async function runDay(job, account, report) {
  let d = await productionCheck(job, account);
  if (job.day.attempt != null && job.day.attempt !== d.production.attempt) throw blocked(CHANGED);
  if (!d.production.online) {
    if (job.day.on) throw blocked(CHANGED);
    job.day = dayOf(d);
    report({ phase: "starting" });
    halted(job);
    const res = await broadcast(account, buildMsg("/structs.structs.MsgStructActivate", { structId: job.id }, account), { check: () => halted(job) });
    if (!landed(res)) { report({ phase: "sent", res }); return res; }
    d = await productionCheck(job, account);
    if (!d.production.online || BigInt(d.production.attempt) !== BigInt(job.day.attempt) + 1n) throw blocked(CHANGED);
  }
  const p = d.production, key = proofKey(d), saved = heldProofs.get(slot(p));
  Object.assign(job, { start: Number(p.job.startHeight), day: dayOf(d) });
  let found = saved?.key === key ? saved.found : null;
  if (!found) {
    const ends = job.day.ends;
    const bell = setTimeout(() => stop(job.id, "The production day ended."), Math.max(0, ends - Date.now()));
    try {
      found = await solve(job, hexOf(p.job.challenge), BigInt(p.job.work), report, { ends });
    } finally { clearTimeout(bell); }
    heldProofs.set(slot(p), { key, found });
  }
  // A visitor, missing ore or a transient read failure can postpone hand-in.
  // Keep the checked proof while this exact challenge and attempt are current.
  const latest = await productionCheck(job, account, true);
  if (proofKey(latest) !== key || Date.now() >= job.day.ends) throw blocked(CHANGED);
  const res = await submit(job, account, found, report);
  if (landed(res) && heldProofs.get(slot(p))?.key === key) heldProofs.delete(slot(p));
  return res;
}

/** The structs behind these IDs. A failed read throws: leaving one out would draw it as an empty slot. */
export async function structsOf(ids) {
  return (await Promise.all(ids.filter(Boolean).map((id) => lcdMaybe(`/structs/struct/${id}`)))).filter(Boolean);
}
export { lcd };
