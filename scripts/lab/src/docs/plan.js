// The game's own arithmetic behind the instruments on the docs pages. No page code here, so the
// tests can hold every number to structsd's source (the pinned release, not the testnet's older one).
//   timed work   x/structs/types/timed_work.go
//   production   x/structs/types/production_rules.go
//   power        knowledge/mechanics/energy.md
//   combat       the struct types the chain serves, and knowledge/mechanics/combat.md

import { difficulty, ageFor } from "../pow.js";

/** Seconds in a block. The pages measure the live network and set it; this is December 2026. */
export let BLOCK = 1.5;
export const setBlock = (s) => { if (s > 0) BLOCK = s; };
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
/** When to expect the proof, hashing at `rate` a second from the block `-D delay` allows. The challenge
 * never changes, so every hash since the start counts, and the worker stops once it holds a proof good
 * enough for the opening (timed_work.go grindTimed). Ages in blocks, `busy` in seconds of hashing. */
export function timedPlan(range, rate, delay = 0) {
  const open = firstLegal(range), from = delay ? firstAt(range, delay * 4) : 0;
  if (rate * (open - from) * BLOCK >= 2 ** OPENING_BITS) return { from, age: open, hashes: 2 ** OPENING_BITS, busy: 2 ** OPENING_BITS / rate };
  let age = Math.max(open, from + 1);
  while (rate * (age - from) * BLOCK < 2 ** timedBits(age, range)) age++;
  const hashes = 2 ** timedBits(age, range);
  return { from, age, hashes, busy: hashes / rate };
}

/** The same for the rule before v0.24.0 (types/work.go there): `difficulty` hex zeros, easier with age,
 * accepted at any age. A hash only counts against the difficulty of the moment it is made, so early
 * ones are mostly lost. The worker there hashes at once, so waiting is up to you. */
export function classicPlan(range, rate, delay = 0) {
  const from = delay ? ageFor(delay, range) : 0;
  let won = 0;
  for (let d = 64; d >= 1; d--) {
    const lo = Math.max(from, ageFor(d, range)), hi = d > 1 ? ageFor(d - 1, range) : Infinity, p = (rate * BLOCK) / 16 ** d;
    if (hi <= lo) continue;
    if (won + p * (hi - lo) >= 1) { const age = Math.max(from + 1, Math.ceil(lo + (1 - won) / p)), busy = Math.min((age - from) * BLOCK, 16 ** d / rate + (lo - from) * BLOCK); return { from, age, busy, hashes: busy * rate }; }
    won += p * (hi - lo);
  }
}
/** Hashes a proof needs on average at this age, under either rule. */
export const asksAt = (classic, age, range) => (classic ? 16 ** difficulty(age, range) : 2 ** timedBits(age, range));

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
