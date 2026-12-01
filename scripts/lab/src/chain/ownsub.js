// A substation of your own, from your own power (L12 "Owned by you"), with no dependencies so
// it can be tested in Node. Two signatures, a third optional:
//   1. AllocationCreate: set aside X mW of your own power (source: you, dynamic, not connected).
//   2. SubstationCreate: make a substation, owned by you, from the allocation signature 1 made
//      (its ID is read from signature 1's events).
//   3. SubstationPlayerConnect (optional): move yourself onto it.
// Signature 1 raises your load by X at once, so it can take you offline (facts §7, §8):
// online means load + structsLoad ≤ capacity + share. A substation shares floor(90%) of
// what comes in (facts §6), so you get back at most 90% of what you set aside.

import { usableMw } from "./market.js";

export const PARTIAL_LINE = "Transaction 1 of 2 landed";
export const OWN_STEPS = ["Choose", "Set aside", "Create substation", "Lands"];
/** The market's connect into a new substation of your own: create, then connect (STEPS4). */
export const BUY_STEPS = ["Choose", "Create substation", "Connect", "Lands"];

const n = (x) => Number(x || 0);
const W = (mw) => `${Math.floor(n(mw) / 1000).toLocaleString("en-US")} W`;
/** One shape each way, as POWER_AFTER: "online at 1,575 of 1,588 W" or "offline, with 1,348 W of the 1,575 W you draw". */
export const powerAfterText = (draw, cap) => (n(draw) <= n(cap) ? `online at ${W(draw).replace(" W", "")} of ${W(cap)}` : `offline, with ${W(cap)} of the ${W(draw)} you draw`);

/**
 * The power arithmetic, before signing. Inputs in mW, from the chain: your own capacity, your
 * current substation share, your outgoing load, your structs' draw, and X to set aside.
 * Returns the chain's limit, what each step leaves you with, and whether it takes you offline.
 */
export function ownSubPlan({ capMw, shareMw, loadMw, structsLoadMw, xMw }) {
  const cap = n(capMw), share = n(shareMw), load = n(loadMw), sl = n(structsLoadMw), x = n(xMw);
  const chainMax = Math.max(0, cap - load);                 // AllocationCreate: X ≤ usable own capacity − load
  const onlineMax = Math.max(0, cap + share - load - sl);    // the most you can set aside and stay online
  const now = { draw: load + sl, cap: cap + share };
  const afterSet = { draw: load + x + sl, cap: cap + share };
  const subShare = Number(usableMw(x));                      // you alone on it, nothing sent on
  const afterMove = { draw: load + x + sl, cap: cap + subShare };
  const online = (s) => s.draw <= s.cap;
  return {
    chainMax, onlineMax, subShare, now, afterSet, afterMove,
    fits: x > 0 && x <= chainMax,
    offlineAfterSet: !online(afterSet), offlineAfterMove: !online(afterMove),
    lostOnMove: x - subShare,                                // the 10% a substation keeps
  };
}

/**
 * The state machine of the two signatures (and the optional third). A state is
 * { at, allocationId, substationId, failed }:
 *   choose → wallet1 → partial (allocation exists) → wallet2 → made (substation exists)
 *   → wallet3 → done; rejected or refused goes back to where it was signed from, with failed set.
 * step() returns the tracker step for a state (OWN_STEPS: 1 Choose, 2 Set aside, 3 Create, 4 Lands).
 */
export function ownSubNext(state, ev) {
  const s = { at: "choose", allocationId: "", substationId: "", failed: "", ...state };
  switch (ev.type) {
    case "sign1": return s.at === "choose" ? { ...s, at: "wallet1", failed: "" } : s;
    case "landed1": return s.at === "wallet1" ? { ...s, at: "partial", allocationId: ev.allocationId, failed: "" } : s;
    case "sign2": return s.at === "partial" ? { ...s, at: "wallet2", failed: "" } : s;
    case "landed2": return s.at === "wallet2" ? { ...s, at: "made", substationId: ev.substationId, failed: "" } : s;
    case "sign3": return s.at === "made" ? { ...s, at: "wallet3", failed: "" } : s;
    case "landed3": return s.at === "wallet3" ? { ...s, at: "done", failed: "" } : s;
    case "rejected": case "refused": {
      const back = { wallet1: "choose", wallet2: "partial", wallet3: "made" }[s.at];
      return back ? { ...s, at: back, failed: ev.type } : s;
    }
    case "undone": return s.at === "partial" ? { at: "choose", allocationId: "", substationId: "", failed: "" } : s;
    default: return s;
  }
}
export const ownSubStep = (s) => ({ choose: 1, wallet1: 2, partial: 3, wallet2: 3, made: 4, wallet3: 4, done: 4 }[s.at] || 1);

/**
 * Where a page opened later picks up, from the chain alone: an allocation of yours, sourced
 * from you, dynamic and not connected, is a partial landing; a substation you own that you
 * are not on is "made". Returns a state for ownSubNext.
 */
export function resumeFrom({ playerId, allocations = [], ownedSubstations = [], mySubstationId = "" }) {
  const open = allocations.filter((a) => a.sourceObjectId === playerId && !a.destinationId && a.type === "dynamic");
  if (open.length) return { at: "partial", allocationId: open[open.length - 1].id, substationId: "", failed: "" };
  const sub = ownedSubstations.find((s) => s.id !== mySubstationId);
  if (sub) return { at: "made", allocationId: "", substationId: sub.id, failed: "" };
  return { at: "choose", allocationId: "", substationId: "", failed: "" };
}

/**
 * The partial landing's line and what follows it: what exists now, how to finish, how to undo.
 * PARTIAL_LINE first, so focus lands on it (rule_long("partial")).
 */
export function partialText({ allocationId, xMw, block = "", rejected = false, refused = "", what = "transaction 2 of 2" }) {
  const head = `${PARTIAL_LINE} · allocation ${allocationId} sets aside ${W(xMw)} of your power, not connected yet${block ? ` · read back at block ${block}` : ""}`;
  const reason = String(refused).replace(/^The chain would refuse this, so nothing was sent\.\s*/, "").trim().replace(/([^.])$/, "$1.");
  const What = what[0].toUpperCase() + what.slice(1);
  const why = rejected ? ` You rejected ${what} in your wallet; it was not sent.` : refused ? ` ${What} was refused before it was sent: ${reason}` : "";
  return `${head}.${why} No substation exists yet, and the ${W(xMw)} still counts as your load. Finish: create the substation from ${allocationId}. Or undo: delete ${allocationId}, and the ${W(xMw)} is yours again.`;
}
