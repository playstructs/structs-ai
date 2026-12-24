// L1 Commander: what sits under the situation board on #planet, and the pages behind it. What
// happened since the last visit (rows open their Record and, for the autopilot's acts, its Why,
// in place) and the two standing orders: who guards the Command Ship, and whether an agent key
// may build without asking. Everything is read from the chain, the Guild API or this browser's
// autopilot log.

import { el, fmt, lcdOr, lcdMaybe, loadAccount, buildMsg, forget, flags, setFlag, pretty } from "../core.js";
import { S, fresh, refresh, commandShip, structById, typeName, charge, fleetHome } from "../state.js";
import { idLink, linkify, kv } from "../ui/base.js";
import { decision } from "../ui/decision.js";
import { field, radios } from "../ui/form.js";
import { disclosure } from "../ui/region.js";
import { button, stateBlock } from "../ui/sui.js";
import { paged, board, part } from "../ui/board.js";
import { pageLink, backLink, page } from "../ui/nav.js";
import { guardReady } from "../chain/readiness.js";
import { HOST } from "../host.js";
import { PERM, permNames, hasBit } from "../chain/perms.js";
import { asksOnHome } from "./agent.js";

const sui = paged("commander");
const bare = (...kids) => el("div", { class: "sui-scope commander" }, ...kids);
const short = (a) => (a && a.length > 22 ? `${a.slice(0, 14)}…${a.slice(-6)}` : a || "");
const BUILD = PERM.HashBuild;
const shipName = (s) => `${typeName(s)} ${s.Struct.id}`;
const hpWords = (s) => { const h = Number(s.structAttributes?.health ?? 0), m = Number(S.types[s.Struct.type]?.maxHealth ?? h); return h >= m ? "undamaged" : `${h} of ${m} HP`; };
const chargeWords = () => (charge() > 1000 ? "full" : `${fmt(charge())}`);
const HOME = { label: "Back to your planet", href: "#planet", back: true };

// ---------------------------------------------------------------- state
/** Who guards the Command Ship now, and which fleet ships could. Read from the chain. */
export async function guardState() {
  await fresh();
  const cs = commandShip();
  if (!cs || cs.structAttributes?.isDestroyed) return { cs: null, guards: [], candidates: [], ready: [], pending: !!S.fleet?.Fleet.commandStruct };
  const rec = await lcdMaybe(`/structs/struct/${cs.Struct.id}`);
  const guards = (rec?.structDefenders || []).map((d) => d?.defendingStructId || d?.structId || d).filter((x) => typeof x === "string");
  const candidates = S.structs.filter((s) => s.Struct.locationType === "fleet" && guardReady(s, cs, S));
  const ready = guards.filter((id) => candidates.some((s) => s.Struct.id === id));
  return { cs, guards, candidates, ready };
}
/** Agent keys this browser has granted, read back from the chain: [{ address, playerId, permissions }]. */
async function agentKeys() {
  const list = [].concat(flags().agentKeys || []).filter((a) => typeof a === "string");
  const recs = await Promise.all(list.map((a) => lcdMaybe(`/structs/address/${a}`)));
  return recs.map((r, i) => ({ address: list[i], ...(r?.address ? r : {}) })).filter((r) => r.playerId === S.account.playerId);
}

// ---------------------------------------------------------------- the top of #planet
/**
 * The commander's view. ov: { first, seized (null when unknown), rows: [{ who, what, ago, record, why }], note }.
 * Returns a node that fills itself in.
 */
export async function commanderTop(ov, skip = "") {
  const [gs, keys] = await Promise.all([guardState(), agentKeys()]);
  const asked = !!flags().agentAsks;
  const builder = keys.find((k) => hasBit(k.permissions, BUILD));
  const cs = gs.cs, P = S.planet?.Planet;
  if (!P) return "";
  const nm = (id) => (structById(id) ? shipName(structById(id)) : id);
  const line = (title, says, ...acts) => el("li", {}, el("span", {}, el("strong", {}, title), el("small", {}, ...linkify(says))), el("span", { class: "row" }, ...acts));

  const near = gs.ready.filter((id) => structById(id).Struct.operatingAmbit === cs.Struct.operatingAmbit);
  const guard = gs.pending ? line("Command Ship unavailable", "Wait for the chain to clear the Command Ship slot.")
    : near.length ? line("Your Command Ship is guarded", `${near.map(nm).join(", ")} can intercept blockable shots.`, pageLink("Change", "#planet/clear-guard"))
    : gs.guards.length ? line("No guard can take hits", gs.ready.length ? "Guards in other ambits can counter in range." : "The assigned guards are offline, out of range or unavailable.", pageLink("Check in War", "#war"))
    : line("Nothing guards your Command Ship", !cs ? "Build a Command Ship first." : !gs.candidates.length ? "You need a powered fleet ship that can guard." : ov.raided ? "A raider touched your planet while you were away." : "A ready guard can block or counter in range.",
      cs ? gs.candidates.length ? pageLink("Set a guard", "#planet/guard") : pageLink("Check in War", "#war") : button("Build one", { onClick: () => HOST.buildOne("1") }));

  // Whether an agent key may build without asking first.
  const rebuild = el("ul", { class: "guards orders" });
  const paint = (asks) => rebuild.replaceChildren(guard, builder
    ? line("Your agent can build at any hour", `Its key ${short(builder.address)} holds ${permNames(builder.permissions)}.`, pageLink("Keys", "#keys"))
    : line("Your agent asks before it rebuilds", asks ? "You chose this. Nothing was signed." : "If a struct is destroyed, it waits for your answer.",
      asks ? null : button("Keep it that way", { onClick: () => { setFlag("agentAsks", true); paint(true); } }), pageLink("Let it build", "#planet/grant")));
  paint(asked);

  // What happened, newest first. Record and Why open in place, under their row.
  const rows = ov.rows || [];
  const quiet = ov.seized == null ? "The guild's API did not answer, so this list is unknown. The board above comes straight from the chain."
    : ov.first ? "Nothing yet. Next time you open the Lab, this says what happened in between." : "No additional activity in the indexed blocks.";
  const log = rows.length ? el("ul", { class: "part-list cmd-rows" }, rows.map((r) => el("li", {},
    el("span", { class: "cmd-row-text" }, `${r.who}: `, ...linkify(r.what), el("span", { class: "hint" }, `, ${r.ago}`)),
    el("span", { class: "cmd-row-verbs" }, r.record ? disclosure("Record", () => r.record()) : null, r.why ? disclosure("Why", () => [el("p", {}, ...linkify(r.why))]) : null)))) : el("p", { class: "hint" }, quiet);

  return el("div", {}, bare(asksOnHome(skip)), board("Orders and events",
    part(ov.first ? "So far" : "While you were away", rows.length ? "newest first" : "", el("div", { class: "sui-scope" }, log, ov.note ? el("p", { class: "hint" }, ov.note) : null)),
    part("Standing orders", "", el("div", { class: "sui-scope" }, rebuild))));
}

/** One autopilot log entry as an Overnight row's Record. */
export const autoRecord = (e) => () => [kv({ "When": `block ${fmt(e.height || 0)} · ${new Date(e.at).toLocaleString()}`, "What": `${e.kind} ${e.id}`, "Result": e.ok ? "accepted" : "refused", "Transaction": e.txhash ? idLink(e.txhash) : "—" })];
/** The Record of something you signed here. */
export const orderRecord = (o) => () => [kv({ "When": `block ${fmt(o.height)}`, "Result": "accepted", "Transaction": idLink(o.txhash) })];
/** A planet-activity row's Record: what the Guild API holds for it. */
export const activityRecord = (r) => () => [kv({ "Block": fmt(r.block_height), "Category": String(r.category || ""), "Planet": r.planet_id ? idLink(r.planet_id) : "—" }),
  el("details", { class: "raw" }, el("summary", {}, "The row, as the Guild API has it"), el("pre", {}, ...linkify(pretty(r))))];

// ---------------------------------------------------------------- #planet/guard
async function renderGuard(main) {
  const gs = await guardState(); HOST.chrome();
  if (gs.pending) { main.append(sui(stateBlock("info", "Wait for the chain to clear the Command Ship slot."), backLink("Back to your planet", "#planet"))); return; }
  if (gs.guards.length) {
    main.append(sui(stateBlock("info", "Assigned to your Command Ship: ", ...gs.guards.map((g, i) => [i ? ", " : "", idLink(g)]), "."), el("p", {}, pageLink("Clear the guard", "#planet/clear-guard")), backLink("Back to your planet", "#planet")));
    return;
  }
  const cs = gs.cs;
  const need = Number(S.types[cs?.Struct.type]?.defendChangeCharge ?? 1) || 1;
  if (!cs || !gs.candidates.length) {
    const dec = decision({ label: "Your order", q: "Guard your Command Ship?", first: { text: cs ? "Check your ships and power in War" : "Build a Command Ship first", href: () => cs ? HOST.go("war") : HOST.buildOne("1") },
      answers: [{ label: "Not now", notnow: true }, { label: "Guard it now", signs: true, unavailable: cs ? "No ship in your fleet can guard it yet" : "You have no Command Ship" }], backTo: HOME });
    main.append(sui(dec.node)); return;
  }
  let pick = gs.candidates.find((x) => x.Struct.operatingAmbit === cs.Struct.operatingAmbit) || gs.candidates[0];
  const pickR = radios({ legend: "Guard with", value: pick.Struct.id, items: gs.candidates.map((x) => ({ label: `${shipName(x)} · ${hpWords(x)} · in ${x.Struct.operatingAmbit}`, value: x.Struct.id })),
    onChange: (v) => { pick = gs.candidates.find((x) => x.Struct.id === v) || pick; dec.update(view()); } });
  const view = () => {
    const same = pick.Struct.operatingAmbit === cs.Struct.operatingAmbit;
    return { q: `Guard your Command Ship with ${shipName(pick)}?`, cells: {
      costs: `Needs ${need} charge: yours is ${chargeWords()}; guarding resets it`,
      takes: [`${shipName(pick)} (${hpWords(pick)}), which stays on guard`, same ? `Same ambit (${cs.Struct.operatingAmbit}): it can block hits and counter` : `It stands in ${pick.Struct.operatingAmbit}, your Command Ship in ${cs.Struct.operatingAmbit}: it can counter in range but cannot block`],
      others: "Anyone watching sees which ship guards your Command Ship",
      undo: `Clear the guard: needs ${need} charge again` } };
  };
  const answers = [{ label: "Not now", notnow: true }, { label: "Guard it now", signs: true, unavailable: charge() < need ? `Needs ${need} charge; you have ${charge()}` : "",
    summary: () => `Guard the Command Ship ${cs.Struct.id} with ${shipName(pick)}`,
    msgs: () => [buildMsg("/structs.structs.MsgStructDefenseSet", { defenderStructId: pick.Struct.id, protectedStructId: cs.Struct.id }, loadAccount())],
    onLanded: async () => { forget("/struct/"); await refresh(); HOST.chrome(); const now = await guardState();
      const ok = now.guards.includes(pick.Struct.id);
      return { text: ok ? `Guard set just now with ${shipName(pick)} · read back at block ${fmt(S.height)}` : `The transaction landed, but at block ${fmt(S.height)} the chain does not list ${pick.Struct.id} as a guard yet. Look again in a moment.`,
        next: [{ label: "Clear the guard", href: "#planet/clear-guard" }, HOME] }; } }];
  const dec = decision({ label: "Your order", ...view(), why: "Why it asks: nothing guards your Command Ship now. A ready guard in its ambit can block. Guards can counter in range.", kids: [pickR.node], answers, backTo: HOME });
  main.append(sui(dec.node, el("p", { class: "hint" }, "Only fleet ships can guard. ", el("a", { href: "/knowledge/mechanics/combat" }, "Combat explained"))));
}

// ---------------------------------------------------------------- #planet/clear-guard
async function renderClearGuard(main) {
  const gs = await guardState(); HOST.chrome();
  if (!gs.guards.length) { main.append(sui(stateBlock("empty", "Nothing guards your Command Ship, so there is no guard to clear."), el("p", {}, pageLink("Guard your Command Ship", "#planet/guard")), backLink("Back to your planet", "#planet"))); return; }
  const need = Number(S.types[gs.cs?.Struct.type]?.defendChangeCharge ?? 1) || 1;
  let pick = gs.guards[0];
  const nm = (id) => (structById(id) ? shipName(structById(id)) : id);
  const pickR = gs.guards.length > 1 ? radios({ legend: "Which guard", value: pick, items: gs.guards.map((g) => ({ label: nm(g), value: g })), onChange: (v) => { pick = v; dec.update(view()); } }) : null;
  const view = () => ({ q: "Clear the guard on your Command Ship?", cells: { costs: `Needs ${need} charge: yours is ${chargeWords()}; clearing resets it`, takes: `${nm(pick)} stops guarding`, others: "Watchers see the Command Ship unguarded", undo: `Guard it again: needs ${need} charge` } });
  const dec = decision({ label: "Clear the guard", ...view(), kids: pickR ? [pickR.node] : [], backTo: HOME, answers: [
    { label: "Keep the guard", notnow: true, notnowText: "Nothing to sign. The guard stays.", rec: true },
    { label: "Clear the guard", signs: true, unavailable: charge() < need ? "ready a block after the guard landed" : "", summary: () => `Clear ${nm(pick)}'s guard on your Command Ship`,
      msgs: () => [buildMsg("/structs.structs.MsgStructDefenseClear", { defenderStructId: pick }, loadAccount())],
      onLanded: async () => { forget("/struct/"); await refresh(); HOST.chrome(); return { text: `Guard cleared · ${nm(pick)} stops guarding · read back at block ${fmt(S.height)}`, next: [HOME] }; } }] });
  main.append(sui(dec.node));
}

// ---------------------------------------------------------------- #planet/grant
const ADDR_RE = /^structs1[0-9a-z]{38,58}$/;
async function renderGrant(main) {
  await fresh(); HOST.chrome();
  const known = [].concat(flags().agentKeys || []);
  const me = S.account.playerId, primary = S.player.Player.primaryAddress;
  let rec = null, seq = 0;
  const keyField = field({ label: "Your agent's key", value: known[0] || "", required: true, emptyError: "Enter the agent key's address (structs1…).",
    hint: "a key already registered on your player; the chain checks it", validate: (v) => (!ADDR_RE.test(v.toLowerCase()) ? "An address starts structs1 and has about 39 more letters and digits." : v.toLowerCase() === primary ? "That is your primary key; it already holds every permission." : ""),
    onInput: () => look() });
  async function look() {
    const v = keyField.value().toLowerCase(), mine = ++seq;
    rec = null; redraw();
    if (!ADDR_RE.test(v) || v === primary) return;
    const r = await lcdOr(`/structs/address/${v}`);
    if (mine !== seq) return;
    if (!r?.playerId) keyField.invalid("That key is not registered on any player. Register it on yours first.");
    else if (r.playerId !== me) keyField.invalid(`That key belongs to player ${r.playerId}, not to yours.`);
    else rec = r;
    redraw();
  }
  const view = () => ({ q: "Allow your agent's key to make any build, at any hour?", cells: {
    costs: "Free",
    takes: [`Build (hash build) on your player: any build, at any hour. ${rec ? `It then holds ${permNames(Number(rec.permissions) + (hasBit(rec.permissions, BUILD) ? 0 : BUILD))}` : "It keeps what it holds, plus build"}`, "Rebuild-only is your agent's order, not a chain limit"],
    others: "Nothing new", undo: "Revoke build on that key: one message ends it" } });
  const why = () => (!rec ? "Enter a key registered on your player" : hasBit(rec.permissions, BUILD) ? "That key already holds build" : "");
  const signing = () => ({ label: "Allow at any hour", signs: true, unavailable: why(), check: () => keyField.check(),
    summary: () => `Let your agent key ${short(rec?.address)} build on your player`,
    msgs: () => [buildMsg("/structs.structs.MsgPermissionGrantOnAddress", { address: rec.address, permissions: String(BUILD) }, loadAccount())],
    onLanded: async () => {
      const back = await lcdOr(`/structs/address/${rec.address}`);
      setFlag("agentKeys", [...new Set([rec.address, ...known])]);
      return { text: hasBit(back?.permissions, BUILD) ? `Agent key can build at any hour · read back at block ${fmt(S.height)}: it holds ${permNames(back.permissions)}` : "The grant landed, but the chain does not show build on that key yet. Look again in a moment.", next: [HOME] };
    } });
  let answers = [{ label: "Ask me each time", run: (d) => { setFlag("agentAsks", true); d.notnow("Nothing to sign: your agent will ask you each time."); } }, signing()];
  const dec = decision({ label: "Standing order", ...view(), kind: "grant", kids: [keyField.node], answers, backTo: HOME,
    first: known.length ? null : { text: "Add an agent key first", href: "#keys" } });
  dec.region.addEventListener("dashed", () => keyField.check());
  function redraw() { dec.update(view()); answers = [answers[0], signing()]; dec.opts.answers = answers; dec.answers(answers); }
  main.append(sui(dec.node,
    el("p", { class: "hint" }, "This right works while you sleep. If you are unsure, pick “Ask me each time”.")));
  if (keyField.value()) look();
}

export function registerCommander() {
  page("planet", "guard", "Guard your Command Ship", renderGuard);
  page("planet", "clear-guard", "Clear the guard", renderClearGuard);
  page("planet", "grant", "Let your agent's key build at any hour", renderGrant);
}
