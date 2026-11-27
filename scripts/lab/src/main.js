// The structs.ai Lab: learn Structs by playing it.
//
// A console with areas (your planet, industry, hashing, war, economy, guild, the live
// stream, a message builder, system). Every ID on the page opens the Inspector; every
// failure is explained from the docs' own rules and error strings; every action shows
// the structsd command and the Structs Desktop MCP call that would do the same.
//
// The player is made automatically on first visit and kept in this browser.

import { wsconnect } from "@nats-io/nats-core";
import {
  CONFIG, $, el, pretty, sleep, fmt, watts, grams, duration, seconds, term, GLOSSARY,
  KNOW, loadKnowledge, explain, lessonCard, loadAccount, saveAccount, loadSeen, saveSeen, flags, setFlag,
  lcd, lcdOr, height, structTypes, AMBITS, AMBIT_BIT, AMBIT_ORDER, txsBy, createAccount, waitForPlayer,
  api, apiData, forget, API_LOG, schemas, msgType, buildMsg, simulate, broadcast, errorCode, elsewhere,
} from "./core.js";
import { findJobs, jobNow, runJob, stop, running, THREADS, measureRate, rate, expectedSeconds, comfortableDifficulty, difficulty, ageFor, sha256Hex, KIND, structsOf } from "./engine.js";

// ------------------------------------------------------------------ state
let S = null; // the latest snapshot of your game
let LOADING = null;

async function loadState() {
  const account = loadAccount();
  if (!account?.playerId) return null;
  const [h, player] = await Promise.all([height(), lcd(`/structs/player/${account.playerId}`)]);
  const planetId = player.Player?.planetId;
  const fleetId = player.Player?.fleetId;
  const [planet, fleet, power, oreStats] = await Promise.all([
    planetId ? lcdOr(`/structs/planet/${planetId}`) : null,
    fleetId ? lcdOr(`/structs/fleet/${fleetId}`) : null,
    apiData(`/player/${account.playerId}/power`, { ttl: 15000 }),
    apiData(`/player/${account.playerId}/ore/stats`, { ttl: 15000 }),
  ]);
  const ids = new Set();
  if (planet) for (const a of AMBIT_ORDER) for (const id of planet.Planet[a] || []) if (id) ids.add(id);
  if (fleet) { if (fleet.Fleet.commandStruct) ids.add(fleet.Fleet.commandStruct); for (const a of AMBIT_ORDER) for (const id of fleet.Fleet[a] || []) if (id) ids.add(id); }
  const structs = await structsOf([...ids]);
  S = { account, height: h, player, planet, fleet, structs, power, oreStats, types: await structTypes(), at: Date.now() };
  return S;
}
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
const ID_RE = /\b(\d{1,2}-\d+)\b/g;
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
  return el("div", { class: "tablewrap" }, el("table", {}, el("thead", {}, el("tr", {}, head.map((h) => el("th", {}, h)))), el("tbody", {}, rows.map((r) => el("tr", {}, r.map((c) => el("td", {}, c)))))));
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
function card(title, color, ...kids) { return el("section", { class: `card ${color || ""}` }, el("p", { class: "label" }, title), ...kids); }
const set = (n, ...kids) => { n.replaceChildren(); return put(n, ...kids); };
const put = (n, ...kids) => { n.append(...kids.flat(Infinity).filter((k) => k != null && k !== false)); return n; };
const btn = (text, onclick, cls = "") => el("button", { class: `btn ${cls}`, type: "button", onclick }, text);
function elsewhereBox(typeUrl, payload) {
  const e = elsewhere(typeUrl, payload);
  if (!e) return null;
  return el("div", { class: "elsewhere" }, el("p", { class: "label" }, "THE SAME STEP ELSEWHERE"),
    el("code", { class: "cli" }, e.cli), el("code", { class: "mcp" }, e.mcp),
    el("div", { class: "row" }, btn("Copy CLI", () => navigator.clipboard?.writeText(e.cli)), btn("Copy MCP", () => navigator.clipboard?.writeText(e.mcp))));
}

// ------------------------------------------------------------------ sending, explained
/** Simulate or send a message and render what happened, with the lesson on failure. */
async function send(typeUrl, payload, out, { really = true, after } = {}) {
  const account = loadAccount();
  set(out, el("p", {}, really ? "Signing and sending…" : "Simulating (nothing is sent)…"));
  let msg;
  try { msg = buildMsg(typeUrl, payload, account); } catch (e) { set(out, el("p", { class: "bad" }, "Could not build the message: " + e.message)); return null; }
  const shown = el("details", { class: "raw" }, el("summary", {}, "The message you signed"), el("pre", {}, pretty({ typeUrl, value: { ...payload, creator: account.address } })));
  const also = elsewhereBox(typeUrl, payload);
  try {
    const gas = await simulate(account, msg);
    if (!really) { set(out, el("p", { class: "ok" }, `✓ The chain would accept this (simulated gas ${fmt(gas)}). Nothing was sent.`), shown, also); return { simulated: true }; }
    const res = await broadcast(account, msg);
    if (res.stage === "pending") set(out, el("p", {}, "Sent (", idLink(res.txhash), ") but not in a block yet."), shown, also);
    else if (res.code === 0) {
      const events = (res.events || []).filter((e) => e.type.startsWith("structs"));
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
    set(out, el("p", { class: "bad" }, really ? "✗ The chain rejected it." : "✗ The chain would reject this."), el("pre", {}, text.slice(0, 1200)), lessonCard(explain(text, errorCode(e))), shown, also);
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
function show(id) {
  const area = AREAS.find((a) => a.id === id) || AREAS[0];
  CURRENT = area.id;
  for (const b of document.querySelectorAll("[data-area]")) b.setAttribute("aria-current", b.dataset.area === area.id ? "page" : "false");
  const root = $("#lab-main");
  // Each visit to an area renders into its own view, so a slower render from an
  // earlier visit can never write into the one on screen.
  const main = el("div", { class: "view" });
  root.replaceChildren(el("h2", { class: "area-title" }, area.label), main);
  root.focus({ preventScroll: true });
  if (!loadAccount()?.playerId && !["stream", "system"].includes(area.id)) { put(main, renderOnboarding()); return; }
  Promise.resolve(area.render(main)).catch((e) => put(main, el("p", { class: "bad" }, e.message)));
  if (area.id === "war") setFlag("visitedWar");
}

function renderChrome() {
  const strip = $("#lab-strip");
  if (!strip) return;
  const a = loadAccount();
  if (!S || !a?.playerId) { strip.replaceChildren(el("span", {}, a?.playerId ? "Reading the chain…" : "Making your player…")); return; }
  const pw = powerNumbers();
  const online = pw.margin >= 0;
  strip.replaceChildren();
  put(strip,
    el("span", {}, "player ", idLink(a.playerId), " ", el("span", { class: "hint" }, a.username || "")),
    el("span", { class: online ? "ok" : "bad" }, online ? "● online" : "● offline", ` · ${watts(pw.margin)} headroom`),
    el("span", {}, "block ", fmt(S.height)),
    el("span", {}, term("charge", "charge"), ` ${charge() > 1000 ? "full" : fmt(charge())}`),
    running() ? el("button", { class: "id", type: "button", onclick: () => go("hashing") }, "⛏ hashing…") : null,
  );
}

function renderShell(root) {
  const rail = el("nav", { class: "rail", "aria-label": "Lab areas" },
    AREAS.map((a) => el("a", { href: "#" + a.id, "data-area": a.id }, a.label)),
    el("p", { class: "rail-note" }, "Dotted words explain themselves. Press ", el("kbd", {}, "`"), " for the terminal."));
  root.replaceChildren(
    el("div", { id: "lab-strip", class: "strip", role: "status" }),
    el("div", { class: "shell" },
      rail,
      el("main", { id: "lab-main", class: "main", tabindex: "-1" }),
      el("aside", { id: "lab-inspector", class: "inspector", "aria-label": "Inspector", hidden: true })),
    el("div", { id: "lab-terminal", class: "terminal", hidden: true }),
    el("nav", { class: "tabbar", "aria-label": "Lab areas" }, AREAS.filter((a) => ["planet", "war", "economy", "guild", "hashing"].includes(a.id)).map((a) => el("a", { href: "#" + a.id, "data-area": a.id }, a.label.replace("Your ", ""))), el("a", { href: "#system", "data-area": "system" }, "More")),
  );
  window.addEventListener("hashchange", () => show(location.hash.slice(1)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "`" && !/input|textarea|select/i.test(document.activeElement?.tagName || "")) { e.preventDefault(); toggleTerminal(); }
    if (e.key === "Escape") closeInspector();
  });
}

// ------------------------------------------------------------------ onboarding (automatic)
let CREATING = null;
function renderOnboarding() {
  const box = card("YOUR LAB PLAYER", "teal", el("p", {}, "Making a disposable testnet player for you: a new key in this browser, joined to the guild that runs beta.playstructs.com. No funds or sign-in needed."), el("ul", { id: "lab-log", class: "log" }));
  return box;
}
function log(m) { $("#lab-log")?.append(el("li", {}, m)); }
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
    { id: "refinery-done", title: "Finish the refinery", done: !!rf?.structAttributes?.isBuilt, why: `The refinery's build range is ${types[15]?.buildDifficulty || 700}: the proof gets cheap after about an hour. The Hashing area waits for you and finishes it.`, hash: rf?.Struct.id },
    { id: "mine", title: "Mine your first ore", done: oreMined > 0 || storedOre() > 0, why: "Mining starts by itself once the extractor is online; the proof gets cheap after many hours. Keep the refinery's clock running at the same time, so refining is ready when the ore lands.", hash: ex?.Struct.id },
    { id: "refine", title: "Refine it into Alpha", done: vaultUalpha() > 0, why: "One ore becomes one gram of Alpha in your vault. From then on, a raid cannot take it.", hash: rf?.Struct.id },
    { id: "war", title: "Read your own exposure", done: !!flags().visitedWar, why: "Open War: see what a raider could take from you right now, and why.", go: "war" },
  ];
}

// ------------------------------------------------------------------ area: your planet
async function renderPlanet(main) {
  if (!S) await refresh();
  renderChrome();
  const top = el("div", { class: "grid2" });
  put(main, top);
  put(top, await sinceYouLeft(), atRiskNow());
  put(main, nextStep(), twin());
}

// The last time this page was open with this player. Read once at load, then kept current.
let SEEN_PREV;
// A reload within ten minutes is the same visit, so it keeps comparing against the visit before.
const VISIT_GAP_MS = 10 * 60 * 1000;
let SEEN_BASE = null;
const snapshotSeen = () => saveSeen({ playerId: S.account.playerId, height: S.height, at: Date.now(), ore: S.oreStats, vault: vaultUalpha(), base: SEEN_BASE });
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
    box.querySelector(".label").textContent = "WELCOME";
    put(box, el("p", {}, "This is your first visit with this player. Next time, this card tells you what happened while you were away: raids, mining, refining, power."));
    return box;
  }
  const blocks = S.height - seen.height;
  box.querySelector(".label").textContent = `SINCE YOUR LAST VISIT · ${duration(blocks).toUpperCase()} AGO`;
  put(box, el("p", { class: "hint" }, `blocks ${fmt(seen.height)} → ${fmt(S.height)}`));
  const rows = (await apiData(`/planet-activity/player/${S.account.playerId}/page/1?since_height=${seen.height}&limit=200`)) || [];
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
  if (statuses) lines.push(el("p", {}, `${statuses} struct status change${statuses === 1 ? "" : "s"} (online, offline, built).`));
  put(box, ...lines, el("p", { class: "hint" }, `From planet activity (${rows.length} rows) and your ore stats.`),
    el("div", { class: "row" }, btn("Read it as a story", () => storyDialog(rows, { minedNow, seized, vaultDelta, blocks }))));
  return box;
}

function storyDialog(rows, d) {
  const sentences = [];
  sentences.push(`Over the last ${duration(d.blocks)}, your planet ${S.player.Player.planetId} ${d.seized > 0 ? `was raided and lost ${d.seized} ore` : "was left in peace"}.`);
  if (d.minedNow > 0) sentences.push(`Your extractor dug up ${d.minedNow} ore.`);
  if (d.vaultDelta > 0) sentences.push(`Your refinery turned ore into ${grams(d.vaultDelta)} of Alpha, now safe in your vault.`);
  for (const r of rows.slice(0, 6)) sentences.push(`At block ${fmt(r.block_height)}: ${r.category.replace(/_/g, " ")}.`);
  openPanel("Your planet's story", el("div", {}, sentences.map((s) => el("p", {}, linkify(s)))));
}

function atRiskNow() {
  const r = raidable(), ore = storedOre();
  const shield = S.planet?.planetAttributes?.planetaryShield;
  const box = card("AT RISK NOW", "amber",
    el("p", {}, el("strong", {}, `${ore} `), term("ore"), ore ? " on your planet can be stolen until it is refined." : " stored: a raid would find nothing to take."),
    el("p", {}, r.yes ? el("strong", { class: "bad" }, "Your planet can be raided now. ") : el("strong", { class: "ok" }, "Your planet cannot be raided now. "), r.why),
    shield ? el("p", { class: "hint" }, "Its ", term("shield"), ` is ${shield}: the bigger, the slower a raider's proof.`) : null,
    el("p", {}, el("strong", { class: "ok" }, grams(vaultUalpha())), " of ", term("alpha", "Alpha"), " in your ", term("vault"), " is safe."),
    r.yes && !fleetHome() && S.fleet ? el("div", { class: "row" }, btn("Bring the fleet home", () => openSend("/structs.structs.MsgFleetMove", { fleetId: S.fleet.Fleet.id, destinationLocationId: S.player.Player.planetId }, "Brings your Command Ship home so your planet cannot be raided. Moving costs 3 charge."), "primary")) : null,
  );
  return box;
}

function nextStep() {
  const qs = quests();
  const i = qs.findIndex((q) => !q.done);
  const box = card(i < 0 ? "ALL QUESTS DONE" : `NEXT STEP · ${term("quest", "QUEST").textContent} ${i + 1} OF ${qs.length}`, "teal");
  if (flags().skipQuests) { put(box, el("p", {}, "Quests are hidden. "), btn("Show them again", () => { setFlag("skipQuests", false); show("planet"); })); return box; }
  if (i < 0) { put(box, el("p", {}, "You have played the whole first hour. Keep mining and refining, read your exposure in War, or try the Economy.")); return box; }
  const q = qs[i];
  put(box, el("p", { class: "big" }, q.title), el("p", {}, linkify(q.why)));
  const out = el("div", { class: "result" });
  const row = el("div", { class: "row" });
  if (q.action) {
    row.append(btn(q.action.label, () => send(q.action.typeUrl, q.action.payload, out, { after: () => show("planet") }), "primary"), btn("Simulate first", () => send(q.action.typeUrl, q.action.payload, out, { really: false })));
  }
  if (q.hash) row.append(btn("Open in Hashing", () => { HASH_FOCUS = q.hash; go("hashing"); }, q.action ? "" : "primary"));
  if (q.go) row.append(btn("Open " + q.go, () => go(q.go), "primary"));
  row.append(btn("Skip the quests", () => { setFlag("skipQuests"); show("planet"); }));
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
  put(box, el("div", { class: "row" }, "planet ", idLink(P.id), el("span", { class: "chip" }, `${S.planet.gridAttributes?.ore ?? "?"} ore left to mine`), el("span", { class: "chip" }, `load ${watts(pw.load)} of ${watts(pw.capacity)}`), el("span", { class: "chip" }, term("shield"), ` ${S.planet.planetAttributes?.planetaryShield}`)));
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
    if (cs && cs.Struct.operatingAmbit === ambit && fleetHome()) put(rowEl, el("span", { class: "fleet-tag" }, "fleet: ", slotTile(cs)));
    put(grid, rowEl);
  }
  put(box, grid, el("p", { class: "hint" }, "Click a struct to inspect it, or an empty slot to build there. Your fleet is ", fleetHome() ? "home" : el("strong", { class: "bad" }, "away"), "."));
  return box;
}
function slotTile(s) {
  const a = s.structAttributes || {};
  const t = S.types[s.Struct.type];
  const state = a.isDestroyed ? "destroyed" : !a.isBuilt ? "building" : a.isOnline ? "online" : "offline";
  return el("button", { class: `slot ${state}`, type: "button", onclick: () => inspect(s.Struct.id) },
    el("span", { class: "slot-name" }, t?.type || "struct"), el("span", { class: "slot-id" }, s.Struct.id),
    el("span", { class: "hint" }, state, t ? ` · ${watts(t.passiveDraw)}` : ""));
}
function buildSheet(ambit, slot) {
  const pw = powerNumbers();
  const options = Object.values(S.types).filter((t) => t.category === "planet" && (Number(t.possibleAmbit) & AMBIT_BIT[ambit]));
  const out = el("div", { class: "result" });
  openPanel(`Build in ${ambit}, slot ${slot}`, el("div", {},
    el("p", {}, `Structs that can stand in ${ambit}. You have ${watts(pw.margin)} free.`),
    options.length ? table(["Struct", "Power", "Build range", ""], options.map((t) => [t.type, watts(t.buildDraw), fmt(t.buildDifficulty),
      btn(Number(t.buildDraw) > pw.margin ? "Not enough power" : "Build", () => send("/structs.structs.MsgStructBuildInitiate", { playerId: S.account.playerId, structTypeId: t.id, operatingAmbit: AMBITS[ambit], slot: String(slot) }, out), Number(t.buildDraw) > pw.margin ? "" : "primary")])) : el("p", {}, "No planet struct can stand in this ambit."),
    el("p", { class: "hint" }, "Building costs 1 ", term("charge"), " and the struct's power while it builds. A failure is explained below."),
    out));
}

// ------------------------------------------------------------------ area: industry
async function renderIndustry(main) {
  await refresh(); renderChrome();
  const rows = S.structs.map((s) => {
    const a = s.structAttributes || {}, t = S.types[s.Struct.type];
    return [idLink(s.Struct.id), t?.type || s.Struct.type, `${s.Struct.operatingAmbit} · ${s.Struct.slot}`, a.isDestroyed ? "destroyed" : !a.isBuilt ? "building" : a.isOnline ? "online" : "offline", t ? watts(t.passiveDraw) : "",
      a.isBuilt && !a.isDestroyed ? btn(a.isOnline ? "Deactivate" : "Activate", () => openSend(a.isOnline ? "/structs.structs.MsgStructDeactivate" : "/structs.structs.MsgStructActivate", { structId: s.Struct.id }, a.isOnline ? "Frees power. Costs no charge." : "Brings it online. Costs 2 charge and its power.")) : ""];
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

// ------------------------------------------------------------------ area: hashing
let HASH_FOCUS = null;
const JOB_STATE = new Map(); // job key → { target, status, el }
async function renderHashing(main) {
  await refresh(); renderChrome();
  const r1 = measureRate();
  const comfy = comfortableDifficulty(5);
  put(main, card("HOW PROOF-OF-WORK WORKS", "teal",
    el("p", {}, "Builds, mines, refines and raids finish with a ", term("proof-of-work"), ". Your browser tries ", term("nonce", "nonces"), " — 0, 1, 2, … — and hashes each one with SHA-256 until the hash starts with enough zeros. The number of zeros needed is the ", term("difficulty"), "."),
    el("p", {}, "Difficulty starts at 64 (impossible) and falls as the job ages. So the game rewards starting early and finishing later: wait until it is cheap, then hash for a second."),
    el("pre", { class: "formula" }, "hash input = {id}{BUILD|MINE|REFINE}{start block}NONCE{nonce}\n           = {fleet}@{planet}RAID{start block}NONCE{nonce}\nproof      = sha256(hash input), as 64 hex characters\nvalid when = the proof starts with `difficulty` zeros\ndifficulty = 64 − max{k : range^k ≤ age^63}"),
    kv({ "This machine": `${fmt(r1)} hashes/s per thread × ${THREADS} threads = ${fmt(rate())} hashes/s`, "Comfortable here": `difficulty ${comfy} takes about ${seconds(expectedSeconds(comfy))} on average; each extra zero is 16× longer` }),
    tryOne()));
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
    kv({
      "Hash input": el("code", {}, job.prefix, el("span", { class: "hint" }, "{nonce}")),
      "Range": `${fmt(job.range)} (${job.kind === "raid" ? "the target's shield" : job.kind === "build" ? "the struct type's build difficulty" : `the struct type's ${job.kind} difficulty`})`,
      "Age": `${fmt(now.age)} blocks (${duration(now.age)})`,
      "Difficulty now": el("span", {}, el("strong", {}, String(now.d)), now.d > 12 ? ` → about 16^${now.d} tries: ${seconds(now.expect)} on this machine` : ` → about ${fmt(16 ** now.d)} tries, ${seconds(now.expect)} here`),
    }),
    curve(job, S.height, st.target),
    el("div", { class: "row" },
      el("label", {}, "Hash when difficulty ≤ ", targetInput),
      el("span", { class: "hint" }, now.d <= st.target ? "That is now." : `In ${fmt(waitFor)} blocks, about ${duration(waitFor)}.`)),
    el("div", { class: "row" },
      btn(now.d <= st.target ? "Hash and submit" : "Wait, then hash and submit", async (e) => {
        if (job.blocked && !confirm(job.blocked + " Try anyway?")) return;
        st.target = Number(targetInput.value) || st.target;
        e.target.disabled = true;
        try { await doJob(job, st.target, live, out); } finally { e.target.disabled = false; }
      }, "primary"),
      btn("Stop", () => { job.aborted = true; stop(); live.append(el("p", {}, "Stopped.")); })),
    live, out,
    elsewhereBox(KIND[job.kind].msg, { [KIND[job.kind].key]: job.id }),
  );
  targetInput.onchange = () => { st.target = Number(targetInput.value) || st.target; };
  return box;
}

async function doJob(job, target, live, out) {
  job.aborted = false;
  const account = loadAccount();
  const lines = { phase: el("p", { class: "big" }), stats: el("p", {}), best: el("pre", { class: "hashline" }), recent: el("pre", { class: "hashline dim" }), odds: el("div", { class: "bar" }, el("div")) };
  live.replaceChildren(...Object.values(lines));
  try {
    const res = await runJob(job, account, target, (r) => {
      if (r.phase === "waiting") {
        lines.phase.textContent = `Waiting: difficulty ${r.d} at block ${fmt(r.height)}. Hashing starts at ${target}. No CPU is used while waiting.`;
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
        lines.phase.textContent = `Found it: nonce ${r.nonce}, about ${fmt(Number(r.nonce) + 1)} tries across ${THREADS} threads (${seconds(r.ms / 1000)}). On average difficulty ${r.d} takes ${fmt(16 ** r.d)}.`;
        lines.best.replaceChildren(`proof (${r.zeros} zeros, needed ${r.d}):\n`, hexZeros(r.hex, r.d));
        lines.stats.textContent = `Checked again here: sha256("${job.prefix}${r.nonce}") = the proof, and it clears the chain's difficulty now (${r.chainD}).`;
      } else if (r.phase === "sending") {
        lines.recent.textContent = "Submitting the complete message with the proof and nonce…";
      }
    });
    if (res.code === 0) {
      set(out, el("p", { class: "ok" }, `✓ Accepted in block ${fmt(res.height)}. Transaction `, idLink(res.txhash), "."), job.kind === "mine" ? el("p", {}, "You mined 1 ore. It is stealable until it is refined. The planet's mine clock restarts now.") : job.kind === "refine" ? el("p", {}, "1 ore became 1 g of Alpha in your vault. The refine clock restarts now.") : job.kind === "build" ? el("p", {}, "The struct is built and comes online if you have the power.") : null);
      forget(); await refresh(); renderChrome();
    } else {
      set(out, el("p", { class: "bad" }, `✗ Rejected: ${res.codespace || ""} code ${res.code}`), el("pre", {}, res.raw_log || ""), lessonCard(explain(res.raw_log, res.code, res.codespace)));
    }
  } catch (e) {
    set(out, el("p", { class: "bad" }, e.message), e.message === "Stopped." ? null : lessonCard(explain(e.message, errorCode(e))));
  }
}

// ------------------------------------------------------------------ area: war
async function renderWar(main) {
  await refresh(); renderChrome();
  const r = raidable();
  const F = S.fleet?.Fleet;
  put(main, card("YOUR EXPOSURE", r.yes ? "red" : "teal",
    el("p", { class: "big" }, r.yes ? "Your planet can be raided now." : "Your planet cannot be raided now."),
    el("p", {}, r.why, " A ", term("raid"), ` would take your ${storedOre()} stored ore and nothing else.`),
    F ? kv({ "Fleet": idLink(F.id), "Where": el("span", {}, linkify(`${F.locationType} ${F.locationId}`), fleetHome() ? " (home)" : " (away)"), "Status": F.status, "Command Ship": F.commandStruct ? idLink(F.commandStruct) : "none" }) : el("p", {}, "No fleet yet: explore a planet first."),
    F ? el("p", { class: "warn" }, "Sending your fleet away leaves your own planet raidable while it is gone.") : null,
    F ? el("div", { class: "row" }, fleetHome() ? null : btn("Bring the fleet home", () => openSend("/structs.structs.MsgFleetMove", { fleetId: F.id, destinationLocationId: S.player.Player.planetId }, "Moving costs 3 charge."), "primary"),
      btn("Move the fleet…", () => openSend("/structs.structs.MsgFleetMove", { fleetId: F.id, destinationLocationId: "" }, "Name a planet. Your own planet is raidable while the fleet is away."))) : null));
  const [atRisk, raids, mine] = await Promise.all([
    apiData(`/player/power/at-risk?limit=15`),
    apiData(`/planet-raid/all/page/1?limit=15`),
    apiData(`/planet-activity/player/${S.account.playerId}/page/1?category=raid_status&limit=20`),
  ]);
  put(main, 
    card("PLAYERS CLOSE TO GOING OFFLINE", "", el("p", { class: "hint" }, "From the Guild API, lowest power margin first. A player who goes offline cannot act; whether their planet is raidable depends on their Command Ship. Open one to check."), Array.isArray(atRisk) ? table(["Player", "Name", "Power margin", ""], atRisk.map((r) => [idLink(r.player_id || r.id), r.username || "—", watts(r.margin_p), Number(r.margin_p) < 0 ? el("span", { class: "bad" }, "over capacity") : "ok"])) : el("p", { class: "hint" }, "Unavailable."), rawBlock("Raw", "GET /api/player/power/at-risk", atRisk)),
    card("RAIDS ACROSS THE GALAXY", "", rowsTable(raids, ["planet_id", "fleet_id", "status", "seized_ore", "updated_at"]), rawBlock("Raw", "GET /api/planet-raid/all/page/1", raids)),
    card("RAIDS THAT TOUCHED YOU", "", rowsTable(mine, ["block_height", "planet_id", "category", "detail"]), el("p", { class: "hint" }, "Rows from planet activity, category raid_status.")),
  );
}

// ------------------------------------------------------------------ area: economy
async function renderEconomy(main) {
  await refresh(); renderChrome();
  const pid = S.account.playerId;
  const [player, ledger, market, infusion] = await Promise.all([
    apiData(`/player/${pid}`), apiData(`/ledger/player/${pid}/page/1?limit=25`), apiData(`/provider/market`), apiData(`/infusion/player/${pid}`),
  ]);
  const rows = Array.isArray(market) ? [...market].sort((a, b) => Number(a.alpha_equivalent_rate_p ?? Infinity) - Number(b.alpha_equivalent_rate_p ?? Infinity)) : [];
  put(main, 
    card("YOUR VAULT", "teal",
      el("p", { class: "big" }, grams(vaultUalpha()), " of ", term("alpha", "Alpha")),
      el("p", {}, "Alpha lives in your ", term("vault"), ", not on your key. Agreements, infusions and guild actions pay from here."),
      player ? kv({ "spendable (Guild API)": player.spendable_alpha_p != null ? grams(player.spendable_alpha_p) : "unknown", "vault address": player.vault_address || "unknown" }) : null),
    card("THE ENERGY MARKET", "", el("p", {}, "Providers sell power from their substations. An agreement costs ", el("code", {}, "capacity × rate × duration"), ", paid up front from the buyer's vault. Cheapest first."),
      rows.length ? table(["Provider", "Rate", "Capacity", "Duration (blocks)", "Access", "Guild"], rows.map((r) => [idLink(r.id), `${r.rate_amount} ${r.rate_denom}`, `${fmt(r.capacity_minimum)}–${fmt(r.capacity_maximum)}`, `${fmt(r.duration_minimum)}–${fmt(r.duration_maximum)}`, r.access_policy, linkify(r.guild_id)])) : el("p", { class: "hint" }, "No providers listed."),
      rows.length ? costCalculator(rows) : null,
      rawBlock("Raw", "GET /api/provider/market", market),
      el("p", { class: "hint" }, el("a", { href: "/knowledge/economy/energy-market" }, "How the energy market works"))),
    card("YOUR INFUSION", "", infusion ? kv({ reactor: linkify(infusion.destination_id || "none"), fuel: grams(infusion.fuel_p), power: watts(infusion.power_p), commission: String(infusion.commission ?? "") }) : el("p", {}, "You have not infused Alpha into a reactor."), rawBlock("Raw", `GET /api/infusion/player/${pid}`, infusion)),
    card("YOUR LEDGER", "", rowsTable(ledger, ["block_height", "action", "direction", "amount_p", "counterparty"]), rawBlock("Raw", `GET /api/ledger/player/${pid}/page/1`, ledger)),
  );
}

// The 25 permission bits, from knowledge/mechanics/permissions.md.
const PERM_BITS = ["Play", "Admin", "Update", "Delete", "TokenTransfer", "TokenInfuse", "TokenMigrate", "TokenDefuse", "SourceAllocation", "GuildMembership", "SubstationConnection", "AllocationConnection", "GuildTokenBurn", "GuildTokenMint", "GuildEndpointUpdate", "GuildJoinConstraintsUpdate", "GuildSubstationUpdate", "ProviderWithdraw", "ProviderOpen", "ReactorGuildCreate", "HashBuild", "HashMine", "HashRefine", "HashRaid", "GuildUGCUpdate"];
function permNames(val) {
  const v = Number(val);
  if (v === 33554431) return "All 25 permissions";
  const names = PERM_BITS.filter((_, i) => v & (1 << i));
  return names.length ? names.join(", ") : "none";
}

function costCalculator(rows) {
  const pick = el("select", { "aria-label": "Provider" }, rows.map((r) => el("option", { value: r.id }, `${r.id} · ${r.rate_amount} ${r.rate_denom}`)));
  const cap = el("input", { type: "number", min: "1", "aria-label": "Capacity", size: "8" });
  const dur = el("input", { type: "number", min: "1", "aria-label": "Duration in blocks", size: "8" });
  const out = el("div");
  const calc = () => {
    const r = rows.find((x) => x.id === pick.value);
    if (!cap.value) cap.value = r.capacity_minimum; if (!dur.value) dur.value = r.duration_minimum;
    const c = Number(cap.value), d = Number(dur.value), cost = c * Number(r.rate_amount) * d;
    const inRange = c >= Number(r.capacity_minimum) && c <= Number(r.capacity_maximum) && d >= Number(r.duration_minimum) && d <= Number(r.duration_maximum);
    const own = r.rate_denom === "ualpha" ? vaultUalpha() : null;
    set(out, el("p", { class: "big" }, `${fmt(cost)} ${r.rate_denom}`, r.rate_denom === "ualpha" ? ` (${grams(cost)} of Alpha)` : ""),
      el("p", {}, `${fmt(c)} × ${r.rate_amount} × ${fmt(d)} blocks (${duration(d)}). `, inRange ? "" : el("span", { class: "bad" }, "Outside this provider's limits: the chain would refuse it. ")),
      own != null ? el("p", {}, own >= cost ? el("span", { class: "ok" }, `Your vault holds ${grams(own)}: enough.`) : el("span", { class: "bad" }, `Your vault holds ${grams(own)}: not enough.`)) : el("p", { class: "warn" }, `This provider is paid in ${r.rate_denom}, not Alpha. You need that token in your vault first.`),
      el("p", { class: "hint" }, "Capacity is in the chain's own units, as the provider lists it. "), el("a", { href: "/knowledge/economy/energy-market" }, "Agreements explained"));
  };
  pick.onchange = () => { cap.value = ""; dur.value = ""; calc(); }; cap.oninput = calc; dur.oninput = calc;
  const box = el("div", { class: "card amber" }, el("p", { class: "label" }, "WHAT WOULD AN AGREEMENT COST?"), el("div", { class: "row" }, pick, el("label", {}, "capacity ", cap), el("label", {}, "blocks ", dur)), out);
  calc();
  return box;
}

// ------------------------------------------------------------------ area: guild
async function renderGuild(main) {
  await refresh(); renderChrome();
  const gid = S.player.Player.guildId, pid = S.account.playerId;
  const [guild, roster, stats, perms, ranks, directory] = await Promise.all([
    apiData(`/guild/${gid}`), apiData(`/guild/${gid}/roster`), apiData(`/guild/${gid}/power/stats`),
    apiData(`/permission/player/${pid}/page/1`), apiData(`/permission-guild-rank/guild/${gid}/page/1`), apiData(`/guild/directory`),
  ]);
  const rosterRows = Array.isArray(roster) ? roster : roster?.members || roster?.rows || [];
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
  drawRoster();
  put(main, 
    card(`YOUR GUILD · ${guild?.name || gid}`, "teal", kv({ "Guild": idLink(gid), "Members": String(guild?.member_count ?? rosterRows.length ?? "?"), "Your rank": String(S.player.Player.guildRank), "Your substation": S.player.Player.substationId ? idLink(S.player.Player.substationId) : "none" }),
      el("p", {}, "Your guild connects you to a ", term("substation"), ": that is where most of your power comes from."),
      stats ? kv({ "Guild capacity": watts(stats.total_capacity_p), "Guild load": watts(stats.total_load_p), "Average share per connection": watts(stats.avg_connection_capacity_p), "Alpha infused": grams(stats.total_fuel_p) }) : null,
      rawBlock("Power stats", `GET /api/guild/${gid}/power/stats`, stats)),
    card("ROSTER", "", search, rosterBox, rawBlock("Raw (first row)", `GET /api/guild/${gid}/roster`, rosterRows[0])),
    card("PERMISSIONS", "", el("p", {}, "What you may do on your own player, decoded from its 25-bit mask:"),
      table(["Object", "Permissions"], (perms || []).map((r) => [linkify(r.object_id || r.id), permNames(r.val)])),
      el("p", {}, "What each guild rank may do on guild objects (lower rank numbers are more senior):"),
      Array.isArray(ranks) && ranks.length ? table(["Object", "Ranks up to", "Permissions"], Object.values(ranks.reduce((acc, r) => { const k = `${r.object_id}|${r.rank}`; (acc[k] ||= { object_id: r.object_id, rank: r.rank, bits: 0 }).bits |= Number(r.permission ?? r.val ?? 0); return acc; }, {})).map((r) => [linkify(r.object_id), String(r.rank), permNames(r.bits)])) : el("p", { class: "hint" }, "This guild has no rank permissions set."),
      el("a", { href: "/knowledge/mechanics/permissions" }, "Permissions explained"), rawBlock("Raw rank permissions", `GET /api/permission-guild-rank/guild/${gid}/page/1`, ranks)),
    card("OTHER GUILDS", "", rowsTable(directory, ["guild_id", "name", "members", "alpha"])),
  );
}

// ------------------------------------------------------------------ area: stream
let NC = null, SUB = null, PAUSED = false;
const EVENTS = [];
async function renderStream(main) {
  const a = loadAccount();
  const presets = [["Everything", "structs.>"], ["Blocks", "consensus"], ["All planets", "structs.planet.>"], ["All guilds", "structs.guild.>"]];
  if (a?.playerId && S?.player?.Player?.planetId) presets.unshift(["My planet", `structs.planet.${S.player.Player.planetId}.*`]);
  if (a?.playerId) presets.unshift(["Me", `structs.player.${a.guildId}.${a.playerId}`]);
  const subject = el("input", { id: "lab-subject", value: SUB?.getSubject?.() || presets[0][1], spellcheck: "false", "aria-label": "Subject" });
  const cat = el("input", { id: "lab-category", placeholder: "category contains…", spellcheck: "false", "aria-label": "Category filter" });
  const list = el("div", { id: "lab-events", class: "events" });
  const status = el("p", { class: "hint" }, NC ? `Listening to ${SUB?.getSubject?.() || "?"}` : "Not connected. Pick a subject. Quiet? Blocks arrive every 6 seconds.");
  const start = async () => {
    try {
      if (!NC) { status.textContent = "Connecting to GRASS…"; NC = await wsconnect({ servers: CONFIG.grass, maxReconnectAttempts: -1, reconnectTimeWait: 2000 }); }
      SUB?.unsubscribe();
      SUB = NC.subscribe(subject.value.trim() || "structs.>");
      status.textContent = `Listening to ${SUB.getSubject()}`;
      (async () => { for await (const m of SUB) { if (PAUSED) continue; let d; try { d = m.json(); } catch { continue; } pushEvent(m.subject, d); } })();
    } catch (e) { status.textContent = "Could not connect: " + e.message; }
  };
  put(main, card("THE LIVE STREAM", "teal",
    el("p", {}, "Every change in the galaxy is published on GRASS, a NATS event stream. IDs in events open the Inspector. ", el("a", { href: "/skills/structs-streaming/SKILL" }, "Subjects explained")),
    el("div", { class: "row" }, subject, cat, btn("Listen", start, "primary"), btn(PAUSED ? "Resume" : "Pause", (e) => { PAUSED = !PAUSED; e.target.textContent = PAUSED ? "Resume" : "Pause"; }), btn("Clear", () => { EVENTS.length = 0; list.replaceChildren(); })),
    el("div", { class: "row" }, presets.map(([n, s]) => el("button", { class: "chip", type: "button", onclick: () => { subject.value = s; start(); } }, n))),
    status, list));
  cat.oninput = () => drawEvents(list, cat.value);
  drawEvents(list, "");
}
function pushEvent(subject, d) {
  EVENTS.unshift({ subject, d, at: new Date() });
  if (EVENTS.length > 300) EVENTS.pop();
  const list = $("#lab-events");
  if (list) drawEvents(list, $("#lab-category")?.value || "", true);
  // Your own planet changed: refresh the snapshot so the home view stays true.
  if (S?.player?.Player?.planetId && subject.includes(S.player.Player.planetId)) { forget("/player/"); refresh().then(renderChrome); }
}
function drawEvents(list, filter, onlyNew) {
  const f = filter.trim().toLowerCase();
  const rows = EVENTS.filter((e) => !f || String(e.d.category || "").toLowerCase().includes(f));
  const draw = (e) => el("details", { class: "event" }, el("summary", {}, el("code", {}, e.subject), " ", el("strong", {}, e.d.category || "—"), " ", el("span", { class: "hint" }, e.at.toLocaleTimeString())), el("p", {}, linkify(JSON.stringify(e.d).slice(0, 400))), el("pre", {}, pretty(e.d)));
  if (onlyNew && rows[0]) { list.prepend(draw(rows[0])); while (list.children.length > 200) list.lastChild.remove(); return; }
  list.replaceChildren(...rows.slice(0, 200).map(draw));
}

// ------------------------------------------------------------------ area: send
let PREFILL = null;
function openSend(typeUrl, payload, why) { PREFILL = { typeUrl, payload, why }; go("send"); }
async function renderSend(main) {
  const a = loadAccount();
  const pid = a?.playerId;
  const presets = [
    ["Explore a planet", "/structs.structs.MsgPlanetExplore", { playerId: pid }, "Your first action. A new planet holds 5 ore and four slots per ambit."],
    ["Build an Ore Extractor", "/structs.structs.MsgStructBuildInitiate", { playerId: pid, structTypeId: "14", operatingAmbit: AMBITS.land, slot: "0" }, "Needs 500 W, your fleet home, and 1 charge."],
    ["Build an Ore Refinery", "/structs.structs.MsgStructBuildInitiate", { playerId: pid, structTypeId: "15", operatingAmbit: AMBITS.land, slot: "1" }, "One charge action per block: send it a block after the extractor."],
    ["Activate a struct", "/structs.structs.MsgStructActivate", { structId: "" }, "Needs 2 charge."],
    ["Deactivate a struct", "/structs.structs.MsgStructDeactivate", { structId: "" }, "Frees power. Costs no charge, works even while offline."],
    ["Move the fleet", "/structs.structs.MsgFleetMove", { fleetId: S?.fleet?.Fleet.id || "", destinationLocationId: "" }, "Costs 3 charge. Your planet is raidable while the fleet is away."],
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
          : el("input", { "data-field": n, "data-type": spec.type, value: values[n] ?? "", placeholder: spec.type, spellcheck: "false" }))));
    form.dataset.type = typeUrl;
  };
  const read = () => {
    const payload = {};
    for (const inp of form.querySelectorAll("[data-field]")) {
      const t = inp.dataset.type, v = inp.value.trim();
      if (v === "") continue;
      payload[inp.dataset.field] = ["enum", "int32", "uint32"].includes(t) ? Number(v) : t === "bool" ? v === "true" : v;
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
  else fill(presets[0][1], presets[0][2], presets[0][3]);
}

// ------------------------------------------------------------------ area: system
async function renderSystem(main) {
  const a = loadAccount();
  const block = await apiData("/block", { ttl: 5000 });
  put(main, 
    card("YOUR LAB PLAYER", "teal", a ? kv({ "Name": a.username || "—", "Player": a.playerId ? idLink(a.playerId) : "waiting for the chain", "Address": el("code", {}, a.address), "Guild": `${a.guildName || ""} ${a.guildId}`, "Made": new Date(a.createdAt).toLocaleString() }) : el("p", {}, "No player yet."),
      a ? el("div", { class: "row" },
        btn("Show recovery phrase", (e) => e.target.parentNode.after(el("div", { class: "secret" }, el("p", {}, "Anyone with these words controls this player. To keep playing it in the CLI: structsd keys add NAME --recover."), el("code", {}, a.mnemonic)))),
        btn("Forget this player", () => { if (confirm("Forget this Lab player? Without the recovery phrase you cannot get it back. A new one is made on the next load.")) { localStorage.removeItem(CONFIG.storageKey); localStorage.removeItem(CONFIG.seenKey); location.reload(); } }, "danger")) : null),
    card("WHERE THE LAB READS FROM", "", kv({ "Chain": `${CONFIG.chainId} · ${CONFIG.lcd}`, "Guild API": `${CONFIG.guildApi}${block ? ` · indexed to block ${fmt(block.height)}, ${block.lag_blocks ?? "?"} behind` : ""}`, "GRASS": CONFIG.grass, "Hashing": `${THREADS} threads · ${fmt(rate())} hashes/s` }),
      el("p", { class: "hint" }, "Everything runs in your browser. The key never leaves it."),
      el("details", {}, el("summary", {}, `Guild API calls this visit (${API_LOG.length})`), el("ul", { class: "log" }, API_LOG.map((x) => el("li", { class: x.ok ? "" : "bad" }, `${x.at.toLocaleTimeString()} GET /api${x.path}`))))),
    card("PLAIN WORDS", "", el("dl", { class: "kv" }, Object.entries(GLOSSARY).map(([k, v]) => [el("dt", {}, k), el("dd", {}, v)]))),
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
  status: "For a fleet: onStation (home) or away.",
  commandStruct: "The Command Ship that leads this fleet.",
  health: "Destroyed at 0.",
};
function closeInspector() { const i = $("#lab-inspector"); if (i) i.hidden = true; }
function openPanel(title, body) {
  const ins = $("#lab-inspector");
  ins.hidden = false;
  ins.replaceChildren(el("div", { class: "ins-head" }, el("h2", {}, title), btn("Close", closeInspector)), body);
  ins.scrollTop = 0;
}
async function inspect(raw) {
  const q = String(raw).trim();
  if (/^[0-9A-F]{64}$/i.test(q)) return inspectTx(q.toUpperCase());
  if (/^\d{4}$/.test(q)) return inspectError(q);
  const m = q.match(/^(\d{1,2})-(\d+)$/);
  if (!m) { openPanel("Inspector", el("p", {}, "Paste an ID like 5-12, a transaction hash, or a four-digit error code.")); return; }
  const kind = KINDS[m[1]] || "object";
  openPanel(`${kind} ${q}`, el("p", {}, "Reading…"));
  const rec = await lcdOr(`/structs/${kind}/${q}`);
  const guildApi = ["player", "planet", "struct", "guild"].includes(kind) ? await apiData(`/${kind}/${q}`) : null;
  const tabs = { NOW: () => nowTab(kind, q, rec), HISTORY: () => historyTab(kind, q, rec), LINKS: () => linksTab(rec), RULES: () => rulesTab(kind), RAW: () => el("div", {}, rawBlock("Chain", `GET ${CONFIG.lcd}/structs/${kind}/${q}`, rec), guildApi ? rawBlock("Guild API", `GET /api/${kind}/${q}`, guildApi) : null) };
  const body = el("div", { class: "ins-body" });
  const tabRow = el("div", { class: "tabs", role: "tablist" }, Object.keys(tabs).map((t) => el("button", { class: "tab", type: "button", role: "tab", onclick: async (e) => {
    for (const b of tabRow.children) b.setAttribute("aria-selected", b === e.target ? "true" : "false");
    body.replaceChildren(el("p", {}, "Reading…")); body.replaceChildren(await tabs[t]());
  } }, t)));
  if (!rec) { openPanel(`${kind} ${q}`, el("p", {}, "The chain has no such object.")); return; }
  openPanel(`${kind} ${q}`, el("div", {}, tabRow, body));
  tabRow.firstChild.click();
}
function nowTab(kind, id, rec) {
  const main = rec[Object.keys(rec).find((k) => /^[A-Z]/.test(k))] || {};
  const out = el("div", {});
  if (kind === "struct") {
    const t = S?.types[main.type];
    const a = rec.structAttributes || {};
    put(out, el("p", { class: "big" }, t?.type || `type ${main.type}`), el("p", {}, a.isDestroyed ? "Destroyed." : !a.isBuilt ? "Waiting for its build proof." : a.isOnline ? `Online, drawing ${watts(t?.passiveDraw)}.` : "Built but offline."),
      main.owner === S?.account.playerId && !a.isBuilt ? btn("Finish it in Hashing", () => { HASH_FOCUS = id; go("hashing"); closeInspector(); }, "primary") : null,
      main.owner === S?.account.playerId && a.isBuilt && !a.isDestroyed ? btn(a.isOnline ? "Deactivate" : "Activate", () => openSend(a.isOnline ? "/structs.structs.MsgStructDeactivate" : "/structs.structs.MsgStructActivate", { structId: id }, "")) : null);
  }
  const dl = el("dl", { class: "kv" });
  const walk = (o, prefix = "") => {
    for (const [k, v] of Object.entries(o || {})) {
      if (v && typeof v === "object" && !Array.isArray(v)) { walk(v, prefix + k + "."); continue; }
      dl.append(el("dt", {}, prefix + k), el("dd", {}, linkify(Array.isArray(v) ? v.join(", ") : String(v)), FIELD_HELP[k] ? el("span", { class: "hint" }, " — " + FIELD_HELP[k]) : null));
    }
  };
  walk(rec);
  put(out, dl);
  return out;
}
async function historyTab(kind, id, rec) {
  const main = rec[Object.keys(rec).find((k) => /^[A-Z]/.test(k))] || {};
  const creator = main.creator || main.primaryAddress;
  const out = el("div", {});
  if (!creator) { put(out, el("p", {}, "This object has no creator address to search.")); return out; }
  const txs = await txsBy(creator, 50);
  const mentions = new RegExp(`(^|[^0-9-])${id.replace("-", "\\-")}([^0-9]|$)`);
  const hits = txs.filter((t) => mentions.test(JSON.stringify(t.events || [])) || mentions.test(JSON.stringify(t.tx?.body?.messages || [])));
  const mine = creator === loadAccount()?.address;
  const created = hits[hits.length - 1];
  if (created) {
    const msg = created.tx.body.messages[0];
    const t = msg["@type"];
    const payload = Object.fromEntries(Object.entries(msg).filter(([k]) => k !== "@type").map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v]));
    if (payload.operatingAmbit && isNaN(payload.operatingAmbit)) payload.operatingAmbit = AMBITS[String(payload.operatingAmbit).toLowerCase()] || payload.operatingAmbit;
    put(out, card("CREATED BY", "teal",
      kv({ "Transaction": idLink(created.txhash), "Block": fmt(created.height), "Message": t.replace("/structs.structs.", ""), "Signer": el("code", {}, creator) }),
      el("p", {}, mine ? el("strong", { class: "ok" }, "Signed by the Lab key in this browser.") : el("span", {}, "Signed by another key, not by this Lab.")),
      elsewhereBox(t, payload)));
  } else put(out, el("p", {}, "No creating transaction among the creator's last 50 (it may be older)."));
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
  const words = { struct: ["struct", "build", "power"], planet: ["planet", "raid", "ore", "shield"], player: ["player", "charge", "vault", "power"], fleet: ["fleet", "raid", "command ship"], guild: ["guild"], substation: ["substation", "power"], reactor: ["reactor", "infus"], provider: ["provider", "agreement"], agreement: ["agreement"], allocation: ["allocation"] }[kind] || [kind];
  const rules = KNOW.rules.filter((r) => words.some((w) => r.statement.toLowerCase().includes(w))).slice(0, 6);
  return el("div", {}, rules.length ? rules.map((r) => el("div", { class: "rule" }, el("code", {}, r.id), " ", r.statement, " ", el("a", { href: "/" + r.home.replace(/\.md$/, "").replace(/index$/, "") }, "read"))) : el("p", {}, "No rules cite this kind of object."));
}
async function inspectTx(hash) {
  openPanel(`transaction ${hash.slice(0, 10)}…`, el("p", {}, "Reading…"));
  const t = (await lcdOr(`/cosmos/tx/v1beta1/txs/${hash}`))?.tx_response;
  if (!t) { openPanel("transaction", el("p", {}, "The chain has no such transaction (yet).")); return; }
  const events = (t.events || []).filter((e) => e.type.startsWith("structs"));
  openPanel(`transaction ${hash.slice(0, 10)}…`, el("div", {},
    kv({ "Block": fmt(t.height), "Result": t.code === 0 ? "accepted" : `failed: ${t.codespace} code ${t.code}`, "Messages": t.tx.body.messages.map((m) => m["@type"].replace("/structs.structs.", "")).join(", ") }),
    t.code ? lessonCard(explain(t.raw_log, t.code, t.codespace)) : null,
    el("p", {}, linkify(JSON.stringify(t.tx.body.messages).slice(0, 600))),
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
  const input = el("input", { class: "term-input", spellcheck: "false", "aria-label": "Lab terminal", placeholder: "help" });
  const print = (...kids) => { lines.append(el("div", {}, ...kids)); lines.scrollTop = lines.scrollHeight; };
  const say = (typeUrl, payload, why) => { const e = elsewhere(typeUrl, payload); print(why); if (e) { print(el("code", { class: "cli" }, e.cli)); print(el("code", { class: "mcp" }, e.mcp)); } };
  const cmds = {
    help: () => print("who <id> · why <code or text> · go <area> · explore · build <type id> <ambit> <slot> · activate <struct> · move <planet> · hash · watch <subject> · clear"),
    who: (id) => { inspect(id); print("Opened ", idLink(id), " in the Inspector."); },
    why: (...w) => { const text = w.join(" "); const l = explain(/^\d{4}$/.test(text) ? `(${text})` : text, /^\d{4}$/.test(text) ? text : undefined); print(l.rows[0] ? `${l.rows[0].meaning.replace(/`/g, "")} — ${l.rows[0].fix.replace(/`|\[|\]\([^)]*\)/g, "")}` : "No stored explanation; see /play/errors."); },
    go: (area) => { go(area); print(`Opened ${area}.`); },
    explore: () => { const p = { playerId: S?.account.playerId }; say("/structs.structs.MsgPlanetExplore", p, "Opened in Send, simulated first:"); openSend("/structs.structs.MsgPlanetExplore", p, ""); },
    build: (type, ambit, slot) => { const p = { playerId: S?.account.playerId, structTypeId: String(type), operatingAmbit: AMBITS[ambit] || AMBITS.land, slot: String(slot ?? 0) }; say("/structs.structs.MsgStructBuildInitiate", p, "Opened in Send, simulated first:"); openSend("/structs.structs.MsgStructBuildInitiate", p, ""); },
    activate: (id) => { const p = { structId: id }; say("/structs.structs.MsgStructActivate", p, "Opened in Send, simulated first:"); openSend("/structs.structs.MsgStructActivate", p, ""); },
    move: (dest) => { const p = { fleetId: S?.fleet?.Fleet.id, destinationLocationId: dest }; say("/structs.structs.MsgFleetMove", p, "Opened in Send, simulated first:"); openSend("/structs.structs.MsgFleetMove", p, ""); },
    hash: () => { go("hashing"); print("Opened Hashing."); },
    watch: (subject) => { go("stream"); setTimeout(() => { const s = $("#lab-subject"); if (s && subject) { s.value = subject; s.closest("section").querySelector(".btn.primary").click(); } }, 50); print(`Listening to ${subject || "the default subject"}.`); },
    clear: () => lines.replaceChildren(),
  };
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const line = input.value.trim(); input.value = "";
    if (!line) return;
    HISTORY.push(line);
    print(el("span", { class: "prompt" }, "> "), line);
    const [c, ...args] = line.split(/\s+/);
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
  await loadKnowledge();
  show(location.hash.slice(1) || "planet");
  renderChrome();
  try {
    await ensurePlayer();
    await refresh();
    renderChrome();
    show(location.hash.slice(1) || "planet");
  } catch { /* the onboarding card shows the failure */ }
  setInterval(() => { if (document.visibilityState === "visible" && loadAccount()?.playerId) refresh().then(() => { renderChrome(); if (SEEN_PREV !== undefined) snapshotSeen(); }).catch(() => {}); }, 30000);
}
boot();
