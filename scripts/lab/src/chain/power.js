// Power arithmetic with no dependencies, so it can be tested in Node (facts §5 and §8).
// - The chain counts milliwatts; screens show whole watts, rounded down.
// - 1 ualpha infused is 1 mW of power before commission; the owner's share is
//   power − round(commission × power), the reactor keeps the rest (types/infusion.go).
// - Online means load ≤ capacity; equal still counts as online.
// - Amounts the Lab suggests move in 0.05 Alpha steps; the chain itself takes any amount.

import { sortFixes } from "../ui/rules.js";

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
  return u > 0 ? u : null;
}

/** The owner's share, in mW, of `ualpha` staked in a reactor: power − round(commission × power). */
export function shareOf(ualpha, commission = COMMISSION) {
  const p = Math.floor(Number(ualpha) || 0);
  return p - Math.round(commission * p);
}
/** The reactor's share of the same stake (its fixed commission), in mW. */
export const reactorShareOf = (ualpha, commission = COMMISSION) => Math.floor(Number(ualpha) || 0) - shareOf(ualpha, commission);

/**
 * How much can be defused and stay online. room is capacity − load in mW; staked is the
 * delegation the defuse draws on, in ualpha. Returns:
 *   max      the chain's own limit: the most ualpha whose share fits in room (facts §8)
 *   stepMax  the largest 0.05 Alpha step at or under max (the "up to" a screen says)
 *   safe     one step under stepMax: the shortcut a screen offers ("Defuse 0.7 instead")
 */
export function defuseLimit({ room, staked, commission = COMMISSION, step = STEP_UALPHA }) {
  const top = Math.max(0, Math.floor(Number(staked) || 0));
  let max = 0;
  if (Number(room) >= 0) {
    let lo = 0, hi = top;
    while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (shareOf(mid, commission) <= room) lo = mid; else hi = mid - 1; }
    max = lo;
  }
  const stepMax = Math.floor(max / step) * step;
  return { max, stepMax, safe: Math.max(0, stepMax - step) };
}

/**
 * The smallest 0.05 Alpha step whose share covers a shortfall of shortMw, at most `cap`
 * ualpha (a vault, or a waiting defusion). null when even `cap` falls short.
 */
export function smallestStep(shortMw, cap, { commission = COMMISSION, step = STEP_UALPHA } = {}) {
  if (!(shortMw > 0)) return 0;
  for (let u = step; u <= cap; u += step) if (shareOf(u, commission) >= shortMw) return u;
  return null;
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
export function powerFixes({ shortMw, vault = 0, waiting = [], online = [], commission = COMMISSION, step = STEP_UALPHA, daily = false }) {
  const covers = (g) => (g >= shortMw ? 1 : 0);
  const out = [];
  for (const w of waiting) {
    const u = smallestStep(shortMw, Number(w.balance), { commission, step }) ?? Number(w.balance);
    const g = shareOf(u, commission);
    out.push({ kind: "cancel", ualpha: u, entry: w, gainMw: g, online: covers(g), soonest: 1, lost: 0, self: true,
      label: `Cancel ${alphaText(u)} of your defusion`, says: [`+${wattsDown(g)}`, `${alphaText(u)} less returns when it ends`] });
  }
  for (const s of online) {
    // A generator's own power goes with it: one that makes more than it draws is no way out.
    const gain = s.drawMw - (s.makesMw || 0);
    if (gain <= 0) continue;
    const lost = ["extractor", "refinery", "command", "shield", "guard"].includes(s.kind) ? 1 : 0;
    const rig = (verb) => (daily ? `today's puzzle is cancelled; finished steps stay if you still do today's` : `${verb} stops until you switch it back on, and its progress is lost`);
    const cost = { shield: "your planet's shield is weaker while it is off", guard: "it stops taking hits for your Command Ship", generator: "it makes no power while off; 2 charge to switch it back on", extractor: rig("mining"), refinery: rig("refining"), command: "your shields are down while it is off" }[s.kind] || "2 charge to switch it back on";
    out.push({ kind: "switch", struct: s, gainMw: gain, online: covers(gain), soonest: 1, lost, self: true,
      label: `Switch off the ${s.name}`, says: [`frees ${wattsDown(gain)}`, cost] });
  }
  const inf = smallestStep(shortMw, Number(vault), { commission, step });
  const need = smallestStep(shortMw, Infinity, { commission, step });
  if (inf != null && inf > 0) out.push({ kind: "infuse", ualpha: inf, gainMw: shareOf(inf, commission), online: 1, soonest: 1, lost: 0, self: true,
    label: `Infuse ${alphaText(inf)}`, says: [`+${wattsDown(shareOf(inf, commission))}`, `from your vault, which holds ${alphaText(vault)}`] });
  else out.push({ kind: "infuse", ualpha: need, gainMw: shareOf(need, commission), online: 0, soonest: 1, lost: 0, self: true,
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
  const list = online.map((s) => ({ s, gain: s.drawMw - (s.makesMw || 0), cost: price[s.kind] || 1 })).filter((x) => x.gain > 0).sort((a, b) => a.cost - b.cost || b.gain - a.gain).slice(0, 14);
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
