// L7 Agent: the machine door and the Asks queue.
//
// The machine door is #send's Preview: it simulates the message with the chain and never
// signs. It shows the request, a typed response (the simulation's result, the Structs events
// it would emit, and blocked_if when the game can still stop the move after it lands), one
// line of verdict, and the same step as a structsd command and a Desktop MCP call.
//
// The Asks queue holds what the autopilot proposes instead of doing: it finishes builds, mines
// and refines by itself, but never starts a build, so when your planet lacks an Ore Extractor or
// an Ore Refinery and the chain would let you start one, it asks. A previewed move can also be
// sent as an ask from the door. An ask signs nothing: the commander answers it with a decision,
// and only Approve and sign in the signing sheet sends. An ask expires 600 blocks after it was
// made. Every ask that ends keeps a row saying why it existed and how it ended. The queue lives
// in this browser (structs-lab-asks-v1), like the autopilot's log.

import { CONFIG, el, fmt, pretty, watts, lcdOr, loadAccount, buildMsg, forget, simulateFull, errorCode, codespaceOf, eventObjects, explain } from "../core.js";
import { S, refresh, fleetHome, powerNumbers, charge } from "../state.js";
import { idLink, linkify, kv, toast } from "../ui/base.js";
import { decision } from "../ui/decision.js";
import { disclosure } from "../ui/region.js";
import { card, stateBlock, button } from "../ui/sui.js";
import { pageLink, backLink, page } from "../ui/nav.js";
import { paged } from "../ui/board.js";
import { msgWords } from "../ui/rules.js";
import { HOST } from "../host.js";
import { elsewhereBox } from "../send.js";
import { askTtl, askState, settle, placeAsk, endAsk, withdrawMoot, askLine, doorResponse, verdictWords } from "../chain/asks.js";

const sui = paged("agent");
const bare = (...kids) => el("div", { class: "sui-scope agent" }, ...kids);
const STORE = "structs-lab-asks-v1";
const me = () => loadAccount()?.playerId;
const readAll = () => { try { return JSON.parse(localStorage.getItem(STORE) || "{}") || {}; } catch { return {}; } };
/** This player's asks, newest first, settled at the current block. */
export function asks() { const h = S?.height || 0; return settle(readAll()[me()] || [], h); }
function save(list) { const all = readAll(); all[me()] = list; try { localStorage.setItem(STORE, JSON.stringify(all)); } catch { /* storage off: this visit only */ } }
export const openAsks = () => asks().filter((a) => askState(a, S?.height || 0) === "open");

// ---------------------------------------------------------------- what the autopilot asks
/** The builds the autopilot would ask to start now: an Ore Extractor, then an Ore Refinery, when the chain would allow it. */
export function buildProposals() {
  if (!S?.planet || !S.fleet || !fleetHome()) return [];
  if (Number(S.planet.gridAttributes?.ore ?? 1) === 0) return []; // mined out: explore first
  const pid = S.account.playerId;
  const own = (tid) => S.structs.some((x) => x.Struct.type === String(tid) && x.Struct.owner === pid && !x.structAttributes?.isDestroyed);
  const want = !own(14) ? 14 : !own(15) ? 15 : null;
  if (!want) return [];
  const t = S.types[want]; if (!t) return [];
  const land = S.planet.Planet.land || [], slots = Number(S.planet.Planet.landSlots || 4);
  let slot = land.findIndex((x) => !x); if (slot < 0) slot = land.length < slots ? land.length : -1;
  if (slot < 0) return [];
  const pw = powerNumbers();
  if (Number(t.buildDraw) > pw.margin) return [];
  const name = t.type || (want === 14 ? "Ore Extractor" : "Ore Refinery");
  return [{
    key: `build:${want}`, from: "autopilot", q: `Start building an ${name} in land, slot ${slot}?`,
    why: `Your planet has no ${name}${want === 15 ? ", so mined ore waits on your planet where a raid can take it" : ", so nothing mines it"}. Your fleet is home and you have ${watts(pw.margin)} of headroom, so the chain would let you start one. The autopilot finishes builds by itself, but never starts one: it asks.`,
    typeUrl: "/structs.structs.MsgStructBuildInitiate", payload: { playerId: pid, structTypeId: String(want), operatingAmbit: 2, slot: String(slot) },
    summary: `Start building an ${name} in land, slot ${slot}. Costs 1 charge and ${watts(t.buildDraw)} while it builds.`,
    cells: { costs: `1 charge: yours is ${charge() > 1000 ? "full" : fmt(charge())}; starting resets it`, takes: `${watts(t.buildDraw)} of your ${watts(pw.margin)} headroom while it builds, and land slot ${slot}`, others: "Anyone watching your planet sees the build start", undo: "Trash it, which destroys it and costs 1 charge" },
    done: `Started building the ${name}`,
  }];
}
/**
 * Called by the autopilot on each pass: expire what has run out, withdraw its own asks that no
 * longer apply, and place the asks it would make now. Returns the asks it placed.
 */
export function placeAsks() {
  if (!S) return [];
  const h = S.height, props = buildProposals();
  let list = withdrawMoot(asks(), props.map((p) => p.key), h, "what it asked for no longer applies (the build exists, or the fleet or power changed)");
  const placed = [];
  for (const p of props) { const r = placeAsk(list, p, h, askTtl(CONFIG.blockSeconds)); list = r.list; if (r.placed) placed.push(r.placed); }
  save(list);
  // Your planet shows its own questions, so a toast there would only cover them.
  if (!/^#?(planet)?(\/|$)/.test(location.hash)) for (const a of placed) toast(el("span", {}, `Your agent asks: ${a.q} `, el("a", { href: "#planet/asks" }, "Answer it")));
  return placed;
}

// ---------------------------------------------------------------- one ask, as a decision
function askDecision(a, { backTo = null } = {}) {
  const h = S.height;
  const state = askState(a, h);
  const label = `Your agent asks · ${a.from === "machine door" ? "from Messages" : "the autopilot"} · until block ${fmt(a.expires)}`;
  if (state !== "open") {
    const dec = decision({ label, q: a.q, answers: [], backTo });
    dec.quietly((d) => (state === "signed" ? d.landed(`${askLine(a, h)}${a.txhash ? " · transaction " : ""}`, []) : d.notnow(askLine(a, h))));
    if (a.txhash) dec.region.querySelector(".part-status")?.append(idLink(a.txhash));
    dec.meta(`Why it asked: ${a.why}`);
    return dec;
  }
  const end = (status, height, why = "", txhash = "") => save(endAsk(asks(), a.id, status, height, why, txhash));
  const dec = decision({ label, q: a.q, kind: "agent", cells: a.cells, backTo, answers: [
    { label: "Refuse", run: (d) => { end("refused", S.height); d.notnow(`Refused by you at block ${fmt(S.height)} · nothing sent`); d.answers([]); HOST.chrome(); } },
    { label: "Approve", signs: true, summary: () => a.summary || `${msgWords(a.typeUrl)}, as your agent asked`,
      msgs: () => {
        if (askState(asks().find((x) => x.id === a.id) || a, S.height) !== "open") throw new Error(`This ask ${askLine(a, S.height).toLowerCase()}.`);
        return [buildMsg(a.typeUrl, a.payload, loadAccount())];
      },
      onLanded: async (res) => {
        end("signed", Number(res.height), "", res.txhash);
        forget("/player/"); forget("/struct/"); await refresh(); HOST.chrome();
        return { text: `${a.done || "Done"} · signed by you, with your key · read back at block ${fmt(S.height)}`, next: [{ label: "All asks", href: "#planet/asks" }] };
      } }] });
  dec.quietly((d) => d.status("meta", `Why it asks: ${a.why}`));
  return dec;
}

/** The open asks for the top of #planet, with a link to the queue. Null when there is nothing to show. */
/** The asks on Your planet; skip is the key of one the next step above already offers. */
export function asksOnHome(skip = "") {
  const open = openAsks().filter((a) => !skip || a.key !== skip), all = asks();
  if (!open.length && (skip || !all.length)) return null;
  return el("section", { class: "agent-asks", "aria-labelledby": "agent-asks-h" },
    el("h3", { id: "agent-asks-h", class: "part-caption" }, open.length ? `Your agent asks · ${open.length} waiting` : "Your agent's asks · none waiting"),
    open.slice(0, 2).map((a) => askDecision(a).node),
    el("p", {}, pageLink(`All asks (${all.length})`, "#planet/asks")));
}

/** Ended asks since a block, as Overnight rows: { who, what, ago, height, record, why }. */
export function askRows(since, ago) {
  return asks().filter((a) => a.status !== "open" && Number(a.endedAt || 0) >= since).map((a) => ({
    who: "Agent", what: `asked: ${a.q.replace(/\?$/, "")} · ${a.status === "signed" ? "signed by you" : a.status === "refused" ? "refused by you · nothing sent" : a.status === "expired" ? "expired · nothing sent" : "withdrawn · nothing sent"}`,
    ago: ago(a.endedAt), height: Number(a.endedAt), why: a.why,
    record: () => [kv({ "Asked": `block ${fmt(a.made)}`, "Ended": askLine(a, S.height), "Message": msgWords(a.typeUrl), "Transaction": a.txhash ? idLink(a.txhash) : "none: nothing was sent" })],
  }));
}

// ---------------------------------------------------------------- #planet/asks
async function renderAsks(main) {
  if (!S) await refresh();
  HOST.chrome();
  const list = asks(), h = S.height;
  save(list); // keep the expiries it settled
  const open = list.filter((a) => askState(a, h) === "open"), ended = list.filter((a) => askState(a, h) !== "open").sort((x, y) => Number(y.endedAt || 0) - Number(x.endedAt || 0));
  const auto = HOST.autopilotOn?.();
  main.append(sui(
    el("p", { class: "part-headline" }, open.length ? `${open.length} ask${open.length === 1 ? "" : "s"} waiting` : "Nothing is waiting for you"),
    el("p", { class: "hint" }, `Your agent here is the Lab's autopilot. It finishes builds, mines and refines by itself; it never starts a build, so it asks. ${auto === false ? "It is off now, so it places no new asks. " : ""}An ask expires ${fmt(askTtl(CONFIG.blockSeconds))} blocks after it is made. Refusing or letting it expire signs nothing.`),
    open.map((a) => askDecision(a, { backTo: { label: "Back to your planet", href: "#planet" } }).node),
    ended.length ? el("section", { "aria-labelledby": "asks-ended" }, el("h3", { id: "asks-ended", class: "part-caption" }, "Ended · newest first"),
      el("ul", { class: "part-list cmd-rows" }, ended.map((a) => el("li", {},
        el("span", { class: "cmd-row-text" }, `${a.from === "machine door" ? "Messages" : "Autopilot"} asked: ${a.q} · `, el("strong", {}, askLine(a, h))),
        el("span", { class: "cmd-row-verbs" }, disclosure("Why", () => [el("p", {}, ...linkify(a.why))]), disclosure("Record", () => [kv({ "Asked": `block ${fmt(a.made)}`, "Expires": `block ${fmt(a.expires)}`, "Message": msgWords(a.typeUrl), "Transaction": a.txhash ? idLink(a.txhash) : "none: nothing was sent" }), el("details", { class: "raw" }, el("summary", {}, "The message it asked for"), el("pre", {}, pretty({ typeUrl: a.typeUrl, value: a.payload })))]))))))
      : null,
    !list.length ? stateBlock("empty", "No asks yet. The autopilot asks when it would start a build; you can also send a previewed move as an ask from ", el("a", { href: "#send" }, "Send"), ".") : null,
    backLink("Back to your planet", "#planet")));
}

// ---------------------------------------------------------------- the machine door
const DEF_AMBIT = (s) => s?.Struct?.operatingAmbit || "";
/** What can still stop an attack once it lands: a ready defender of the target in its ambit. Read from the chain. */
async function blockedIf(typeUrl, payload) {
  if (typeUrl !== "/structs.structs.MsgStructAttack") return null;
  const targets = [].concat(payload.targetStructId || []).filter(Boolean);
  const out = [];
  for (const t of targets) {
    const rec = await lcdOr(`/structs/struct/${t}`);
    if (!rec?.Struct) continue;
    const ambit = DEF_AMBIT(rec);
    const ids = (rec.structDefenders || []).map((d) => d?.defendingStructId || d?.structId || d).filter((x) => typeof x === "string");
    const defs = await Promise.all(ids.map((d) => lcdOr(`/structs/struct/${d}`)));
    const ready = defs.filter((d) => d?.Struct && DEF_AMBIT(d) === ambit && d.structAttributes?.isOnline && !d.structAttributes?.isDestroyed).map((d) => d.Struct.id);
    out.push(ready.length ? `a ready defender of ${t} in its ambit (${ambit}), in range: ${ready.join(", ")}` : `a defender of ${t} in its ambit (${ambit}) set before it lands; none now`);
  }
  return out.length ? out.join("; ") : null;
}
/** The chain's refusal without the SDK's wrapping: "target struct (5-9) is out_of_range from attacker struct (5-12)". */
const plainChain = (text) => String(text).split("\n")[0].replace(/^failed to execute message; message index: \d+: /, "").replace(/\s*\[[^\]]*\]\s*with gas used:.*$/, "").replace(/\s*with gas used:.*$/, "");
/** Simulate and describe: { response, verdict }. Never signs or sends. */
export async function preview(typeUrl, payload) {
  const account = loadAccount();
  let sim;
  try {
    const msg = buildMsg(typeUrl, payload, account);
    const r = await simulateFull(account, [msg]);
    sim = { ok: true, gas: r.gas, events: r.events, objects: eventObjects({ events: r.events }) };
  } catch (e) {
    const text = e.message || String(e);
    if (e.network) throw e;
    const code = errorCode(e);
    const lesson = explain(text, code, e.codespace);
    sim = { ok: false, code: code || null, codespace: e.codespace || codespaceOf(text, code), reason: (lesson.rows[0]?.meaning || plainChain(text)).replace(/`/g, "").slice(0, 240), log: text.split("\n")[0].slice(0, 400) };
  }
  const response = doorResponse(typeUrl, sim, sim.ok ? await blockedIf(typeUrl, payload).catch(() => null) : null);
  return { response, verdict: verdictWords(response), sim };
}

/**
 * The machine door's panel for #send. read() returns [typeUrl, payload] from the form.
 * Returns { node, run() }: run previews what the form holds.
 */
export function machineDoor(read) {
  const out = el("div", { class: "agent-door-out" });
  async function run() {
    let typeUrl, payload;
    try { [typeUrl, payload] = read(); } catch (e) { out.replaceChildren(stateBlock("error", e.message)); return; }
    out.replaceChildren(el("p", { role: "status" }, "Previewing with the chain: nothing is signed or sent…"));
    let p;
    try { p = await preview(typeUrl, payload); } catch (e) { out.replaceChildren(stateBlock("error", e.message || String(e))); return; }
    const verdict = el("p", { class: `part-status is-result agent-verdict ${p.response.dry_run === "pass" ? "" : "is-fail"}`, tabindex: "-1" }, p.verdict);
    out.replaceChildren(...[
      card("Request", [el("pre", { class: "agent-code" }, pretty({ move: msgWords(typeUrl), message: typeUrl, value: payload }))]),
      card("Response", [el("pre", { class: "agent-code" }, pretty(p.response))]),
      card("Verdict in words", [verdict]),
      p.sim.ok && p.sim.events?.length ? disclosure(`Every event the chain would emit (${p.sim.events.length})`, () => [el("pre", { class: "agent-code" }, pretty(p.sim.events))]) : null,
      elsewhereBox(typeUrl, payload),
      p.response.dry_run === "pass" ? sendAsk(typeUrl, payload, p) : null].filter(Boolean));
    verdict.focus();
  }
  const node = sui(card("What the chain would say", [
    el("p", {}, "What an agent gets: the chain's answer to a move before anyone signs it. Preview only simulates; it never signs. The same move as a structsd command and a Desktop MCP call is under it."),
    button("Preview", { mod: "primary", onClick: run }), out]));
  return { node, run };
}
/** " 5-12 at 5-9": the IDs a payload names, in order, for an ask's question. */
const idsIn = (p) => { const ids = Object.values(p || {}).flat().filter((v) => typeof v === "string" && /^\d{1,2}-\d+$/.test(v)); return ids.length ? ` ${ids.join(", ")}` : ""; };
/** Send a previewed move as a real ask: it leaves the sandbox, so it is its own decision. */
function sendAsk(typeUrl, payload, p) {
  let placed = null;
  const dec = decision({ label: "Send a real ask", q: "Send this as a real ask?", kind: "agent",
    cells: { costs: "Free: the ask signs nothing; you sign the move only if you approve it", takes: `An ask on Your planet: ${msgWords(typeUrl)}, until block ${fmt((S?.height || 0) + askTtl(CONFIG.blockSeconds))}`, others: "Nobody else sees an ask: it lives in this browser", undo: "Withdraw it before you answer it" },
    answers: [{ label: "Not now", notnow: true, rec: true }, { label: "Send to my commander", run: (d) => send(d) }] });
  dec.quietly((d) => d.status("meta", "Leaves the sandbox: once you approve it on Your planet and sign, it is sent."));
  function send(d) {
    const r = placeAsk(asks(), { key: `door:${typeUrl}:${JSON.stringify(payload)}`, from: "machine door", q: `${msgWords(typeUrl)[0].toUpperCase()}${msgWords(typeUrl).slice(1)}${idsIn(payload)}, as previewed?`,
      why: `You sent it from the machine door, where its preview passed: ${p.verdict}`, typeUrl, payload, summary: `${msgWords(typeUrl)}, sent from the machine door`,
      cells: { costs: "Network fee: none; any charge the move needs is checked when you sign", takes: `${msgWords(typeUrl)}: ${JSON.stringify(payload)}`, others: p.verdict, undo: "Depends on the move: the preview names what it changes" }, done: `Sent ${msgWords(typeUrl)}` }, S?.height || 0, askTtl(CONFIG.blockSeconds));
    if (!r.placed) { d.status("result", "An ask for this same move is already waiting on Your planet."); return; }
    placed = r.placed; save(r.list); HOST.chrome();
    d.status("result", `Sent to your commander: it waits on Your planet until block ${fmt(placed.expires)}`);
    d.answers([{ label: "Withdraw the ask", run: (dd) => { save(endAsk(asks(), placed.id, "withdrawn", S?.height || 0, "you withdrew it from the machine door")); dd.status("result", "Ask withdrawn"); dd.answers(dd.opts.answers); } }, { label: "Open the asks", href: "#planet/asks" }]);
  }
  return dec.node;
}

export function registerAgent() {
  page("planet", "asks", "Your agent's asks", renderAsks);
}
