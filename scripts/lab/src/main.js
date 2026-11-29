// The structs.ai Lab: learn Structs by playing it.
//
// A console with areas (your planet, industry, hashing, war, economy, guild, the live
// stream, a message builder, system). Every ID on the page opens the Inspector; every
// failure is explained from the docs' own rules and error strings; every action shows
// the structsd command and the Structs Desktop MCP call that would do the same.
//
// The player is made automatically on first visit and kept in this browser.

import { wsconnect } from "@nats-io/nats-core";
import { DirectSecp256k1HdWallet } from "@cosmjs/proto-signing";
import {
  CONFIG, $, el, pretty, sleep, fmt, watts, grams, duration, seconds, term, GLOSSARY,
  KNOW, loadKnowledge, explain, lessonCard, loadAccount, saveAccount, loadSeen, saveSeen, flags, setFlag,
  lcd, lcdOr, height, measureBlockSeconds, structTypes, playerIdFor, AMBITS, AMBIT_BIT, AMBIT_ORDER, txsBy, createAccount, waitForPlayer,
  api, apiData, forget, API_LOG, schemas, msgType, buildMsg, simulate, broadcast, errorCode, elsewhere, CLI_NET,
} from "./core.js";
import { findJobs, jobNow, runJob, stop, running, THREADS, measureRate, rate, expectedSeconds, comfortableDifficulty, difficulty, ageFor, sha256Hex, KIND, structsOf } from "./engine.js";

// ------------------------------------------------------------------ state
let S = null; // the latest snapshot of your game
let LOADING = null;

async function loadState() {
  const account = loadAccount();
  if (!account?.playerId) return null;
  const [h, player] = await Promise.all([height(), lcd(`/structs/player/${account.playerId}`), structTypes()]);
  const planetId = player.Player?.planetId;
  const fleetId = player.Player?.fleetId;
  const [planet, fleet, power, oreRes] = await Promise.all([
    planetId ? lcdOr(`/structs/planet/${planetId}`) : null,
    fleetId ? lcdOr(`/structs/fleet/${fleetId}`) : null,
    apiData(`/player/${account.playerId}/power`, { ttl: 15000 }),
    api(`/player/${account.playerId}/ore/stats`, { ttl: 15000 }).catch(() => null),
  ]);
  const ids = new Set();
  if (planet) for (const a of AMBIT_ORDER) for (const id of planet.Planet[a] || []) if (id) ids.add(id);
  if (fleet) { if (fleet.Fleet.commandStruct) ids.add(fleet.Fleet.commandStruct); for (const a of AMBIT_ORDER) for (const id of fleet.Fleet[a] || []) if (id) ids.add(id); }
  const structs = await structsOf([...ids]);
  // The ore-stats row is absent (null) until a player first mines: that is zero, not a failure.
  const oreOk = !!oreRes?.success;
  const oreStats = oreOk ? (oreRes.data || { mined: "0", seized: "0", forfeited: "0" }) : null;
  S = { account, height: h, player, planet, fleet, structs, power, oreStats, types: await structTypes(), at: Date.now() };
  return S;
}
/** The snapshot, re-read only when it is more than 10 seconds old. */
function fresh() { return S && Date.now() - S.at < 10000 ? Promise.resolve(S) : refresh(); }
function refresh() {
  if (!LOADING) LOADING = loadState().finally(() => { LOADING = null; });
  return LOADING;
}

const structById = (id) => S?.structs.find((s) => s.Struct.id === id);
const typeName = (s) => S?.types[s.Struct.type]?.type || `type ${s.Struct.type}`;
const commandShip = () => S?.fleet && structById(S.fleet.Fleet.commandStruct);
const charge = () => (S ? S.height - Number(S.player.gridAttributes?.lastAction || 0) : 0);
const storedOre = () => Number(S?.player.gridAttributes?.ore || 0);
const vaultUalpha = () => Number(S?.player.playerInventory?.rocks?.amount || 0);
const fleetHome = () => !!S?.fleet && S.fleet.Fleet.locationId === S.player.Player.planetId;
function raidable() {
  const cs = commandShip();
  if (!S?.planet) return { yes: false, why: "You have no planet yet." };
  if (!fleetHome()) return { yes: true, why: "Your fleet is away, so your Command Ship is not home to defend your planet." };
  if (!cs) return { yes: true, why: "You have no Command Ship." };
  if (!cs.structAttributes?.isOnline) return { yes: true, why: "Your Command Ship is offline." };
  return { yes: false, why: "Your Command Ship is home and online." };
}
function powerNumbers() {
  const p = S?.power;
  if (p) return { capacity: Number(p.capacity_p || 0) + Number(p.connection_capacity_p || 0), load: Number(p.total_load_p ?? (Number(p.load_p || 0) + Number(p.structs_load_p || 0))), margin: Number(p.margin_p || 0), source: "Guild API" };
  const g = S?.player.gridAttributes || {};
  const cap = Number(g.capacity || 0) + Number(g.connectionCapacity || 0), load = Number(g.load || 0) + Number(g.structsLoad || 0);
  return { capacity: cap, load, margin: cap - load, source: "chain" };
}

// ------------------------------------------------------------------ IDs and links
const ID_RE = /(?<![\d-])\b(\d{1,2}-\d+)\b(?![-\d])/g;
function idLink(id) { return el("button", { class: "id", type: "button", onclick: () => inspect(id) }, id); }
/** Text with every N-M id turned into an Inspector link. */
function linkify(text) {
  const s = String(text ?? ""), out = [];
  let last = 0;
  for (const m of s.matchAll(ID_RE)) { out.push(s.slice(last, m.index)); out.push(idLink(m[1])); last = m.index + m[0].length; }
  out.push(s.slice(last));
  return out;
}
function kv(obj) {
  const dl = el("dl", { class: "kv" });
  for (const [k, v] of Object.entries(obj)) dl.append(el("dt", {}, k), el("dd", {}, v));
  return dl;
}
function table(head, rows) {
  return el("div", { class: "tablewrap" }, el("table", {}, el("thead", {}, el("tr", {}, head.map((h) => el("th", {}, h)))), el("tbody", {}, rows.map((r) => el("tr", {}, r.map((c, i) => el("td", { "data-label": typeof head[i] === "string" ? head[i] : "" }, c)))))));
}
/** Rows of unknown shape (undocumented Guild API responses): show every column, link IDs. */
function rowsTable(rows, prefer = []) {
  if (!Array.isArray(rows) || !rows.length) return el("p", { class: "hint" }, "Nothing here yet.");
  const cols = [...new Set([...prefer.filter((c) => c in rows[0]), ...Object.keys(rows[0])])].filter((c) => typeof rows[0][c] !== "object" || rows[0][c] === null).slice(0, 8);
  return table(cols, rows.map((r) => cols.map((c) => linkify(r[c] ?? ""))));
}
function rawBlock(label, path, data) {
  return el("details", { class: "raw" }, el("summary", {}, label, " ", el("code", {}, path)), el("pre", {}, pretty(data)));
}
function card(title, color, ...kids) { return el("section", { class: `card ${color || ""}` }, el("h3", { class: "label" }, title), ...kids); }
const set = (n, ...kids) => { n.replaceChildren(); return put(n, ...kids); };
const put = (n, ...kids) => { n.append(...kids.flat(Infinity).filter((k) => k != null && k !== false)); return n; };
const btn = (text, onclick, cls = "") => el("button", { class: `btn ${cls}`, type: "button", onclick }, text);
function elsewhereBox(typeUrl, payload, extra) {
  const e = elsewhere(typeUrl, payload, extra);
  if (!e) return null;
  return el("div", { class: "elsewhere" }, el("p", { class: "label" }, "THE SAME STEP ELSEWHERE"),
    el("code", { class: "cli" }, e.cli), el("code", { class: "mcp" }, e.mcp),
    el("div", { class: "row" }, btn("Copy CLI", () => navigator.clipboard?.writeText(e.cli)), btn("Copy MCP", () => navigator.clipboard?.writeText(e.mcp))));
}

// ------------------------------------------------------------------ sending, explained
/** Simulate or send a message and render what happened, with the lesson on failure. */
// Messages that hand over control, money or permissions: always ask before sending.
const RISKY = { PlayerUpdatePrimaryAddress: "hands control of this player to another key", VaultSend: "sends Alpha out of your vault", PlayerSend: "sends Alpha to another player", AddressRegister: "lets another key act for this player", AddressRevoke: "removes a key from this player", GuildUpdateOwnerId: "gives a guild to someone else", AllocationTransfer: "gives an allocation to someone else", PermissionGrantOnAddress: "gives permissions to another key", PermissionSetOnAddress: "changes another key's permissions", PermissionGrantOnObject: "gives permissions on one of your objects", PermissionSetOnObject: "changes permissions on one of your objects", StructTrash: "destroys a struct for good" };
async function send(typeUrl, payload, out, { really = true, after } = {}) {
  const account = loadAccount();
  const risky = RISKY[typeUrl.replace("/structs.structs.Msg", "")];
  if (really && risky && !confirm(`This message ${risky}. It cannot be undone from the Lab. Send it?`)) { set(out, el("p", {}, "Not sent.")); return null; }
  setTimeout(() => out.scrollIntoView?.({ block: "nearest", behavior: "smooth" }), 50);
  set(out, el("p", {}, really ? "Signing and sending…" : "Simulating (nothing is sent)…"));
  let msg;
  try { msg = buildMsg(typeUrl, payload, account); } catch (e) { set(out, el("p", { class: "bad" }, "Could not build the message: " + e.message)); return null; }
  const shown = el("details", { class: "raw" }, el("summary", {}, "The message you signed"), el("pre", {}, pretty({ typeUrl, value: { ...payload, creator: account.address } })));
  const also = elsewhereBox(typeUrl, payload);
  try {
    const gas = await simulate(account, msg);
    if (!really) { announce(`The chain would accept this. Nothing was sent.`); set(out, el("p", { class: "ok" }, `✓ The chain would accept this (simulated gas ${fmt(gas)}). Nothing was sent.`), shown, also); return { simulated: true }; }
    const res = await broadcast(account, msg);
    if (res.stage === "pending") { set(out, el("p", {}, "Sent (", idLink(res.txhash), ") but not in a block yet. Don't send it again: it is waiting for a block. Open the transaction in a minute to see the result."), shown, also); setTimeout(() => { forget(); refresh().then(renderChrome); }, 30000); }
    else if (res.code === 0) {
      const events = (res.events || []).filter((e) => e.type.startsWith("structs"));
      toast(el("span", {}, `✓ Included in block ${fmt(res.height)}. `, idLink(res.txhash)));
      set(out, el("p", { class: "ok" }, `✓ Included in block ${fmt(res.height)}. Transaction `, idLink(res.txhash), "."), shown, also,
        el("details", { class: "raw" }, el("summary", {}, `Events the chain emitted (${events.length})`), el("pre", {}, pretty(events))));
      forget("/player/"); forget("/struct/");
      await refresh(); renderChrome(); after?.(res);
    } else {
      set(out, el("p", { class: "bad" }, `✗ ${res.stage === "check" ? "Rejected before it reached a block" : `Failed in block ${res.height}`}: ${res.codespace || ""} code ${res.code}`), el("pre", {}, res.raw_log || ""), lessonCard(explain(res.raw_log, res.code, res.codespace)), shown, also);
    }
    return res;
  } catch (e) {
    const text = e.message || String(e);
    if (e.network) { set(out, el("p", { class: "bad" }, "✗ ", text), shown); return null; }
    announce(really ? "Refused before sending. Nothing was sent. The reason is below." : "The chain would refuse this. The reason is below.");
    set(out, el("p", { class: "bad" }, really ? "✗ The chain refused it in its check before sending: nothing was sent and nothing changed." : "✗ The chain would refuse this. Nothing was sent."), el("pre", {}, text.slice(0, 1200)), lessonCard(explain(text, errorCode(e))), shown, also);
    return null;
  }
}

// ------------------------------------------------------------------ the shell
const AREAS = [
  { id: "planet", label: "Your planet", render: renderPlanet },
  { id: "industry", label: "Industry", render: renderIndustry },
  { id: "hashing", label: "Hashing", render: renderHashing },
  { id: "war", label: "War", render: renderWar },
  { id: "economy", label: "Economy", render: renderEconomy },
  { id: "guild", label: "Guild", render: renderGuild },
  { id: "stream", label: "Stream", render: renderStream },
  { id: "send", label: "Send", render: renderSend },
  { id: "system", label: "System", render: renderSystem },
];
let CURRENT = "planet";
function go(id) { if (location.hash !== "#" + id) location.hash = id; else show(id); }
/** Redraw the area on screen in place: same scroll position, focus left where it was. */
function redraw() {
  const root = $("#lab-main"), y = root?.scrollTop || 0, wy = window.scrollY;
  const done = show(CURRENT, { quiet: true });
  Promise.resolve(done).finally(() => { if (root) root.scrollTop = y; window.scrollTo(0, wy); });
}
function show(id, { quiet = false } = {}) {
  const area = AREAS.find((a) => a.id === id) || AREAS[0];
  if (CURRENT === "stream" && area.id !== "stream" && SUB && !own(SUB.getSubject())) { SUB.unsubscribe(); SUB = null; }
  CURRENT = area.id;
  for (const b of document.querySelectorAll("[data-area]")) b.setAttribute("aria-current", b.dataset.area === area.id ? "page" : "false");
  const root = $("#lab-main");
  // Each visit to an area renders into its own view, so a slower render from an
  // earlier visit can never write into the one on screen.
  const main = el("div", { class: "view" });
  root.replaceChildren(el("h2", { class: "area-title" }, area.label), main);
  if (!quiet) { root.scrollTop = 0; window.scrollTo(0, 0); root.querySelector(".area-title")?.setAttribute("tabindex", "-1"); root.querySelector(".area-title")?.focus({ preventScroll: true }); }
  if (!loadAccount()?.playerId && !["stream", "system"].includes(area.id)) { put(main, renderOnboarding()); return; }
  const rendering = Promise.resolve(area.render(main)).catch((e) => put(main, el("p", { class: "bad" }, e.message)));
  if (area.id === "war") setFlag("visitedWar");
  return rendering;
}

let WAS_ONLINE = null;
function renderChrome() {
  const strip = $("#lab-strip");
  if (!strip) return;
  const a = loadAccount();
  if (!S || !a?.playerId) { strip.replaceChildren(el("span", {}, a?.playerId ? "Reading the chain…" : "Making your player…")); return; }
  const pw = powerNumbers();
  const online = pw.margin >= 0;
  if (WAS_ONLINE !== null && WAS_ONLINE !== online) announce(online ? "You are back online." : "You are offline: load is above capacity.");
  WAS_ONLINE = online;
  strip.replaceChildren();
  put(strip,
    el("span", {}, "player ", idLink(a.playerId), " ", el("span", { class: "hint" }, a.username || "")),
    el("span", { class: online ? "ok" : "bad" }, online ? "● online" : "● offline", ` · `, el("button", { class: "id", type: "button", onclick: () => go("economy") }, watts(pw.margin)), " ", term("headroom")),
    el("span", {}, term("block"), " ", fmt(S.height)),
    el("span", {}, term("charge", "charge"), " ", charge() > 1000 ? el("span", { title: `${fmt(charge())} blocks since your last action` }, "full (any action)") : fmt(charge())),
    el("button", { class: "id", type: "button", onclick: () => go("hashing") }, autopilotSummary()),
  );
}

function renderShell(root) {
  const rail = el("nav", { class: "rail", "aria-label": "Lab areas" }, inspectBox(),
    AREAS.map((a) => el("a", { href: "#" + a.id, "data-area": a.id }, a.label)),
    el("p", { class: "rail-note" }, "Dotted words explain themselves. Press ", el("kbd", {}, "`"), " for the terminal."));
  root.replaceChildren(
    el("div", { id: "lab-strip", class: "strip" }),
    el("div", { id: "lab-live", class: "sr-only", "aria-live": "polite" }),
    el("div", { class: "shell" },
      rail,
      el("main", { id: "lab-main", class: "main", tabindex: "-1" }),
      el("aside", { id: "lab-inspector", class: "inspector", "aria-label": "Inspector", hidden: true })),
    el("div", { id: "lab-terminal", class: "terminal", hidden: true }),
    el("div", { id: "lab-toast", class: "toast", "aria-live": "polite" }),
    el("div", { id: "lab-backdrop", class: "backdrop", hidden: true, onclick: closeInspector }),
    el("nav", { class: "tabbar", "aria-label": "Lab areas" }, AREAS.filter((a) => ["planet", "war", "economy", "guild", "hashing"].includes(a.id)).map((a) => el("a", { href: "#" + a.id, "data-area": a.id }, a.label.replace("Your ", ""))), el("button", { type: "button", class: "more", onclick: () => openPanel("All areas", el("nav", { class: "more-list" }, inspectBox(), AREAS.map((a) => el("a", { href: "#" + a.id, onclick: closeInspector }, a.label)), el("button", { class: "btn", type: "button", onclick: () => { closeInspector(); toggleTerminal(); } }, "Terminal"))) }, "More")),
  );
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));
  document.addEventListener("keydown", (e) => {
    if ((e.key === "`" || e.code === "Backquote") && !/input|textarea|select/i.test(document.activeElement?.tagName || "")) { e.preventDefault(); toggleTerminal(); }
    if (e.key === "Escape") closeInspector();
  });
}

/** A box that opens anything in the Inspector: an ID, a transaction hash, an error code or an address. */
function inspectBox() {
  const input = el("input", { autocapitalize: "none", autocorrect: "off", class: "inspect-input", placeholder: "Inspect: ID, tx, error, address", spellcheck: "false", "aria-label": "Inspect an ID, transaction hash, error code or address" });
  return el("form", { class: "inspect-form", role: "search", onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) inspect(input.value); } }, input);
}

// ------------------------------------------------------------------ onboarding (automatic)
let CREATING = null;
function renderOnboarding() {
  const box = card("YOUR LAB PLAYER", "teal", el("p", {}, "Making a disposable testnet player for you: a new key in this browser, joined to the guild that runs beta.playstructs.com. No funds or sign-in needed."), el("ul", { id: "lab-log", class: "log" }));
  return box;
}
const SIGNUP_LOG = [];
function log(m) { SIGNUP_LOG.push(m); $("#lab-log")?.append(el("li", {}, m)); }
async function ensurePlayer() {
  let a = loadAccount();
  if (a?.playerId) return a;
  if (!CREATING) CREATING = (async () => {
    if (!a) a = await createAccount(log);
    else log(`Your key is already made (${a.username || a.address}). Waiting for the chain to show your player…`);
    return waitForPlayer(a, log);
  })().catch((e) => { log("✗ " + e.message); throw e; });
  return CREATING;
}

// ------------------------------------------------------------------ quests
// Suggested steps, checked off from chain state, never from a click.
function quests() {
  const types = S.types;
  const mine = (tid) => S.structs.filter((s) => s.Struct.type === String(tid) && s.Struct.owner === S.account.playerId);
  const ex = mine(14)[0], rf = mine(15)[0];
  const oreMined = Number(S.oreStats?.mined || 0);
  const pid = S.account.playerId, planetId = S.player.Player.planetId;
  const freeSlot = (ambit) => (S.planet?.Planet[ambit] || []).findIndex((x) => !x);
  return [
    { id: "explore", title: "Explore a planet", done: !!planetId, why: "Every player starts by claiming a planet. A new planet holds 5 ore and four slots in each ambit.",
      action: { label: "Explore", typeUrl: "/structs.structs.MsgPlanetExplore", payload: { playerId: pid } } },
    { id: "extractor", title: "Build an Ore Extractor", done: !!ex, why: "The extractor digs ore out of your planet. It needs 500 W, your fleet home, and 1 charge.",
      action: planetId && { label: "Build it in land", typeUrl: "/structs.structs.MsgStructBuildInitiate", payload: { playerId: pid, structTypeId: "14", operatingAmbit: AMBITS.land, slot: String(Math.max(0, freeSlot("land"))) } } },
    { id: "extractor-done", title: "Finish the extractor with proof-of-work", done: !!ex?.structAttributes?.isBuilt, why: "A build finishes when your browser finds a proof. The extractor's build difficulty is tiny: it is ready within a minute.", hash: ex?.Struct.id },
    { id: "refinery", title: "Build an Ore Refinery", done: !!rf, why: "Ore on your planet can be stolen. The refinery turns it into Alpha in your vault, where raids cannot reach it. Start it now so its clock ages alongside the mine.",
      action: planetId && { label: "Build it in land", typeUrl: "/structs.structs.MsgStructBuildInitiate", payload: { playerId: pid, structTypeId: "15", operatingAmbit: AMBITS.land, slot: String(Math.max(0, freeSlot("land"))) } } },
    { id: "war", title: "Read your own exposure", done: !!flags().visitedWar, why: "While the refinery's proof becomes easier, open War: see what a raider could take from you right now, and why.", go: "war" },
    { id: "refinery-done", title: "Finish the refinery", done: !!rf?.structAttributes?.isBuilt, why: `The refinery's proof becomes quick to solve on this machine in about ${duration(ageFor(comfortableDifficulty(5), types[15]?.buildDifficulty || 700))} from when you started it. ${AUTO_ON ? "Autopilot finishes it while this page is open." : "Open Hashing to finish it."}`, hash: rf?.Struct.id },
    { id: "mine", title: "Mine your first ore", done: oreMined > 0 || storedOre() > 0, why: `Mining starts by itself once the extractor is online; ${pipeline().mine != null ? `its proof becomes quick to solve in about ${duration(pipeline().mine)}` : "its proof becomes quick to solve after many hours"}. The refine clock has twice the mine's range. Even if both start together, the refine finishes hours after the ore arrives. So start the refinery as early as you can. Keep your Command Ship home while ore waits.`, hash: ex?.Struct.id },
    Number(S.planet?.gridAttributes?.ore ?? 1) === 0 && planetId && { id: "used-up", title: "Your planet is mined out", done: false, why: `All of this planet's ore has been mined, so the planet is finished: its structs were destroyed and your fleet was sent away. Refine any ore you still hold (${storedOre()}), then explore a new planet and build again.`,
      action: storedOre() === 0 && { label: "Explore a new planet", typeUrl: "/structs.structs.MsgPlanetExplore", payload: { playerId: pid } } },
    { id: "refine", title: "Refine it into Alpha", done: vaultUalpha() > 0, why: "One ore becomes one gram of Alpha in your vault. From then on, a raid cannot take it.", hash: rf?.Struct.id },
  ];
}

// ------------------------------------------------------------------ area: your planet
async function renderPlanet(main) {
  if (!S) await refresh();
  renderChrome();
  const top = el("div", { class: "grid2" });
  put(main, top);
  const since = el("div", {}, card("SINCE YOUR LAST VISIT", "red", el("p", { class: "hint" }, "Reading what happened…")));
  put(top, since, atRiskNow());
  put(main, nextStep(), twin(), fleetCard());
  sinceYouLeft().then((c) => since.replaceChildren(c));
}

// The last time this page was open with this player. Read once at load, then kept current.
let SEEN_PREV;
// A reload within ten minutes is the same visit, so it keeps comparing against the visit before.
const VISIT_GAP_MS = 10 * 60 * 1000;
let SEEN_BASE = null;
const snapshotSeen = () => S.oreStats == null ? null : saveSeen({ playerId: S.account.playerId, height: S.height, at: Date.now(), ore: S.oreStats, vault: vaultUalpha(), base: SEEN_BASE });
async function sinceYouLeft() {
  if (SEEN_PREV === undefined) {
    const prev = loadSeen();
    const ours = prev && prev.playerId === S.account.playerId ? prev : null;
    const sameVisit = ours && Date.now() - ours.at < VISIT_GAP_MS;
    SEEN_PREV = sameVisit ? ours.base || null : ours;
    if (SEEN_PREV) delete SEEN_PREV.base;
    SEEN_BASE = SEEN_PREV;
    snapshotSeen();
  }
  const seen = SEEN_PREV;
  const box = card("SINCE YOUR LAST VISIT", "red");
  if (!seen) {
    box.querySelector(".label").textContent = "WELCOME TO THE LAB";
    box.className = "card teal";
    put(box, el("p", { class: "big" }, "We just made you a player: ", el("strong", {}, S.account.username || ""), " (", idLink(S.account.playerId), ")."),
      el("p", {}, "You are one of the Structs: machines that mine the Alpha Matter worlds no living species may touch, and fight each other for it. ", el("a", { href: "/world/" }, "The world")),
      el("p", {}, "This is the real game, on the testnet. Your key was made in this browser and stays here; no funds or sign-in needed. Mistakes cost nothing, and every failure is explained."),
      el("p", {}, "Start with the next step below. The menu has everything else; every ID opens the Inspector. Your recovery phrase is in System, and so is Restore, if you already had a Lab player in another browser."),
      SIGNUP_LOG.length ? el("details", {}, el("summary", {}, "How your player was made"), el("ul", { class: "log" }, SIGNUP_LOG.map((m) => el("li", {}, m)))) : null,
      el("p", { class: "hint" }, "From your next visit, this card tells you what happened while you were away."));
    return box;
  }
  const blocks = S.height - seen.height;
  box.querySelector(".label").textContent = `SINCE YOUR LAST VISIT · ${duration(blocks).toUpperCase()} AGO`;
  put(box, el("p", { class: "hint" }, `blocks ${fmt(seen.height)} → ${fmt(S.height)}`));
  const fetched = await apiData(`/planet-activity/player/${S.account.playerId}/page/1?since_height=${seen.height}&limit=200`);
  if (fetched == null || S.oreStats == null) {
    put(box, el("p", { class: "warn" }, "The guild's API did not answer, so the Lab can't tell what happened while you were away. Your planet and structs below come straight from the chain and are current."), btn("Try again", () => { forget(); refresh().then(redraw); }));
    return box;
  }
  const rows = fetched;
  const count = (c) => rows.filter((r) => r.category === c).length;
  const lines = [];
  const minedNow = Number(S.oreStats?.mined || 0) - Number(seen.ore?.mined || 0);
  const seized = Number(S.oreStats?.seized || 0) - Number(seen.ore?.seized || 0);
  const vaultDelta = vaultUalpha() - Number(seen.vault || 0);
  const raids = rows.filter((r) => r.category === "raid_status");
  if (seized > 0) lines.push(el("p", {}, el("strong", { class: "bad" }, "You were raided. "), `${seized} `, term("ore"), ` ${seized === 1 ? "was" : "were"} taken.`));
  else if (raids.length) lines.push(el("p", {}, `${raids.length} raid update${raids.length === 1 ? "" : "s"} touched your planet, and no ore was taken.`));
  else lines.push(el("p", {}, "Nobody raided you."));
  lines.push(el("p", {}, minedNow > 0 ? `You mined ${minedNow} ore.` : "No mining finished.", " ", vaultDelta > 0 ? `Your vault gained ${grams(vaultDelta)} of ` : "", vaultDelta > 0 ? term("alpha", "Alpha") : "", vaultDelta > 0 ? "." : ""));
  const departs = count("fleet_depart"), arrives = count("fleet_arrive"), statuses = count("struct_status");
  if (departs || arrives) lines.push(el("p", {}, `Fleets came and went ${departs + arrives} time${departs + arrives === 1 ? "" : "s"}.`));
  if (statuses) {
    const ids = [...new Set(rows.filter((r) => r.category === "struct_status").flatMap((r) => String(r.detail || "").match(ID_RE) || []).filter((x) => x.startsWith("5-")))];
    lines.push(el("p", {}, `${statuses} state change${statuses === 1 ? "" : "s"} (built, online or offline)`, ids.length ? el("span", {}, ` on ${ids.length} struct${ids.length === 1 ? "" : "s"}: `, ids.map((x, i) => [i ? ", " : "", idLink(x)])) : "", "."));
  }
  const autoDone = [...AUTO.values()].filter((x) => x.status === "done");
  lines.push(el("p", { class: "hint" }, AUTO_ON ? `Autopilot only runs while this page is open${autoDone.length ? `; this visit it has finished ${autoDone.length} proof${autoDone.length === 1 ? "" : "s"}` : ""}. ${autopilotSummary().replace("⛏ ", "")}.` : "Autopilot is off."));
  put(box, ...lines, el("p", { class: "hint" }, `From planet activity (${rows.length} rows) and your ore stats.`),
    el("div", { class: "row" }, btn("Read it as a story", () => storyDialog(rows, { minedNow, seized, vaultDelta, blocks }))));
  return box;
}

function storyDialog(rows, d) {
  const sentences = [];
  sentences.push(`Over the last ${duration(d.blocks)}, your planet ${S.player.Player.planetId} ${d.seized > 0 ? `was raided and lost ${d.seized} ore` : "was left in peace"}.`);
  if (d.minedNow > 0) sentences.push(`Your extractor dug up ${d.minedNow} ore.`);
  if (d.vaultDelta > 0) sentences.push(`Your refinery turned ore into ${grams(d.vaultDelta)} of Alpha, now safe in your vault.`);
  const SAY = EVENT_SAYS;
  for (const r of rows.slice(0, 8)) { const id = (String(r.detail || "").match(ID_RE) || []).find((x) => x.startsWith("5-")); const st = id && structById(id); const what = st ? `your ${typeName(st)} (${id})` : id || ""; sentences.push(`${duration(S.height - Number(r.block_height))} ago: ${SAY[r.category] || r.category.replace(/_/g, " ")}${what ? `, ${what}` : ""}.`); }
  openPanel("Your planet's story", el("div", {}, sentences.map((s) => el("p", {}, linkify(s)))));
}

/** When the next mine and refine proofs get cheap on this machine, in blocks from now (null when the clock is not running). */
function pipeline() {
  const pa = S.planet?.planetAttributes || {}, target = comfortableDifficulty(5);
  const at = (start, range) => (Number(start) > 0 && range ? Math.max(0, Number(start) + ageFor(target, range) - S.height) : null);
  const mine = Number(pa.oreMiningActiveQuantity) > 0 ? at(pa.blockStartOreMine, Number(S.types[14]?.oreMiningDifficulty)) : null;
  const refine = Number(pa.oreRefiningActiveQuantity) > 0 ? at(pa.blockStartOreRefine, Number(S.types[15]?.oreRefiningDifficulty)) : null;
  return { mine, refine };
}
const CS_WARNING = "This is your Command Ship. While it is offline, your planet can be raided and your fleet cannot move or build.";
function deactivateWhy(id) { return id === S?.fleet?.Fleet.commandStruct ? CS_WARNING : "Frees its power. Costs no charge."; }

function atRiskNow() {
  const r = raidable(), ore = storedOre();
  const visitor = S.planet?.Planet?.locationListStart;
  const offline = powerNumbers().margin < 0;
  const shield = S.planet?.planetAttributes?.planetaryShield;
  const box = card("AT RISK NOW", visitor || offline ? "red" : "amber",
    visitor ? el("p", {}, el("strong", { class: "bad" }, "A fleet is at your planet: "), idLink(visitor), ". Mining and refining are paused until it leaves. Raid response: see War.") : null,
    offline ? el("p", {}, el("strong", { class: "bad" }, "You are offline: "), "your load is above your capacity, so the chain refuses your actions. Deactivate a struct (no charge needed) to come back.") : null,
    el("p", {}, el("strong", {}, `${ore} `), term("ore"), ore ? " on your planet can be stolen until it is refined." : " stored: a raid would find nothing to take."),
    el("p", {}, r.yes ? el("strong", { class: "bad" }, "Your planet can be raided now. ") : el("strong", { class: "ok" }, "Your planet cannot be raided now. "), r.why),
    shield ? el("p", { class: "hint" }, "Its ", term("shield"), ` is ${shield}: once your planet is raidable, a raider's proof reaches difficulty 3 (easy even for the CLI) after about ${duration(ageFor(3, Number(shield)))}. A bigger shield makes that wait longer.`) : null,
    vaultUalpha() > 0 ? el("p", {}, el("strong", { class: "ok" }, grams(vaultUalpha())), " of ", term("alpha", "Alpha"), " in your ", term("vault"), " is safe.") : el("p", {}, "Your ", term("vault"), " is empty. ", term("alpha", "Alpha"), " you refine goes there, where raids cannot reach it."),
    (() => {
      const p = pipeline();
      if (p.mine == null) return null;
      const lands = p.mine, refines = p.refine;
      return el("p", {}, `Your next ore arrives in about ${duration(lands)}. `, refines == null ? el("span", { class: "bad" }, "No refinery clock is running, so it will sit on your planet until you build or restart one.") : refines > lands ? `The refine can finish about ${duration(refines - lands)} after that. Until then, that ore can be stolen.` : "The refine is ready before the ore arrives, so the ore can be refined almost at once.");
    })(),
    r.yes && !fleetHome() && S.fleet ? el("div", { class: "row" }, btn("Bring the fleet home", () => openSend("/structs.structs.MsgFleetMove", { fleetId: S.fleet.Fleet.id, destinationLocationId: S.player.Player.planetId }, "Brings your Command Ship home so your planet cannot be raided. Moving a fleet costs no charge."), "primary")) : null,
  );
  return box;
}

function nextStep() {
  const qs = quests().filter(Boolean);
  const i = qs.findIndex((q) => !q.done);
  const box = card(i < 0 ? "ALL QUESTS DONE" : `NEXT STEP · ${term("quest", "QUEST").textContent} ${i + 1} OF ${qs.length}`, "teal");
  if (flags().skipQuests) { put(box, el("p", {}, "Quests are hidden. "), btn("Show them again", () => { setFlag("skipQuests", false); redraw(); })); return box; }
  if (i < 0) {
    const mined = Number(S.oreStats?.mined || 0), refinedG = Math.floor(vaultUalpha() / 1e6);
    const defended = (structById(S.fleet?.Fleet.commandStruct)?.structDefenders || []).length > 0;
    const goals = [
      [`Refine this planet's ore into Alpha: ${refinedG} g so far, of the ${mined + Number(S.planet?.gridAttributes?.ore || 0)} ore it held`, refinedG >= mined + Number(S.planet?.gridAttributes?.ore || 0) && refinedG > 0],
      ["Assign a fleet ship to defend your Command Ship (Send → Defend your Command Ship)", defended],
      ["Infuse your first gram of Alpha into a reactor, for power of your own", Number(S.power?.capacity_p || 0) > 0],
    ];
    put(box, el("p", {}, "You have played the first steps. What's next for a Struct:"), el("ul", {}, goals.map(([t, d]) => el("li", { class: d ? "ok" : "" }, d ? "✓ " : "", t))), el("p", { class: "hint" }, "Autopilot keeps mining and refining while this page is open."));
    return box;
  }
  const q = qs[i];
  put(box, el("p", { class: "big" }, q.title), el("p", {}, linkify(q.why)));
  const out = el("div", { class: "result" });
  const row = el("div", { class: "row" });
  if (q.action) {
    row.append(btn(q.action.label, () => send(q.action.typeUrl, q.action.payload, out, { after: (res) => { toast(el("span", {}, `✓ ${q.title}: in block ${fmt(res.height)}. `, idLink(res.txhash))); redraw(); } }), "primary"), btn("Simulate first", () => send(q.action.typeUrl, q.action.payload, out, { really: false })));
  }
  if (q.hash) row.append(btn("Open in Hashing", () => { HASH_FOCUS = q.hash; go("hashing"); }, q.action ? "" : "primary"));
  if (q.go) row.append(btn("Open " + q.go, () => go(q.go), "primary"));
  row.append(btn("Skip the quests", () => { setFlag("skipQuests"); redraw(); }));
  put(box, row, q.action ? elsewhereBox(q.action.typeUrl, q.action.payload) : null, out,
    el("details", {}, el("summary", {}, "All quests"), el("ol", {}, qs.map((x) => el("li", { class: x.done ? "ok" : "" }, x.done ? "✓ " : "", x.title)))));
  return box;
}

function twin() {
  const box = card("YOUR PLANET", "");
  const P = S.planet?.Planet;
  if (!P) { put(box, el("p", {}, "No planet yet: explore one (the next step above).")); return box; }
  const cs = commandShip();
  const pw = powerNumbers();
  put(box, el("div", { class: "row" }, "planet ", idLink(P.id), el("span", { class: "chip" }, `${S.planet.gridAttributes?.ore ?? "?"} ore left to mine`), el("span", { class: "chip" }, `load ${watts(pw.load)} (structs + 25 W base) of ${watts(pw.capacity)}`), el("span", { class: "chip" }, term("shield"), ` ${S.planet.planetAttributes?.planetaryShield}`)));
  const grid = el("div", { class: "twin" });
  for (const ambit of AMBIT_ORDER) {
    const slots = P[ambit] || [];
    const rowEl = el("div", { class: "twin-row" }, el("span", { class: `ambit ${ambit}` }, term("ambit", ambit.toUpperCase())));
    for (let i = 0; i < Number(P[`${ambit}Slots`] || 4); i++) {
      const id = slots[i];
      const s = id && structById(id);
      if (s) put(rowEl, slotTile(s));
      else put(rowEl, el("button", { class: "slot empty", type: "button", onclick: () => buildSheet(ambit, i) }, el("span", {}, term("slot", "slot"), ` ${i}`), el("span", { class: "hint" }, "empty · build here")));
    }
    put(grid, rowEl);
  }
  put(box, grid, el("p", { class: "hint" }, "Click a struct to inspect it, or an empty slot to build there. Planet structs stand here; ships stand in your fleet, below."));
  return box;
}

// Your fleet: its own four slots per ambit, plus the Command Ship it holds as its command struct.
// Building on a fleet needs the fleet home and a Command Ship already in it (unless you are building the Command Ship).
function fleetGates() {
  const F = S.fleet?.Fleet, cs = commandShip();
  if (!F) return { ok: false, why: "You have no fleet yet: it comes with your first planet." };
  if (!fleetHome()) return { ok: false, why: `Your fleet is away (at ${F.locationId}). A fleet only builds while it is home.` };
  if (!cs) return { ok: false, commandOnly: true, why: "Your fleet has no Command Ship. Build one first: it is the only ship a fleet can build without one." };
  return { ok: true };
}
function fleetCard() {
  const box = card("YOUR FLEET", "");
  const F = S.fleet?.Fleet;
  if (!F) { put(box, el("p", {}, "No fleet yet: it comes with your first planet.")); return box; }
  const cs = commandShip();
  const gates = fleetGates();
  const ships = S.structs.filter((x) => x.Struct.locationType === "fleet" && x.Struct.id !== F.commandStruct);
  put(box,
    el("div", { class: "row" }, "fleet ", idLink(F.id), el("span", { class: "chip" }, fleetHome() ? "home" : el("span", { class: "bad" }, `away at ${F.locationId}`)), el("span", { class: "chip" }, `${ships.length} ship${ships.length === 1 ? "" : "s"} besides the Command Ship`)),
    el("div", { class: "twin-row" }, el("span", { class: "ambit" }, "COMMAND"), cs ? slotTile(cs) : el("button", { class: "slot empty", type: "button", onclick: () => buildSheet("space", 0, "fleet", true) }, el("span", {}, "No Command Ship"), el("span", { class: "hint" }, "build one here")),
      el("p", { class: "hint", style: "flex: 2 1 240px; margin: 0" }, "The ", term("command ship", "Command Ship"), " leads the fleet and defends your planet while both are home. It does not take one of the slots below.")),
    commandMoveRow(cs),
    gates.ok ? null : el("p", { class: "warn" }, gates.why));
  const grid = el("div", { class: "twin" });
  for (const ambit of AMBIT_ORDER) {
    const slots = F[ambit] || [];
    const rowEl = el("div", { class: "twin-row" }, el("span", { class: `ambit ${ambit}` }, term("ambit", ambit.toUpperCase())));
    for (let i = 0; i < Number(F[`${ambit}Slots`] || 4); i++) {
      const s = slots[i] && structById(slots[i]);
      if (s) put(rowEl, slotTile(s));
      else put(rowEl, el("button", { class: "slot empty", type: "button", onclick: () => buildSheet(ambit, i, "fleet") }, el("span", {}, term("slot", "slot"), ` ${i}`), el("span", { class: "hint" }, gates.ok ? "empty · build here" : "empty")));
    }
    put(grid, rowEl);
  }
  put(box, grid, el("p", { class: "hint" }, "Ships travel with the fleet. Combat ships have no build limit: fill all four slots in each ambit, as your power allows. ", el("a", { href: "/knowledge/mechanics/fleet" }, "How fleets work")));
  return box;
}
// Each struct type's name in the world, straight from the chain's type record.
const codexName = (tid) => { const t = S?.types?.[tid]; return t?.defaultCosmeticName ? `${t.defaultCosmeticModelNumber} "${t.defaultCosmeticName}"` : ""; };
function slotTile(s) {
  const a = s.structAttributes || {};
  const t = S.types[s.Struct.type];
  const state = a.isDestroyed ? "destroyed" : !a.isBuilt ? "building" : a.isOnline ? "online" : "offline";
  return el("button", { class: `slot ${state}`, type: "button", onclick: () => inspect(s.Struct.id) },
    el("span", { class: "slot-name" }, t?.type || "struct"), codexName(s.Struct.type) ? el("span", { class: "hint" }, codexName(s.Struct.type)) : null, el("span", { class: "slot-id" }, s.Struct.id),
    el("span", { class: "hint" }, state, t ? ` · ${watts(t.passiveDraw)}` : "", s.Struct.id === S.fleet?.Fleet.commandStruct ? ` · in ${s.Struct.operatingAmbit}` : ""));
}
// What a struct does, read from its type on chain. Weapon reach is a bitmask: 2 water, 4 land, 8 air, 16 space, 32 its own ambit.
const REACH = [[16, "space"], [8, "air"], [4, "land"], [2, "water"], [32, "its own ambit"]];
const reach = (mask) => REACH.filter(([b]) => Number(mask) & b).map(([, n]) => n).join(", ") || "nothing";
const words = (v) => String(v || "").replace(/([A-Z])/g, " $1").toLowerCase().trim();
function does(t) {
  const out = [];
  if (Number(t.primaryWeaponDamage) > 0) out.push(`hits ${reach(t.primaryWeaponAmbits)} (${t.primaryWeaponShots}×${t.primaryWeaponDamage} damage)`);
  if (Number(t.secondaryWeaponDamage) > 0 && t.secondaryWeapon !== "noActiveWeaponry") out.push(`or ${reach(t.secondaryWeaponAmbits)} (${t.secondaryWeaponShots}×${t.secondaryWeaponDamage})`);
  if (t.canDefend) out.push("can defend");
  if (t.stealthSystems) out.push("can hide (stealth)");
  if (t.planetaryMining && t.planetaryMining !== "noPlanetaryMining") out.push("mines ore");
  if (t.planetaryRefinery && t.planetaryRefinery !== "noPlanetaryRefinery") out.push("refines ore into Alpha");
  if (Number(t.planetaryShieldContribution) > 0) out.push(`+${t.planetaryShieldContribution} planet shield`);
  if (t.planetaryDefenses && t.planetaryDefenses !== "noPlanetaryDefense") out.push(words(t.planetaryDefenses));
  if (t.oreReserveDefenses && t.oreReserveDefenses !== "noOreReserveDefenses") out.push(words(t.oreReserveDefenses));
  if (t.powerGeneration && t.powerGeneration !== "noPowerGeneration") out.push(`makes power (${words(t.powerGeneration)})`);
  return out.join("; ") || "—";
}
function buildSheet(ambit, slot, where = "planet", commandOnly = false) {
  const pw = powerNumbers();
  const owned = (tid) => S.structs.filter((x) => x.Struct.type === String(tid) && x.Struct.owner === S.account.playerId && !x.structAttributes?.isDestroyed).length;
  const gates = where === "fleet" ? fleetGates() : { ok: !!S.planet };
  let options = Object.values(S.types).filter((t) => t.category === where && (Number(t.possibleAmbit) & AMBIT_BIT[ambit]));
  if (where === "fleet" && (commandOnly || gates.commandOnly)) options = options.filter((t) => t.id === "1");
  const out = el("div", { class: "result" });
  const reason = (t) => {
    if (where === "fleet" && !gates.ok && !(gates.commandOnly && t.id === "1")) return gates.why.split(".")[0];
    if (Number(t.buildLimit) > 0 && owned(t.id) >= Number(t.buildLimit)) return `Limit ${t.buildLimit}: you have it`;
    if (Number(t.buildDraw) > pw.margin) return "Not enough power";
    return null;
  };
  openPanel(`Build in your ${where}: ${ambit}, slot ${slot}`, el("div", {},
    el("p", {}, where === "fleet" ? `Ships that can stand in ${ambit}. ` : `Structs that can stand in ${ambit}. `, `You have ${watts(pw.margin)} of headroom.`),
    where === "fleet" && !gates.ok ? el("p", { class: "warn" }, gates.why) : null,
    options.length ? table(["Struct", "Does", "Power", "Build range", "Ready in", ""], options.map((t) => {
      const r = reason(t);
      return [el("span", {}, t.type, el("br"), el("span", { class: "hint" }, `type ${t.id} · ${t.defaultCosmeticModelNumber || ""} ${t.defaultCosmeticName || ""}`)), does(t), watts(t.buildDraw), fmt(t.buildDifficulty), `~${duration(ageFor(comfortableDifficulty(5), t.buildDifficulty))}`,
        btn(r || "Build", () => send("/structs.structs.MsgStructBuildInitiate", { playerId: S.account.playerId, structTypeId: t.id, operatingAmbit: AMBITS[ambit], slot: String(slot) }, out, { after: () => redraw() }), r ? "" : "primary")];
    })) : el("p", {}, `No ${where} struct can stand in this ambit.`),
    el("p", { class: "hint" }, "Building costs 1 ", term("charge"), " and the struct's power while it builds. \"Ready in\" is how long until its ", term("proof-of-work"), " is quick to solve on this machine; Hashing finishes it. A failure is explained below."),
    out));
}

// ------------------------------------------------------------------ area: industry
async function renderIndustry(main) {
  await fresh(); renderChrome();
  const rows = S.structs.map((s) => {
    const a = s.structAttributes || {}, t = S.types[s.Struct.type];
    return [idLink(s.Struct.id), t?.type || s.Struct.type, s.Struct.id === S.fleet?.Fleet.commandStruct ? "fleet · command" : `${s.Struct.locationType} ${s.Struct.operatingAmbit} · ${s.Struct.slot}`, a.isDestroyed ? "destroyed" : !a.isBuilt ? "building" : a.isOnline ? "online" : "offline", t ? watts(t.passiveDraw) : "",
      a.isBuilt && !a.isDestroyed ? btn(a.isOnline ? "Deactivate" : "Activate", () => openSend(a.isOnline ? "/structs.structs.MsgStructDeactivate" : "/structs.structs.MsgStructActivate", { structId: s.Struct.id }, a.isOnline ? deactivateWhy(s.Struct.id) : "Brings it online. Costs 2 charge and its power.")) : ""];
  });
  const pa = S.planet?.planetAttributes || {};
  put(main, 
    card("YOUR STRUCTS", "", table(["ID", "Struct", "Where", "State", "Draws", ""], rows)),
    card("THE PIPELINE", "teal",
      el("p", {}, "Mine → refine → vault. Ore is only safe once it is refined, so keep both clocks running together."),
      kv({
        "Ore left in the planet": `${S.planet?.gridAttributes?.ore ?? "?"} (cannot be stolen)`,
        "Stored ore": el("span", {}, `${storedOre()} `, el("span", { class: "bad" }, "(stealable)")),
        "Vault": `${grams(vaultUalpha())} Alpha (safe)`,
        "Mine clock": Number(pa.blockStartOreMine) ? `started block ${fmt(pa.blockStartOreMine)} · ${pa.oreMiningActiveQuantity} extractor(s) online` : "not running",
        "Refine clock": Number(pa.blockStartOreRefine) ? `started block ${fmt(pa.blockStartOreRefine)} · ${pa.oreRefiningActiveQuantity} refinery(s) online` : "not running",
        "Ore history (Guild API)": S.oreStats ? `mined ${S.oreStats.mined} · seized ${S.oreStats.seized} · forfeited ${S.oreStats.forfeited}` : "none yet",
      }),
      btn("Open the proofs in Hashing", () => go("hashing"), "primary")),
  );
  const work = await apiData(`/work/player/${S.account.playerId}`);
  put(main, rawBlock("Pending work, as the Guild API sees it", `GET /api/work/player/${S.account.playerId}`, work));
}

// ------------------------------------------------------------------ autopilot
// Finishes builds, mines and refines by itself while the page is open: it waits until a
// proof is cheap on this machine, hashes, and submits. Raids are never automatic.
const AUTO = new Map(); // "kind:id" → { job, status: waiting|running|done|failed|blocked, ... }
let AUTO_ON = flags().autopilot !== false;
function setAutopilot(on) { AUTO_ON = on; setFlag("autopilot", on); if (on) autopilot(); renderChrome(); }
async function autopilot() {
  if (!AUTO_ON || !S) return;
  const jobs = await findJobs(S).catch(() => []);
  const target = comfortableDifficulty(5);
  const live = new Set();
  for (const job of jobs) {
    const key = `${job.kind}:${job.id}`;
    live.add(key);
    if (job.kind === "raid") continue;
    if (AUTO.get(key)?.status === "running") continue;
    const prev = AUTO.get(key);
    if (prev?.status === "failed" && Date.now() - (prev.at || 0) < 10 * 60 * 1000) continue; // back off for 10 minutes after a failure
    if (!navigator.onLine || powerNumbers().margin < 0) { AUTO.set(key, { job, status: "blocked", why: !navigator.onLine ? "You are offline." : "Your player is over capacity (offline): proofs are refused until load drops.", readyAt: job.start }); continue; }
    if (job.blocked) { AUTO.set(key, { job, status: "blocked", why: job.blocked, readyAt: job.start + ageFor(target, job.range) }); continue; }
    if (job.lastOre) { AUTO.set(key, { job, status: "blocked", why: "This is your planet's last ore. Mining it ends the planet: every struct on it is destroyed and your fleet is sent away. Autopilot leaves that choice to you.", readyAt: job.start }); continue; }
    const now = jobNow(job, S.height);
    if (now.d > target) { AUTO.set(key, { job, status: "waiting", d: now.d, readyAt: job.start + ageFor(target, job.range) }); continue; }
    AUTO.set(key, { job, status: "running", d: now.d });
    runJob(job, loadAccount(), target, () => {}).then(async (res) => {
      const ok = res.code === 0;
      const lesson = ok ? null : explain(res.raw_log, res.code, res.codespace);
      AUTO.set(key, { job, status: ok ? "done" : "failed", res, at: Date.now(), why: ok ? null : (lesson.rows[0]?.meaning || res.raw_log || "rejected").replace(/`/g, "").slice(0, 160) });
      toast(el("span", {}, ok ? `✓ Autopilot: ${KIND[job.kind].label.toLowerCase()} (${job.id}) accepted in block ${fmt(res.height)}. ` : `✗ Autopilot: ${KIND[job.kind].label.toLowerCase()} (${job.id}) was refused: ${AUTO.get(key).why}. It will try again in 10 minutes. `, idLink(res.txhash)));
      forget(); await refresh(); renderChrome();
      if (CURRENT === "planet" || CURRENT === "hashing") redraw();
    }).catch((e) => AUTO.set(key, { job, status: "failed", why: e.message, at: Date.now() }));
  }
  for (const k of [...AUTO.keys()]) if (!live.has(k) && AUTO.get(k).status !== "running") AUTO.delete(k);
  renderChrome();
}
function autopilotSummary() {
  const v = [...AUTO.values()];
  const running = v.filter((x) => x.status === "running").length;
  const inBlocks = (x) => Math.max(0, x.readyAt - (S?.height || 0));
  const waiting = v.filter((x) => x.status === "waiting").sort((a, b) => a.readyAt - b.readyAt);
  if (!AUTO_ON) return "autopilot off";
  if (running) return `⛏ autopilot: hashing ${running}`;
  if (waiting.length) { const w = waiting[0]; return `⛏ autopilot next: ${KIND[w.job.kind].label.toLowerCase()} (${w.job.type?.type || w.job.id}) ${inBlocks(w) ? ` in ${duration(inBlocks(w))}` : " now"}${waiting.length > 1 ? `, +${waiting.length - 1} more` : ""}${v.some((x) => x.status === "blocked") ? `, ${v.filter((x) => x.status === "blocked").length} on hold` : ""}`; }
  return "⛏ autopilot: nothing to do";
}
/** Tell screen readers about a result without moving focus. */
function announce(text) { const l = $("#lab-live"); if (l) { l.textContent = ""; setTimeout(() => { l.textContent = text; }, 50); } }
function toast(node) {
  const t = $("#lab-toast");
  if (!t) return;
  const item = el("div", { class: "toast-item" }, node, btn("×", () => item.remove()));
  t.append(item);
  setTimeout(() => item.remove(), 12000);
}

// ------------------------------------------------------------------ area: hashing
let HASH_FOCUS = null;
const JOB_STATE = new Map(); // job key → { target, status, el }
async function renderHashing(main) {
  await fresh(); renderChrome();
  const r1 = measureRate();
  const comfy = comfortableDifficulty(5);
  put(main, card("HOW PROOF-OF-WORK WORKS", "teal",
    el("p", {}, "Builds, mines, refines and raids finish with a ", term("proof-of-work"), ". Your browser tries ", term("nonce", "nonces"), " — 0, 1, 2, … — and hashes each one with SHA-256 until the hash starts with enough zeros. The number of zeros needed is the ", term("difficulty"), "."),
    el("p", {}, el("strong", {}, "Why it exists: "), "proof-of-work is the game's timer. Big actions cost real time or real computing, so nobody can build, mine or raid instantly."),
    el("p", {}, "Difficulty starts at 64 (impossible) and falls as the job ages. So the game rewards starting early and finishing later: wait until it is easy, then hash for a second."),
    el("pre", { class: "formula" }, "hash input = {id}{BUILD|MINE|REFINE}{start block}NONCE{nonce}\n           = {fleet}@{planet}RAID{start block}NONCE{nonce}\nproof      = sha256(hash input), as 64 hex characters\nvalid when = the proof starts with `difficulty` zeros\ndifficulty = 64 − max{k : range^k ≤ age^63}\nage        = current block − start block (difficulty is 64 while age ≤ 1)"),
    kv({ "This machine": `${fmt(r1)} hashes/s per thread × ${THREADS} threads = ${fmt(rate())} hashes/s`, "Comfortable here": `difficulty ${comfy} takes about ${seconds(expectedSeconds(comfy))} on average; each extra zero is 16× longer` }),
    tryOne()));
  put(main, card(`AUTOPILOT · ${AUTO_ON ? "ON" : "OFF"}`, AUTO_ON ? "teal" : "",
    el("p", {}, AUTO_ON ? `While this page is open, the Lab finishes your builds, mines and refines itself: it waits until each proof is down to difficulty ${comfortableDifficulty(5)} (a few seconds of hashing here), then hashes and submits. Raids are never automatic.` : "Autopilot is off: proofs only run when you press a button below."),
    el("p", { class: "hint" }, matchMedia("(pointer: coarse)").matches ? "On a phone the browser pauses pages you are not looking at, so keep this tab in front while you want proofs done. Close it and nothing runs; the proofs keep getting cheaper, so nothing is lost." : "It keeps working in a background tab, though browsers may run it less often. Close the page and nothing runs; the proofs keep getting cheaper, so nothing is lost."),
    btn(AUTO_ON ? "Turn autopilot off" : "Turn autopilot on", () => { setAutopilot(!AUTO_ON); redraw(); }, AUTO_ON ? "" : "primary")));
  const jobs = await findJobs(S);
  if (!jobs.length) put(main, card("YOUR PROOFS", "", el("p", {}, "Nothing to hash right now. Start a build, or bring an extractor or refinery online, and its job appears here.")));
  for (const job of jobs.sort((a, b) => (b.id === HASH_FOCUS) - (a.id === HASH_FOCUS))) put(main, jobCard(job));
  put(main, el("p", { class: "hint" }, "The Lab only hashes while this page is open. The CLI's ", el("code", {}, "-D 3"), " flag is meant to wait the same way; in structsd v0.23.0 it starts hashing at once (", el("a", { href: "/knowledge/mechanics/hashing" }, "known issue"), ")."));
}

function tryOne() {
  const input = el("input", { value: "5-1BUILD1NONCE", spellcheck: "false", "aria-label": "Hash input" });
  const nonce = el("input", { value: "0", size: "8", inputmode: "numeric", "aria-label": "Nonce" });
  const out = el("pre", { class: "hashline" });
  const go1 = () => { const r = sha256Hex(input.value + nonce.value); set(out, hexZeros(r.hex), `\n${r.zeros} leading zero${r.zeros === 1 ? "" : "s"}: would clear difficulty ≤ ${r.zeros}`); };
  input.oninput = go1; nonce.oninput = go1;
  go1();
  return el("details", {}, el("summary", {}, "Try one hash yourself"), el("div", { class: "row" }, el("label", {}, "input ", input), el("label", {}, "nonce ", nonce), btn("Next nonce", () => { nonce.value = String(Number(nonce.value || 0) + 1); go1(); })), out);
}
function hexZeros(hex, need = 0) {
  const z = hex.match(/^0*/)[0].length;
  return el("span", {}, el("span", { class: z >= need && need ? "zeros ok" : "zeros" }, hex.slice(0, z)), hex.slice(z));
}

function curve(job, h, target) {
  // Difficulty against age, from the start block to well past now.
  const W = 520, Hh = 120, ageReal = h - job.start, ageNow = Math.max(2, ageReal);
  const end = Math.max(ageNow * 1.6, ageFor(Math.max(1, target - 1), job.range) * 1.1, 20);
  const pts = [];
  for (let i = 0; i <= 60; i++) { const age = 2 + (end - 2) * (i / 60); pts.push([age, difficulty(age, job.range)]); }
  const x = (age) => 30 + (W - 40) * (age / end), y = (d) => 10 + (Hh - 30) * (1 - Math.min(d, 64) / 64);
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${Hh}`); svg.setAttribute("class", "curve"); svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `Difficulty falls from 64 as the job ages; now ${difficulty(ageNow, job.range)} at age ${ageNow} blocks.`);
  const add = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text) n.textContent = text; svg.append(n); return n; };
  add("polyline", { points: pts.map(([a, d]) => `${x(a)},${y(d)}`).join(" "), class: "curve-line" });
  add("line", { x1: 30, x2: W - 10, y1: y(target), y2: y(target), class: "curve-target" });
  add("text", { x: W - 12, y: y(target) - 4, "text-anchor": "end", class: "curve-label" }, `target ${target}`);
  const ready = ageFor(target, job.range);
  if (ready <= end) { add("line", { x1: x(ready), x2: x(ready), y1: y(target) - 6, y2: y(target) + 6, class: "curve-target" }); const right = x(ready) > W / 2; add("text", { x: right ? x(ready) - 4 : x(ready) + 4, y: y(target) - 8, "text-anchor": right ? "end" : "start", class: "curve-label" }, `ready at age ${duration(ready)}`); }
  add("text", { x: 2, y: Hh - 18, class: "curve-label" }, "difficulty");
  add("line", { x1: x(ageNow), x2: x(ageNow), y1: 6, y2: Hh - 20, class: "curve-now" });
  add("text", { x: x(ageNow) + 4, y: 18, class: "curve-label" }, `now: ${difficulty(ageReal, job.range)}`);
  add("text", { x: 30, y: Hh - 4, class: "curve-label" }, "age 0");
  add("text", { x: W - 10, y: Hh - 4, "text-anchor": "end", class: "curve-label" }, `${duration(end)}`);
  add("text", { x: 2, y: 14, class: "curve-label" }, "64");
  return svg;
}

function jobCard(job) {
  const key = `${job.kind}:${job.id}`;
  const st = JOB_STATE.get(key) || { target: Math.min(comfortableDifficulty(5), 8) };
  JOB_STATE.set(key, st);
  const now = jobNow(job, S.height);
  const box = card(`${KIND[job.kind].label.toUpperCase()} · ${job.kind === "raid" ? `fleet ${job.id} → ${job.target}` : job.id}`, job.id === HASH_FOCUS ? "teal" : "");
  const targetInput = el("input", { type: "number", min: "1", max: "64", value: String(st.target), size: "3", "aria-label": "Target difficulty" });
  const live = el("div", { class: "live" });
  const out = el("div", { class: "result" });
  const waitFor = Math.max(0, ageFor(st.target, job.range) - now.age);
  put(box, 
    el("p", {}, linkify(job.why)),
    job.blocked ? el("p", { class: "bad" }, job.blocked) : null,
    (() => { const a = AUTO.get(key); if (!a || !AUTO_ON) return null; return el("p", { class: "ok" }, a.status === "running" ? "Autopilot is hashing this now." : a.status === "waiting" ? (a.readyAt > S.height ? `Autopilot will hash this in about ${duration(a.readyAt - S.height)}.` : "Autopilot hashes this on its next check (within 30 seconds).") : a.status === "done" ? "Autopilot finished this." : a.status === "failed" ? `Autopilot failed: ${a.why || "rejected"}` : a.status === "blocked" ? `Autopilot hashes this when it is no longer on hold${a.readyAt > S.height ? ` and difficulty is down to ${comfortableDifficulty(5)}, in about ${duration(a.readyAt - S.height)} at the earliest` : ""}.` : ""); })(),
    kv({
      "Hash input": el("code", {}, job.prefix, el("span", { class: "hint" }, "{nonce}")),
      "Range": `${fmt(job.range)}: how slowly difficulty falls (${job.kind === "raid" ? "the target planet's shield" : job.kind === "build" ? "set by the struct type's buildDifficulty" : `set by the struct type's ${job.kind === "mine" ? "oreMiningDifficulty" : "oreRefiningDifficulty"}`}). Not the difficulty itself.`,
      "Age": `${fmt(now.age)} blocks (${duration(now.age)})`,
      "Difficulty now": el("span", {}, el("strong", {}, String(now.d)), ` → about 16^${now.d} tries ≈ ${seconds(now.expect)} on this machine`),
    }),
    curve(job, S.height, st.target),
    el("div", { class: "row" },
      el("label", {}, "Hash when difficulty ≤ ", targetInput),
      el("span", { class: "hint" }, now.d <= st.target ? "That is now." : `In ${fmt(waitFor)} blocks, about ${duration(waitFor)}.`)),
    el("p", { class: "hint" }, `The CLI line below is meant to wait for difficulty 3 (${duration(ageFor(3, job.range))} of age; in structsd v0.23.0 it starts hashing at once instead); this machine hashes difficulty ${st.target} in seconds, so the Lab can finish after ${duration(ageFor(st.target, job.range))}. Lower targets cost time, higher ones cost computing.`),
    el("div", { class: "row" },
      btn(now.d <= st.target ? "Hash and submit" : "Wait, then hash and submit", async (e) => {
        if (job.blocked && !confirm(job.blocked + " Try anyway?")) return;
        if (job.lastOre && !confirm("This mines your planet's last ore. When it lands, every struct on the planet is destroyed and your fleet is sent away; you then explore a new planet. Continue?")) return;
        st.target = Number(targetInput.value) || st.target;
        e.target.disabled = true;
        try { await doJob(job, st.target, live, out); } finally { e.target.disabled = false; }
      }, "primary"),
      btn("Stop", () => { job.aborted = true; stop(job.prefix); live.append(el("p", {}, "Stopped.")); })),
    live, out,
    elsewhereBox(KIND[job.kind].msg, { [KIND[job.kind].key]: job.id }, { blockStart: job.start, range: job.range, target: job.target }),
  );
  targetInput.onchange = () => { st.target = Number(targetInput.value) || st.target; };
  return box;
}

async function doJob(job, target, live, out) {
  job.aborted = false;
  const key = `${job.kind}:${job.id}`;
  if (AUTO.get(key)?.status === "running") { set(live, el("p", {}, "Autopilot is already hashing this one.")); return; }
  AUTO.set(key, { job, status: "running" });
  const account = loadAccount();
  const lines = { phase: el("p", { class: "big" }), stats: el("p", {}), best: el("pre", { class: "hashline" }), recent: el("pre", { class: "hashline dim" }), odds: el("div", { class: "bar" }, el("div")) };
  live.replaceChildren(...Object.values(lines));
  try {
    const res = await runJob(job, account, target, (r) => {
      if (r.phase === "waiting") {
        lines.phase.textContent = `Waiting: difficulty ${r.d} at block ${fmt(r.height)}. Hashing starts at ${target}. No CPU is used while waiting.`;
      } else if (r.phase === "queued") {
        lines.phase.textContent = `Ready at difficulty ${r.d}. Another proof is using the cores; this one starts when it finishes.`;
      } else if (r.phase === "hashing") {
        lines.phase.textContent = `Hashing at difficulty ${r.d} on ${THREADS} thread${THREADS === 1 ? "" : "s"}…`;
        if (r.tried) {
          const p = 1 - Math.pow(1 - 16 ** -r.d, r.tried);
          lines.stats.textContent = `${fmt(r.tried)} tries in ${seconds(r.ms / 1000)} · ${fmt(Math.round(r.rate))} hashes/s · chance a proof was found by now: ${(p * 100).toFixed(1)}%`;
          lines.odds.firstChild.style.width = `${Math.min(100, p * 100)}%`;
          if (r.best?.bestHex) lines.best.replaceChildren(`best so far, nonce ${r.best.bestNonce} (${r.best.best} zeros):\n`, hexZeros(r.best.bestHex, r.d));
          lines.recent.textContent = "recent tries:\n" + r.recent.map((x) => `${String(x.nonce).padStart(10)}  ${x.hex}`).join("\n");
        }
      } else if (r.phase === "found") {
        lines.phase.textContent = `Found it: nonce ${r.nonce}, about ${fmt(Number(r.nonce) + 1)} tries across ${THREADS} threads (${seconds(r.ms / 1000)}). On average difficulty ${r.d} takes about ${fmt(16 ** r.d)} tries.`;
        lines.best.replaceChildren(`proof (${r.zeros} zeros, needed ${r.d}):\n`, hexZeros(r.hex, r.d));
        lines.stats.textContent = `Checked again here: sha256("${job.prefix}${r.nonce}") = the proof, and it clears the chain's difficulty now (${r.chainD}).`;
      } else if (r.phase === "sending") {
        lines.recent.textContent = "Submitting the complete message with the proof and nonce…";
      }
    });
    AUTO.set(key, { job, status: res.code === 0 ? "done" : "failed", res });
    if (res.code === 0) {
      set(out, el("p", { class: "ok" }, `✓ Accepted in block ${fmt(res.height)}. Transaction `, idLink(res.txhash), "."), job.kind === "mine" ? el("p", {}, "You mined 1 ore. It is stealable until it is refined. The planet's mine clock restarts now.") : job.kind === "refine" ? el("p", {}, "1 ore became 1 g of Alpha in your vault. The refine clock restarts now.") : job.kind === "build" ? el("p", {}, "The struct is built and comes online if you have the power.") : null);
      forget(); await refresh(); renderChrome();
    } else {
      set(out, el("p", { class: "bad" }, `✗ Rejected: ${res.codespace || ""} code ${res.code}`), el("pre", {}, res.raw_log || ""), lessonCard(explain(res.raw_log, res.code, res.codespace)));
    }
  } catch (e) {
    AUTO.delete(key);
    set(out, el("p", { class: "bad" }, e.message), e.message === "Stopped." ? null : lessonCard(explain(e.message, errorCode(e))));
  }
}

// Raid statuses in plain words (knowledge/mechanics/defense.md).
const RAID_SAYS = {
  initiated: "A raider's fleet arrived. Mining and refining pause until it leaves.",
  shieldsVulnerable: "The defender's shields are down; the raider's proof clock is running.",
  ongoing: "The defender restored shields mid-raid; the raid cannot complete.",
  raidSuccessful: "The raider took all stored ore. Nothing else.",
  attackerDefeated: "The raider's Command Ship was destroyed; their fleet went home.",
  attackerRetreated: "The raider withdrew.",
  demilitarized: "There were no defenders to resolve against.",
};
const RAID_LABEL = { initiated: "Raider arrived", shieldsVulnerable: "Shields down", ongoing: "Shields restored", raidSuccessful: "Raid succeeded", attackerDefeated: "Raider defeated", attackerRetreated: "Raider withdrew", demilitarized: "No defenders" };
const raidSays = (st) => el("span", {}, el("strong", {}, RAID_LABEL[st] || String(st || "")), RAID_SAYS[st] ? el("span", { class: "hint" }, " — " + RAID_SAYS[st]) : "");

// Your defense: who protects your Command Ship, and what blocking means (knowledge/mechanics/combat.md).
async function defenseCard() {
  const cs = commandShip();
  const box = card("YOUR DEFENSE", "");
  if (!cs) { put(box, el("p", {}, "You have no Command Ship to defend.")); return box; }
  const rec = await lcdOr(`/structs/struct/${cs.Struct.id}`);
  const defenders = (rec?.structDefenders || []).map((d) => d.defendingStructId || d.structId || d).filter((x) => typeof x === "string");
  put(box, el("p", {}, "Your Command Ship ", idLink(cs.Struct.id), ` stands in ${cs.Struct.operatingAmbit}. ${defenders.length ? `${defenders.length} struct${defenders.length === 1 ? "" : "s"} defend it: ` : "Nothing defends it yet."}`, defenders.map((x, i) => [i ? ", " : "", idLink(x)])),
    el("ul", {},
      el("li", {}, "Only fleet ships can defend. A defender in the same ", term("ambit"), " can take hits in its place (block), and counter-attack."),
      el("li", {}, "A defender in another ambit cannot block, but still counter-attacks when its weapons reach the attacker's ambit."),
      el("li", {}, "To assign a defender, use \"Defend your Command Ship\" in Send. It costs 1 ", term("charge"), ".")),
    el("a", { href: "/knowledge/mechanics/combat" }, "Combat explained"));
  return box;
}

// ------------------------------------------------------------------ combat: attacks, raid targets, Command Ship moves
// Guided weapons are "smart", unguided are "ballistic". Signal Jamming evades guided weapons;
// Defensive Maneuver evades unguided ones; armour takes damage off each hit (knowledge/mechanics/combat.md).
const ATTACK = "/structs.structs.MsgStructAttack";
const CONTROL = { guided: "guided (smart)", unguided: "unguided (ballistic)" };
const pct = (n, d) => (Number(d) > 0 ? Math.round((100 * Number(n)) / Number(d)) : 0);
function weaponOf(t, sys) {
  if (!t || Number(t[`${sys}Damage`] || 0) <= 0 || t[sys] === "noActiveWeaponry") return null;
  return { sys, control: t[`${sys}Control`], ambits: Number(t[`${sys}Ambits`] || 0), shots: Number(t[`${sys}Shots`] || 1), damage: Number(t[`${sys}Damage`] || 0), charge: Number(t[`${sys}Charge`] || 0), piercing: !!t[`${sys}ArmourPiercing`] };
}
const weaponsOf = (t) => ["primaryWeapon", "secondaryWeapon"].map((k) => weaponOf(t, k)).filter(Boolean);
function defenseWords(t) {
  if (!t) return "unknown";
  const d = t.unitDefenses;
  if (d === "signalJamming") return `Signal Jamming: evades guided (smart) weapons ${pct(t.guidedDefensiveSuccessRateNumerator, t.guidedDefensiveSuccessRateDenominator)}% of the time`;
  if (d === "defensiveManeuver") return `Defensive Maneuver: evades unguided (ballistic) weapons ${pct(t.unguidedDefensiveSuccessRateNumerator, t.unguidedDefensiveSuccessRateDenominator)}% of the time`;
  if (d === "armour") return `Armour: takes ${t.attackReduction || 1} less damage per hit, unless the weapon is armour-piercing`;
  if (d === "stealthMode") return "Stealth: while hidden, only reachable from its own ambit";
  if (d === "indirectCombatModule") return "Indirect combat: its own attacks cannot be countered";
  return d && d !== "noUnitDefenses" ? words(d) : "none";
}
/** How often this weapon is evaded by this target's defense, in percent (0 when it is not). */
function evadeOdds(w, t) {
  if (!t) return 0;
  if (t.unitDefenses === "signalJamming" && w.control === "guided") return pct(t.guidedDefensiveSuccessRateNumerator, t.guidedDefensiveSuccessRateDenominator);
  if (t.unitDefenses === "defensiveManeuver" && w.control === "unguided") return pct(t.unguidedDefensiveSuccessRateNumerator, t.unguidedDefensiveSuccessRateDenominator);
  return 0;
}
/** Why this weapon cannot hit this target, or null. Reach 32 means the attacker's own ambit. */
function cannotHit(w, attacker, target) {
  const mask = w.ambits & 32 ? w.ambits | (AMBIT_BIT[attacker.Struct.operatingAmbit] || 0) : w.ambits;
  if (!target.structAttributes?.isBuilt) return "Still building: it can't be attacked yet";
  if (!(mask & (AMBIT_BIT[target.Struct.operatingAmbit] || 0))) return `This weapon can't reach ${target.Struct.operatingAmbit}`;
  if (target.structAttributes?.isHidden && target.Struct.operatingAmbit !== attacker.Struct.operatingAmbit) return "Hidden: only reachable from its own ambit";
  return null;
}
/** Everyone else's structs where your fleet is: the planet's structs, its owner's fleet if home, and visiting fleets. */
async function targetsAt(loc) {
  const me = S.account.playerId;
  const planet = loc === S.player.Player.planetId ? S.planet : await lcdOr(`/structs/planet/${loc}`);
  if (!planet?.Planet) return [];
  const P = planet.Planet;
  const fleetIds = new Set([P.locationListStart, P.locationListLast].filter(Boolean));
  if (P.owner && P.owner !== me) { const o = await lcdOr(`/structs/player/${P.owner}`); if (o?.Player?.fleetId) fleetIds.add(o.Player.fleetId); }
  fleetIds.delete(S.fleet?.Fleet.id);
  const fleets = (await Promise.all([...fleetIds].map((f) => lcdOr(`/structs/fleet/${f}`)))).filter((f) => f?.Fleet && f.Fleet.locationId === loc);
  const ids = new Set();
  for (const a of AMBIT_ORDER) for (const id of P[a] || []) if (id) ids.add(id);
  for (const f of fleets) { if (f.Fleet.commandStruct) ids.add(f.Fleet.commandStruct); for (const a of AMBIT_ORDER) for (const id of f.Fleet[a] || []) if (id) ids.add(id); }
  return (await structsOf([...ids])).filter((s) => s.Struct.owner !== me && !s.structAttributes?.isDestroyed);
}
const EVADED_BY = { signalJamming: "its Signal Jamming", defensiveManeuver: "its Defensive Maneuver", stealthMode: "its stealth" };
/** The chain's EventAttack, read back as sentences: hit, evaded (and by what), blocked, countered. */
function attackOutcome(res) {
  const ev = (res?.events || []).find((e) => e.type === "structs.structs.EventAttack");
  const raw = ev?.attributes?.find((a) => a.key === "eventAttackDetail")?.value;
  let d = null;
  try { d = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { d = null; }
  if (!d) return el("p", { class: "hint" }, "The chain did not report the attack's details here; open the transaction to see its events.");
  const shots = d.eventAttackShotDetail || [];
  const counters = [];
  const lines = shots.map((s, i) => {
    for (const c of s.eventAttackDefenderCounterDetail || []) counters.push(c);
    const who = el("span", {}, `Shot ${i + 1} at `, idLink(s.targetStructId), ": ");
    if (s.evaded) {
      const cause = EVADED_BY[s.evadedCause] || (/planet/i.test(s.evadedCause || "") ? "the planet's defenses (a Jamming Satellite evades guided weapons aimed at planet structs)" : words(s.evadedCause));
      return el("li", {}, who, el("strong", { class: "bad" }, "evaded"), ` by ${cause}.`,
        s.evadedCause === "signalJamming" ? " Signal Jamming dodges guided (smart) weapons: an unguided (ballistic) weapon, like a Tank's, gets through." : s.evadedCause === "defensiveManeuver" ? " Defensive Maneuver dodges unguided (ballistic) weapons: try a guided (smart) one." : "");
    }
    if (s.blocked) return el("li", {}, who, el("strong", {}, "blocked"), " by ", idLink(s.blockedByStructId), ", a defender in the same ambit, which took the hit instead.");
    return el("li", {}, who, Number(s.damageDealt) > 0 ? el("strong", { class: "ok" }, "hit") : "missed",
      Number(s.damage) > 0 ? ` — ${s.damage} damage, health ${s.targetHealthBefore} → ${s.targetHealthAfter}` : "",
      s.targetDestroyed ? el("strong", {}, ", destroyed") : "", s.targetCountered ? `; it countered for ${s.targetCounteredDamage}` : "", ".");
  });
  return el("div", { class: "card" },
    el("h4", { class: "label" }, "WHAT HAPPENED"),
    el("ul", {}, lines, counters.map((c) => el("li", {}, "A defender countered: ", ...linkify(Object.entries(c).filter(([, v]) => v && v !== "0" && v !== false).map(([k, v]) => `${words(k)} ${v}`).join(", ")), "."))),
    el("p", {}, "Your ship ", idLink(d.attackerStructId), `: health ${d.attackerHealthBefore} → ${d.attackerHealthAfter}`, Number(d.attackerHealthAfter) < Number(d.attackerHealthBefore) ? " (counter-attacks hit it)." : "."),
    el("details", { class: "raw" }, el("summary", {}, "The attack event"), el("pre", {}, ...linkify(pretty(d)))));
}
async function attackCard() {
  const box = card("ATTACK", "");
  const F = S.fleet?.Fleet;
  if (!F) return put(box, el("p", {}, "No fleet yet: explore a planet first."));
  const me = S.account.playerId;
  const attackers = S.structs.filter((s) => s.Struct.locationType === "fleet" && s.Struct.owner === me && s.structAttributes?.isOnline && weaponsOf(S.types[s.Struct.type]).length);
  put(box, el("p", {}, "Your ships attack structs where your fleet is now (", ...linkify(F.locationId), fleetHome() ? ", your planet" : "", "). A shot can be ", el("strong", {}, "evaded"), " by the target's defense, ", el("strong", {}, "blocked"), " by a defender in the same ", term("ambit"), ", or answered with a counter-attack. Attacks cost ", term("charge"), ". ", el("a", { href: "/knowledge/mechanics/combat" }, "Combat explained")));
  if (!attackers.length) return put(box, el("p", { class: "hint" }, "You have no online ship with a weapon. Build one in Your fleet: a Tank (unguided, land) or a Starfighter (guided, space)."));
  const targets = await targetsAt(F.locationId);
  const pickA = el("select", { "aria-label": "Attacking ship" }, attackers.map((s) => el("option", { value: s.Struct.id }, `${s.Struct.id} · ${typeName(s)} · in ${s.Struct.operatingAmbit}`)));
  const pickW = el("select", { "aria-label": "Weapon" });
  const info = el("p", { class: "hint" });
  const rows = el("div");
  const out = el("div", { class: "result" });
  const draw = (keepWeapon) => {
    const a = attackers.find((s) => s.Struct.id === pickA.value) || attackers[0];
    const ws = weaponsOf(S.types[a.Struct.type]);
    const prev = keepWeapon ? pickW.value : "";
    pickW.replaceChildren(...ws.map((w) => el("option", { value: w.sys, selected: w.sys === prev }, `${w.sys === "primaryWeapon" ? "Primary" : "Secondary"}: ${CONTROL[w.control] || w.control}, reaches ${reach(w.ambits)}`)));
    const w = ws.find((x) => x.sys === pickW.value) || ws[0];
    set(info, `${w.shots} shot${w.shots === 1 ? "" : "s"} × ${w.damage} damage, ${CONTROL[w.control] || w.control}${w.piercing ? ", armour-piercing" : ""}. Costs ${w.charge} charge; you have ${charge()}.`);
    set(rows, targets.length ? table(["Target", "Owner", "Ambit", "Health", "Its defense", ""], targets.map((s) => {
      const tt = S.types[s.Struct.type];
      const why = cannotHit(w, a, s), odds = evadeOdds(w, tt);
      const p = { operatingStructId: a.Struct.id, targetStructId: [s.Struct.id], weaponSystem: w.sys };
      return [el("span", {}, idLink(s.Struct.id), " ", tt?.type || ""), idLink(s.Struct.owner), s.Struct.operatingAmbit, `${s.structAttributes?.health ?? "?"} / ${tt?.maxHealth ?? "?"}`,
        el("span", {}, defenseWords(tt), odds ? el("strong", { class: "bad" }, ` — evades this weapon ${odds}% of the time`) : ""),
        why ? el("span", { class: "hint" }, why) : el("div", { class: "row" }, btn("Check", () => send(ATTACK, p, out, { really: false })), btn("Attack", () => send(ATTACK, p, out, { after: (res) => put(out, attackOutcome(res)) }), "primary"))];
    })) : el("p", { class: "hint" }, fleetHome() ? "Nothing to attack here: no one else's structs are at your planet. Find a raid target below, or move your fleet to another planet." : "No one else's structs are here."));
  };
  pickA.onchange = () => draw(false);
  pickW.onchange = () => draw(true);
  draw(false);
  return put(box, el("div", { class: "row" }, el("label", { class: "field" }, "Attacker", pickA), el("label", { class: "field" }, "Weapon", pickW)), info, rows,
    el("p", { class: "hint" }, "Check simulates the attack; nothing is sent. Planet structs are guarded by the planet's defenses too (a Planetary Defense Cannon fires back; a Jamming Satellite evades guided weapons)."), out);
}

// Find a raid target: players whose fleet is away or who have no Command Ship, and who hold stored ore.
let RAID_SCAN = null;
async function scanRaidTargets(status) {
  const me = S.account.playerId;
  const fleets = [];
  let key = "";
  for (let page = 0; page < 50; page++) {
    set(status, `Reading every fleet on the chain… ${fmt(fleets.length)}`);
    const r = await lcd(`/structs/fleet?pagination.limit=1000${key ? `&pagination.key=${encodeURIComponent(key)}` : ""}`);
    fleets.push(...(r.Fleet || []));
    key = r.pagination?.next_key;
    if (!key) break;
  }
  const cands = fleets.filter((f) => f.owner !== me && (f.status !== "onStation" || !f.commandStruct));
  const rows = [];
  for (let i = 0; i < cands.length; i += 6) {
    set(status, `Checking ${fmt(Math.min(i + 6, cands.length))} of ${fmt(cands.length)} players whose fleet is away or has no Command Ship…`);
    const recs = await Promise.all(cands.slice(i, i + 6).map((f) => lcdOr(`/structs/player/${f.owner}`).then((p) => ({ f, p }))));
    for (const { f, p } of recs) { const ore = Number(p?.gridAttributes?.ore || 0); if (p?.Player?.planetId && ore > 0) rows.push({ f, p, ore }); }
  }
  // A planet takes one visiting fleet at a time: say when one is already there.
  await Promise.all(rows.map(async (r) => { const pl = await lcdOr(`/structs/planet/${r.p.Player.planetId}`); r.visitor = pl?.Planet?.locationListStart || ""; }));
  RAID_SCAN = { at: Date.now(), rows: rows.sort((a, b) => b.ore - a.ore), fleets: fleets.length, checked: cands.length };
}
function raidFinderCard() {
  const status = el("p", { class: "hint" }, "");
  const out = el("div");
  const F = S.fleet?.Fleet;
  const draw = () => {
    if (!RAID_SCAN) return;
    set(out, RAID_SCAN.rows.length ? table(["Player", "Planet", "Stored ore", "Why it's raidable", "Visitor slot", ""], RAID_SCAN.rows.map((r) => {
      const planetId = r.p.Player.planetId;
      return [idLink(r.p.Player.id), idLink(planetId), `${r.ore} ore`, r.f.status !== "onStation" ? el("span", {}, "fleet away at ", ...linkify(r.f.locationId)) : "no Command Ship",
        r.visitor ? el("span", { class: "bad" }, "taken by ", idLink(r.visitor)) : "free",
        F && !r.visitor && F.locationId !== planetId ? btn("Send your fleet", () => openSend("/structs.structs.MsgFleetMove", { fleetId: F.id, destinationLocationId: planetId }, `Raid ${planetId}. Your own planet is raidable while you are away${storedOre() > 0 ? `, and you hold ${storedOre()} ore` : ""}. Once you arrive, the raid proof appears in Hashing.`)) : ""];
    })) : el("p", {}, "No raidable planet holds stored ore right now. Raidable players come and go: scan again later."),
    el("p", { class: "hint" }, `Read ${fmt(RAID_SCAN.fleets)} fleets and checked ${fmt(RAID_SCAN.checked)} players at ${new Date(RAID_SCAN.at).toLocaleTimeString()}. Not found by this scan: players whose Command Ship is home but offline; open a player to scout them. Any of this can change before you arrive.`));
  };
  draw();
  return card("FIND A RAID TARGET", "",
    el("p", {}, "A raid succeeds only while the target's fleet is away or they have no Command Ship (or it is offline), and it takes only their stored ore. This reads every fleet on the chain, then keeps the raidable players who hold ore. It takes a couple of hundred chain requests, so it runs only when you ask."),
    el("div", { class: "row" }, btn(RAID_SCAN ? "Scan again" : "Scan the galaxy", async (e) => {
      e.target.disabled = true;
      try { await scanRaidTargets(status); set(status, ""); draw(); } catch (err) { set(status, "The scan failed: " + err.message); }
      e.target.disabled = false;
    }, "primary")), status, out);
}

/** Move the Command Ship to another ambit: the only struct that can (knowledge/mechanics/combat.md). */
function commandMoveRow(cs) {
  if (!cs?.structAttributes?.isBuilt || cs.structAttributes?.isDestroyed) return null;
  const now = cs.Struct.operatingAmbit;
  const pick = el("select", { "aria-label": "New ambit for the Command Ship" }, AMBIT_ORDER.filter((a) => a !== now).map((a) => el("option", { value: a }, a)));
  const out = el("div", { class: "result" });
  const cost = Number(S.types["1"]?.moveCharge || 0);
  return el("div", {},
    el("div", { class: "row" }, `Move the Command Ship from ${now} to `, pick,
      btn("Check", () => send("/structs.structs.MsgStructMove", { structId: cs.Struct.id, locationType: 9, ambit: AMBITS[pick.value], slot: "0" }, out, { really: false })),
      btn("Move it", () => send("/structs.structs.MsgStructMove", { structId: cs.Struct.id, locationType: 9, ambit: AMBITS[pick.value], slot: "0" }, out, { after: () => redraw() }), "primary")),
    el("p", { class: "hint" }, `Its weapon hits only the ambit it stands in, so move it to fight there. Only defenders in its new ambit can block for it; the others still counter-attack. Costs ${cost} `, term("charge"), "."), out);
}

// ------------------------------------------------------------------ area: war
async function renderWar(main) {
  await fresh(); renderChrome();
  const r = raidable();
  const F = S.fleet?.Fleet;
  put(main, card("YOUR EXPOSURE", r.yes ? "red" : "teal",
    el("p", { class: "big" }, r.yes ? "Your planet can be raided now." : "Your planet cannot be raided now."),
    el("p", {}, r.why, " A ", term("raid"), ` would take your ${storedOre()} stored ore and nothing else.`),
    F ? kv({ "Fleet": idLink(F.id), "Where": el("span", {}, linkify(`${F.locationType} ${F.locationId}`), fleetHome() ? " (home)" : " (away)"), "Status": F.status === "onStation" ? "on station (home)" : F.status, "Command Ship": F.commandStruct ? idLink(F.commandStruct) : "none" }) : el("p", {}, "No fleet yet: explore a planet first."),
    F ? el("p", { class: "warn" }, "Sending your fleet away leaves your own planet raidable while it is gone.") : null,
    F ? el("details", {}, el("summary", {}, "How a raid works, before you move"), el("ul", {},
      el("li", {}, "A raid can only complete while the target's fleet is away, or its Command Ship is offline or destroyed. Check the player in the Inspector first: it says whether they are raidable."),
      el("li", {}, "Each planet takes one visiting fleet at a time; a full one refuses the move."),
      el("li", {}, "Once you arrive, the raid proof appears in Hashing. Autopilot never raids: you start it yourself."),
      el("li", {}, "A successful raid takes all of the target's stored ore, and nothing else."))) : null,
    F ? el("div", { class: "row" }, fleetHome() ? null : btn("Bring the fleet home", () => openSend("/structs.structs.MsgFleetMove", { fleetId: F.id, destinationLocationId: S.player.Player.planetId }, "Brings your Command Ship home. Moving a fleet costs no charge."), "primary"),
      btn("Move the fleet…", () => openSend("/structs.structs.MsgFleetMove", { fleetId: F.id, destinationLocationId: "" }, `Name a planet. Your own planet is raidable while the fleet is away. ${storedOre() > 0 ? `You hold ${storedOre()} ore: a raider could take all of it.` : "You hold no ore right now."}`))) : null));
  const [atRisk, raids, mine] = await Promise.all([
    apiData(`/player/power/at-risk?limit=15`),
    apiData(`/planet-raid/all/page/1?limit=15`),
    apiData(`/planet-activity/player/${S.account.playerId}/page/1?category=raid_status&limit=20`),
  ]);
  put(main, card("RAIDS THAT TOUCHED YOU", "", mine == null ? el("p", { class: "warn" }, "The guild's API did not answer; raid history is unknown right now.") : Array.isArray(mine) && mine.length ? table(["Block", "Planet", "Status"], mine.map((r) => { const d = r.detail_json || (() => { try { return JSON.parse(r.detail); } catch { return {}; } })(); return [fmt(r.block_height), idLink(r.planet_id), raidSays(d?.status || d?.raidStatus || d?.raid_status || "")]; })) : el("p", { class: "hint" }, "No raid has touched your planet."), el("p", { class: "hint" }, "Rows from planet activity, category raid_status."), btn("Watch your planet live", () => { go("stream"); setTimeout(() => { const sub = $("#lab-subject"); if (sub && S?.player?.Player.planetId) { sub.value = `structs.planet.${S.player.Player.planetId}.*`; [...document.querySelectorAll("button")].find((b) => b.textContent === "Listen")?.click(); } }, 100); })), await defenseCard(), await attackCard(), raidFinderCard());
  put(main, 
    card("LOWEST HEADROOM", "", el("p", { class: "hint" }, "From the Guild API, lowest headroom first; negative headroom means load is over capacity. A player who goes offline cannot act; whether their planet is raidable depends on their Command Ship. Open one to check."), Array.isArray(atRisk) ? table(["Player", "Name", "Headroom", ""], atRisk.map((r) => [idLink(r.player_id || r.id), r.username || "—", watts(r.margin_p), Number(r.margin_p) < 0 ? el("span", { class: "bad" }, "over capacity") : "ok"])) : el("p", { class: "hint" }, "Unavailable."), rawBlock("Raw", "GET /api/player/power/at-risk", atRisk)),
    card("RAIDS ACROSS THE GALAXY", "", Array.isArray(raids) && raids.length ? table(["Planet", "Raiding fleet", "Outcome", "Ore taken", "When"], raids.map((r) => [idLink(r.planet_id), idLink(r.fleet_id), r.status === "raidSuccessful" && Number(r.seized_ore) === 0 ? el("span", {}, el("strong", {}, "Raid succeeded"), el("span", { class: "hint" }, " — the defender held no stored ore, so nothing was taken.")) : raidSays(r.status), String(r.seized_ore ?? ""), r.updated_at ? new Date(String(r.updated_at).replace(" ", "T").replace(/\+00$/, "Z")).toLocaleString() : ""])) : el("p", { class: "hint" }, "No raids listed."), rawBlock("Raw", "GET /api/planet-raid/all/page/1", raids)),
  );
}

// ------------------------------------------------------------------ area: economy
const ACCESS = { openMarket: "anyone", guildMarket: "only players it has given access", closedMarket: "no one: paused, owner included" };
/* Who may open an agreement with a guild-market provider. The chain checks
 * PermProviderOpen (bit 18) on the provider: its owner, the owner of the guild
 * that owns it, a direct grant, or a guild-rank grant that covers your rank
 * (x/structs/keeper/provider_cache.go CanOpenAgreement, permissions_context.go
 * PermissionCheck). Being in the provider's guild is not enough on its own. */
const PERM_PROVIDER_OPEN = 262144;
const OPEN_ACCESS = new Map();
function canOpenWith(providerId) {
  if (!OPEN_ACCESS.has(providerId)) OPEN_ACCESS.set(providerId, (async () => {
    const me = S.account.playerId, P = S.player.Player;
    const prov = (await lcdOr(`/structs/provider/${providerId}`))?.Provider;
    if (!prov) return { ok: null, why: "The chain did not return this provider, so access is unknown." };
    if (prov.owner === me) return { ok: true, why: "You own this provider, so you may buy from it." };
    if (String(prov.owner || "").startsWith("0-")) {
      const g = (await lcdOr(`/structs/guild/${prov.owner}`))?.Guild;
      if (g?.owner === me) return { ok: true, why: "You own the guild that owns this provider, so you may buy from it." };
    }
    const direct = (await lcdOr(`/structs/permission/${providerId}@${me}`))?.permissionRecord;
    if (Number(direct?.value || 0) & PERM_PROVIDER_OPEN) return { ok: true, why: "You hold a direct grant to buy from this provider." };
    if (P.guildId) {
      const res = await lcdOr(`/structs/guild_rank_permission/object/${providerId}/guild/${P.guildId}`);
      const slot = (res?.guild_rank_permission_records || res?.guildRankPermissionRecords || []).find((x) => Number(x.permissions) & PERM_PROVIDER_OPEN);
      const rank = Number(P.guildRank || 0);
      if (slot && Number(slot.rank) > 0 && rank > 0 && Number(slot.rank) >= rank) return { ok: true, why: `Your guild's rank ${slot.rank} or more senior may buy from this provider, and you are rank ${rank}.` };
      if (slot) return { ok: false, why: `Only your guild's rank ${slot.rank} or more senior may buy from this provider; you are rank ${rank || "unknown"}. The chain would refuse the agreement.`, owner: prov.owner };
    }
    return { ok: false, why: "You have no access to this provider: it sells only to players it has given access, by ownership, a direct grant or a guild rank. The chain would refuse the agreement.", owner: prov.owner };
  })());
  return OPEN_ACCESS.get(providerId);
}
/** Where your power comes from and where it goes (knowledge/mechanics/energy.md). */
function powerCard() {
  const p = S.power || {}, g = S.player.gridAttributes || {};
  const own = Number(p.capacity_p ?? g.capacity ?? 0), share = Number(p.connection_capacity_p ?? g.connectionCapacity ?? 0);
  const base = 25000; // PlayerPassiveDraw: every player draws 25 W
  const rows = S.structs.filter((x) => x.structAttributes?.isOnline || !x.structAttributes?.isBuilt).map((x) => {
    const t = S.types[x.Struct.type];
    const draw = x.structAttributes?.isOnline ? Number(t?.passiveDraw || 0) : Number(t?.buildDraw || 0);
    return [idLink(x.Struct.id), t?.type || "", x.structAttributes?.isOnline ? "online" : "building", watts(draw), x.structAttributes?.isOnline ? btn("Deactivate", () => openSend("/structs.structs.MsgStructDeactivate", { structId: x.Struct.id }, deactivateWhy(x.Struct.id))) : ""];
  });
  const pw = powerNumbers();
  return card("YOUR POWER", pw.margin < 0 ? "red" : "teal",
    el("p", { class: "big" }, `${watts(pw.capacity)} `, term("capacity"), ` · ${watts(pw.load)} `, term("load"), ` · `, el("button", { class: "id", type: "button", onclick: () => go("economy") }, watts(pw.margin)), " ", term("headroom")),
    kv({ "Your own capacity (from infusing)": watts(own), "Your share of substation ": el("span", {}, watts(share), S.player.Player.substationId ? el("span", {}, " from ", idLink(S.player.Player.substationId)) : ""), "Every player's base draw": watts(base) }),
    table(["Struct", "Type", "State", "Draws", ""], rows),
    el("p", {}, pw.margin < 0 ? el("strong", { class: "bad" }, "Load is over capacity: you are offline and cannot act. ") : "", "When you run short: deactivate structs you don't need (no charge), infuse Alpha into a reactor (1 g ≈ 1 kW, 96% of it yours), or ask whoever runs your substation to route more power into it (an allocation): infusing a reactor raises only your own capacity, never anyone else's share."),
    el("a", { href: "/knowledge/mechanics/energy" }, "How energy works"));
}
/** Grams typed by a person, as ualpha (1 g = 1,000,000 ualpha). */
const toUalpha = (g) => String(Math.round(Number(g) * 1e6));
/** Infuse Alpha from your vault into your guild's primary reactor: reversible, ~96% of the power is yours. */
async function reactorInfuseBox() {
  const guild = S.account.guildId && (await lcdOr(`/structs/guild/${S.account.guildId}`));
  const rid = guild?.Guild?.primaryReactorId;
  const reactor = rid && (await lcdOr(`/structs/reactor/${rid}`));
  const val = reactor?.Reactor?.validator;
  if (!val) return el("p", { class: "hint" }, "Your guild has no primary reactor the Lab can find, so there is nothing to infuse into here.");
  const have = vaultUalpha() / 1e6;
  const amount = el("input", { type: "number", min: "0.000001", step: "any", value: have >= 1 ? "1" : have > 0 ? String(have) : "1", "aria-label": "Grams of Alpha to infuse", size: "8" });
  const out = el("div", { class: "result" });
  const payload = () => ({ delegatorAddress: "", validatorAddress: val, amount: { denom: "ualpha", amount: toUalpha(amount.value) }, ownerId: "" });
  return el("div", {},
    el("h4", { class: "label" }, "INFUSE YOUR GUILD'S REACTOR"),
    el("p", {}, "Into ", idLink(rid), ` (commission ${Math.round(Number(reactor.Reactor.defaultCommission || 0.04) * 100)}%). Paid from your vault, which holds ${grams(vaultUalpha())}. You can take it back later with a defusion, after a cooldown.`),
    el("div", { class: "row" }, el("label", { class: "field" }, "Grams", amount), btn("Check", () => send("/structs.structs.MsgReactorInfuse", payload(), out, { really: false })), btn("Infuse", () => send("/structs.structs.MsgReactorInfuse", payload(), out, { after: () => redraw() }), "primary")),
    vaultUalpha() === 0 ? el("p", { class: "hint" }, "Your vault is empty: refine ore first (Hashing finishes the refine).") : null,
    el("p", { class: "hint" }, "A reactor holding more than 30% of all stake refuses more (code 1613). Spreading Alpha over several reactors earns a diversity bonus of up to 50%. ", el("a", { href: "/knowledge/mechanics/energy" }, "Infusion in detail")),
    out);
}
/** Fuel a Field Generator (or larger generator): 2 kW per gram or more, but the Alpha is gone for good. */
function generatorBox() {
  const gens = S.structs.filter((x) => x.Struct.owner === S.account.playerId && Number(S.types[x.Struct.type]?.generatingRate || 0) > 0 && !x.structAttributes?.isDestroyed);
  if (!gens.length) return el("p", { class: "hint" }, "You have no generator. A Field Generator (build it on land or water in Your planet) gives 2 kW per gram, but the Alpha you put in can never be taken back.");
  return el("div", {}, el("h4", { class: "label" }, "FUEL YOUR GENERATOR"), gens.map((g) => {
    const t = S.types[g.Struct.type];
    const amount = el("input", { type: "number", min: "0.000001", step: "any", value: "1", "aria-label": `Grams of Alpha for ${g.Struct.id}`, size: "8" });
    const out = el("div", { class: "result" });
    const payload = () => ({ structId: g.Struct.id, infuseAmount: `${toUalpha(amount.value)}ualpha` });
    return el("div", {},
      el("p", {}, idLink(g.Struct.id), ` ${t.type}: ${t.generatingRate} kW per gram, all of it yours. `, el("strong", { class: "bad" }, "This cannot be undone."), " If the generator is destroyed in combat, its fuel is lost; if you leave the planet, it stays behind.", g.structAttributes?.isBuilt ? "" : " It is still being built."),
      el("div", { class: "row" }, el("label", { class: "field" }, "Grams", amount), btn("Check", () => send("/structs.structs.MsgStructGeneratorInfuse", payload(), out, { really: false })),
        btn("Fuel it", () => { if (confirm(`Burn ${amount.value} g of Alpha in ${g.Struct.id}? It cannot be taken back.`)) send("/structs.structs.MsgStructGeneratorInfuse", payload(), out, { after: () => redraw() }); }, "danger")),
      out);
  }));
}
async function renderEconomy(main) {
  await fresh(); renderChrome();
  const pid = S.account.playerId;
  const [player, ledger, market, infusion, bank] = await Promise.all([
    apiData(`/player/${pid}`), apiData(`/ledger/player/${pid}/page/1?limit=25`), apiData(`/provider/market`), apiData(`/infusion/player/${pid}`),
    lcdOr(`/cosmos/bank/v1beta1/balances/${S.account.address}`),
  ]);
  const rows = Array.isArray(market) ? [...market].sort((a, b) => Number(a.alpha_equivalent_rate_p ?? Infinity) - Number(b.alpha_equivalent_rate_p ?? Infinity)) : [];
  const onKey = Number((bank?.balances || []).find((b) => b.denom === "ualpha")?.amount || 0);
  const fuel = Number(infusion?.fuel_p || 0);
  put(main,
    powerCard(),
    card("YOUR VAULT", "teal",
      el("p", { class: "big" }, grams(vaultUalpha()), " of ", term("alpha", "Alpha"), " in your ", term("vault")),
      el("p", {}, "Alpha lives in your vault, not on your key. Agreements, infusions and guild actions pay from the vault."),
      kv({ "On your key": `${grams(onKey)} (pays nothing in the game)`, "Spendable in the vault (Guild API)": player?.spendable_alpha_p != null ? grams(player.spendable_alpha_p) : "unknown", "Vault address": player?.vault_address || "unknown" })),
    card("THE ENERGY MARKET", "", el("p", {}, term("provider", "Providers"), " sell power from their substations. An ", term("agreement"), " costs ", el("code", {}, "capacity (mW) × rate × duration (blocks)"), ", paid up front from the buyer's vault, in the provider's own token. Cheapest first."),
      rows.length ? table(["Provider", "Rate per mW per block", "Capacity", "Duration", "Who can buy"], rows.map((r) => [idLink(r.id), `${r.rate_amount} ${r.rate_denom}`, `${watts(r.capacity_minimum)}–${watts(r.capacity_maximum)}`, `${fmt(r.duration_minimum)}–${fmt(r.duration_maximum)} blocks`, el("span", {}, ACCESS[r.access_policy] || r.access_policy)])) : el("p", { class: "hint" }, "No providers listed."),
      rows.length ? costCalculator(rows.filter((r) => r.access_policy !== "closedMarket")) : null,
      rawBlock("Raw", "GET /api/provider/market", market),
      el("p", { class: "hint" }, term("uguild", "uguild"), " tokens are a guild's own currency. ", el("a", { href: "/knowledge/economy/energy-market" }, "How the energy market works"))),
    card("YOUR INFUSION", "", fuel > 0
        ? kv({ "Reactor": linkify(infusion.destination_id || "none"), "Alpha infused": grams(fuel), "Your power from it": watts(infusion.power_p), "Reactor's commission": `${infusion.commission ?? 4}%` })
        : el("p", {}, "You have not ", term("infusion", "infused"), " any Alpha yet. Infusing 1 g into a ", term("reactor"), " gives about 1 kW: 96% to you, 4% ", term("commission"), " to the reactor", infusion?.destination_id ? el("span", {}, " (your guild's is ", idLink(infusion.destination_id), ")") : "", ". It comes back after a cooldown if you defuse."),
      await reactorInfuseBox(), generatorBox(),
      rawBlock("Raw", `GET /api/infusion/player/${pid}`, infusion)),
    card("YOUR LEDGER", "", Array.isArray(ledger) && ledger.length ? table(["Block", "Action", "In / out", "Amount", "With"], ledger.map((r) => [fmt(r.block_height), String(r.action || ""), String(r.direction || ""), r.denom === "ualpha" ? grams(r.amount_p) : `${fmt(r.amount_p)} ${r.denom}`, linkify(r.counterparty || "")])) : el("p", { class: "hint" }, "No Alpha has moved yet. Refines, infusions and agreement payments will show here."),
      rawBlock("Raw", `GET /api/ledger/player/${pid}/page/1`, ledger)),
  );
}

// The 25 permission bits, from knowledge/mechanics/permissions.md.
const PERM_BITS = ["Play", "Admin", "Update", "Delete", "TokenTransfer", "TokenInfuse", "TokenMigrate", "TokenDefuse", "SourceAllocation", "GuildMembership", "SubstationConnection", "AllocationConnection", "GuildTokenBurn", "GuildTokenMint", "GuildEndpointUpdate", "GuildJoinConstraintsUpdate", "GuildSubstationUpdate", "ProviderWithdraw", "ProviderOpen", "ReactorGuildCreate", "HashBuild", "HashMine", "HashRefine", "HashRaid", "GuildUGCUpdate"];
function permNames(val) {
  const v = Number(val);
  if (v === 33554431) return "All 25 permissions";
  const names = PERM_BITS.filter((_, i) => v & (1 << i)).map((n) => n.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/U G C/, "UGC").toLowerCase());
  return names.length ? names.join(", ") : "none";
}

function costCalculator(rows) {
  const pick = el("select", { "aria-label": "Provider" }, rows.map((r) => el("option", { value: r.id }, `${r.id} · ${r.rate_amount} ${r.rate_denom}${r.access_policy === "guildMarket" ? " · access needed" : ""}`)));
  const cap = el("input", { type: "number", min: "1", step: "any", "aria-label": "Capacity in watts", size: "8" });
  const dur = el("input", { type: "number", min: "1", "aria-label": "Duration in blocks", size: "8" });
  const out = el("div");
  let last = null;
  const calc = () => {
    const r = rows.find((x) => x.id === pick.value);
    if (!r) return;
    if (!cap.value) cap.value = Number(r.capacity_minimum) / 1000; if (!dur.value) dur.value = r.duration_minimum;
    const mw = Math.round(Number(cap.value) * 1000), d = Number(dur.value), cost = mw * Number(r.rate_amount) * d;
    const inRange = mw >= Number(r.capacity_minimum) && mw <= Number(r.capacity_maximum) && d >= Number(r.duration_minimum) && d <= Number(r.duration_maximum);
    const own = r.rate_denom === "ualpha" ? vaultUalpha() : null;
    const access = r.access_policy === "guildMarket" ? el("p", { class: "hint" }, "Checking whether you may buy from this provider…") : null;
    last = { providerId: r.id, duration: String(d), capacity: String(mw) };
    set(out, el("p", { class: "big" }, r.rate_denom === "ualpha" ? (cost >= 1e6 ? `${grams(cost)} of Alpha` : `${fmt(cost)} ualpha`) : `${fmt(cost)} ${r.rate_denom}`),
      el("p", {}, `${fmt(mw)} mW (${watts(mw)}) × ${r.rate_amount} ${r.rate_denom} × ${fmt(d)} blocks (${duration(d)}). `, inRange ? "" : el("span", { class: "bad" }, "Outside this provider's limits: the chain would refuse it. ")),
      access,
      own != null ? el("p", {}, own >= cost ? el("span", { class: "ok" }, `Your vault holds ${grams(own)}: enough.`) : el("span", { class: "bad" }, `Your vault holds ${grams(own)}: not enough.`)) : el("p", { class: "warn" }, `This provider is paid in ${r.rate_denom}, not Alpha. You need that token in your vault first.`),
      el("div", { class: "row" }, btn("Open in Send", () => openSend("/structs.structs.MsgAgreementOpen", last, "Simulated first. Paid in full from your vault when sent.")), el("a", { href: "/knowledge/economy/energy-market" }, "Agreements explained")));
    if (access) canOpenWith(r.id).then((a) => { if (last?.providerId !== r.id) return; set(access, el("span", { class: a.ok ? "ok" : a.ok === false ? "bad" : "warn" }, a.why), a.ok === false && a.owner ? el("span", {}, " Its owner: ", linkify(a.owner), ".") : ""); });
  };
  pick.onchange = () => { cap.value = ""; dur.value = ""; calc(); }; cap.oninput = calc; dur.oninput = calc;
  const box = el("div", { class: "card amber" }, el("p", { class: "label" }, "WHAT WOULD AN AGREEMENT COST?"), el("div", { class: "row" }, pick, el("label", {}, "watts ", cap), el("label", {}, "blocks ", dur)), out);
  calc();
  return box;
}

// ------------------------------------------------------------------ area: guild
async function renderGuild(main) {
  await fresh(); renderChrome();
  const gid = S.player.Player.guildId, pid = S.account.playerId;
  const [guild, stats, perms, ranks, directory, chainGuild, sub] = await Promise.all([
    apiData(`/guild/${gid}`), apiData(`/guild/${gid}/power/stats`),
    apiData(`/permission/player/${pid}/page/1`), apiData(`/permission-guild-rank/guild/${gid}/page/1`), apiData(`/guild/directory`),
    lcdOr(`/structs/guild/${gid}`), S.player.Player.substationId ? lcdOr(`/structs/substation/${S.player.Player.substationId}`) : null,
  ]);
  const G = chainGuild?.Guild || {}, SG = sub?.gridAttributes || {};
  const kindOf = (id) => ({ 0: "the guild", 1: "player", 2: "planet", 3: "reactor", 4: "substation", 10: "provider" }[String(id).split("-")[0]] || "object");
  // The roster can hold thousands of members: fetch it only when someone opens "Find a member".
  let rosterRows = [], roster = null;
  const loadRoster = async () => { if (roster) return; roster = await apiData(`/guild/${gid}/roster`, { ttl: 300000 }); rosterRows = Array.isArray(roster) ? roster : roster?.members || roster?.rows || []; drawRoster(); };
  const search = el("input", { placeholder: "find a member by name or ID", spellcheck: "false", "aria-label": "Find a member" });
  const rosterBox = el("div");
  const drawRoster = () => {
    const q = search.value.trim().toLowerCase();
    const hits = rosterRows.filter((r) => !q || String(r.username || "").toLowerCase().includes(q) || String(r.id).includes(q));
    const top = [...hits].sort((a, b) => Number(b.alpha_p || 0) - Number(a.alpha_p || 0)).slice(0, 50);
    set(rosterBox, el("p", { class: "hint" }, `${fmt(hits.length)} of ${fmt(rosterRows.length)} members match; showing the 50 holding the most Alpha.`),
      table(["Player", "Name", "Alpha"], top.map((r) => [idLink(r.id), r.username || "—", grams(r.alpha_p)])));
  };
  search.oninput = drawRoster;
  put(main, 
    card(`YOUR GUILD · ${guild?.name || gid}`, "teal", kv({ "Guild": idLink(gid), "Members": fmt(guild?.member_count ?? (Array.isArray(directory) ? directory.find((d) => d.guild_id === gid)?.members : null) ?? SG.connectionCount ?? 0), "Your rank": el("span", {}, String(S.player.Player.guildRank), el("span", { class: "hint" }, ` — `, term("rank", "rank"), ` ${S.player.Player.guildRank}; lower numbers are more senior. New members join at ${G.entryRank || "?"}.`)), "Your substation": S.player.Player.substationId ? idLink(S.player.Player.substationId) : "none" }),
      el("p", {}, "Your guild connects you to a ", term("substation"), ": that is where most of your power comes from."),
      el("p", {}, `Your share is ${watts(S.power?.connection_capacity_p ?? S.player.gridAttributes?.connectionCapacity)}${Number(S.power?.capacity_p || 0) ? ` plus ${watts(S.power.capacity_p)} of your own` : ": all of your capacity, since you have infused nothing yourself"}. Your substation receives ${watts(SG.capacity)}; 90% of that, shared by its ${fmt(SG.connectionCount || 0)} connections, is ${watts(Number(SG.capacity || 0) * 0.9 / Math.max(1, Number(SG.connectionCount || 1)))} each. Infusing a reactor raises only the infuser's own capacity; a substation grows only when someone routes power into it with an allocation.`),
      el("a", { href: "/run/guild-power" }, "How guild power works"),
      stats ? kv({ "Members' capacity, added up": watts(stats.total_capacity_p), "Members' load, added up": watts(stats.total_load_p), "Alpha infused": grams(stats.total_fuel_p) }) : null,
      rawBlock("Power stats", `GET /api/guild/${gid}/power/stats`, stats)),
    card("PERMISSIONS", "", el("p", {}, "What you may do on your own player, decoded from its 25-bit mask:"),
      table(["On", "Held by", "Permissions"], Object.values(Object.fromEntries((perms || []).map((r) => [`${r.id}|${r.val}`, r]))).map((r) => [linkify(r.object_id || String(r.id).split("@")[0]), (() => { const h = String(r.id).split("@")[1] || r.player_id || ""; return h && h !== "0" ? linkify(h) : "your own address"; })(), permNames(r.val)])),
      el("p", {}, "What guild ranks may do. Each row: members whose rank number is at or below the threshold (more senior) get these permissions on that object. Admin can never come from a rank."),
      Array.isArray(ranks) && ranks.length ? table(["On", "Members at rank", "May"], Object.values(ranks.reduce((acc, r) => { const k = `${r.object_id}|${r.rank}`; (acc[k] ||= { object_id: r.object_id, rank: r.rank, bits: 0 }).bits |= Number(r.permission ?? r.val ?? 0); return acc; }, {})).map((r) => [el("span", {}, `${kindOf(r.object_id)} `, idLink(r.object_id)), `${r.rank} or more senior${String(r.rank) === String(G.entryRank) ? " (every member)" : ""}`, permNames(r.bits)])) : el("p", { class: "hint" }, "This guild has no rank permissions set."),
      el("a", { href: "/knowledge/mechanics/permissions" }, "Permissions explained"), rawBlock("Raw rank permissions", `GET /api/permission-guild-rank/guild/${gid}/page/1`, ranks)),
    card("GUILD SETTINGS", "", el("p", { class: "hint" }, "What a guild leader checks. From the chain's guild and substation records."),
      kv({ "Owner": G.owner ? idLink(G.owner) : "—", "Entry rank": String(G.entryRank ?? "—"), "Entry substation": G.entrySubstationId ? idLink(G.entrySubstationId) : "—", "Primary reactor": G.primaryReactorId ? idLink(G.primaryReactorId) : "—",
        "Joining": `new members must infuse at least ${grams(G.joinInfusionMinimum || 0)}. Skipping that by request: ${({ closed: "not allowed", permissioned: "with approval", member: "if a member vouches" })[G.joinInfusionMinimumBypassByRequest] || G.joinInfusionMinimumBypassByRequest || "—"}; by invite: ${({ closed: "not allowed", permissioned: "with approval", member: "if a member vouches" })[G.joinInfusionMinimumBypassByInvite] || G.joinInfusionMinimumBypassByInvite || "—"}.`,
        "Substation connections": fmt(SG.connectionCount || 0), "Share per connection": watts(SG.connectionCapacity), "Per-member cap": Number(SG.connectionCapacityMaximum || 0) ? watts(SG.connectionCapacityMaximum) : "none (0 = unlimited)" })),
    card("OTHER GUILDS", "", Array.isArray(directory) && directory.length ? table(["Guild", "Name", "Members", "Alpha infused", "Per member"], [...directory].sort((a, b) => Number(b.alpha) / Math.max(1, b.members) - Number(a.alpha) / Math.max(1, a.members)).map((r) => [idLink(r.guild_id), r.name || "—", fmt(r.members), `${fmt(r.alpha)} g`, `${(Number(r.alpha) / Math.max(1, Number(r.members))).toFixed(2)} g`])) : el("p", { class: "hint" }, "Unavailable."), el("p", { class: "hint" }, "Sorted by Alpha infused per member: a rough sign of how much power each member's guild can back. ", el("a", { href: "/guilds/" }, "Guild directory, with community links"))),
    card("ROSTER", "", el("details", { ontoggle: (e) => { if (e.target.open) loadRoster(); } }, el("summary", {}, `Find a member (${fmt(guild?.member_count ?? (Array.isArray(directory) ? directory.find((d) => d.guild_id === gid)?.members : null) ?? SG.connectionCount ?? 0)} members)`), search, rosterBox), el("p", { class: "hint" }, "From GET /api/guild/", gid, "/roster, loaded when opened.")),
  );
}

// ------------------------------------------------------------------ area: stream
// What each event category means, in plain words (skills/structs-streaming/SKILL.md).
const EVENT_SAYS = { struct_status: "a struct's state changed (built, online or offline)", struct_block_build_start: "a build started", struct_block_ore_mine_start: "the mine clock restarted (an ore was mined)", struct_block_ore_refine_start: "the refine clock restarted (an ore was refined)", raid_status: "a raid changed state", fleet_arrive: "a fleet arrived", fleet_depart: "a fleet left", shield_change: "a planet's shield changed", struct_attack: "a struct was attacked", struct_health: "a struct's health changed", block_raid_start: "a planet became raidable", struct_move: "a struct moved", struct_defense_add: "a defender was assigned", struct_defense_remove: "a defender was removed", block: "a new block", consensus: "a new block" };
let NC = null, SUB = null, PAUSED = false, LAST_OWN = 0;
const OWN_PENDING = new Set(); let OWN_TIMER = null;
const EVENTS = [];
const own = (subject) => { const pl = S?.player?.Player; if (!pl) return false; const parts = subject.split("."); return parts.includes(pl.planetId) || parts.includes(S.account.playerId); };
async function renderStream(main) {
  const a = loadAccount();
  const pl = S?.player?.Player;
  const presets = [
    pl?.planetId && ["My planet", `structs.planet.${pl.planetId}.*`, "builds, mines, refines, raids on your planet. Can be quiet for hours."],
    a?.playerId && ["My grid", `structs.grid.*.*.${a.playerId}`, "your ore, power, load and capacity changing. Fires when anything you own changes."],
    a?.playerId && ["Me", `structs.player.${a.guildId}.${a.playerId}`, "changes to your player record. Rare."],
    ["Raids anywhere", "structs.planet.>", "every raid in the galaxy as it happens (filtered to raid_status).", "raid_status"],
    ["Blocks", "consensus", `a new block every ~${CONFIG.blockSeconds} seconds: proof the stream is live.`],
    ["All planets", "structs.planet.>", "every planet event in the galaxy. Busy."],
    ["Everything", "structs.>", "every game event. Very busy."],
  ].filter(Boolean);
  const subject = el("input", { id: "lab-subject", value: SUB?.getSubject?.() || presets[0][1], spellcheck: "false", autocapitalize: "none", "aria-label": "Subject" });
  const cat = el("input", { id: "lab-category", placeholder: "only categories containing…", spellcheck: "false", autocapitalize: "none", "aria-label": "Category filter" });
  const list = el("div", { id: "lab-events", class: "events" });
  const status = el("p", { class: "hint", id: "lab-stream-status" }, NC ? `Listening to ${SUB?.getSubject?.() || "?"}` : "Connecting to your planet's feed…");
  const start = async () => {
    try {
      if (!NC) { status.textContent = "Connecting to GRASS…"; NC = await wsconnect({ servers: CONFIG.grass, maxReconnectAttempts: -1, reconnectTimeWait: 2000 }); }
      SUB?.unsubscribe();
      SUB = NC.subscribe(subject.value.trim() || "structs.>");
      status.textContent = `Listening to ${SUB.getSubject()}`;
      (async () => { for await (const m of SUB) { let d; try { d = m.json(); } catch { continue; } pushEvent(m.subject, d); } })();
    } catch (e) { status.textContent = "Could not connect: " + e.message; }
  };
  const listener = `import { wsconnect } from "@nats-io/nats-core";\nconst nc = await wsconnect({ servers: "${CONFIG.grass}" });\nfor await (const m of nc.subscribe("${subject.value}")) console.log(m.subject, m.json());`;
  put(main, card("THE LIVE STREAM", "teal",
    el("p", {}, "Every change in the galaxy is published on ", term("grass", "GRASS"), ", a ", term("nats", "NATS"), " event stream. Pick a feed, or type a ", term("subject"), ". IDs in events open the Inspector. ", el("a", { href: "/skills/structs-streaming/SKILL" }, "Subjects explained")),
    el("div", { class: "row" }, presets.map(([n, sub, why, filter]) => el("button", { class: "chip", type: "button", title: why, onclick: () => { subject.value = sub; cat.value = filter || ""; drawEvents(list, cat.value); start(); } }, n))),
    el("ul", { class: "hint" }, presets.map(([n, , why]) => el("li", {}, el("strong", {}, n), ": ", why))),
    el("div", { class: "row" }, el("label", { class: "field" }, "Subject (what to listen to)", subject), el("label", { class: "field" }, "Filter", cat), btn("Listen", start, "primary"),
      btn(PAUSED ? "Resume" : "Pause", (e) => { PAUSED = !PAUSED; e.target.textContent = PAUSED ? "Resume" : "Pause"; if (!PAUSED) drawEvents(list, cat.value); }), btn("Clear", () => { EVENTS.length = 0; list.replaceChildren(); })),
    el("p", { class: "hint" }, "In a subject, ", el("code", {}, "*"), " matches one part between dots and ", el("code", {}, ">"), " matches the rest. Pausing keeps collecting; Resume shows what arrived."),
    status, list,
    el("details", {}, el("summary", {}, "Build your own listener"), el("p", { class: "hint" }, "Endpoint: ", el("code", {}, CONFIG.grass)), el("pre", {}, listener), btn("Copy listener", () => navigator.clipboard?.writeText(listener)))));
  cat.oninput = () => drawEvents(list, cat.value);
  drawEvents(list, "");
  if (!SUB) start(); // open on the first feed (your planet) so the area is never silent by default
}
function pushEvent(subject, d) {
  const e = { subject, d, at: new Date() };
  EVENTS.unshift(e);
  if (EVENTS.length > 300) EVENTS.pop();
  const list = $("#lab-events");
  const f = ($("#lab-category")?.value || "").trim().toLowerCase();
  if (list && !PAUSED && (!f || String(d.category || "").toLowerCase().includes(f))) { list.prepend(drawEvent(e)); while (list.children.length > 200) list.lastChild.remove(); }
  // Your own planet or player changed: say so, and refresh the snapshot (at most every 10 s).
  if (own(subject) && d.category && d.category !== "block") {
    OWN_PENDING.add(EVENT_SAYS[d.category] || d.category.replace(/_/g, " "));
    if (!OWN_TIMER) OWN_TIMER = setTimeout(() => { toast(el("span", {}, "Your planet: ", [...OWN_PENDING].join("; "), ".")); OWN_PENDING.clear(); OWN_TIMER = null; }, 3000);
    if (Date.now() - LAST_OWN > 10000) { LAST_OWN = Date.now(); forget("/player/"); refresh().then(() => { renderChrome(); if (CURRENT === "planet") redraw(); }); }
  }
}
function drawEvent(e) {
  const d = e.d, stub = d.stub === true || d.stub === "true";
  const fetchFull = stub && d.planet_id && d.seq ? btn("Fetch the full event", async (ev) => { const full = await apiData(`/planet-activity/planet/${d.planet_id}/event/${d.seq}?time=${encodeURIComponent(d.time)}`, { ttl: 600000 }); ev.target.replaceWith(el("pre", {}, ...linkify(pretty(full ?? "The Guild API did not return it.")))); }) : null;
  return el("details", { class: "event" },
    el("summary", {}, el("strong", {}, d.category || "—"), " ", el("span", {}, EVENT_SAYS[d.category] ? `— ${EVENT_SAYS[d.category]}` : ""), " ", el("span", { class: "hint" }, e.at.toLocaleTimeString(), " · ", ...linkify(e.subject)), own(e.subject) ? el("span", { class: "ok" }, " · yours") : ""),
    stub ? el("p", { class: "warn" }, "Too large to send over the stream, so only a summary arrived. ", fetchFull) : null,
    el("pre", {}, ...linkify(pretty(d))));
}
function drawEvents(list, filter) {
  const f = filter.trim().toLowerCase();
  list.replaceChildren(...EVENTS.filter((e) => !f || String(e.d.category || "").toLowerCase().includes(f)).slice(0, 200).map(drawEvent));
}

// ------------------------------------------------------------------ area: send
let PREFILL = null;
function openSend(typeUrl, payload, why) { PREFILL = { typeUrl, payload, why }; go("send"); }
const freeLand = (fallback) => { const i = (S?.planet?.Planet.land || []).findIndex((x) => !x); return i < 0 ? fallback : i; };
async function renderSend(main) {
  const a = loadAccount();
  const pid = a?.playerId;
  const presets = [
    ["Explore a planet", "/structs.structs.MsgPlanetExplore", { playerId: pid }, "Your first action. A new planet holds 5 ore and four slots per ambit."],
    ["Build an Ore Extractor", "/structs.structs.MsgStructBuildInitiate", { playerId: pid, structTypeId: "14", operatingAmbit: AMBITS.land, slot: String(freeLand(0)) }, "Needs 500 W, your fleet home, and 1 charge."],
    ["Build an Ore Refinery", "/structs.structs.MsgStructBuildInitiate", { playerId: pid, structTypeId: "15", operatingAmbit: AMBITS.land, slot: String(freeLand(1)) }, "One charge action per block: send it a block after the extractor."],
    ["Activate a struct", "/structs.structs.MsgStructActivate", { structId: "" }, "Needs 2 charge."],
    ["Deactivate a struct", "/structs.structs.MsgStructDeactivate", { structId: "" }, "Frees power. Costs no charge, works even while offline."],
    ["Defend your Command Ship", "/structs.structs.MsgStructDefenseSet", { defenderStructId: S?.structs.find((x) => x.Struct.locationType === "fleet" && x.Struct.id !== S?.fleet?.Fleet.commandStruct)?.Struct.id || "", protectedStructId: S?.fleet?.Fleet.commandStruct || "" }, "A fleet ship guards your Command Ship: same ambit blocks, any ambit counters. Costs 1 charge."],
    ["Move the fleet", "/structs.structs.MsgFleetMove", { fleetId: S?.fleet?.Fleet.id || "", destinationLocationId: "" }, "Costs no charge. Your planet is raidable while the fleet is away."],
  ];
  const types = Object.keys(schemas).filter((t) => t.startsWith("/structs.structs.Msg") && msgType[t]).sort();
  const form = el("div", { class: "form" });
  const out = el("div", { class: "result" });
  const typeSel = el("select", { "aria-label": "Message type", onchange: (e) => fill(e.target.value, {}, "") }, types.map((t) => el("option", { value: t }, t.replace("/structs.structs.Msg", ""))));
  const fill = (typeUrl, values, why) => {
    typeSel.value = typeUrl;
    const schema = schemas[typeUrl] || {};
    form.replaceChildren(el("p", { class: "hint" }, el("code", {}, typeUrl), why ? " — " + why : ""),
      ...Object.entries(schema).filter(([n]) => n !== "creator").map(([n, spec]) => el("label", { class: "field" }, n,
        spec.type === "enum" && /ambit/i.test(n) ? el("select", { "data-field": n, "data-type": "enum" }, Object.entries(AMBITS).map(([k, v]) => el("option", { value: String(v), selected: Number(values[n]) === v }, k)))
          : el("input", { "data-field": n, "data-type": spec.type, value: values[n] ?? "", placeholder: spec.type, spellcheck: "false", autocapitalize: "none", autocorrect: "off" }))));
    form.dataset.type = typeUrl;
  };
  const read = () => {
    const payload = {};
    for (const inp of form.querySelectorAll("[data-field]")) {
      const t = inp.dataset.type, v = inp.value.trim();
      if (v === "") continue;
      const spec = (schemas[form.dataset.type] || {})[inp.dataset.field] || {};
      payload[inp.dataset.field] = spec.repeated ? v.split(/[\s,]+/).filter(Boolean) : ["enum", "int32", "uint32"].includes(t) ? Number(v) : t === "bool" ? v === "true" : v;
    }
    return [form.dataset.type, payload];
  };
  put(main, card("BUILD, CHECK, SEND", "teal",
    el("p", {}, "Any Structs message, signed by your Lab player. ", term("simulate", "Simulate"), " first to see whether the chain would accept it; nothing is sent."),
    el("div", { class: "row" }, presets.map(([n, t, p, w]) => el("button", { class: "chip", type: "button", onclick: () => fill(t, p, w) }, n))),
    el("label", { class: "field" }, "Or any message", typeSel),
    form,
    el("div", { class: "row" }, btn("Simulate", () => send(...read(), out, { really: false })), btn("Send", () => send(...read(), out), "primary")),
    out));
  if (PREFILL) { fill(PREFILL.typeUrl, PREFILL.payload, PREFILL.why); PREFILL = null; send(...read(), out, { really: false }); }
  else {
    const next = S && quests().filter(Boolean).find((q) => !q.done && q.action);
    if (next) fill(next.action.typeUrl, next.action.payload, `Your next quest: ${next.title}.`);
    else fill(presets[1][1], presets[1][2], presets[1][3]);
  }
}

// ------------------------------------------------------------------ area: system
async function renderSystem(main) {
  const a = loadAccount();
  const block = await apiData("/block", { ttl: 5000 });
  put(main, 
    card("YOUR LAB PLAYER", "teal", a ? kv({ "Name": a.username || "—", "Player": a.playerId ? idLink(a.playerId) : "waiting for the chain", "Address": el("code", {}, a.address), "Guild": `${a.guildName || ""} ${a.guildId}`, "Made": new Date(a.createdAt).toLocaleString() }) : el("p", {}, "No player yet."),
      a ? el("div", { class: "row" },
        btn("Show recovery phrase", (e) => {
          const next = e.target.parentNode.nextElementSibling;
          if (next?.classList.contains("secret")) { next.remove(); e.target.textContent = "Show recovery phrase"; return; }
          e.target.textContent = "Hide recovery phrase";
          e.target.parentNode.after(el("div", { class: "secret" }, el("p", {}, "Anyone with these words controls this player. To use it from the CLI: structsd keys add lab --recover, then paste them."), el("code", {}, a.mnemonic), btn("Copy", () => navigator.clipboard?.writeText(a.mnemonic))));
        }),
        btn("Forget this player", () => { if (confirm("Forget this Lab player? Without the recovery phrase you cannot get it back. A new one is made on the next load.")) { localStorage.removeItem(CONFIG.storageKey); localStorage.removeItem(CONFIG.seenKey); localStorage.removeItem(CONFIG.flagsKey); location.reload(); } }, "danger")) : null),
    card("ABOUT THIS KEY", "amber",
      el("ul", {},
        el("li", {}, "This is a real player on the Structs ", el("strong", {}, "testnet"), ". Testnet Alpha has no money value; never send real funds to this address."),
        el("li", {}, "The key lives only in this browser. Clearing this site's data, or using another browser, loses it unless you saved the recovery phrase."),
        el("li", {}, "Anyone with the recovery phrase controls this player. Never reuse it for anything you care about."),
        el("li", {}, "The Lab talks only to the chain (", el("code", {}, CONFIG.lcd), "), the guild's API (", el("code", {}, CONFIG.guildApi), ") and GRASS. Its page loads no outside code."))),
    card("RESTORE A PLAYER", "", el("p", {}, "Have a recovery phrase from an earlier Lab player? Paste it to use that player here. ", a ? "This replaces the current player in this browser, so save its phrase first." : ""),
      (() => { const ta = el("textarea", { rows: "3", spellcheck: "false", autocapitalize: "none", "aria-label": "Recovery phrase", style: "width:100%;background:var(--bg);color:var(--strong);border:2px solid var(--border);font:14px var(--mono);padding:8px" }); const out = el("div", { class: "result" });
        return el("div", {}, ta, btn("Use this phrase", async () => {
          try {
            const words = ta.value.trim().toLowerCase().split(/\s+/).join(" ");
            const w = await DirectSecp256k1HdWallet.fromMnemonic(words, { prefix: "structs" });
            const [acc] = await w.getAccounts();
            const pid = await playerIdFor(acc.address);
            if (!pid) { set(out, el("p", { class: "bad" }, `That phrase belongs to ${acc.address}, which has no player on this testnet.`)); return; }
            if (a && !confirm("Replace the current Lab player in this browser? Without its recovery phrase it is gone.")) return;
            const p = (await lcdOr(`/structs/player/${pid}`))?.Player || {};
            saveAccount({ mnemonic: words, address: acc.address, pubkey: Array.from(acc.pubkey, (b) => b.toString(16).padStart(2, "0")).join(""), guildId: p.guildId, guildName: "", username: p.name || "", createdAt: new Date().toISOString(), playerId: pid });
            localStorage.removeItem(CONFIG.seenKey); localStorage.removeItem(CONFIG.flagsKey); location.reload();
          } catch (e) { set(out, el("p", { class: "bad" }, "That is not a valid recovery phrase: " + e.message)); }
        }), out); })()),
    card("USE THIS PLAYER FROM THE CLI", "",
      el("p", {}, "Every \"same step elsewhere\" line is ready to paste once your terminal has this player's key:"),
      el("ol", {},
        el("li", {}, "Install structsd: ", el("a", { href: "/skills/structsd-install/SKILL" }, "structsd-install"), "."),
        el("li", {}, "Add the key under the name the lines use: ", el("code", {}, "structsd keys add lab --recover"), ", then paste the recovery phrase above."),
        el("li", {}, "Paste any line. They already name the testnet: ", el("code", {}, CLI_NET), ".")),
      el("p", { class: "hint" }, "Lines ending in -y send without asking; the others ask you to confirm. The Desktop app's MCP calls act on whichever player Desktop is signed in as, not on this Lab player.")),
    card("WHERE THE LAB READS FROM", "", kv({ "Chain": `${CONFIG.chainId} · ${CONFIG.lcd}`, "Guild API": `${CONFIG.guildApi}${block ? ` · indexed to block ${fmt(block.height)}${Number(block.height) >= (S?.height || 0) ? " (up to date)" : `, ${fmt((S?.height || 0) - Number(block.height))} blocks behind the chain`}` : ""}`, "GRASS": CONFIG.grass, "Hashing": `${THREADS} threads · ${fmt(rate())} hashes/s`, "Block time": `${CONFIG.blockSeconds} s, measured over the last 1,000 blocks; every time in the Lab uses it` }),
      el("p", { class: "hint" }, "Everything runs in your browser. The key never leaves it."),
      el("details", {}, el("summary", {}, `Requests this visit: ${API_LOG.filter((x) => Date.now() - x.at < 60000).length} in the last minute (latest ${API_LOG.length} listed)`), el("ul", { class: "log" }, API_LOG.map((x) => el("li", { class: x.ok ? "" : "bad" }, `${x.at.toLocaleTimeString()} ${x.host === "chain" ? "chain" : "Guild API"} GET ${x.host === "chain" ? "" : "/api"}${x.path.split("?")[0]}`))))),
    card("PLAIN WORDS", "", el("dl", { class: "kv" }, Object.entries(GLOSSARY).map(([k, v]) => [el("dt", {}, ({ w: "W", mw: "mW", ualpha: "ualpha (µg)", alpha: "Alpha" })[k] || k), el("dd", {}, v)]))),
  );
}

// ------------------------------------------------------------------ inspector
const KINDS = { 0: "guild", 1: "player", 2: "planet", 3: "reactor", 4: "substation", 5: "struct", 6: "allocation", 9: "fleet", 10: "provider", 11: "agreement" };
const FIELD_HELP = {
  ore: "Stored ore on a player is stealable; ore on a planet is still in the ground.",
  lastAction: "Block of the last charge action. Charge = blocks since then.",
  isOnline: "Drawing power and able to act.",
  isBuilt: "Its build proof has been accepted.",
  blockStartBuild: "When the build started. The build proof is keyed on this block.",
  blockStartOreMine: "When the planet's mine clock started. Mining proofs are keyed on it.",
  blockStartOreRefine: "When the planet's refine clock started.",
  blockStartRaid: "When this planet became raidable. 0 means it is not raidable.",
  planetaryShield: "The raid proof's range: bigger is slower for a raider.",
  locationListStart: "A visiting fleet. While set, mining and refining are paused.",
  operatingAmbit: "The lane it stands in: space, air, land or water.",
  capacity: "Power supplied, in mW (1,000 mW = 1 W).",
  load: "Power drawn, in mW.",
  structsLoad: "Power your structs draw, in mW.",
  connectionCapacity: "Your share of your substation's power, in mW.",
  // struct.status and fleet.status differ: see fieldHelp()
  commandStruct: "The Command Ship that leads this fleet.",
  health: "Destroyed at 0.",
};
const STRUCT_STATE = ["materialized", "built", "online", "stored", "hidden", "destroyed", "locked"]; // x/structs/types/struct.go
const PLAYER_ONLY = new Set(["capacity", "load", "structsLoad", "connectionCapacity", "lastAction", "ore"]);
function fieldHelp(kind, key, value) {
  if (PLAYER_ONLY.has(key) && !["player", "planet", "substation"].includes(kind)) return null;
  if (key === "status" && kind === "fleet") return "onStation means home; away means it has moved.";
  if (key === "status" && kind === "struct") return `A bitmask: ${STRUCT_STATE.filter((_, i) => Number(value) & (1 << i)).join(", ") || "none"}.`;
  if (kind === "struct" && (key === "blockStartOreMine" || key === "blockStartOreRefine")) return "Unused on structs: the mine and refine clocks live on the planet.";
  return FIELD_HELP[key];
}
let RETURN_FOCUS = null;
function closeInspector() {
  const i = $("#lab-inspector"); if (!i || i.hidden) return;
  i.hidden = true; const b = $("#lab-backdrop"); if (b) b.hidden = true;
  if (RETURN_FOCUS?.isConnected) RETURN_FOCUS.focus(); RETURN_FOCUS = null;
}
function openPanel(title, body) {
  const ins = $("#lab-inspector");
  if (ins.hidden) RETURN_FOCUS = document.activeElement;
  ins.hidden = false;
  const phone = matchMedia("(max-width: 760px)").matches;
  ins.setAttribute("role", phone ? "dialog" : "complementary");
  if (phone) ins.setAttribute("aria-modal", "true"); else ins.removeAttribute("aria-modal");
  ins.setAttribute("aria-label", title);
  const b = $("#lab-backdrop"); if (b) b.hidden = !phone;
  const h = el("h2", { tabindex: "-1" }, title);
  ins.replaceChildren(el("div", { class: "ins-head" }, h, btn("Close", closeInspector)), body);
  ins.scrollTop = 0;
  h.focus({ preventScroll: true });
}
async function inspect(raw) {
  let q = String(raw).trim();
  if (/^structs1/i.test(q)) q = q.toLowerCase(); // addresses are lower case; phones capitalise the first letter
  if (/^[0-9A-F]{64}$/i.test(q)) return inspectTx(q.toUpperCase());
  if (/^\d{4}$/.test(q)) return inspectError(q);
  if (/^structs1[0-9a-z]{20,}$/.test(q)) return inspectAddress(q);
  const m = q.match(/^(\d{1,2})-(\d+)$/);
  if (!m) { openPanel("Inspector", el("p", {}, "Paste an ID like 5-12, a transaction hash, a four-digit error code, or an address (structs1…).")); return; }
  const kind = KINDS[m[1]] || "object";
  openPanel(`${kind} ${q}`, el("p", {}, "Reading…"));
  const [rec, guildApi] = await Promise.all([lcdOr(`/structs/${kind}/${q}`), ["player", "planet", "struct", "guild"].includes(kind) ? apiData(`/${kind}/${q}`) : null]);
  const tabs = { NOW: () => nowTab(kind, q, rec), HISTORY: () => historyTab(kind, q, rec), LINKS: () => linksTab(rec), RULES: () => rulesTab(kind), RAW: () => el("div", {}, rawBlock("Chain", `GET ${CONFIG.lcd}/structs/${kind}/${q}`, rec), guildApi ? rawBlock("Guild API", `GET /api/${kind}/${q}`, guildApi) : null) };
  const body = el("div", { class: "ins-body", id: "lab-ins-panel", role: "tabpanel" });
  const tabRow = el("div", { class: "tabs", role: "tablist", "aria-label": "Inspector views", onkeydown: (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const list = [...tabRow.children], i = list.indexOf(document.activeElement);
    const next = list[(i + (e.key === "ArrowRight" ? 1 : list.length - 1)) % list.length]; next.focus(); next.click();
  } }, Object.keys(tabs).map((t) => el("button", { class: "tab", type: "button", role: "tab", "aria-selected": "false", "aria-controls": "lab-ins-panel", onclick: async (e) => {
    for (const b of tabRow.children) { b.setAttribute("aria-selected", b === e.target ? "true" : "false"); b.tabIndex = b === e.target ? 0 : -1; }
    body.replaceChildren(el("p", {}, "Reading…")); body.replaceChildren(await tabs[t]());
  } }, t)));
  if (!rec) { openPanel(`${kind} ${q}`, el("p", {}, "The chain has no such object.")); return; }
  openPanel(`${kind} ${q}`, el("div", {}, tabRow, body));
  tabRow.firstChild.click();
}
/** Can this player be raided right now? The same test as your own At risk card. */
async function scout(player, out) {
  const P = player.Player || {}, ore = Number(player.gridAttributes?.ore || 0);
  const fleet = P.fleetId ? await lcdOr(`/structs/fleet/${P.fleetId}`) : null;
  const cs = fleet?.Fleet.commandStruct ? await lcdOr(`/structs/struct/${fleet.Fleet.commandStruct}`) : null;
  const home = fleet && fleet.Fleet.locationId === P.planetId;
  const csOnline = !!cs?.structAttributes?.isOnline && !cs?.structAttributes?.isDestroyed;
  const yes = !!P.planetId && (!home || !csOnline);
  put(out, el("div", { class: `card ${yes ? "red" : "teal"}` }, el("p", { class: "label" }, "SCOUT REPORT"),
    el("p", { class: "big" }, !P.planetId ? "No planet: nothing to raid." : yes ? "Raidable now." : "Not raidable now."),
    kv({ "Stored ore (a raid takes all of it)": String(ore), "Fleet": fleet ? el("span", {}, idLink(fleet.Fleet.id), home ? " · home" : ` · away at ${fleet.Fleet.locationId}`) : "none", "Command Ship": cs ? el("span", {}, idLink(cs.Struct.id), csOnline ? " · online" : " · offline or destroyed") : "none", "Planet": P.planetId ? idLink(P.planetId) : "none" }),
    el("p", { class: "hint" }, yes ? "A raid could complete while this lasts. Raiding costs a fleet move and a proof; your own planet is raidable while you are away." : "A raid needs their fleet away or their Command Ship offline. It can change at any moment.")));
}
function nowTab(kind, id, rec) {
  const main = rec[Object.keys(rec).find((k) => /^[A-Z]/.test(k))] || {};
  const out = el("div", {});
  if (kind === "player") scout(rec, out);
  if (kind === "struct") {
    const t = S?.types[main.type];
    const a = rec.structAttributes || {};
    put(out, el("p", { class: "big" }, t?.type || `type ${main.type}`, codexName(main.type) ? el("span", { class: "hint" }, ` · in the world, the ${codexName(main.type)}`) : ""), el("p", {}, a.isDestroyed ? "Destroyed." : !a.isBuilt ? "Waiting for its build proof." : a.isOnline ? `Online, drawing ${watts(t?.passiveDraw)}.` : "Built but offline."),
      main.owner === S?.account.playerId && !a.isBuilt ? btn("Finish it in Hashing", () => { HASH_FOCUS = id; go("hashing"); closeInspector(); }, "primary") : null,
      main.owner === S?.account.playerId && a.isBuilt && !a.isDestroyed ? btn(a.isOnline ? "Deactivate" : "Activate", () => openSend(a.isOnline ? "/structs.structs.MsgStructDeactivate" : "/structs.structs.MsgStructActivate", { structId: id }, a.isOnline ? deactivateWhy(id) : "Brings it online. Costs 2 charge and its power.")) : null);
  }
  const dl = el("dl", { class: "kv" });
  const walk = (o, prefix = "") => {
    for (const [k, v] of Object.entries(o || {})) {
      if (v && typeof v === "object" && !Array.isArray(v)) { walk(v, prefix + k + "."); continue; }
      const help = fieldHelp(kind, k, v);
      dl.append(el("dt", {}, prefix ? [prefix, el("wbr")] : "", k), el("dd", {}, linkify(Array.isArray(v) ? v.join(", ") : String(v)), help ? el("span", { class: "hint" }, " — " + help) : null));
    }
  };
  const shown = kind === "struct" ? Object.fromEntries(Object.entries(rec).filter(([k, v]) => k !== "gridAttributes" || Object.values(v || {}).some((x) => x && x !== "0"))) : rec;
  walk(shown);
  put(out, dl);
  return out;
}
// History searches cost the chain a lot (every transaction comes with its events), so search 20 at first and keep results for a minute.
const TX_CACHE = new Map(), LIMIT_FOR = new Map();
async function txsCached(addr, limit) {
  const k = `${addr}|${limit}`, hit = TX_CACHE.get(k);
  if (hit && Date.now() - hit.at < 60000) return hit.v;
  const v = await txsBy(addr, limit); TX_CACHE.set(k, { at: Date.now(), v }); return v;
}
async function historyTab(kind, id, rec) {
  const main = rec[Object.keys(rec).find((k) => /^[A-Z]/.test(k))] || {};
  const creator = main.creator || main.primaryAddress;
  const out = el("div", {});
  if (!creator) { put(out, el("p", {}, "This object has no creator address to search.")); return out; }
  const txs = await txsCached(creator, LIMIT_FOR.get(id) || 20);
  const signerPid = await playerIdFor(creator);
  // A transaction is about this object when a message names it, or an event describes it by id
  // (other builds' events list the whole planet, which mentions every struct on it).
  const esc = id.replace("-", "\\-");
  const inMsg = new RegExp(`"(structId|fleetId|playerId|planetId|destinationLocationId|id)":"${esc}"`);
  const inEvent = new RegExp(`\\\\"id\\\\":\\\\"${esc}\\\\"`);
  const hits = txs.filter((t) => inMsg.test(JSON.stringify(t.tx?.body?.messages || []).replace(/_([a-z])/g, (m, c) => c.toUpperCase())) || inEvent.test(JSON.stringify(t.events || [])));
  const mine = creator === loadAccount()?.address;
  const created = hits[hits.length - 1];
  if (created) {
    const msg = created.tx.body.messages[0];
    const t = msg["@type"];
    const payload = Object.fromEntries(Object.entries(msg).filter(([k]) => k !== "@type").map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]));
    if (payload.operatingAmbit && isNaN(payload.operatingAmbit)) payload.operatingAmbit = AMBITS[String(payload.operatingAmbit).toLowerCase()] || payload.operatingAmbit;
    put(out, card("CREATED BY", "teal",
      kv({ "Transaction": idLink(created.txhash), "Block": fmt(created.height), "Message": t.replace("/structs.structs.", ""), "Signer": el("span", {}, addrLink(creator), signerPid ? el("span", {}, " = player ", idLink(signerPid)) : "") }),
      el("p", {}, mine ? el("strong", { class: "ok" }, "Signed by the Lab key in this browser.") : el("span", {}, "Signed by another key, not by this Lab", signerPid ? el("span", {}, ": it belongs to player ", idLink(signerPid)) : "", ".")),
      elsewhereBox(t, payload)));
  } else put(out, el("p", {}, `No creating transaction among the creator's last ${LIMIT_FOR.get(id) || 20}.`), (LIMIT_FOR.get(id) || 20) < 100 ? btn("Search older (100)", () => { LIMIT_FOR.set(id, 100); inspect(id); }) : null);
  put(out, el("p", { class: "label" }, "THEN"), table(["Block", "Message", "Result", "Tx"], hits.map((t) => [fmt(t.height), t.tx.body.messages.map((m) => m["@type"].replace("/structs.structs.Msg", "")).join(", "), t.code === 0 ? "ok" : `code ${t.code}`, idLink(t.txhash)])));
  if (kind === "player" || kind === "planet") {
    const rows = await apiData(`/planet-activity/${kind}/${id}/page/1?limit=20`);
    put(out, el("p", { class: "label" }, "PLANET ACTIVITY"), rowsTable(rows, ["block_height", "category", "planet_id"]));
  }
  return out;
}
function linksTab(rec) {
  const ids = [...new Set(JSON.stringify(rec).match(ID_RE) || [])];
  return el("div", {}, el("p", {}, "Everything this object names. Click to follow."), el("div", { class: "row" }, ids.map(idLink)));
}
function rulesTab(kind) {
  const words = { struct: ["struct", "build", "command ship", "raid"], planet: ["planet", "raid", "ore", "shield"], player: ["player", "charge", "vault", "power"], fleet: ["fleet", "raid", "command ship"], guild: ["guild"], substation: ["substation", "power"], reactor: ["reactor", "infus"], provider: ["provider", "agreement"], agreement: ["agreement"], allocation: ["allocation"] }[kind] || [kind];
  const rules = KNOW.rules.filter((r) => words.some((w) => r.statement.toLowerCase().includes(w))).slice(0, 6);
  return el("div", {}, rules.length ? rules.map((r) => el("div", { class: "rule" }, el("code", {}, r.id), " ", r.statement, " ", el("a", { href: "/" + r.home.replace(/\.md$/, "").replace(/index$/, "") }, "read"))) : el("p", {}, "No rules cite this kind of object."));
}
async function inspectAddress(addr) {
  openPanel(`address ${addr.slice(0, 14)}…`, el("p", {}, "Reading…"));
  const pid = await playerIdFor(addr);
  const mine = addr === loadAccount()?.address;
  const txs = await txsBy(addr, 10);
  openPanel(`address ${addr.slice(0, 14)}…`, el("div", {},
    kv({ "Address": el("code", {}, addr), "Belongs to": pid ? el("span", {}, "player ", idLink(pid)) : "no player (not registered)", "This Lab": mine ? "yes: it is the key in this browser" : "no" }),
    el("p", { class: "label" }, "LATEST TRANSACTIONS IT SIGNED"),
    txs.length ? table(["Block", "Message", "Result", "Tx"], txs.map((t) => [fmt(t.height), t.tx.body.messages.map((m) => m["@type"].replace("/structs.structs.Msg", "")).join(", "), t.code === 0 ? "ok" : `code ${t.code}`, idLink(t.txhash)])) : el("p", { class: "hint" }, "None found.")));
}
const addrLink = (a) => el("button", { class: "id", type: "button", onclick: () => inspect(a) }, a);
async function inspectTx(hash) {
  openPanel(`transaction ${hash.slice(0, 10)}…`, el("p", {}, "Reading…"));
  const t = (await lcdOr(`/cosmos/tx/v1beta1/txs/${hash}`))?.tx_response;
  if (!t) { openPanel("transaction", el("p", {}, "The chain has no such transaction (yet).")); return; }
  const events = (t.events || []).filter((e) => e.type.startsWith("structs"));
  const signer = t.tx.body.messages[0]?.creator;
  const pid = signer ? await playerIdFor(signer) : null;
  const fee = (t.tx.auth_info?.fee?.amount || []).map((c) => `${c.amount} ${c.denom}`).join(", ") || "0";
  openPanel(`transaction ${hash.slice(0, 10)}…`, el("div", {},
    kv({ "Block": fmt(t.height), "Time": t.timestamp ? new Date(t.timestamp).toLocaleString() : "—", "Result": t.code === 0 ? "accepted" : `failed: ${t.codespace} code ${t.code}`,
      "Signed by": signer ? el("span", {}, addrLink(signer), pid ? el("span", {}, " = player ", idLink(pid)) : "", signer === loadAccount()?.address ? " (this Lab)" : "") : "—",
      "Gas": `${fmt(t.gas_used)} used of ${fmt(t.gas_wanted)} · fee ${fee} (Structs messages are free)` }),
    t.code ? lessonCard(explain(t.raw_log, t.code, t.codespace)) : null,
    ...t.tx.body.messages.map((m) => { const { "@type": ty, ...rest } = m; const payload = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v])); if (payload.operatingAmbit && isNaN(payload.operatingAmbit)) payload.operatingAmbit = AMBITS[String(payload.operatingAmbit).toLowerCase()] || payload.operatingAmbit; return el("div", { class: "card" }, el("p", { class: "label" }, ty.replace("/structs.structs.", "")), kv(Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, typeof v === "string" && v.startsWith("structs1") ? addrLink(v) : linkify(typeof v === "object" ? JSON.stringify(v) : String(v))]))), elsewhereBox(ty, payload)); }),
    rawBlock(`Events (${events.length})`, "", events), rawBlock("Whole transaction", `GET /cosmos/tx/v1beta1/txs/${hash}`, t)));
}
function inspectError(code) {
  openPanel(`error ${code}`, el("div", {}, lessonCard(explain(`(${code})`, code)), el("a", { href: "/play/errors" }, "All error strings")));
}

// ------------------------------------------------------------------ terminal
const HISTORY = [];
function toggleTerminal() {
  const t = $("#lab-terminal");
  t.hidden = !t.hidden;
  if (!t.hidden) { if (!t.firstChild) buildTerminal(t); t.querySelector("input").focus(); }
}
function buildTerminal(t) {
  const lines = el("div", { class: "term-lines", "aria-live": "polite" });
  const input = el("input", { class: "term-input", autocapitalize: "none", autocorrect: "off", spellcheck: "false", "aria-label": "Lab terminal", placeholder: "help" });
  const print = (...kids) => { lines.append(el("div", {}, ...kids)); lines.scrollTop = lines.scrollHeight; };
  const say = (typeUrl, payload, why) => { const e = elsewhere(typeUrl, payload); print(why); if (e) { print(el("code", { class: "cli" }, e.cli)); print(el("code", { class: "mcp" }, e.mcp)); } };
  const cmds = {
    help: () => print("who <id, tx, address> · why <code or text> · go <area> · explore · build <type id> <ambit> <slot> · activate <struct> · defend <defender> [protected] · attack <ship> <target> [primary|secondary] · move <planet> · mine · refine · hash · watch <subject> · clear · or paste a structsd tx structs … line"),
    who: (id) => { inspect(id); print("Opened ", idLink(id), " in the Inspector."); },
    why: (...w) => { const text = w.join(" "); if (text === "1453" && S?.fleet) { const e = elsewhere("/structs.structs.MsgFleetMove", { fleetId: S.fleet.Fleet.id, destinationLocationId: S.player.Player.planetId }); setTimeout(() => print(el("code", { class: "cli" }, e.cli)), 0); } const l = explain(/^\d{4}$/.test(text) ? `(${text})` : text, /^\d{4}$/.test(text) ? text : undefined); print(l.rows[0] ? `${l.rows[0].meaning.replace(/`/g, "")} — ${l.rows[0].fix.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/`/g, "").replace("[fleet-id]", S?.fleet?.Fleet.id || "[fleet-id]").replace("[your-planet-id]", S?.player?.Player.planetId || "[your-planet-id]")}${/\b[NM]\b/.test(l.rows[0].fix) ? " (N and M are the two numbers in your error message.)" : ""}` : "No stored explanation; see /play/errors."); },
    go: (area) => { go(area); print(`Opened ${area}.`); },
    explore: () => { const p = { playerId: S?.account.playerId }; say("/structs.structs.MsgPlanetExplore", p, "Opened in Send, simulated first:"); openSend("/structs.structs.MsgPlanetExplore", p, ""); },
    build: (type, ambit, slot) => { if (!type || !AMBITS[String(ambit).toLowerCase()]) { print("Usage: build <type id> <space|air|land|water> <slot 0-3>. Type ids are in each build sheet."); return; } const p = { playerId: S?.account.playerId, structTypeId: String(type), operatingAmbit: AMBITS[String(ambit).toLowerCase()], slot: String(slot ?? 0) }; say("/structs.structs.MsgStructBuildInitiate", p, "Opened in Send, simulated first:"); openSend("/structs.structs.MsgStructBuildInitiate", p, ""); },
    activate: (id) => { const p = { structId: id }; say("/structs.structs.MsgStructActivate", p, "Opened in Send, simulated first:"); openSend("/structs.structs.MsgStructActivate", p, ""); },
    move: (dest) => { const p = { fleetId: S?.fleet?.Fleet.id, destinationLocationId: dest }; say("/structs.structs.MsgFleetMove", p, "Opened in Send, simulated first:"); openSend("/structs.structs.MsgFleetMove", p, ""); },
    hash: () => { go("hashing"); print("Opened Hashing."); },
    attack: (attacker, target, wpn = "primary") => { if (!attacker || !target) { print("Usage: attack <your ship> <target struct> [primary|secondary]. War lists targets where your fleet is."); return; } const p = { operatingStructId: attacker, targetStructId: [target], weaponSystem: /^s/i.test(wpn) ? "secondaryWeapon" : "primaryWeapon" }; say(ATTACK, p, "Opened in Send, simulated first:"); openSend(ATTACK, p, "An attack. War → Attack shows each target's defenses and reads the result back."); },
    mine: () => { const ex = S?.structs.find((x) => x.Struct.type === "14"); HASH_FOCUS = ex?.Struct.id; go("hashing"); say("/structs.structs.MsgStructOreMinerComplete", { structId: ex?.Struct.id || "<extractor>" }, "Mining is a proof: opened it in Hashing."); },
    refine: () => { const rf = S?.structs.find((x) => x.Struct.type === "15"); HASH_FOCUS = rf?.Struct.id; go("hashing"); say("/structs.structs.MsgStructOreRefineryComplete", { structId: rf?.Struct.id || "<refinery>" }, "Refining is a proof: opened it in Hashing."); },
    defend: (defender, protectedId) => { const p = { defenderStructId: defender, protectedStructId: protectedId || S?.fleet?.Fleet.commandStruct }; say("/structs.structs.MsgStructDefenseSet", p, "Opened in Send, simulated first:"); openSend("/structs.structs.MsgStructDefenseSet", p, "Costs 1 charge. Only fleet ships can defend."); },
    structsd: (...w) => {
      // A pasted structsd line: map it to the same message and open it in Send.
      const args = w.join(" ").split(" -- ")[1]?.trim().split(/\s+/) || [];
      const cmd = w[2];
      const map = {
        "planet-explore": () => ["/structs.structs.MsgPlanetExplore", { playerId: args[0] }],
        "struct-build-initiate": () => ["/structs.structs.MsgStructBuildInitiate", { playerId: args[0], structTypeId: args[1], operatingAmbit: AMBITS[args[2]] || Number(args[2]), slot: args[3] }],
        "struct-activate": () => ["/structs.structs.MsgStructActivate", { structId: args[0] }],
        "struct-deactivate": () => ["/structs.structs.MsgStructDeactivate", { structId: args[0] }],
        "fleet-move": () => ["/structs.structs.MsgFleetMove", { fleetId: args[0], destinationLocationId: args[1] }],
        "struct-defense-set": () => ["/structs.structs.MsgStructDefenseSet", { defenderStructId: args[0], protectedStructId: args[1] }],
        "agreement-open": () => ["/structs.structs.MsgAgreementOpen", { providerId: args[0], duration: args[1], capacity: args[2] }],
      };
      if (w[0] !== "tx" || w[1] !== "structs" || !map[cmd]) { print(`The Lab can run these structsd commands: ${Object.keys(map).join(", ")}. Compute commands (…-compute) run in Hashing.`); return; }
      if (!args.length) { print("Put -- before the IDs, as in the lines the Lab shows."); return; }
      const [typeUrl, payload] = map[cmd]();
      print("Same message, opened in Send and simulated first. Flags like --from and --node are not needed here: the Lab signs as your Lab player.");
      openSend(typeUrl, payload, "From your pasted structsd line.");
    },
    watch: (subject) => { go("stream"); setTimeout(() => { const s = $("#lab-subject"); if (s && subject) { s.value = subject; s.closest("section").querySelector(".btn.primary").click(); } }, 50); print(`Listening to ${subject || "the default subject"}.`); },
    clear: () => lines.replaceChildren(),
  };
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const line = input.value.trim(); input.value = "";
    if (!line) return;
    HISTORY.push(line);
    print(el("span", { class: "prompt" }, "> "), line);
    const [c0, ...args] = line.split(/\s+/);
    const c = c0.toLowerCase();
    try { (cmds[c] || (() => print(`Unknown command "${c}". Type help.`)))(...args); } catch (err) { print(el("span", { class: "bad" }, err.message)); }
  });
  t.append(el("div", { class: "term-head" }, el("span", { class: "label" }, "TERMINAL"), el("span", { class: "hint" }, "Every action also prints its structsd command and Desktop MCP call."), btn("Close", toggleTerminal)), lines, input);
  print("Type help. Try: why 1200 · who 5-1 · build 14 land 0");
}

// ------------------------------------------------------------------ boot
async function boot() {
  const root = $("#lab");
  if (!root) return;
  renderShell(root);
  const terminalButton = el("button", { class: "btn term-toggle", type: "button", onclick: toggleTerminal }, "Terminal");
  $(".rail").append(terminalButton);
  loadKnowledge(); // lessons need it only after a failure; don't hold the first paint for it
  measureBlockSeconds().then(() => { if (S) renderChrome(); });
  show(location.hash.slice(1) || "planet");
  renderChrome();
  try {
    await ensurePlayer();
    await refresh();
    renderChrome();
    show(location.hash.slice(1) || "planet");
    autopilot();
  } catch { /* the onboarding card shows the failure */ }
  // Keeps running in a background tab (browsers may slow the timer there), so autopilot keeps working.
  setInterval(() => {
    if (!loadAccount()?.playerId) return;
    // In a hidden tab, only wake when autopilot has something due in the next two minutes.
    if (document.visibilityState !== "visible") {
      const v = [...AUTO.values()], h = S?.height || 0;
      const due = AUTO_ON && v.some((x) => x.status === "running" || (x.status === "waiting" && x.readyAt - h < 20));
      if (!due) { if (S) S.height += 5; return; } // keep a rough clock for the next check
    }
    refresh().then(() => { renderChrome(); if (SEEN_PREV !== undefined) snapshotSeen(); autopilot(); }).catch(() => {}); }, 30000);
}
boot();
