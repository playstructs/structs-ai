// The game's own arithmetic behind the instruments on the docs pages. No page code here, so the
// tests can hold every number to structsd's pinned source.
//   timed work   x/structs/types/timed_work.go
//   production   x/structs/types/production_rules.go
//   power        knowledge/mechanics/energy.md
//   combat       the struct types the chain serves, and knowledge/mechanics/combat.md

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
  const use = base + out + rows.reduce((t, r) => t + r.draw, 0), have = own + share;
  return { have, use, free: have - use, online: use <= have, rows };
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

/** Guild bank, in whole base units (BigInt), rounded the way the chain rounds: always for the pool. `fee` is a decimal string. */
const feeOn = (amount, fee) => { const [w, f = ""] = String(fee || "0").split("."), rate = BigInt(w + f.padEnd(18, "0").slice(0, 18)); return (amount * rate + 10n ** 18n - 1n) / 10n ** 18n; };
export function convertIn(alpha, { pot, tokens, inFee }) { return pot > 0n && tokens > 0n ? ((alpha - feeOn(alpha, inFee)) * tokens) / pot : 0n; }
export function redeemOut(amount, { pot, tokens, outFee }) { if (pot <= 0n || tokens <= 0n) return 0n; const gross = (amount * pot) / tokens; return gross - feeOn(gross, outFee); }
/** An agreement: whole bundles only, paid in full up front. Power and bundle in mW. */
export function rent({ power, bundle, price, blocks }) {
  const whole = power > 0 && bundle > 0 && power % bundle === 0;
  return { whole, near: whole ? power : Math.max(bundle, Math.ceil(power / bundle) * bundle), cost: whole ? (power / bundle) * blocks * price : null };
}

// ------------------------------------------------------------------ staking
/** kW from staking this much Alpha in equal parts: 96% of it, plus the diversity bonus (none for one reactor, half again for ten or more). */
export const stakePower = (alpha, reactors) => { const own = alpha * 0.96, bonus = own * 0.5 * Math.min(1, (reactors - 1) / 9); return { own, bonus, total: own + bonus }; };
/** Alpha a reactor can still take before it holds more than 30% of all stake, counting the new stake in the total. */
export const stakeRoom = (stake, pool, cap = 0.3) => Math.max(0, (cap * pool - stake) / (1 - cap));
