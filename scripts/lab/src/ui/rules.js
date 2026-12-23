// The wireframes' rules (S/lofi/gen.py and L0 of specs.py), as plain functions with no DOM,
// so they can be tested in Node and every part draws them the same way.

/** Cells read Costs, What changes, Other players, Undo on every board; Other players is left out when nobody else is affected. */
export const CELL_ORDER = ["costs", "takes", "others", "undo"];
export const CELL_NAMES = { costs: "Costs", takes: "What changes", others: "Other players", undo: "Undo" };
/** About 34 characters a line at half width: a cell past two lines takes its row. */
const cellLen = (v) => { const ls = [].concat(v ?? ""); return ls.reduce((n, x) => n + String(x).length, 0) + 30 * (ls.length - 1); };
export const cellWide = (v) => cellLen(v) > 68 || [].concat(v ?? "").length >= 3;

/**
 * How a decision's preview cells are laid out, in CELL_ORDER: a long cell takes its row,
 * two short neighbours share one, and a short cell with no short neighbour spans its row.
 * A quiet act (your own things, free, affecting no one) says so in one first line, "Costs". Returns [{ keys, name, value, span }] in reading order;
 * span is "wide" (a long cell), "row" (a lone short cell) or "half".
 */
export function cellPlan(cells, { quiet = false } = {}) {
  const c = { ...cells };
  if (typeof c.others === "string" && /^(nobody( else)?|nothing new|none|no one)\.?$/i.test(c.others.trim())) delete c.others;
  const items = [];
  if (quiet) {
    const merged = [c.costs, c.others].filter((x) => x != null && x !== "").flat();
    items.push({ keys: ["costs", "others"], name: "Costs", value: merged.join(" · ") || "Free" });
    delete c.costs; delete c.others;
  }
  const ks = CELL_ORDER.filter((k) => k in c && c[k] != null);
  const rest = ks.map((k) => ({ keys: [k], name: CELL_NAMES[k], value: c[k] }));
  // The quiet line always takes the first row.
  const out = items.map((x) => ({ ...x, span: "wide" }));
  for (let i = 0; i < rest.length; i++) {
    const it = rest[i];
    if (cellWide(it.value)) { out.push({ ...it, span: "wide" }); continue; }
    const next = rest[i + 1];
    if (next && !cellWide(next.value)) { out.push({ ...it, span: "half" }, { ...next, span: "half" }); i++; continue; }
    out.push({ ...it, span: "row" });
  }
  return out;
}

// ---- ▲ (DZ_TEST, DZ_SAY, DZ_RULE) ------------------------------------------------
export const DZ = "▲";
/**
 * ▲ is said in words, last in its name: a ▲ answer that signs ends ", cannot be undone"
 * when Undo is none and ", destructive" otherwise; a ▲ control that opens a decision ends
 * ", opens a destructive decision".
 */
export function dzName(label, { danger = false, signs = false, undoNone = false, opens = "" } = {}) {
  if (!danger) return label;
  if (opens === "decision" || opens === "dialog" || (!signs && opens)) return `${label}, opens a destructive decision`;
  return `${label}, ${undoNone ? "cannot be undone" : "destructive"}`;
}

/** Kinds whose recommended answer is the one that signs nothing (L0 6). */
export const CAUTIOUS = new Set(["grant", "destructive", "policy", "undo-none", "agent"]);
export const WALLET = "Review and sign";
/** The signing answer's words: its verb when safe; "Review and sign" for the cautious kinds and for moving someone else's assets. */
export const signWords = (kind, verb) => (CAUTIOUS.has(kind) || kind === "others-assets" ? WALLET : verb);

/**
 * Order a decision's answers: the answer that signs nothing comes first; ▲ sits last in its
 * group, after a divider (DZ_RULE). When a decision offers more than one signed answer,
 * each ▲ answer gets its own group with an H3 and its own preview (ALT_RULE).
 * Returns { main: [answer|"divider"], groups: [{ title, cells, answers }] }.
 */
export function orderAnswers(answers) {
  const nonsign = answers.filter((a) => !a.signs && !a.danger);
  const safeSign = answers.filter((a) => a.signs && !a.danger);
  const dz = answers.filter((a) => a.danger);
  const signedCount = answers.filter((a) => a.signs || (a.danger && a.opens)).length;
  if (signedCount > 1 && dz.length) {
    return { main: [...nonsign, ...safeSign], groups: dz.map((a) => ({ title: a.group || a.label, cells: a.cells || null, answers: [a] })) };
  }
  return { main: [...nonsign, ...safeSign, ...(dz.length ? ["divider", ...dz] : [])], groups: [] };
}

/**
 * Which answer is recommended (filled), by the decision's kind (L0 6). Safe: the signing
 * verb. Grant, destructive, policy, Undo none, an agent's ask: the answer that signs nothing,
 * except a withdrawal into your own guild's vault. A fix that leaves players offline is never
 * recommended while another brings them all online. A safe decision that cannot go ahead yet has
 * no bright answer: "Not now" must not look like the way forward. Returns the answer, or null.
 */
export function recommended(kind, answers) {
  if (kind === "later") return null; // a choice for later: nothing recommended until its own preview
  const ok = (a) => a && !a.unavailable && !(a.leavesOffline && answers.some((b) => b.allOnline && !b.unavailable));
  if (answers.some((a) => a.rec)) return answers.find((a) => a.rec && ok(a)) || null;
  const nonsign = answers.find((a) => !a.signs && !a.danger);
  const sign = answers.find((a) => a.signs && !a.danger && ok(a));
  if (kind === "withdraw-own") return sign || nonsign || null;
  if (CAUTIOUS.has(kind) || kind === "others-assets") return nonsign || null;
  return sign || (answers.some((a) => a.signs && !a.danger) ? null : nonsign) || null;
}

// ---- tracker (TRACK_RULE, TRACK_MARKS) -------------------------------------------
export const TRACK_X = "ended";
export const ONE_TX_STEPS = ["Choose", "Sign", "Lands"];
export const TWO_SIG_STEPS = ["Choose", "Sign 1", "Sign 2", "Lands"];
/** Each step's state: done, now, ended (failed or rejected) or next. */
export function trackState(steps, step, fail = false) {
  return steps.map((s, i) => ({ name: s, state: i + 1 < step ? "done" : i + 1 === step ? (fail ? "ended" : "now") : "next" }));
}
/** A one-transaction preview draws no tracker; the wallet wait and every outcome after it do; two signatures draw it from step 1. */
export const showTracker = (steps, step, fail) => step > 1 || fail || steps.filter((s) => !/^(Choose|Lands)$/.test(s)).length >= 2;

// ---- the wallet's words -----------------------------------------------------------
export const WALLET_FEE = "Network fee: none";
export const SHEET_TITLE = "Lab key · this browser · testnet";
/** "/structs.structs.MsgReactorInfuse" → "reactor infuse". */
export const msgWords = (typeUrl) => String(typeUrl).replace(/^.*\.Msg/, "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
/** One line per message type, with a count: "Message ×24 · address revoke". */
export function messageLines(typeUrls) {
  const counts = new Map();
  for (const t of typeUrls) counts.set(t, (counts.get(t) || 0) + 1);
  return [...counts].map(([t, n]) => `Message${n > 1 ? ` ×${n}` : ""} · ${msgWords(t)}`);
}

// ---- Fixes lists (FIX_RULE) -------------------------------------------------------
/** A Fixes list orders by most players online, then soonest, then least lost, then the one you can start yourself. */
export function sortFixes(fixes) {
  return [...fixes].sort((a, b) => (b.online ?? 0) - (a.online ?? 0) || (a.soonest ?? Infinity) - (b.soonest ?? Infinity) || (a.lost ?? 0) - (b.lost ?? 0) || Number(!!b.self) - Number(!!a.self));
}

// ---- the headline (L1) -------------------------------------------------------------
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/**
 * One sentence that counts what is left, never done early: what happened while you were
 * away, then how many choices wait. seized is ore taken since the last visit (null when
 * unknown), first is a first visit, waiting the choices still open.
 */
export function headline({ first = false, seized = 0, waiting = 0 } = {}) {
  const left = waiting ? `${plural(waiting, "choice")} waiting` : "Nothing is waiting for you";
  if (first) return `Your player is new · ${left}`;
  if (seized == null) return `What happened while you were away is unknown · ${left}`;
  if (seized > 0) return `${plural(seized, "ore", "ore")} taken while you were away · ${left}`;
  return waiting ? `Nothing taken while you were away · ${left}` : left;
}

// ---- routes -----------------------------------------------------------------------
/** "#economy" → { area: "economy", page: "" }; "#system/parts" → { area: "system", page: "parts", rest: [] }. */
export function parseHash(hash) {
  const [area = "", page = "", ...rest] = String(hash || "").replace(/^#/, "").split("/").map((x) => { try { return decodeURIComponent(x); } catch { return x; } });
  return { area, page, rest };
}
export const hashFor = (area, page = "", ...rest) => "#" + [area, page, ...rest].filter((x) => x !== "" && x != null).map(encodeURIComponent).join("/");

/** A refusal for want of charge, with the two numbers it gives, or null. */
export const chargeWait = (text) => { const m = /required charge of (\d+)[^]*?only had (\d+)/.exec(text); return m ? { need: Number(m[1]), have: Number(m[2]) } : null; };
