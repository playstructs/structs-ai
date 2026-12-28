// The game's own arithmetic behind the instruments on the docs pages. No page code here, so the
// tests can hold every number to structsd's pinned source.
//   timed work   x/structs/types/timed_work.go
//   production   x/structs/types/production_rules.go
//   power        knowledge/mechanics/energy.md
//   combat       the struct types the chain serves, and knowledge/mechanics/combat.md

import { collateral, usableMw, validAmount } from "../chain/market.js";

/** Seconds per block. The planner uses the Lab's measurement when available. */
export let BLOCK = 1.5;
export const setBlock = (s) => { if (Number.isFinite(s) && s > 0) BLOCK = s; };
export const OPENING_BITS = 31, SHIELD_BASE = 25, JOB_WORK = 600_000_000;

/** Bits a proof needs at this age. 256 means not started; above OPENING_BITS the chain refuses it. */
export function timedBits(age, range) {
  if (age < 2 || range < 2) return 256;
  if (age >= range) return 4;
  const a = BigInt(age) ** 252n, r = BigInt(range);
  let lo = 0, hi = 252;
  while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (r ** BigInt(mid) <= a) lo = mid; else hi = mid; }
  return 256 - lo;
}
const firstAt = (range, bits) => { let lo = 1, hi = range; while (lo + 1 < hi) { const mid = (lo + hi) >> 1; if (timedBits(mid, range) <= bits) hi = mid; else lo = mid; } return hi; };
/** The first age, in blocks, at which the chain accepts a proof. */
export const firstLegal = (range) => firstAt(range, OPENING_BITS);
export const raidRange = (shield) => { const band = Math.min(Math.max(0, shield - SHIELD_BASE), 200); return shield - band + Math.floor((band * 75) / 100); };

export const ageAt = firstAt;
/** The CLI keeps its best candidate as the target falls. At a given target the chance of
 * still hashing after n tries is (1 - 1/work)^n, including tries at all earlier targets.
 * Sum that probability over each constant-target interval to get its mean active work. */
function meanTrials(bits, first, end) {
  const work = 2 ** bits, logMiss = Math.log1p(-1 / work);
  return Math.exp(first * logMiss) * work * -Math.expm1((end - first) * logMiss);
}

/** A fresh CLI job with --gas auto. Age is the mean time in blocks to a usable proof
 * at a committed height. Busy counts only hashing seconds. Network and signing time vary. */
export function timedPlan(range, rate, delay = 0) {
  if (!Number.isSafeInteger(range) || range < 2 || !Number.isFinite(rate) || rate <= 0) throw new RangeError("Invalid work range or hash rate");
  const open = firstLegal(range), from = delay && delay < 64 ? firstAt(range, delay * 4) : 0;
  const start = Math.max(from, open), tries = (at) => Math.floor((at - from) * BLOCK * rate);
  // Before submission opens the CLI can stop hashing with a 31-bit candidate and wait.
  let first = tries(start), after = 0;
  const before = meanTrials(OPENING_BITS, 0, first);
  // At most 28 target levels. The last one holds indefinitely, even on a very slow device.
  for (let bits = OPENING_BITS; bits >= 4; bits--) {
    const end = bits === 4 ? Infinity : tries(firstAt(range, bits - 1));
    if (end <= first) continue;
    after += meanTrials(bits, first, end);
    first = end;
  }
  const hashes = before + after;
  return { from, age: start + after / (rate * BLOCK), hashes, busy: hashes / rate };
}

/** Expected trials at this age once the opening is legal. */
export const asksAt = (age, range) => 2 ** timedBits(age, range);

/** Play `days` UTC windows from nothing. `missed` holds the indices of days with no credit. */
export function production(days, missed = new Set(), buried = 5) {
  let mine = 0, refine = 0, ore = 0, alpha = 0;
  return Array.from({ length: days }, (_, i) => {
    const d = { missed: missed.has(i), mine: 0, refine: 0, mined: false, paid: false };
    if (d.missed) mine = refine = 0;
    else {
      if (buried > 0) { d.mine = ++mine; if (mine === 3) { mine = 0; ore++; buried--; d.mined = true; } }
      if (ore > 0) { d.refine = ++refine; if (refine === 6) { refine = 0; ore--; alpha++; d.paid = true; } }
    }
    return { ...d, ore, alpha };
  });
}

export const PRODUCTION_RESERVE = 600; // seconds per day for activation, signing and inclusion
/** Every player runs the same schedule, sharing one hash rate. If the full day is
 * too short, find the largest player count that fits at the same confidence. */
export function productionTime(day, players, rate) {
  const each = Number(day.mine > 0) + Number(day.refine > 0), jobs = each * players;
  if (!jobs) return { jobs: 0, mean: 0, p95: 0 };
  const step = JOB_WORK / rate, available = 86400 - PRODUCTION_RESERVE;
  const plan = { jobs, mean: jobs * step, p95: searches95(jobs) * step };
  if (plan.p95 > available) {
    let lo = 0, hi = players;
    while (lo + 1 < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (searches95(each * mid) * step <= available) lo = mid;
      else hi = mid;
    }
    plan.capacity = lo;
  }
  return plan;
}

/** Independent fixed-work searches take approximately exponential times. Their sum
 * follows an Erlang distribution. Return its 95th percentile in mean-search units. */
function searches95(jobs) {
  // P(still hashing at t) = exp(-t) * sum(t^k / k!, k = 0 .. jobs-1).
  // Above the mean the last term is largest. Scale by it to avoid overflow at 20,000 jobs.
  let logFactorial = 0;
  for (let i = 2; i < jobs; i++) logFactorial += Math.log(i);
  let lo = jobs, hi = 4 * jobs;
  for (let i = 0; i < 40; i++) {
    const t = (lo + hi) / 2;
    let sum = 1, term = 1;
    for (let k = jobs - 1; k && term > Number.EPSILON * sum; k--) {
      term *= k / t;
      sum += term;
    }
    if (Math.exp((jobs - 1) * Math.log(t) - logFactorial - t) * sum > 0.05) lo = t;
    else hi = t;
  }
  return hi;
}

/** Power in watts. `counts` maps a struct type to how many are online. */
export function power({ own = 0, share = 0, out = 0, base = 25, counts = {} }, types) {
  const rows = Object.entries(counts).filter(([, n]) => n > 0).map(([id, n]) => ({ id, n, draw: n * Number(types[id].passiveDraw) / 1000 }));
  const mw = (w) => Math.round(w * 1000);
  const use = mw(base) + mw(out) + rows.reduce((t, r) => t + mw(r.draw), 0), have = mw(own) + mw(share);
  return { have: have / 1000, use: use / 1000, free: (have - use) / 1000, online: use <= have, rows };
}

const BIT = { water: 2, land: 4, air: 8, space: 16 }, LOCAL = 32, n = Number;
export const LANES = ["space", "air", "land", "water"];
/** Do these structs fit? A fleet and a planet each have four slots in each ambit, and a type can only
 *  stand where its possibleAmbit says. They fit when no set of ambits is asked to hold too many. */
export function slotsFit(counts, types) {
  for (const place of ["fleet", "planet"]) {
    const here = Object.entries(counts).filter(([id, c]) => c > 0 && types[id].category === place);
    for (let set = 2; set <= 30; set += 2) {
      const room = 4 * [2, 4, 8, 16].filter((b) => set & b).length;
      if (here.reduce((t, [id, c]) => t + ((n(types[id].possibleAmbit) & 30 & ~set) === 0 ? c : 0), 0) > room) return false;
    }
  }
  return true;
}
/** Where a struct type can be. The Command Ship can be anywhere. */
export const homes = (t) => LANES.filter((a) => n(t.possibleAmbit) & BIT[a]);
const reaches = (mask, lane, from) => !!(n(mask) & BIT[lane]) || (!!(n(mask) & LOCAL) && lane === from);

/** Every weapon of `a` (in lane `from`) that can hit `b` in lane `to`, with what it does and whether b can answer. */
export function shots(a, from, b, to) {
  const out = [];
  for (const k of ["primary", "secondary"]) {
    if (!n(a[`${k}WeaponDamage`]) || !reaches(a[`${k}WeaponAmbits`], to, from)) continue;
    const per = n(a[`${k}WeaponDamage`]), all = n(a[`${k}WeaponShots`]), sure = n(a[`${k}WeaponShotSuccessRateNumerator`]) >= n(a[`${k}WeaponShotSuccessRateDenominator`]) ? all : n(a[`${k}WeaponGuaranteedShots`]);
    const armour = a[`${k}WeaponArmourPiercing`] === true ? 0 : n(b.attackReduction);
    const hurt = (h) => (h ? Math.max(1, h * per - armour) : 0), control = a[`${k}WeaponControl`];
    const evade = control === "guided" || control === "unguided" ? [n(b[`${control}DefensiveSuccessRateNumerator`]), n(b[`${control}DefensiveSuccessRateDenominator`])] : [0, 0];
    out.push({ weapon: `${k}Weapon`, control, min: hurt(sure), max: hurt(all), charge: n(a[`${k}WeaponCharge`]), evade: evade[1] ? evade : null, pierces: armour === 0 && n(b.attackReduction) > 0 });
  }
  return out;
}
/** Damage `b` deals back when `a` fires at it, or 0. The gun must reach the attacker, and Mobile Artillery takes none. */
export function answer(a, from, b, to) {
  if (a.attackCounterable === false || !(reaches(b.primaryWeaponAmbits, from, to) || reaches(b.secondaryWeaponAmbits, from, to))) return 0;
  return n(from === to ? b.counterAttackSameAmbit : b.counterAttack);
}

/** Bought power and bundle in mW. Price and up-front cost in base units. */
export function rent({ power, bundle, price, blocks }) {
  if (![power, bundle, blocks].every((n) => Number.isSafeInteger(n) && n > 0) || !validAmount(price)) return null;
  if (power % bundle) return { whole: false, near: Math.ceil(power / bundle) * bundle, cost: null };
  const usable = usableMw(power);
  // At 4% commission the reactor gets round(stake / 25). Invert that split for the smallest stake.
  const stake = usable + (usable + 11n) / 24n;
  const cost = collateral({ capacityMw: power, per: bundle, durationBlocks: blocks, rate: price });
  return validAmount(cost) ? { whole: true, usable, stake, cost } : null;
}

/** Entry station, in mW. Current connections already get the net share. A new connection
 *  divides the uncapped remainder before the maximum is applied. */
export function stationPower({ capacity, load, connectionCapacity, connectionCount, connectionCapacityMaximum }, closing) {
  const fields = [capacity, load, connectionCapacity, connectionCount, connectionCapacityMaximum];
  if (!fields.every((x) => /^\d+$/.test(x))) throw new Error("Incomplete substation");
  const [incoming, sent, each, count, cap] = fields.map(BigInt);
  const remainder = usableMw(incoming) - sent;
  const next = closing || remainder <= 0n ? 0n : remainder / (count + 1n);
  return { each, count, distributed: each * count, joining: cap && cap < next ? cap : next, closing };
}

// ------------------------------------------------------------------ staking
/** New ualpha split as evenly as possible across active reactors. Each portion must fit its
 *  own deposit headroom now. An unbounded reactor has null room. All power is in mW. */
export function stakePower(amount, reactors, rooms) {
  if (!Number.isInteger(reactors) || reactors < 1 || reactors > rooms.length || amount < BigInt(reactors)) return null;
  const n = BigInt(reactors), each = amount / n, extra = amount % n;
  let fits = 0, larger = 0;
  for (const room of rooms) {
    if (room === null || room >= each) fits++;
    if (room === null || room > each) larger++;
  }
  if (fits < reactors || larger < extra) return null;
  // The 4% commission rounds per infusion. A divisor of 25 cannot produce a half tie.
  const share = (v) => v - (v + 12n) / 25n;
  const a = share(each), b = share(each + 1n);
  const own = a * (n - extra) + b * extra, squares = a * a * (n - extra) + b * b * extra;
  const spread = own * own - squares, ceiling = squares * 9n;
  const bonus = own * (spread < ceiling ? spread : ceiling) / (2n * ceiling);
  return { each, extra, own, bonus, total: own + bonus };
}
