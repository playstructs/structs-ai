// Power arithmetic with no dependencies, so it can be tested in Node (facts §5 and §8).
// - The chain counts milliwatts; screens show whole watts, rounded down.
// - 1 ualpha infused is 1 mW of power before commission; the owner's share is
//   power − round(commission × power), the reactor keeps the rest (types/infusion.go).
// - Online means load ≤ capacity; equal still counts as online.
// - Amounts the Lab suggests move in 0.05 Alpha steps; the chain itself takes any amount.

import { sortFixes } from "../ui/rules.js";
import { DEC, decAtoms } from "./market.js";

export const UALPHA = 1_000_000;            // 1 Alpha (1 g) = 1,000,000 ualpha
export const COMMISSION = 0.04;             // every reactor's fixed 4%
export const STEP_UALPHA = 50_000;          // 0.05 Alpha, the step the screens suggest in

/** mW → whole watts, rounded down (a negative number rounds down too: a shortfall never looks smaller). */
export const mwToW = (mw) => Math.floor(Number(mw || 0) / 1000);
/** "1,575 W" from mW, rounded down. */
export const wattsDown = (mw) => `${mwToW(mw).toLocaleString("en-US")} W`;
/** Watts still missing, rounded up. */
export const wattsUp = (mw) => `${Math.ceil(Number(mw || 0) / 1000).toLocaleString("en-US")} W`;
/** ualpha → "0.75 Alpha" (at most 6 decimals, no trailing zeros). */
export const alphaText = (ualpha) => `${(Number(ualpha) / UALPHA).toLocaleString("en-US", { maximumFractionDigits: 6 })} Alpha`;
/** "0.75" typed by a person → 750000 ualpha (null when it is not a number above 0). */
export function toUalpha(text) {
  const s = String(text ?? "").trim();
  if (!/^\d*\.?\d+$/.test(s)) return null;
  const [w, f = ""] = s.split(".");
  if (f.length > 6) return null;
  const u = Number(w || 0) * UALPHA + Number(f.padEnd(6, "0"));
  return Number.isSafeInteger(u) && u > 0 ? u : null;
}

/** Match LegacyDec.RoundInt, including ties to even, before splitting power. */
export function shareOf(ualpha, commission = COMMISSION) {
  const power = BigInt(ualpha || 0), atoms = power * decAtoms(commission);
  const fee = atoms / DEC, twice = 2n * (atoms % DEC);
  return Number(power - fee - (twice > DEC || (twice === DEC && fee % 2n) ? 1n : 0n));
}
export const reactorShareOf = (ualpha, commission = COMMISSION) => Number(ualpha || 0) - shareOf(ualpha, commission);

/** Only a generator's infusion owners lose their respective shares when it shuts down. */
export function generatorOutput(page, id, owner) {
  if (!Array.isArray(page?.Infusion) || page.pagination?.next_key || page.pagination?.nextKey) return null;
  let power = 0;
  for (const row of page.Infusion) {
    if (row.destinationId !== id || !(row.ownerId || row.playerId)) return null;
    if ((row.ownerId || row.playerId) !== owner || row.generatorDisabled) continue;
    if (!/^\d+$/.test(row.power) || !/^(0(\.\d+)?|1(\.0+)?)$/.test(row.commission)) return null;
    power += shareOf(row.power, row.commission);
  }
  return Number.isSafeInteger(power) ? power : null;
}

// types/reactor_diversity.go uses post-commission shares, squared per reactor, with one final division.
function diversityBonus(sum, squares, maxBps, extra) {
  if (!sum) return 0n;
  const spread = sum * sum - squares, ceiling = squares * extra;
  return (spread < ceiling ? spread : ceiling) * sum * maxBps / (ceiling * 10000n);
}

/**
 * Return signed capacity changes for one vault delegation. The vault inventory must
 * reproduce both owner totals and the applied live bonus. Another staking address,
 * pending reconciliation or a partial read makes the post-action forecast unknown.
 */
export function stakeProjection(stakes, diversity, commission = COMMISSION) {
  const d = diversity;
  if (!d?.initialized || !d.livePortfolioComplete || !d.infusionInventoryComplete ||
      ![d.stored?.power, d.stored?.squaredPower, d.stored?.appliedBonus, d.usableBonus, d.liveBonus,
        d.targetExtraReactors, d.maxBonusBps].every((x) => /^\d+$/.test(x))) return null;
  const maxBps = BigInt(d.maxBonusBps), extra = BigInt(d.targetExtraReactors);
  if (!extra || maxBps > 10000n) return null;
  const byValidator = new Map();
  let sum = 0n, squares = 0n;
  for (const s of stakes) {
    if (!s.validator || s.dark == null || !Number.isSafeInteger(s.ualpha) || byValidator.has(s.validator)) return null;
    byValidator.set(s.validator, s);
    if (s.dark) continue;
    const share = BigInt(shareOf(s.ualpha, commission));
    sum += share;
    squares += share * share;
  }
  if (sum !== BigInt(d.stored.power) || squares !== BigInt(d.stored.squaredPower)) return null;
  const before = diversityBonus(sum, squares, maxBps, extra);
  if (![d.usableBonus, d.liveBonus, d.stored.appliedBonus].every((x) => BigInt(x) === before)) return null;
  return (validator, delta) => {
    const s = byValidator.get(validator), stake = s?.ualpha || 0;
    if (!validator || !Number.isSafeInteger(stake + delta) || stake + delta < 0) return null;
    if (s?.dark) return 0;
    const old = BigInt(shareOf(stake, commission)), next = BigInt(shareOf(stake + delta, commission));
    const after = diversityBonus(sum - old + next, squares - old * old + next * next, maxBps, extra);
    const change = Number(next - old + after - before);
    return Number.isSafeInteger(change) ? change : null;
  };
}

/** Find a defuse amount within the current headroom, then verify the suggested 0.05 Alpha steps too. */
export function defuseLimit({ room, staked, commission = COMMISSION, step = STEP_UALPHA, change }) {
  const fits = (u) => {
    const diff = change ? change(-u) : shareOf(staked - u, commission) - shareOf(staked, commission);
    return diff != null && room + diff >= 0;
  };
  let max = 0, hi = staked;
  if (!Number.isSafeInteger(hi) || !Number.isSafeInteger(room)) return null;
  while (max < hi) {
    const mid = max + Math.ceil((hi - max) / 2);
    if (fits(mid)) max = mid;
    else hi = mid - 1;
  }
  const rounded = Math.floor(max / step) * step;
  const stepMax = fits(rounded) ? rounded : 0;
  return { max, stepMax, safe: stepMax > step && fits(stepMax - step) ? stepMax - step : 0 };
}

/**
 * The smallest 0.05 Alpha step whose share covers a shortfall of shortMw, at most `cap`
 * ualpha (a vault, or a waiting defusion). null when even `cap` falls short.
 */
export function smallestStep(shortMw, cap, { commission = COMMISSION, step = STEP_UALPHA, gain = (u) => shareOf(u, commission) } = {}) {
  if (!(shortMw > 0)) return 0;
  const limit = Math.floor(Math.min(cap, Number.MAX_SAFE_INTEGER) / step);
  let lo = 1, hi = 1;
  while (hi < limit && gain(hi * step) < shortMw) hi = Math.min(limit, hi * 2);
  if (hi > limit || !(gain(hi * step) >= shortMw)) return null;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (gain(mid * step) >= shortMw) hi = mid;
    else lo = mid + 1;
  }
  return lo * step;
}

/** Power after an act, in one shape each way: "online at 1,575 of 1,588 W" or "offline, with 1,348 W of the 1,575 W you draw". */
export function powerAfter(loadMw, capMw) {
  const d = mwToW(loadMw).toLocaleString("en-US"), c = mwToW(capMw).toLocaleString("en-US");
  return Number(loadMw) <= Number(capMw) ? `online at ${d} of ${c} W` : `offline, with ${c} W of the ${d} W you draw`;
}

// ---- the Fixes list -----------------------------------------------------------------
// FIX_RULE: most players online, then soonest, then least lost, then the one you can start
// yourself. For one player, "online" is whether the fix alone covers the shortfall.
// lost: 0 nothing (the Alpha stays yours, or a struct that makes nothing), 1 lost hours or
// exposure (a mine or refine clock restarts, a Command Ship off), 2 Alpha spent.
export const FIX_ORDER = ["most players online", "online soonest", "least lost", "the one you start yourself"];
const FIX_KEY = { "most players online": "online", "online soonest": "soonest", "least lost": "lost", "the one you start yourself": "self" };

/**
 * The fixes for a player offline by shortMw, in FIX_RULE order. Inputs, all from the chain:
 *   vault      ualpha in the vault
 *   waiting    [{ validator, height, balance }] defusions still waiting (ualpha)
 *   online     [{ id, name, drawMw, kind }] structs drawing power; kind is generator, with makesMw, what it adds,
 *              extractor, refinery, command or other
 *   commission the reactor's fixed share
 * Returns [{ kind, label, gainMw, online, soonest, lost, self, ... }].
 */
export function powerFixes({ shortMw, vault = 0, waiting = [], online = [], commission = COMMISSION, step = STEP_UALPHA, daily = false, gain = (u) => shareOf(u, commission) }) {
  const covers = (g) => (g >= shortMw ? 1 : 0);
  const out = [];
  for (const w of waiting) {
    if (w.gain === null) continue;
    const restore = w.gain || ((u) => shareOf(u, commission));
    const u = smallestStep(shortMw, Number(w.balance), { gain: restore, step }) ?? Number(w.balance);
    const g = restore(u);
    if (g == null || g <= 0) continue;
    out.push({ kind: "cancel", ualpha: u, entry: w, gainMw: g, online: covers(g), soonest: 1, lost: 0, self: true,
      label: `Cancel ${alphaText(u)} of your defusion`, says: [`+${wattsDown(g)}`, `${alphaText(u)} less returns when it ends`] });
  }
  for (const s of online) {
    // A generator's own power goes with it: one that makes more than it draws is no way out.
    if (s.makesMw === null) continue;
    const gain = s.drawMw - (s.makesMw || 0);
    if (gain <= 0) continue;
    const lost = ["extractor", "refinery", "command", "shield", "guard"].includes(s.kind) ? 1 : 0;
    const rig = (verb) => (daily ? `today's puzzle is cancelled; finished steps stay if you still do today's` : `${verb} stops until you switch it back on, and its progress is lost`);
    const cost = { shield: "your planet's shield is weaker while it is off", guard: "it stops taking hits for your Command Ship", generator: "it makes no power while off; 2 charge to switch it back on", extractor: rig("mining"), refinery: rig("refining"), command: "your shields are down while it is off" }[s.kind] || "2 charge to switch it back on";
    out.push({ kind: "switch", struct: s, gainMw: gain, online: covers(gain), soonest: 1, lost, self: true,
      label: `Switch off the ${s.name}`, says: [`frees ${wattsDown(gain)}`, cost] });
  }
  const need = gain && smallestStep(shortMw, Infinity, { gain, step });
  const inf = need && need <= Number(vault) ? need : null;
  if (inf != null && inf > 0) out.push({ kind: "infuse", ualpha: inf, gainMw: gain(inf), online: 1, soonest: 1, lost: 0, self: true,
    label: `Infuse ${alphaText(inf)}`, says: [`+${wattsDown(gain(inf))}`, `from your vault, which holds ${alphaText(vault)}`] });
  else if (need) out.push({ kind: "infuse", ualpha: need, gainMw: gain(need), online: 0, soonest: 1, lost: 0, self: true,
    label: `Infuse ${alphaText(need)}`, unavailable: `your vault holds ${alphaText(vault)}`, says: [] });
  out.push({ kind: "buy", gainMw: 0, online: 0, soonest: 2, lost: 2, self: true, label: "Buy power", says: ["an agreement with a provider, paid from your vault, then connecting it: two signatures"] });
  for (const f of out) f.says = [...f.says, f.online ? "online again" : f.gainMw > 0 && !f.unavailable ? `still ${wattsUp(shortMw - f.gainMw)} short` : null].filter(Boolean);
  return sortFixes(out);
}

/**
 * The fewest, least costly structs to switch off that together cover the shortfall: [] when nothing
 * is short, null when even all of them fall short. Structs that lose nothing come before rigs, rigs
 * before what defends you while you hold ore a raid could take, and the Command Ship is used only when
 * there is no other way.
 */
export function switchOffSet(shortMw, online, { ore = 0 } = {}) {
  if (!(shortMw > 0)) return [];
  const price = { command: 100, extractor: 3, refinery: 3, shield: ore > 0 ? 8 : 2, guard: ore > 0 ? 8 : 2 };
  const list = online.filter((s) => s.makesMw !== null).map((s) => ({ s, gain: s.drawMw - (s.makesMw || 0), cost: price[s.kind] || 1 })).filter((x) => x.gain > 0).sort((a, b) => a.cost - b.cost || b.gain - a.gain).slice(0, 14);
  let best = null;
  for (let mask = 1; mask < 1 << list.length; mask++) {
    let gain = 0, cost = 0; const set = [];
    for (let i = 0; i < list.length; i++) if (mask & (1 << i)) { gain += list[i].gain; cost += list[i].cost; set.push(list[i].s); }
    if (gain >= shortMw && (!best || cost < best.cost || (cost === best.cost && gain < best.gain))) best = { cost, gain, set };
  }
  return best ? best.set : null;
}
/** The caption a Fixes list gets: the criteria that actually order its rows (FIX_CAPTION). */
export function fixCaption(fixes) {
  const used = new Set();
  for (let i = 1; i < fixes.length; i++) {
    const a = fixes[i - 1], b = fixes[i];
    const k = FIX_ORDER.find((c) => { const key = FIX_KEY[c]; return Number(a[key] ?? 0) !== Number(b[key] ?? 0); });
    if (k) used.add(k);
  }
  const crit = FIX_ORDER.filter((c) => used.has(c));
  return crit.length ? `Fixes · ${crit.join(" · ")} first` : "Fixes";
}
