// L1 Commander: the top of #planet and its pages. A headline that counts what is left, the
// planet's state in words, Choice 1 (guard the Command Ship, now) and Choice 2 (let an agent
// key build at any hour, for later), and the Overnight list, whose rows open their Record
// and, for the autopilot's acts, its Why, in place. Everything is read from the chain, the
// Guild API or this browser's autopilot log; a player who has nothing gets a do-this-first link.

import { el, fmt, lcdOr, loadAccount, buildMsg, forget, flags, setFlag, pretty } from "../core.js";
import { S, fresh, refresh, commandShip, structById, typeName, charge, fleetHome } from "../state.js";
import { idLink, linkify, kv } from "../ui/base.js";
import { decision } from "../ui/decision.js";
import { field, radios } from "../ui/form.js";
import { disclosure } from "../ui/region.js";
import { card, stateBlock } from "../ui/sui.js";
import { pageLink, backLink, page } from "../ui/nav.js";
import { headline } from "../ui/rules.js";
import { HOST } from "../host.js";
import { PERM, permNames, hasBit } from "../chain/perms.js";
import { asksOnHome, openAsks } from "./agent.js";

const sui = (...kids) => el("div", { class: "sui-scope commander" }, ...kids);
const short = (a) => (a && a.length > 22 ? `${a.slice(0, 14)}…${a.slice(-6)}` : a || "");
const BUILD = PERM.HashBuild;
const shipName = (s) => `${typeName(s)} ${s.Struct.id}`;
const hpWords = (s) => { const h = Number(s.structAttributes?.health ?? 0), m = Number(S.types[s.Struct.type]?.maxHealth ?? h); return h >= m ? "undamaged" : `${h} of ${m} HP`; };
const chargeWords = () => (charge() > 1000 ? "full" : `${fmt(charge())}`);
const HOME = { label: "Back to Home", href: "#planet", back: true };

// ---------------------------------------------------------------- state
/** Who guards the Command Ship now, and which fleet ships could. Read from the chain. */
export async function guardState() {
  await fresh();
  const cs = commandShip();
  if (!cs) return { cs: null, guards: [], candidates: [] };
  const rec = await lcdOr(`/structs/struct/${cs.Struct.id}`);
  const guards = (rec?.structDefenders || []).map((d) => d?.defendingStructId || d?.structId || d).filter((x) => typeof x === "string");
  const me = S.account.playerId;
  const candidates = S.structs.filter((x) => x.Struct.owner === me && x.Struct.locationType === "fleet" && x.Struct.id !== cs.Struct.id && x.structAttributes?.isBuilt && !x.structAttributes?.isDestroyed && S.types[x.Struct.type]?.canDefend);
  return { cs, guards, candidates };
}
/** Agent keys this browser has granted, read back from the chain: [{ address, playerId, permissions }]. */
async function agentKeys() {
  const list = [].concat(flags().agentKeys || []).filter((a) => typeof a === "string");
  const recs = await Promise.all(list.map((a) => lcdOr(`/structs/address/${a}`)));
  return recs.map((r, i) => ({ address: list[i], ...(r?.address ? r : {}) })).filter((r) => r.playerId === S.account.playerId);
}

// ---------------------------------------------------------------- the top of #planet
/**
 * The commander's view. ov: { first, seized (null when unknown), rows: [{ who, what, ago, record, why }], note }.
 * Returns a node that fills itself in.
 */
export async function commanderTop(ov) {
  const [gs, keys] = await Promise.all([guardState(), agentKeys()]);
  const asked = !!flags().agentAsks;
  const builder = keys.find((k) => hasBit(k.permissions, BUILD));
  const choice1Open = !gs.guards.length;
  const choice2Open = !builder && !asked;
  const head = el("p", { class: "part-headline", id: "cmd-headline" });
  const count = () => { head.textContent = headline({ first: ov.first, seized: ov.seized, waiting: [choice1Open, !flags().agentAsks && !builder].filter(Boolean).length + openAsks().length }); };
  count();

  // The planet, its state in words.
  const cs = gs.cs, P = S.planet?.Planet;
  const visitor = P?.locationListStart;
  const words = [
    cs ? `Command Ship ${cs.structAttributes?.health ?? "?"} of ${S.types[cs.Struct.type]?.maxHealth ?? "?"} HP` : "No Command Ship",
    cs ? (gs.guards.length ? `guarded by ${gs.guards.map((g) => (structById(g) ? shipName(structById(g)) : g)).join(", ")}` : "unguarded") : null,
    S.fleet ? (fleetHome() ? "fleet home" : "fleet away") : null,
    visitor ? `a fleet is here: ${visitor}` : "no raider",
  ].filter(Boolean).join(" · ");
  const planet = card("Your planet", [
    el("p", { class: "cmd-state" }, ...linkify(words)),
    P ? el("p", { class: "hint" }, "Planet ", idLink(P.id), ` · ${S.planet.gridAttributes?.ore ?? "?"} ore left to mine · `, pageLink("Your fleet", "#planet/fleet")) : el("p", { class: "hint" }, "No planet yet: explore one (the next step below)."),
  ]);

  // Choice 1 · now: guard the Command Ship.
  let ch1;
  if (gs.guards.length) {
    const g = structById(gs.guards[0]);
    // A finished choice is one line: the big button belongs to the one still waiting.
    ch1 = { node: el("p", { class: "cmd-done" }, el("span", { class: "part-caption" }, "Choice 1 · done"), ` Your Command Ship is guarded by ${g ? shipName(g) : gs.guards[0]}. `, pageLink("Clear the guard", "#planet/clear-guard")) };
  } else {
    const first = !cs ? { text: "Build a Command Ship first", href: "#planet/fleet" } : !gs.candidates.length ? { text: "Build a ship in your fleet first: only fleet ships can guard", href: "#planet/fleet" } : null;
    ch1 = decision({ label: "Choice 1 · now", q: "Guard your Command Ship?", first,
      why: cs ? (ov.raided ? "A raider touched your planet while you were away, and nothing guards your Command Ship now." : "Nothing guards your Command Ship now.") : null,
      answers: cs ? [{ label: "Review the guard", href: "#planet/guard" }, { label: "Not now", notnow: true, notnowText: "Nothing to sign. The choice stays here." }] : [{ label: "Review the guard", unavailable: "You have no Command Ship" }] });
  }

  // Choice 2 · for later: a standing build grant to an agent key.
  let ch2;
  if (builder) {
    ch2 = decision({ label: "Choice 2 · done", q: "Your agent's key can build at any hour", kind: "later", answers: [] });
    ch2.meta(`Agent key ${short(builder.address)} holds ${permNames(builder.permissions)} · read back from the chain`);
  } else if (choice1Open) {
    ch2 = decision({ label: "Choice 2 · for later", q: "Rebuild without asking?", kind: "later", answers: [] });
    ch2.meta("You can answer this once your guard is set.");
  } else {
    ch2 = decision({ label: "Choice 2 · waiting", q: "Rebuild without asking?", kind: "later", answers: [
      { label: "Ask me each time", run: (d) => { setFlag("agentAsks", true); count(); d.notnow("Nothing to sign: your agent will ask you each time."); } },
      { label: "Allow at any hour", href: "#planet/grant" }] });
    if (asked) ch2.quietly((d) => d.notnow("You chose: your agent asks you each time. Nothing was signed."));
  }

  // Overnight · newest first. Record and Why open in place, under their row.
  const rows = ov.rows || [];
  const overnight = el("section", { class: "cmd-overnight", "aria-labelledby": "cmd-ov" },
    el("h3", { id: "cmd-ov", class: "part-caption" }, ov.first ? "Since your player was made · newest first" : "Overnight · newest first"),
    rows.length ? el("ul", { class: "part-list cmd-rows" }, rows.map((r) => el("li", {},
      el("span", { class: "cmd-row-text" }, `${r.who} · `, ...linkify(r.what), el("span", { class: "hint" }, ` · ${r.ago}`)),
      el("span", { class: "cmd-row-verbs" }, r.record ? disclosure("Record", () => r.record()) : null, r.why ? disclosure("Why", () => [el("p", {}, ...linkify(r.why))]) : null))))
      : el("p", { class: "hint" }, ov.seized == null ? "The guild's API did not answer, so the Lab can't list what happened. Your planet below comes straight from the chain." : "Nothing happened on your planet since your last visit."),
    ov.note ? el("p", { class: "hint" }, ov.note) : null);

  return sui(head, P ? el("p", { class: "cmd-more" }, pageLink("Move your Command Ship, or see every slot in words", "#planet/fleet")) : planet, ch1.node, ch2.node, asksOnHome(), overnight);
}

/** One autopilot log entry as an Overnight row's Record. */
export const autoRecord = (e) => () => [kv({ "When": `block ${fmt(e.height || 0)} · ${new Date(e.at).toLocaleString()}`, "What": `${e.kind} ${e.id}`, "Result": e.ok ? "accepted" : "refused", "Transaction": e.txhash ? idLink(e.txhash) : "—" })];
/** A planet-activity row's Record: what the Guild API holds for it. */
export const activityRecord = (r) => () => [kv({ "Block": fmt(r.block_height), "Category": String(r.category || ""), "Planet": r.planet_id ? idLink(r.planet_id) : "—" }),
  el("details", { class: "raw" }, el("summary", {}, "The row, as the Guild API has it"), el("pre", {}, ...linkify(pretty(r))))];

// ---------------------------------------------------------------- #planet/guard
async function renderGuard(main) {
  const gs = await guardState(); HOST.chrome();
  if (gs.guards.length) {
    main.append(sui(stateBlock("info", "Your Command Ship is already guarded by ", ...gs.guards.map((g, i) => [i ? ", " : "", idLink(g)]), "."), pageLink("Clear the guard", "#planet/clear-guard"), el("br"), backLink("Back to Home", "#planet")));
    return;
  }
  const cs = gs.cs;
  const need = Number(S.types[cs?.Struct.type]?.defendChangeCharge ?? 1) || 1;
  if (!cs || !gs.candidates.length) {
    const dec = decision({ label: "Choice 1 · now", q: "Guard your Command Ship?", first: { text: cs ? "Build a ship in your fleet first: only fleet ships can guard" : "Build a Command Ship first", href: "#planet/fleet" },
      answers: [{ label: "Not now", notnow: true }, { label: "Guard it now", signs: true, unavailable: cs ? "No ship in your fleet can guard it yet" : "You have no Command Ship" }], backTo: HOME });
    main.append(sui(dec.node)); return;
  }
  let pick = gs.candidates.find((x) => x.structAttributes?.isOnline) || gs.candidates[0];
  const pickR = radios({ legend: "Guard with", value: pick.Struct.id, items: gs.candidates.map((x) => ({ label: `${shipName(x)} · ${hpWords(x)} · in ${x.Struct.operatingAmbit}${x.structAttributes?.isOnline ? "" : " · offline"}`, value: x.Struct.id })),
    onChange: (v) => { pick = gs.candidates.find((x) => x.Struct.id === v) || pick; dec.update(view()); } });
  const view = () => {
    const same = pick.Struct.operatingAmbit === cs.Struct.operatingAmbit;
    return { q: `Guard your Command Ship with ${shipName(pick)}?`, cells: {
      costs: `Needs ${need} charge: yours is ${chargeWords()}; guarding resets it`,
      takes: [`${shipName(pick)} (${hpWords(pick)}), which stays on guard`, same ? `Same ambit (${cs.Struct.operatingAmbit}): it can block hits and counter` : `It stands in ${pick.Struct.operatingAmbit}, your Command Ship in ${cs.Struct.operatingAmbit}: it counters but cannot block`],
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
  const dec = decision({ label: "Choice 1 · now", ...view(), why: "Why it asks: nothing guards your Command Ship now. A guard in its ambit blocks hits for it; any guard counters.", kids: [pickR.node], answers, backTo: HOME });
  main.append(sui(dec.node, el("p", { class: "hint" }, "Only fleet ships can guard. ", el("a", { href: "/knowledge/mechanics/combat" }, "Combat explained"))));
}

// ---------------------------------------------------------------- #planet/clear-guard
async function renderClearGuard(main) {
  const gs = await guardState(); HOST.chrome();
  if (!gs.guards.length) { main.append(sui(stateBlock("empty", "Nothing guards your Command Ship, so there is no guard to clear."), pageLink("Guard your Command Ship", "#planet/guard"), el("br"), backLink("Back to Home", "#planet"))); return; }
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
  const dec = decision({ label: "Choice 2", ...view(), kind: "grant", kids: [keyField.node], answers, backTo: HOME,
    first: known.length ? null : { text: "Add an agent key to your player first", href: "#keys" } });
  dec.region.addEventListener("dashed", () => keyField.check());
  function redraw() { dec.update(view()); answers = [answers[0], signing()]; dec.opts.answers = answers; dec.answers(answers); }
  main.append(sui(dec.node,
    el("p", { class: "hint" }, "A grant works while you sleep, so the signing answer says \"Continue to my wallet\" and Ask me each time is recommended. The chain lets a key hold permissions only on the player it is registered to.")));
  if (keyField.value()) look();
}

export function registerCommander({ renderFleet }) {
  page("planet", "guard", "Guard your Command Ship", renderGuard);
  page("planet", "clear-guard", "Clear the guard", renderClearGuard);
  page("planet", "grant", "Let your agent's key build at any hour", renderGrant);
  page("planet", "fleet", "Your fleet", renderFleet);
}
