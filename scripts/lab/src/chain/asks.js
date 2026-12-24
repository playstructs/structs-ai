// L7's rules, with no dependencies: the Asks queue (what the autopilot, or you at the machine
// door, asks the commander instead of acting) and the machine door's preview response.
//
// An ask is open until the commander answers it or it expires, N blocks after it was made.
// It never signs by itself; the commander's answer does, in the signing sheet. Every ask that
// ends keeps one row with its result and its reason.

/** An ask waits about an hour, in blocks at the chain's measured pace. */
export const askTtl = (blockSeconds) => Math.max(1, Math.round(3600 / (Number(blockSeconds) || 6)));
export const ASK_TTL_BLOCKS = askTtl(6);
/** The queue keeps the newest 40 asks. */
export const ASK_KEEP = 40;

/** An ask's state at a height: open, expired, refused, signed or withdrawn. */
export function askState(a, height) {
  if (a.status && a.status !== "open") return a.status;
  return Number(height) >= Number(a.expires) ? "expired" : "open";
}
/** The queue with every open ask past its expiry marked expired, at the block it expired. */
export function settle(list, height) {
  return list.map((a) => (a.status === "open" && askState(a, height) === "expired"
    ? { ...a, status: "expired", endedAt: Number(a.expires), endedWhy: `nobody answered within ${fmtN(Number(a.expires) - Number(a.made))} blocks` } : a));
}
/**
 * Place an ask unless one with the same key is open, or, for the autopilot's asks, one ended
 * (refused, expired or withdrawn) less than ttl blocks ago: an unanswered or refused ask is not
 * repeated at once. An ask you send yourself from the machine door can be sent again.
 * proposal: { key, from, q, why, typeUrl, payload, summary }. Returns { list, placed }.
 */
export function placeAsk(list, proposal, height, ttl = ASK_TTL_BLOCKS) {
  const h = Number(height);
  const same = list.filter((a) => a.key === proposal.key);
  if (same.some((a) => askState(a, h) === "open")) return { list, placed: null };
  const last = same.reduce((m, a) => Math.max(m, Number(a.endedAt || 0)), 0);
  if (proposal.from === "autopilot" && same.length && h < last + ttl) return { list, placed: null };
  const ask = { ...proposal, id: `${proposal.key}@${h}`, made: h, expires: h + ttl, status: "open" };
  return { list: [ask, ...list].slice(0, ASK_KEEP), placed: ask };
}
/** End an ask: refused, signed or withdrawn, at a height, with why (and the transaction, when signed). */
export function endAsk(list, id, status, height, endedWhy = "", txhash = "") {
  return list.map((a) => (a.id === id && a.status === "open" ? { ...a, status, endedAt: Number(height), endedWhy, txhash } : a));
}
/** The autopilot withdraws its own open asks it no longer proposes (the build was started another way). */
export function withdrawMoot(list, liveKeys, height, why = "what it asked for no longer applies") {
  const live = new Set(liveKeys);
  return list.map((a) => (a.from === "autopilot" && askState(a, height) === "open" && !live.has(a.key) ? { ...a, status: "withdrawn", endedAt: Number(height), endedWhy: why } : a));
}
const fmtN = (n) => Number(n).toLocaleString("en-US");
/** An ask's status line, in words. */
export function askLine(a, height) {
  const s = askState(a, height);
  if (s === "open") return `Expires at block ${fmtN(a.expires)}, in ${fmtN(Math.max(0, a.expires - height))} blocks`;
  if (s === "expired") return `Expired at block ${fmtN(a.endedAt ?? a.expires)}: ${a.endedWhy || "nobody answered in time"} · nothing sent`;
  if (s === "refused") return `Refused by you at block ${fmtN(a.endedAt)} · nothing sent`;
  if (s === "withdrawn") return `Withdrawn at block ${fmtN(a.endedAt)}: ${a.endedWhy} · nothing sent`;
  if (s === "signed") return `Signed by you · landed in block ${fmtN(a.endedAt)}`;
  return s;
}

// ---- the machine door ---------------------------------------------------------------
/**
 * The preview's response: what the chain's simulation said, typed, the way an agent reads it.
 * sim: { ok, gas, events: [{ type, attributes }], objects, code, codespace, reason }; blockedIf
 * is a sentence when something in the game can stop the move after it lands (a defender's block).
 * Nothing is signed or sent to make it.
 */
export function doorResponse(typeUrl, sim, blockedIf = null) {
  const r = { message: String(typeUrl).replace(/^\/structs\.structs\./, ""), dry_run: sim.ok ? "pass" : "fail", signed: false, sent: false };
  if (sim.ok) {
    r.gas_used = sim.gas;
    if (sim.fee) r.fee = sim.fee;
    r.events = (sim.events || []).filter((e) => /^structs/.test(e.type || "")).map((e) => e.type);
    if (sim.objects?.length) r.objects = sim.objects.map((o) => `${o.kind} ${o.id}`);
  } else {
    if (sim.code != null && sim.code !== "") r.code = Number(sim.code);
    if (sim.codespace) r.codespace = sim.codespace;
    r.reason = sim.reason || "";
    if (sim.log && sim.log !== r.reason) r.chain_says = sim.log;
  }
  if (blockedIf) r.blocked_if = blockedIf;
  return r;
}
/** One line written from the same response. */
export function verdictWords(resp) {
  if (resp.dry_run === "pass") {
    return `Pass: the chain would accept ${resp.message}${resp.events?.length ? `, emitting ${resp.events.length} Structs event${resp.events.length === 1 ? "" : "s"}` : ""}.${resp.blocked_if ? ` It can still do nothing once it lands: ${resp.blocked_if}.` : ""} Nothing was signed or sent.`;
  }
  return `Fail: the chain would refuse ${resp.message}${resp.code ? ` (code ${resp.code}${resp.codespace ? `, codespace ${resp.codespace}` : ""})` : ""}: ${resp.reason || "no reason given"}. Nothing was signed or sent.`;
}
