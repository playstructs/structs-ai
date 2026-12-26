// The structs.ai Lab: learn Structs by playing it.
//
// A console with areas (your planet, industry, hashing, war, economy, guild, the live
// stream, a message builder, system). Every ID on the page opens the Inspector; every
// failure is explained from the docs' own rules and error strings; every action shows
// the structsd command and the Structs Desktop MCP call that would do the same.
//
// A visitor with no player gets one in the background (guest-run.js, chain/guest.js); the key is kept
// in this browser. Forgetting it turns that off, and #start/join then makes one by hand.

import {
  CONFIG, $, el, pretty, sleep, fmt, watts, grams, duration, seconds, term, GLOSSARY,
  KNOW, loadKnowledge, explain, lessonCard, loadAccount, saveAccount, loadSeen, saveSeen, flags, setFlag,
  lcd, lcdOr, lcdMaybe, netVersion, supportedVersion, landed, height, paused, lastBlockAt, measureBlockSeconds, blockTimeLabel, structTypes, playerIdFor, AMBITS, AMBIT_BIT, AMBIT_ORDER, txsBy, createAccount, joinGuild, waitForPlayer, forgetAccount,
  api, apiData, forget, API_LOG, schemas, msgUrls, walletFromWords, buildMsg, simulate, broadcast, errorCode, elsewhere, CLI_NET, held, onHold,
} from "./core.js";
import { KINDS, depotFields, structStates } from "./docs/read.js";
import { automaticJobs } from "./chain/autopilot.js";
import { fieldHint, fieldText, fieldValue, ambitChoices } from "./chain/form.js";
import { raidIn, findJobs, jobNow, jobTarget, setJobTarget, runJob, stop, running, THREADS, measureRate, rate, expectedSeconds, comfortableDifficulty, difficulty, ageFor, ageAt, easyAt, sha256Hex, KIND, structsOf } from "./engine.js";
import { S, onGuildNumbers, loadState, fresh, refresh, reread, structById, typeName, commandShip, charge, storedOre, vaultUalpha, fleetHome, raidable, powerNumbers, leaves, flipSays } from "./state.js";
import { ID_RE, idLink, linkify, kv, table, rowsTable, rawBlock, card, set, put, btn, announce, toast, onInspect } from "./ui/base.js";
import { send, ORDERS, RISKY, elsewhereBox, onChanged } from "./send.js";
import { decision } from "./ui/decision.js";
import { field } from "./ui/form.js";
import { disclosure } from "./ui/region.js";
import { setDemo } from "./ui/demo.js";
import { page, pageFor, parseHash, crumb, pageLink } from "./ui/nav.js";
import { commanderTop, registerCommander, autoRecord, orderRecord, activityRecord } from "./boards/commander.js";
import { art } from "./ui/art.js";
import { commandMoveRow } from "./boards/move.js";
import { situation, doing } from "./boards/situation.js";
import { timedBits, OPENING_BITS } from "./pow.js";
import { board, part, reading, readings, clock, gauge, steps, ticking, closes, shortBy } from "./ui/board.js";
import { registerAgent, placeAsks, machineDoor, askRows, openAsks } from "./boards/agent.js";
import { DEMO_PAGES as WALKTHROUGH_PAGES } from "./boards/demo-pages.js";
import { HOST, setHost } from "./host.js";
import { ask } from "./ui/dialog.js";
import { buildBlocker, rigPlan, guardReady, raidProduction } from "./chain/readiness.js";
import { visitHistory, ledgerAmount } from "./chain/history.js";
import { startGuest, allowGuest } from "./guest-run.js";
import { scene } from "./ui/scene.js";

// The Inspector and the status strip live here; the helper modules call them through these hooks.
onInspect((id) => inspect(id));
onChanged(() => renderChrome());
// While the signing sheet is open it holds the signing queue: the autopilot waits.
onHold((on) => { renderChrome(); if (!on) autopilot(); });
setHost({ warLine: () => dangerLine(el("div", { class: "result" }), true), openSend: (...a) => openSend(...a), build: (...a) => buildSheet(...a), buildOne: (tid) => buildOne(tid), focusJob: (id) => { HASH_FOCUS = id; go("hashing"); }, chrome: () => renderChrome(), redraw: () => redraw(), go: (id) => go(id), autoLog: () => AUTO_LOG, autopilotOn: () => AUTO_ON, jobs: () => JOBS, moveShip: (ambit) => moveShip(ambit), makePlayer: (o) => makePlayer(o), height: () => height().catch(() => null), listen: (subject, fn) => listen(subject, fn) });

// Pages under an area: #area/page. The old #area links still open the area.
registerCommander();
registerAgent();
// Pages drawn from sample data: demo mode is on while one is on screen, so nothing signs.
const DEMO_PAGES = new Set(["system/parts", ...WALKTHROUGH_PAGES]);

// ------------------------------------------------------------------ boards, loaded when first opened
// Each group is a chunk of its own (esbuild --splitting); show() loads the one a route needs
// before it looks the page up, and each group registers its pages once.
const once = (f) => { let p = null; return () => (p ||= f().catch((e) => { p = null; throw e; })); };
const BOARDS = {
  parts: once(async () => { const m = await import("./boards/parts.js"); page("system", "parts", "Shared parts", m.renderParts); return m; }),
  power: once(async () => { const m = await import("./boards/power.js"); m.registerPower(); return m; }),
  keys: once(async () => { const m = await import("./boards/keys.js"); m.registerKeys(); return m; }),
  market: once(async () => { const m = await import("./boards/market.js"); m.registerMarket(); return m; }),
  guild: once(async () => {
    const [g, r, b, gp] = await Promise.all([import("./boards/guild.js"), import("./boards/ranks.js"), import("./boards/bank.js"), import("./boards/guildpower.js")]);
    g.registerGuild(); r.registerRanks(); b.registerBank(); gp.registerGuildPower();
  }),
  walkthroughs: once(async () => {
    const [g, b, p, o] = await Promise.all([import("./boards/guild-demo.js"), import("./boards/bank-demo.js"), import("./boards/power-demo.js"), import("./boards/operator-demo.js")]);
    g.registerGuildDemo(); b.registerBankDemo(); p.registerPowerDemo(); o.registerOperatorDemo();
  }),
  operator: once(() => import("./boards/operator.js")),
  watch: once(async () => {
    const [w, st] = await Promise.all([import("./boards/watch.js"), import("./boards/standings.js")]);
    w.registerWatch(); st.registerStandings(); return w;
  }),
  industry: once(() => import("./boards/industry.js")),
  war: once(() => import("./boards/war.js")),
  economy: once(async () => { const m = await import("./boards/vault.js"); m.registerVault(); return m; }),
  guildhome: once(() => import("./boards/guildhome.js")),
  codex: once(async () => { const m = await import("./boards/codex.js"); m.registerCodex(); return m; }),
  start: once(async () => { const m = await import("./boards/newcomer.js"); m.registerNewcomer(); return m; }),
};
/** The board groups a route needs, loaded (each once). */
function boardsFor(route) {
  const key = route.page ? `${route.area}/${route.page}` : "";
  const need = [];
  if (DEMO_PAGES.has(key)) need.push(key === "system/parts" ? "parts" : "walkthroughs");
  else if (route.area === "guild") need.push(route.page ? "guild" : "guildhome");
  else if (route.area === "operator") need.push("operator", ...(route.page ? ["walkthroughs"] : []));
  else if (BOARDS[route.area]) need.push(route.area);
  if (!loadAccount()?.playerId && !GUEST_AREAS.includes(route.area)) need.push("start");
  return Promise.all(need.map((n) => BOARDS[n]()));
}
/** An area drawn by a lazily loaded board: render(main, route) from the module the group returns. */
const lazyArea = (group, name) => async (main, route) => (await BOARDS[group]())[name](main, route);
const renderPower = lazyArea("power", "renderPower");
const renderKeys = lazyArea("keys", "renderKeys");
const renderMarket = lazyArea("market", "renderMarket");
const renderOperator = lazyArea("operator", "renderOperator");
const renderWatch = lazyArea("watch", "renderWatch");
const renderCodex = lazyArea("codex", "renderCodex");
const renderIndustry = lazyArea("industry", "renderIndustry");
const renderWar = lazyArea("war", "renderWar");
const renderVault = lazyArea("economy", "renderVault");
const renderGuild = lazyArea("guildhome", "renderGuildHome");
const renderStart = lazyArea("start", "renderStart");

// ------------------------------------------------------------------ the shell
const AREAS = [
  { id: "planet", label: "Your planet", group: "Play", render: renderPlanet },
  { id: "power", label: "Power", group: "Play", render: renderPower },
  { id: "industry", label: "Industry", group: "Play", render: renderIndustry },
  { id: "hashing", label: "Hashing", group: "Play", render: renderHashing },
  { id: "war", label: "War", group: "Play", render: renderWar },
  { id: "economy", label: "Vault", group: "Trade", render: renderVault },
  { id: "market", label: "Market", group: "Trade", render: renderMarket },
  { id: "guild", label: "Guild", group: "Trade", render: renderGuild },
  { id: "start", label: "Practice", group: "Learn", render: renderStart },
  { id: "codex", label: "Codex", group: "Learn", render: renderCodex },
  { id: "watch", label: "Watch", group: "Learn", render: renderWatch },
  { id: "operator", label: "Operator", group: "Control", render: renderOperator },
  { id: "keys", label: "Keys", group: "Control", render: renderKeys },
  { id: "send", label: "Messages", group: "Control", render: renderSend },
  { id: "stream", label: "Stream", group: "Control", render: renderStream },
  { id: "system", label: "System", group: "Control", render: renderSystem },
];
/** The areas under their group names, for the rail and the phone's More list. */
const areaLinks = (onclick) => [...new Set(AREAS.map((a) => a.group))].map((g) => el("div", { class: "rail-group", role: "group", "aria-label": g }, el("p", {}, g),
  AREAS.filter((a) => a.group === g).map((a) => el("a", { href: "#" + a.id, "data-area": a.id, onclick }, a.label))));
/** The docs' own tabs, taken from the header the phone hides, so the two never differ. */
const docsLinks = () => el("div", { class: "rail-group", role: "group", "aria-label": "Docs" }, el("p", {}, "Docs"), [...document.querySelectorAll("header nav a")].map((a) => el("a", { href: a.getAttribute("href") }, a.textContent)));
/** The phone's five tabs; the rest are under More. */
const TABS = ["planet", "power", "industry", "hashing", "war"];
let CURRENT = "planet";
function go(id) { if (location.hash !== "#" + id) location.hash = id; else show(id); }
/** Redraw the area on screen in place: same scroll position, same focus, the same details open. */
function redraw() {
  const root = $("#lab-main");
  if (!root) return;
  return Promise.resolve(show(location.hash.slice(1) || "planet", { quiet: true })); // the address, not CURRENT: a board may still be loading
}
const FOCUSABLES = "button, a[href], input, select, summary";
const nameOf = (n) => `${n.tagName}|${n.getAttribute("aria-label") || n.textContent.trim().slice(0, 80)}`;
/** What a reader has going on a page: where they are, what has focus, which details are open. */
function keepPlace(root) {
  const at = document.activeElement, all = [...root.querySelectorAll(FOCUSABLES)], here = root.contains(at) ? at : null;
  return { y: root.scrollTop, wy: window.scrollY, name: here && nameOf(here), nth: here ? all.filter((n) => nameOf(n) === nameOf(here)).indexOf(here) : -1, inside: !!here,
    open: [...root.querySelectorAll("details[open] > summary")].map(nameOf) };
}
function putBack(root, was) {
  for (const n of root.querySelectorAll("details:not([open]) > summary")) if (was.open.includes(nameOf(n))) n.parentNode.open = true;
  if (was.inside && !root.contains(document.activeElement)) {
    const same = [...root.querySelectorAll(FOCUSABLES)].filter((n) => nameOf(n) === was.name);
    const to = same[Math.max(0, was.nth)] || same[0] || root.querySelector(".area-title");
    if (to?.classList.contains("area-title")) to.setAttribute("tabindex", "-1");
    to?.focus({ preventScroll: true });
  }
  root.scrollTop = was.y; window.scrollTo(0, was.wy);
}
/** What the boards are drawn from. When it changes and nobody is in the middle of something, the board on screen follows. */
let DRAWN = "";
const picture = () => S && JSON.stringify([
  S.player, S.planet, S.fleet, S.structs, S.raider, S.substation?.gridAttributes, S.effectivePower?.usablePrimaryCapacity, S.workReady,
  ["mined", "seized", "forfeited"].map((k) => Number(S.oreStats?.[k] || 0)), S.daily, charge() >= 5,
  JOBS.map((j) => [j.kind, j.id, j.blocked, j.day, j.start, j.range]),
  CURRENT === "hashing" && (JOBS.some((j) => !j.day) || S.height < receiptForPlayer()?.height) ? S.height : null,
]);
const LIVE_AREAS = ["planet", "power", "industry", "war", "economy", "hashing"];
function follow() {
  const now = picture();
  if (now === DRAWN) return;
  const root = $("#lab-main");
  // A half-typed form, an open answer or the signing sheet is never redrawn from under its reader.
  // Hashing keeps each job's input, progress and result across snapshots.
  const busy = held() || document.querySelector("dialog[open]") || (CURRENT !== "hashing" &&
    (root?.querySelector(".result:not(:empty)") || root?.contains(document.activeElement) && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName)));
  if (busy || !LIVE_AREAS.includes(CURRENT) || location.hash.includes("/")) return;
  DRAWN = now;
  return redraw();
}
// Names people type or link to that are not an area's own.
const ALIAS = { vault: "economy", bank: "guild/bank", practice: "start", messages: "send", home: "planet", fleet: "war", mine: "industry" };
let SHOWING = 0;
// A deploy replaces the Lab's files, so a tab opened before it asks for ones that are gone. Reload once by
// itself, never while the signing sheet is open, and never twice in a minute. A proof under way starts again,
// which costs nothing: each guess is as likely as the last.
function reloadOnce() {
  const last = Number(sessionStorage.getItem("structs-lab-reloaded")) || 0;
  if (Date.now() - last < 60000 || navigator.onLine === false || held() || document.querySelector("dialog[open]")) return false;
  sessionStorage.setItem("structs-lab-reloaded", String(Date.now()));
  location.reload();
  return true;
}
async function show(id, opts = {}) {
  const first = String(id || "").replace(/^#/, "").split("/")[0];
  if (Object.hasOwn(ALIAS, first)) { history.replaceState(null, "", "#" + (id = String(id).replace(/^#/, "").replace(first, ALIAS[first]))); }
  else if (first && !AREAS.some((a) => a.id === first)) note(el("span", {}, `The Lab has no page called "${first.slice(0, 24)}", so this is your planet.`), true), history.replaceState(null, "", "#" + (id = "planet"));
  const seq = ++SHOWING;
  try { await boardsFor(parseHash(id)); }
  catch {
    if (seq !== SHOWING) return;
    if (reloadOnce()) return;
    $("#lab-main")?.replaceChildren(el("h2", { class: "area-title" }, "This page did not load"),
      el("p", { role: "alert" }, "The Lab has probably been updated since you opened it, or your connection dropped. Reloading keeps your player and your jobs."),
      btn("Reload the Lab", () => location.reload(), "primary"));
    return;
  }
  if (seq !== SHOWING) return; // a later visit started while this one loaded
  return showNow(id, opts);
}
function showNow(id, { quiet = false } = {}) {
  const route = parseHash(id);
  const area = AREAS.find((a) => a.id === route.area) || AREAS[0];
  const sub = route.area === area.id ? pageFor(id) : null;
  const pg = sub?.render ? sub : null;
  // An address for a page this area does not have shows the area, and says so once.
  if (route.page && !pg && route.area === area.id && !quiet) note(el("span", {}, `${area.label} has no page called "${route.page.slice(0, 24)}", so this is ${area.label}.`), true);
  setDemo(!!pg && DEMO_PAGES.has(`${area.id}/${pg.name}`));
  if (CURRENT === "stream" && area.id !== "stream" && SUB && !own(SUB.getSubject())) { SUB.unsubscribe(); SUB = null; }
  CURRENT = area.id;
  for (const b of document.querySelectorAll("[data-area]")) b.setAttribute("aria-current", b.dataset.area === area.id ? "page" : "false");
  // On a phone the areas without a tab of their own live under More, so More is lit for them.
  $(".tabbar .more")?.classList.toggle("is-on", !TABS.includes(area.id));
  document.title = [pg?.label, area.label, "Structs Lab"].filter(Boolean).join(" · ");
  const root = $("#lab-main");
  // Each visit to an area renders into its own view, so a slower render from an
  // earlier visit can never write into the one on screen.
  const main = el("div", { class: "view" });
  const place = () => root.replaceChildren(...(pg ? [crumb([{ label: area.label, href: "#" + area.id }, { label: pg.label }])] : []), el("h2", { class: "area-title" }, pg ? pg.label : area.label), main);
  // A redraw is made out of sight and swapped in when it is ready, so the page never blinks or jumps.
  const swap = quiet && !!root.querySelector(".view"), seq = SHOWING;
  if (!swap) place();
  if (!quiet) { root.scrollTop = 0; window.scrollTo(0, 0); root.querySelector(".area-title")?.setAttribute("tabindex", "-1"); root.querySelector(".area-title")?.focus({ preventScroll: true }); }
  if (!loadAccount()?.playerId && !GUEST_AREAS.includes(area.id)) { renderOnboarding(main, area); if (swap) place(); return; }
  const rendering = Promise.resolve((pg ? pg.render : area.render)(main, route)).catch((e) => put(main, board(area.label, part("Could not read this from the chain", "", el("p", {}, "Nothing here has changed. The network may be busy: try again in a moment."), el("p", { class: "hint" }, e.message), el("div", { class: "row" }, btn("Try again", () => redraw(), "primary"))))));
  if (area.id === "war") setFlag("visitedWar");
  DRAWN = picture();
  if (swap) return Promise.race([rendering, new Promise((r) => setTimeout(r, 2500))]).then(() => { if (seq !== SHOWING) return; const was = keepPlace(root); place(); putBack(root, was); return rendering; });
  return rendering;
}

// News you did not cause (the autopilot's acts, events on your planet) takes one line in the status
// strip for twenty seconds. Toasts are kept for the results of your own actions.
let NOTE = null;
function note(node, bad = false) {
  const n = NOTE = { node, bad };
  announce(node.textContent || String(node));
  renderChrome();
  setTimeout(() => { if (NOTE === n) { NOTE = null; renderChrome(); } }, matchMedia("(max-width: 760px)").matches ? 8000 : 20000);
}
let WAS_ONLINE = null, WAS_ALARM = "";
/** What needs you now, worst first, for the front of the strip: { text, tone, go } or null. */
function alarm() {
  if (HALTED) return { text: `Network stopped, last block ${duration((Date.now() - lastBlockAt()) / 1000 / CONFIG.blockSeconds)} ago`, brief: "Network stopped", tone: "bad", go: "planet" };
  if (S.planet?.Planet?.locationListStart) return raidable().yes ? { text: "Raider here, shields down", brief: "Shields down", tone: "bad", go: "war", ends: raidIn(S, true) } : { text: "Raider here, shields up", brief: "Raider here, shields up", tone: "warn", go: "war" };
  const pw = powerNumbers();
  if (pw.margin < 0) return { text: `Offline, short ${shortBy(-pw.margin)}`, brief: `Offline, short ${shortBy(-pw.margin)}`, tone: "bad", go: "power", off: true };
  if (S.planet && raidable().yes && storedOre()) return { text: `Shields down, ${fmt(storedOre())} ore at risk`, brief: "Shields down", tone: "warn", go: "war" };
  if (S.planet && raidable().yes && commandShip()?.structAttributes?.isBuilt) return { text: "Shields down", tone: "warn", go: "war" };
  const due = JOBS.filter((j) => j.day && !j.day.solved && (j.blocked ? j.day.done : !AUTO_ON || AUTO.get(`${j.kind}:${j.id}`)?.status === "failed"));
  if (due.length) {
    const urgent = due.some((j) => closes(j.day).tone === "bad");
    return { text: `${due.length === 1 ? "A step is" : `${due.length} steps are`} due today`, brief: "Step due", tone: urgent ? "bad" : "warn", go: "hashing" };
  }
  return null;
}
function renderChrome() {
  const strip = $("#lab-strip");
  if (!strip) return;
  const a = loadAccount();
  if (!a) {
    if (GUEST === "making") strip.replaceChildren(el("span", {}, "Making your player…"));
    else strip.replaceChildren(el("span", {}, GUEST_WORDS[GUEST] || GUEST_WORDS.none), GUEST === "failed" ? btn("Try again", retryPlayer, "quiet") : el("a", { href: "#start/join" }, "Make a player"));
    return;
  }
  if (!a.playerId && GUEST === "failed") { strip.replaceChildren(el("span", {}, GUEST_WORDS.failed), btn("Try again", retryPlayer, "quiet")); return; }
  if (!S || !a?.playerId) { strip.replaceChildren(el("span", {}, a?.playerId ? "Reading the chain…" : "Making your player…")); return; }
  const pw = powerNumbers();
  const online = pw.margin >= 0;
  if (WAS_ONLINE !== null && WAS_ONLINE !== online) announce(online ? "You are back online." : "You are offline: load is above capacity.");
  WAS_ONLINE = online;
  const al = alarm();
  if ((al?.text || "") !== WAS_ALARM) { if (al && !HALTED) announce(`${al.text}.`); WAS_ALARM = al?.text || ""; }
  for (const n of document.querySelectorAll("[data-area]")) n.classList.toggle("has-alarm", al?.go.split("/")[0] === n.dataset.area && al.tone === "bad");
  // The strip is drawn again every half minute: whoever is on one of its buttons stays there.
  const on = strip.contains(document.activeElement) ? [...strip.querySelectorAll("button")].indexOf(document.activeElement) : -1, had = !!strip.querySelector(".strip-alarm");
  // With a raider here and your shields down, the strip counts down to the moment the raid can finish.
  const clockIn = () => { if (al?.ends == null) return null; const end = Date.now() + 1000 * al.ends, n = el("span"); return ticking(n, () => { const s = (end - Date.now()) / 1000; n.textContent = s > 0 ? ` · ${clock(s)}` : " · now"; }); };
  strip.classList.toggle("is-alarm", !!al);
  strip.classList.toggle("has-note", !!NOTE);
  strip.replaceChildren();
  put(strip,
    al ? el("button", { class: `strip-alarm is-${al.tone}`, type: "button", onclick: () => go(al.go) }, el("span", { class: al.brief ? "strip-word" : "" }, al.text), al.brief ? el("span", { class: "strip-only", "aria-hidden": "true" }, al.brief) : null, clockIn()) : null,
    el("span", {}, el("span", { class: "strip-word" }, "player "), idLink(a.playerId), " ", el("span", { class: "hint" }, a.username || "")),
    al?.off ? null : el("span", { class: `strip-power ${online ? "ok" : "bad"}` }, HALTED ? null : el("span", { class: "strip-word" }, online ? "● online · " : "● offline · "), el("button", { class: "id", type: "button", onclick: () => go("power") }, online ? watts(pw.margin) : `short ${shortBy(-pw.margin)}`), online ? [el("span", { class: "strip-word" }, " ", term("headroom")), el("span", { class: "strip-only" }, " free")] : null),
    el("span", { class: "strip-block" }, term("block"), " ", fmt(S.height)),
    el("span", { class: `strip-charge${charge() >= 5 ? " is-full" : ""}` }, term("charge", "charge"), " ", charge() >= 5 ? el("span", { title: `${fmt(charge())} blocks since your last action. Nothing costs more than 5` }, "full") : `${Math.max(0, charge())} of 5`),
    el("button", { class: "id strip-auto", type: "button", onclick: () => go(/question/.test(autopilotSummary()) ? "planet/asks" : "hashing") }, autoLabel()),
    el("span", { class: `strip-note ${NOTE?.bad ? "bad" : ""} ${NOTE ? "" : "is-empty"}`.trim() }, NOTE ? NOTE.node : null),
  );
  if (on >= 0) { const b = [...strip.querySelectorAll("button")], i = on + (al ? 1 : 0) - (had ? 1 : 0); b[Math.min(Math.max(0, i), b.length - 1)]?.focus({ preventScroll: true }); }
}

function renderShell(root) {
  const rail = el("nav", { class: "rail", "aria-label": "Lab areas" }, inspectBox(),
    areaLinks(),
    el("p", { class: "rail-note" }, "Dotted words explain themselves. Press ", el("kbd", {}, "`"), " for the terminal."));
  root.replaceChildren(
    el("a", { class: "skip", href: "#lab-main", onclick: (e) => { e.preventDefault(); $("#lab-main").focus(); } }, "Skip to the board"),
    el("div", { id: "lab-strip", class: "strip" }),
    el("div", { id: "lab-live", class: "sr-only", "aria-live": "polite" }),
    el("div", { class: "shell" },
      rail,
      el("main", { id: "lab-main", class: "main", tabindex: "-1" }),
      el("aside", { id: "lab-inspector", class: "inspector", "aria-label": "Inspector", hidden: true })),
    el("div", { id: "lab-terminal", class: "terminal", hidden: true }),
    el("div", { id: "lab-toast", class: "toast", "aria-live": "polite" }),
    el("div", { id: "lab-backdrop", class: "backdrop", hidden: true, onclick: closeInspector }),
    el("nav", { class: "tabbar", "aria-label": "Lab areas" }, AREAS.filter((a) => TABS.includes(a.id)).map((a) => el("a", { href: "#" + a.id, "data-area": a.id }, a.label.replace("Your ", ""))), el("button", { type: "button", class: "more", onclick: () => openPanel("All areas", el("nav", { class: "more-list" }, inspectBox(), areaLinks(closeInspector), docsLinks(), el("button", { class: "btn", type: "button", onclick: () => { closeInspector(); toggleTerminal(); } }, "Terminal"))) }, "More")),
  );
  window.addEventListener("hashchange", () => {
    if ($("#lab-inspector .more-list")) closeInspector(); // the back button, with the menu still open
    show(location.hash.slice(1));
  });
  // A link to the page already open changes no address, so the browser says nothing: draw it again.
  document.addEventListener("click", (e) => { const h = !e.defaultPrevented && e.target.closest?.('a[href^="#"]')?.getAttribute("href"); if (h && h.length > 1 && h === location.hash) show(h.slice(1)); });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "`" || e.code === "Backquote") && !/input|textarea|select/i.test(document.activeElement?.tagName || "")) { e.preventDefault(); toggleTerminal(); }
    if (e.key === "Escape") { if ($("#lab-terminal").contains(document.activeElement)) toggleTerminal(); else closeInspector(); }
  });
}

/** A box that opens anything in the Inspector: an ID, a transaction hash, an error code or an address. */
function inspectBox() {
  const input = el("input", { autocapitalize: "none", autocorrect: "off", class: "inspect-input", placeholder: "Search, or an ID", spellcheck: "false", "aria-label": "Search the docs, or look up an ID, transaction hash, error code or address" });
  const list = el("ul", { class: "inspect-list", hidden: true });
  const shut = () => { list.hidden = true; }, clear = () => { input.value = ""; shut(); if ($("#lab-inspector .more-list")) closeInspector(); };
  input.addEventListener("input", () => { const q = input.value.trim(), found = places(q); list.hidden = q.length < 2 || /^\d/.test(q); list.replaceChildren(...placeLinks(found, clear), el("li", {}, el("button", { type: "submit" }, `Search the docs for “${q}”`))); });
  return el("form", { class: "inspect-form", role: "search", onsubmit: (e) => { e.preventDefault(); shut(); if (input.value.trim()) inspect(input.value); }, onkeydown: (e) => { if (e.key === "Escape" && !list.hidden) { e.stopPropagation(); shut(); input.focus(); } }, onfocusout: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setTimeout(shut, 150); } }, input, list);
}

// ------------------------------------------------------------------ onboarding (automatic)
// The Lab makes a guest player on its own, as the docs pages do (chain/guest.js). #start/join
// makes one by hand, for a visitor who turned that off or whose first try failed.
let GUEST = "none";
const GUEST_WORDS = { off: "No player: turned off. ", failed: "No player made yet. ", none: "No player yet. " };
let CREATING = null;
/** Areas that read without a player: watching, the Codex, practice, the stream and System. */
const GUEST_AREAS = ["watch", "codex", "start", "stream", "system"];
function renderOnboarding(main, area) {
  const steps = (title) => el("details", {}, el("summary", {}, title), el("ul", { id: "lab-log", class: "log" }, SIGNUP_LOG.map((m) => el("li", {}, m))));
  if (GUEST === "failed") {
    put(main, board("No player yet", part("No player yet", "", el("p", {}, "The guild that signs players up did not take one just now. Nothing was spent, and you can try as often as you like."),
      el("div", { class: "row" }, btn("Try again", retryPlayer, "primary"), btn("Play the practice planet", () => go("start"))), steps("What went wrong"))));
    return;
  }
  if (loadAccount() || GUEST === "making") {
    put(main, board("Making your player", part("", "", scene("You command machines on a planet", "Mine ore. Turn it into Alpha before a raider takes it.", [1], [14, 15]),
      el("p", { class: "making", role: "status" }, "Making your player. It is free, and usually takes under a minute"), steps("Details"))));
    return;
  }
  put(main, el("p", {}, `${area?.label || "This area"} needs a player of your own, and this browser has none. Play the practice planet, or `, pageLink("make a player", "#start/join"), "."));
  renderStart(main);
}
const SIGNUP_LOG = [];
function log(m) { SIGNUP_LOG.push(m); $("#lab-log")?.append(el("li", {}, m)); }
async function ensurePlayer(opts = {}) {
  let a = loadAccount();
  if (a?.playerId) return a;
  if (!CREATING) CREATING = (async () => {
    if (!a) { allowGuest(); a = await createAccount(log, opts); }
    else {
      log(`Your key is already made (${a.username || a.address}). Waiting for the chain to show your player…`);
      if (!a.joinedAt) await joinGuild(a, log);
    }
    return waitForPlayer(a, log);
  })().catch((e) => { log("✗ " + e.message); throw e; }).then((x) => { if (!x?.playerId) CREATING = null; return x; }, (e) => { CREATING = null; throw e; }); // a try that failed must not answer the next one
  return CREATING;
}

/** #start/join: make the key, sign the join, wait for the player, then start as a returning visit would. */
async function makePlayer({ username = "" } = {}) {
  const a = await ensurePlayer({ username });
  if (a?.playerId) { await refresh(); renderChrome(); autopilot(); }
  return a;
}

/** Another go at the player a visit makes by itself. */
async function retryPlayer() {
  if (GUEST === "making") return;
  const say = (state) => { GUEST = state; renderChrome(); if (!GUEST_AREAS.includes(parseHash(location.hash).area)) redraw(); };
  say("making");
  const a = await makePlayer().catch(() => null);
  say(a?.playerId ? "ready" : "failed");
}

/** How old a job of this range is when its proof is easy here, in blocks. */
const easyAge = (range) => { const v = S.daily ? 2 : 1; return ageAt(v, comfortableDifficulty(5, v), Number(range)); };
/** How many days in a row a mine or a refine takes, as the chain says; `usual` until it has said. */
const dayCount = (kind, usual) => JOBS.find((j) => j.kind === kind)?.day?.of || usual;

// ------------------------------------------------------------------ quests
// Suggested steps, checked off from chain state, never from a click.
function quests() {
  const types = S.types;
  const { ex, rf, needMine, needRefine, slot, why } = rigPlan(S);
  const oreMined = Number(S.oreStats?.mined || 0);
  const pid = S.account.playerId, planetId = S.player.Player.planetId;
  const minedOut = !!planetId && Number(S.planet?.gridAttributes?.ore ?? 1) === 0;
  const commandBlock = buildBlocker(S, types[1]);
  const cs = commandShip(), lost = leaves();
  return [
    { id: "explore", title: "Claim a planet", done: !!planetId, why: "Every player starts with one of their own. It holds 5 ore, and has room to build in space, on land and on water.",
      action: { label: "Explore a planet", typeUrl: "/structs.structs.MsgPlanetExplore", payload: { playerId: pid } } },
    planetId && (!cs || cs.structAttributes?.isDestroyed) && { id: "command", title: "Build a Command Ship", done: false, why: commandBlock || "It leads your fleet and defends your planet. Until it is built and on, your shields are down and the chain refuses every other build.",
      action: !commandBlock && { label: "Build it in space", typeUrl: "/structs.structs.MsgStructBuildInitiate", payload: { playerId: pid, structTypeId: "1", operatingAmbit: AMBITS.space, slot: "0" } } },
    cs && !cs.structAttributes?.isDestroyed && !cs.structAttributes?.isBuilt && { id: "command-done", title: "Finish your Command Ship", done: false, why: "It is building. Until its proof lands, your shields are down and nothing else can be built.", hash: cs.Struct.id },
    needMine && { id: "extractor", title: "Build an Ore Extractor", done: !!ex, why: why(14) || "The extractor digs ore out of your planet. It needs 500 W, your fleet home, and 1 charge.",
      action: !why(14) && { label: "Build it on land", typeUrl: "/structs.structs.MsgStructBuildInitiate", payload: { playerId: pid, structTypeId: "14", operatingAmbit: AMBITS.land, slot: String(slot) } } },
    needMine && { id: "extractor-done", title: "Finish the extractor with proof-of-work", done: !!ex?.structAttributes?.isBuilt, why: "A build finishes when your browser finds a proof. The extractor's build difficulty is tiny: it is ready within a minute.", hash: ex?.Struct.id },
    needRefine && { id: "refinery", title: "Build an Ore Refinery", done: !!rf, why: why(15) || (storedOre() ? "Refine your stored ore before a raid can take it." : `Ore on your planet can be stolen. The refinery turns it into Alpha in your vault, where raids cannot reach it. ${S.daily ? "Start it now, so it is ready when your first ore is." : "Start it now so its clock ages alongside the mine."}`),
      action: !why(15) && { label: "Build it on land", typeUrl: "/structs.structs.MsgStructBuildInitiate", payload: { playerId: pid, structTypeId: "15", operatingAmbit: AMBITS.land, slot: String(slot) } } },
    needRefine && { id: "refinery-done", title: "Finish the refinery", done: !!rf?.structAttributes?.isBuilt, why: `The refinery's proof becomes quick to solve on this machine about ${duration(easyAge(types[15]?.buildDifficulty || 700))} after you start it. ${AUTO_ON ? "Autopilot finishes it while this page is open." : "Open Hashing to finish it."}`, hash: rf?.Struct.id },
    needMine && { id: "mine", title: "Mine your first ore", done: oreMined > 0 || storedOre() > 0, why: S.daily
      ? `Your extractor takes one step a day, and ${dayCount("mine", 3)} steps in a row make 1 ore. ${AUTO_ON ? "Autopilot does each day's step while this page is open." : "Open Hashing once a day to do its step."} Miss a day and the count starts again. Keep your Command Ship home while ore waits.`
      : `Mining starts by itself once the extractor is online; ${pipeline().mine != null ? `its proof becomes quick to solve in about ${seconds(pipeline().mine)}` : "its proof becomes quick to solve after many hours"}. The refine clock has twice the mine's range. Even if both start together, the refine finishes hours after the ore arrives. So start the refinery as early as you can. Keep your Command Ship home while ore waits.`, hash: ex?.Struct.id },
    needRefine && { id: "refine", title: "Refine it into Alpha", done: !storedOre() && oreMined > 0, why: `One ore becomes one gram of Alpha in your vault. From then on, a raid cannot take it.${S.daily ? ` Refining takes ${dayCount("refine", 6)} days in a row, one step a day.` : ""}`, hash: rf?.Struct.id },
    minedOut && { id: "used-up", title: "Your planet is mined out", done: false, why: `${storedOre() ? `Refine the ${storedOre()} ore you still hold first. ` : ""}Exploring takes you to a planet with 5 more ore. ${lost ? `It destroys ${lost} on this one for good.` : "Nothing stands on this one, so you lose nothing."} Your fleet comes with you.`,
      danger: true, action: fleetHome() && storedOre() === 0 && { label: "Explore a new planet", typeUrl: "/structs.structs.MsgPlanetExplore", payload: { playerId: pid } } },
    { id: "war", title: "See what a raid could take", done: !!flags().visitedWar, why: "Open War to see what a raider could take from you right now, and why.", go: "war" },
  ];
}

// ------------------------------------------------------------------ area: your planet
async function renderPlanet(main) {
  if (!S) await refresh();
  renderChrome();
  // L1: the headline, the planet in words, the two choices and the Overnight list, then the quests and the planet itself.
  const top = el("div", {}, el("p", { class: "hint", role: "status" }, "Reading what happened while you were away…"));
  // The board draws the planet and the fleet, so the two lists of slots live one page down, in Your fleet.
  let unread = false;
  const jobs = JOBS = await availableJobs().catch(() => { unread = true; return []; });
  const next = nextLine();
  put(main, situation(jobs, { inspect, build: buildSheet, aim: (id) => { HOST.target = id; toWar(); }, next, unread, halted: HALTED, move: moveShip, auto: AUTO_ON && !WORK_PAUSED && !HALTED && powerNumbers().margin >= 0 }) || board("Your first planet", next, (await import("./boards/industry.js")).goal()), top);
  const ov = await overnight();
  // Before the first planet there is nothing to guard or rebuild, so those choices wait.
  // The next step already offers the build the autopilot would ask about, so it is not asked twice.
  const q = quests().filter(Boolean).find((x) => !x.done);
  top.replaceChildren(ov.extra || "", S.planet ? await commanderTop(ov, next && q?.action ? `build:${q.action.payload.structTypeId}` : "") : "");
}

// Keep this visit’s starting point fixed. Save only complete guild reads.
let SEEN_PREV;
// A reload within ten minutes is the same visit, so it keeps comparing against the visit before.
const VISIT_GAP_MS = 10 * 60 * 1000;
let SEEN_PLAYER;
function welcomeCard() {
  return card("Welcome to the Lab", "",
    el("p", {}, "This is the real game, on its test network, and you are ", el("strong", {}, S.account.username || S.account.playerId), ". Mistakes cost nothing, and every refusal is explained. Your key stays in this browser: ", el("a", { href: "#system" }, "save its recovery phrase"), " if you want to keep this player."),
    el("p", {}, el("a", { href: "/world/" }, "What the Structs are"), " · ", el("a", { href: "#start" }, "Practice first, on a pretend planet"), " · ", el("a", { href: "#system" }, "Use a player you already have")),
    SIGNUP_LOG.length ? el("details", {}, el("summary", {}, "How your player was made"), el("ul", { class: "log" }, SIGNUP_LOG.map((m) => el("li", {}, m)))) : null);
}
/**
 * What happened since the last visit, for L1: { first, seized (null when unknown), raided,
 * rows: [{ who, what, ago, record, why }], note, extra }. Rows come from planet activity
 * (Guild API) and this browser's autopilot log; an autopilot row carries its Why.
 */
async function overnight() {
  const playerId = S.account.playerId;
  if (SEEN_PLAYER !== playerId) {
    SEEN_PLAYER = playerId;
    const prev = loadSeen();
    const ours = prev && prev.playerId === S.account.playerId ? prev : null;
    const sameVisit = ours && Date.now() - ours.at < VISIT_GAP_MS;
    const base = sameVisit && ours.base ? ours.base : ours;
    SEEN_PREV = base ? { height: base.height } : null;
  }
  const seen = SEEN_PREV;
  const since = seen ? seen.height : 0;
  const autos = AUTO_LOG.filter((e) => e.playerId === playerId && e.height > since);
  const ago = (h) => `${duration(Math.max(0, S.height - Number(h)))} ago`;
  const autoRow = (e) => ({ who: "Autopilot", what: `${(KIND[e.kind]?.label || e.kind).toLowerCase()} ${e.id}${e.ok ? "" : " · refused"}`, ago: ago(e.height), height: e.height, record: autoRecord(e), why: e.why });
  const asked = askRows(since, ago);
  const yourRow = (o) => ({ who: "You", what: o.says.replace(/\.$/, ""), ago: ago(o.height), height: o.height, record: orderRecord(o) });
  const orders = ORDERS.filter((o) => o.height > since);
  const mine = () => [...autos.map(autoRow), ...orders.map(yourRow), ...asked].sort((x, y) => y.height - x.height);
  const history = await visitHistory(api, playerId, since).catch(() => null);
  if (!history || S.account.playerId !== playerId) return { first: false, seized: null, rows: mine(), note: "Guild history is incomplete. Only this browser's activity is shown. Your last confirmed block is saved.", extra: el("div", { class: "row" }, btn("Try again", () => { forget(); refresh().then(redraw); })) };
  const last = loadSeen();
  if (last?.playerId !== playerId || last.height <= history.height) saveSeen({ playerId, height: history.height, at: Date.now(), base: seen });
  if (!seen) return { first: true, seized: 0, rows: mine(), extra: alarm() ? null : welcomeCard() };
  const { events: fetched, mined, forfeited, refined, raided, height, count } = history;
  const used = new Set();
  const rows = fetched.reverse().map((r) => {
    const sid = (String(r.detail || "") + JSON.stringify(r.detail_json || "")).match(ID_RE)?.find((x) => x.startsWith("5-"));
    const st = sid && structById(sid);
    const e = sid && autos.find((x) => !used.has(x) && x.id === sid && x.height === Number(r.block_height));
    if (e) used.add(e);
    const who = e ? "Autopilot" : r.category === "raid_status" ? "Raid" : /^fleet_/.test(r.category) ? "Fleet" : "Your planet";
    return { who, what: `${EVENT_SAYS[r.category] || r.category.replace(/_/g, " ")}${st ? `: your ${typeName(st)} ${sid}` : sid ? `: ${sid}` : ""}`, ago: ago(r.block_height), height: Number(r.block_height), record: activityRecord(r), why: e?.why || null };
  });
  for (const e of autos) if (!used.has(e)) rows.push(autoRow(e));
  rows.push(...orders.map(yourRow), ...asked);
  rows.sort((x, y) => y.height - x.height);
  const shown = rows.slice(0, 15);
  const total = count + rows.length - fetched.length;
  const summary = [
    mined ? `You mined ${mined} ore.` : "",
    refined ? `Your refinery produced ${ledgerAmount({ amount_p: refined, denom: "ualpha" })} of Alpha.` : "",
    forfeited ? `A raid took ${forfeited} ore.` : raided ? "A raid was recorded on your planet. No ore loss was recorded." : "",
  ].filter(Boolean);
  return {
    first: false, seized: forfeited, raided, rows: shown,
    note: `Guild records after block ${fmt(since)} through ${fmt(height)}. ${summary.join(" ")} ${total > shown.length ? `Showing the newest ${shown.length} of ${total} rows. ` : ""}Includes this browser's orders and autopilot log.`,
    extra: fetched.length || summary.length ? el("div", { class: "row" }, btn("Read it as a story", () => storyDialog(fetched, summary))) : null,
  };
}

function storyDialog(rows, summary) {
  const sentences = [...summary];
  const SAY = EVENT_SAYS;
  for (const r of rows.slice(0, 8)) { const id = (String(r.detail || "").match(ID_RE) || []).find((x) => x.startsWith("5-")); const st = id && structById(id); const what = st ? `your ${typeName(st)} (${id})` : id || ""; sentences.push(`${duration(S.height - Number(r.block_height))} ago: ${SAY[r.category] || r.category.replace(/_/g, " ")}${what ? `, ${what}` : ""}.`); }
  openPanel("Your planet's story", el("div", {}, sentences.map((s) => el("p", {}, linkify(s)))));
}

/** When the next mine and refine proofs can be found in seconds, in seconds from now (null when neither is running). JOBS is what the last board drew. */
let JOBS = [];
function pipeline() {
  const at = (kind) => { const j = JOBS.find((x) => x.kind === kind && !x.blocked); return j ? Math.max(0, (easyAt(j, S) - Date.now()) / 1000) : null; };
  return { mine: at("mine"), refine: at("refine") };
}

/** Move the Command Ship to another ambit, from its empty cells on the map. */
function moveShip(ambit) {
  const cs = commandShip(), cost = Number(S.types["1"]?.moveCharge || 0), out = el("div", { class: "result" });
  openPanel(`Move your Command Ship to ${ambit}`, el("div", {}, el("p", {}, `It stands in ${cs.Struct.operatingAmbit}. In ${ambit}, it shoots at what stands there, and only guards in ${ambit} take hits for it.`),
    el("div", { class: "row" }, btn(`Move it, ${cost} charge`, () => send("/structs.structs.MsgStructMove", { structId: cs.Struct.id, locationType: 9, ambit: AMBITS[ambit], slot: "0" }, out, { title: `Move your Command Ship to ${ambit}?`, summary: `It leaves ${cs.Struct.operatingAmbit}. Costs ${cost} charge.`, says: `Your Command Ship is in ${ambit}.`, after: () => { closeInspector(); redraw(); } }), "primary")), out));
}
/** Switch a struct on or off: checked with the chain, then signed in the sheet. */
function onOffButton(id, online, out, label = online ? "Switch off" : "Switch on", kind = "") {
  return btn(label, () => send(online ? "/structs.structs.MsgStructDeactivate" : "/structs.structs.MsgStructActivate", { structId: id }, out, { ...flipSays(id, online, JOBS), after: () => redraw() }), kind);
}

/** Open War at its Attack part. */
function toWar() { HOST.toAttack = true; go("war"); if (CURRENT === "war") redraw(); }
const actLine = (out, label, tone, title, why, ...acts) => el("section", { class: `sit-next ${tone}`.trim(), "aria-label": label },
  el("small", {}, label), el("div", {}, el("strong", {}, title), el("p", {}, typeof why === "string" ? linkify(why) : why)), el("div", { class: "row" }, acts), out);
/**
 * What leaves you open to a raid and the quickest way to close it, or null. With a raider here it counts down to the
 * moment the raid can finish. onWar: the War board shows it too, where a button that opens War would do nothing.
 */
function dangerLine(out, onWar = false) {
  const F = S.fleet?.Fleet, visitor = S.planet?.Planet?.locationListStart, ore = storedOre(), cs = commandShip(), r = raidable();
  if (!F || !S.planet || !visitor && !r.yes) return null;
  const wreck = F.commandStruct && (!cs || cs.structAttributes?.isDestroyed);
  const away = !fleetHome(), built = cs?.structAttributes?.isBuilt, off = !wreck && built && !cs.structAttributes.isOnline, need = Number(S.types["1"]?.passiveDraw || 0), short = off && !away && powerNumbers().margin < need;
  const cost = Number(S.types["1"]?.activateCharge || 0);
  const fix = !r.yes ? null : away ? ["Bring your fleet home to put them back up. It costs no charge.", btn("Bring it home", () => moveFleet(S.player.Player.planetId, out), "primary")]
    : wreck ? ["Wait for the chain to clear the Command Ship slot.", null]
    : short ? [`Your Command Ship needs ${watts(need)} to switch on, and you don't have it. Free some power first.`, btn("Free some power", () => go("power"), "danger")]
      : off ? [`Switch your Command Ship on to put them back up: ${watts(need)}, ${cost} charge.`, onOffButton(cs.Struct.id, false, out, "Switch it on", "primary")]
        : built === false || cs ? ["Your Command Ship is still building. Finish it to put them up.", btn("Open in Hashing", () => { HASH_FOCUS = cs.Struct.id; go("hashing"); }, "primary")]
          : ["You need a Command Ship to put them up.", btn("Build one", () => buildSheet("space", 0, "fleet", true), "primary")];
  if (visitor) {
    const fight = onWar || away ? null : btn("Fight back", toWar, r.yes ? "" : "danger"), help = el("a", { href: "/playbooks/situations/under-attack" }, "What to do");
    if (!r.yes) return actLine(out, "Act now", "is-warn", "A raider is at your planet", `Your shields are up, so fleet ${visitor} can take nothing yet. It has to destroy your Command Ship first. ${raidProduction}`, fight, help);
    const when = el("b"), left = raidIn(S, true);
    if (left == null) return actLine(out, "Act now", "is-bad", "A raider is here and your shields are down",
      `Check raid-work for ${visitor}. No start height is available. ${fix[0]} ${raidProduction}`, fix[1], fight, help);
    const end = Date.now() + 1000 * left;
    const why = el("span", {}, "Fleet ", idLink(visitor), ore ? ` can take your ${fmt(ore)} ore ` : " can finish a raid ", when, `. ${fix[0]} ${raidProduction}`);
    return ticking(actLine(out, "Act now", "is-bad", "A raider is here and your shields are down", why, fix[1], fight, help), () => { const s = (end - Date.now()) / 1000; when.textContent = s > 0 ? `in about ${clock(s)}` : "at any moment"; });
  }
  const loss = ore ? ` A raid would take your ${fmt(ore)} ore.` : "";
  if (away) return actLine(out, "Act now", "is-warn", "Your fleet is away", `Your shields are down while it is gone.${loss} Coming home costs no charge.`, fix[1], el("a", { href: "#hashing" }, "Your raid, in Hashing"));
  if (off) return actLine(out, "Act now", "is-warn", "Your Command Ship is off", `Your shields are down and nothing can be built.${loss} ${fix[0]}`, fix[1]);
  return null; // no Command Ship yet, or one still building: the first steps say so
}
/** The one thing to do now, under the readings: what is wrong comes before the next step. */
function nextLine() {
  const ore = storedOre(), cs = commandShip(), out = el("div", { class: "result" });
  const line = (...a) => actLine(out, ...a);
  if (HALTED) return line("Wait", "is-warn", "The network has stopped", "Nothing you sign can land until blocks return. This page carries on by itself when they do.", el("a", { href: "/reference/upgrade-v0-24-0" }, "Check the network"));
  const danger = dangerLine(out);
  if (danger && S.planet.Planet.locationListStart) return danger;
  if (powerNumbers().margin < 0) return line("Act now", "is-bad", "You are offline", "You need more power than you have, so the chain refuses most of your actions. Switching a struct off costs no charge.", btn("Free some power", () => go("power"), "danger"));
  if (danger) return danger;
  // Ore that can be refined now is the one thing a raid could still take, so it comes before any step.
  const { rf } = rigPlan(S);
  const day = JOBS.find((j) => j.kind === "refine")?.day;
  if (ore && rf && pipeline().refine === 0) return line("Now", "", AUTO_ON ? `Autopilot is refining your ${fmt(ore)} ore` : `Refine your ${fmt(ore)} ore`, `A raid can take ore, never Alpha. ${day ? `Today is step ${day.step} of ${day.of}` : "The proof takes seconds to find"}${AUTO_ON ? ", and autopilot does it while this page is open" : ""}.`, btn(AUTO_ON ? "Watch" : "Open in Hashing", () => { HASH_FOCUS = rf.Struct.id; go("hashing"); }, AUTO_ON ? "" : "primary"));
  const qs = quests().filter(Boolean), i = qs.findIndex((q) => !q.done);
  if (i < 0) {
    const guarded = (cs?.structDefenders || []).some((d) => {
      const ship = structById(d.defendingStructId || d.structId || d);
      return guardReady(ship, cs, S) && ship.Struct.operatingAmbit === cs.Struct.operatingAmbit;
    });
    const own = S.effectivePower.usablePrimaryCapacity > 0;
    if (!guarded) return line("Next", "", "Guard your Command Ship", "A ship in the same part of the map takes hits for it, so a raider needs longer to bring your shields down.", btn("Choose a guard", () => go("war"), "primary"));
    if (!own) return line("Next", "", "Make power of your own", "Infuse a gram of Alpha into your guild's reactor. You can take it back after a wait.", btn("Infuse", () => go("power/infuse"), "primary"));
    return null;
  }
  const q = qs[i], acts = [];
  if (q.action) acts.push(btn(q.action.label, () => send(q.action.typeUrl, q.action.payload, out, { title: `${q.title}?`, says: `${q.title}: started.`, summary: q.danger && leaves() ? `Explore a new planet. This destroys ${leaves()} on ${S.planet.Planet.id}, and cannot be undone.` : q.why.split(". ").slice(0, 2).join(". ").replace(/\.?$/, "."), after: () => redraw() }), q.danger && leaves() ? "danger" : "primary"));
  if (q.hash) acts.push(btn("Open in Hashing", () => { HASH_FOCUS = q.hash; go("hashing"); }, q.action ? "" : "primary"));
  if (q.go) acts.push(btn(`Open ${AREAS.find((a) => a.id === q.go)?.label || q.go}`, () => go(q.go), "primary"));
  const box = line(`${qs.filter((x) => x.done).length} of ${qs.length} done`, q.danger && leaves() ? "is-warn" : "", q.title, q.why, ...acts);
  put(box, el("details", {}, el("summary", {}, "All the first steps"), el("ol", {}, qs.map((x) => el("li", { class: x.done ? "ok" : "" }, x.done ? "✓ " : "", x.title)))));
  return box;
}
/** Move your fleet: checked with the chain, then signed in the sheet. */
function moveFleet(dest, out, says = "Bring your fleet home. Moving a fleet costs no charge.") {
  return send("/structs.structs.MsgFleetMove", { fleetId: S.fleet.Fleet.id, destinationLocationId: dest }, out, { title: "Bring your fleet home?", summary: says, says: "Your fleet is coming home.", after: () => redraw() });
}

// Every build, on the planet or in the fleet, needs the fleet home and its Command Ship built and on
// (unless you are building the Command Ship). See BuildInitiateReadiness in structsd.
function fleetGates() {
  const F = S.fleet?.Fleet, cs = commandShip();
  if (!F) return { ok: false, why: "You have no fleet yet: it comes with your first planet." };
  if (!fleetHome()) return { ok: false, why: `Your fleet is away (at ${F.locationId}). Nothing can be built until it is home.` };
  if (F.commandStruct && (!cs || cs.structAttributes?.isDestroyed)) return { ok: false, why: "Wait for the chain to clear the Command Ship slot." };
  if (!cs) return { ok: false, commandOnly: true, why: "You have no Command Ship. Build one first: the chain refuses every other build without it." };
  if (!cs.structAttributes?.isOnline) return { ok: false, why: `Your Command Ship is ${cs.structAttributes?.isBuilt ? "off" : "not finished"}. Nothing can be built until it is on.` };
  return { ok: true };
}
// Each struct type's name in the world, straight from the chain's type record.
const codexName = (tid) => { const t = S?.types?.[tid]; return t?.defaultCosmeticName ? `${t.defaultCosmeticModelNumber} "${t.defaultCosmeticName}"` : ""; };
// What a struct does, read from its type on chain. Weapon reach is a bitmask: 2 water, 4 land, 8 air, 16 space, 32 its own ambit.
const REACH = [[16, "space"], [8, "air"], [4, "land"], [2, "water"], [32, "its own ambit"]];
const reach = (mask) => REACH.filter(([b]) => Number(mask) & b).map(([, n]) => n).join(", ") || "nothing";
// What the ones with no weapon are for, in play. Numbers stay on the chain's record; these are its purposes.
const PURPOSE = {
  1: "Leads your fleet and keeps your shields up. Moves between ambits",
  14: "Digs ore out of your planet",
  15: "Turns ore into Alpha, which no raid can take",
  16: "Raises your planet's shield, so a raid takes longer",
  17: "Raises the shield a little, and makes some guided shots at your planet miss",
  18: "Raises your planet's shield the most of any struct",
  19: "Fires back at whoever attacks your planet, and raises the shield a little",
  20: "Burns Alpha for power. What you put in never comes back",
  21: "Burns Alpha for power, more per gram than a Field Generator. What you put in never comes back",
  22: "Burns Alpha for power, the most per gram. What you put in never comes back",
};
function does(t) {
  const out = [], hits = (mask, shots, dmg) => `hits ${reach(mask)} for ${Number(shots) > 1 ? `${shots}×${dmg}` : dmg}`;
  if (PURPOSE[t.id]) out.push(PURPOSE[t.id]);
  if (Number(t.primaryWeaponDamage) > 0) out.push(hits(t.primaryWeaponAmbits, t.primaryWeaponShots, t.primaryWeaponDamage));
  if (Number(t.secondaryWeaponDamage) > 0 && t.secondaryWeapon !== "noActiveWeaponry") out.push(`second weapon ${hits(t.secondaryWeaponAmbits, t.secondaryWeaponShots, t.secondaryWeaponDamage)}`);
  if (t.canDefend && String(t.id) !== "1") out.push("can guard your Command Ship");
  if (t.stealthSystems) out.push("can hide");
  if (Number(t.planetaryShieldContribution) > 0) out.push(`+${t.planetaryShieldContribution} shield`);
  return out.map(sentence).join(". ") || "No weapon and no special job";
}
const sentence = (t) => t.charAt(0).toUpperCase() + t.slice(1);
/** Open the build sheet for one struct type, on the first free slot it can stand in. */
function buildOne(tid) {
  const t = S?.types?.[tid];
  if (!t || !S.planet) { go("planet"); return; }
  const where = t.category === "fleet" ? "fleet" : "planet", O = where === "fleet" ? S.fleet?.Fleet : S.planet.Planet;
  const can = AMBIT_ORDER.filter((a) => Number(t.possibleAmbit) & AMBIT_BIT[a]);
  if (String(tid) === "1") { buildSheet("space", 0, "fleet", true); return; }
  for (const a of can) {
    const i = Array.from({ length: Number(O?.[`${a}Slots`] || 4) }, (_, k) => O?.[a]?.[k]).findIndex((x) => !x);
    if (i >= 0) { buildSheet(a, i, where, false, String(tid)); return; }
  }
  openPanel(`Build ${t.type}`, el("p", {}, `Every slot it can stand in (${can.join(", ")}) is taken.`));
}
function buildSheet(ambit, slot, where = "planet", commandOnly = false, only = "") {
  const pw = powerNumbers();
  const owned = (tid) => S.structs.filter((x) => x.Struct.type === String(tid) && x.Struct.owner === S.account.playerId && !x.structAttributes?.isDestroyed).length;
  const gates = S.planet ? fleetGates() : { ok: false, why: "You have no planet yet." };
  let options = Object.values(S.types).filter((t) => t.category === where && (Number(t.possibleAmbit) & AMBIT_BIT[ambit]));
  if (where === "fleet" && (commandOnly || gates.commandOnly)) options = options.filter((t) => t.id === "1");
  if (only) options = options.filter((t) => String(t.id) === only);
  const out = el("div", { class: "result" });
  const reason = (t) => {
    if (!gates.ok && !(gates.commandOnly && t.id === "1")) return gates.why.split(".")[0];
    if (Number(t.buildLimit) > 0 && owned(t.id) >= Number(t.buildLimit)) return `Limit ${t.buildLimit}: you have it`;
    const location = where === "fleet" ? S.fleet?.Fleet : S.planet?.Planet;
    if (String(t.id) !== "1" && (slot < 0 || slot >= Number(location?.[`${ambit}Slots`]) || location?.[ambit]?.[slot])) return "Slot unavailable";
    return buildBlocker(S, t);
  };
  openPanel(`Build ${where === "fleet" ? "in your fleet" : "on your planet"}: ${ambit}, slot ${slot}`, el("div", {},
    el("p", {}, where === "fleet" ? `Ships that can stand in ${ambit}. ` : `Structs that can stand in ${ambit}. `, `You have ${watts(pw.margin)} of headroom.`),
    !gates.ok && !(gates.commandOnly && where === "fleet") ? el("p", { class: "warn" }, gates.why) : null,
    options.length ? el("ul", { class: "pick" }, ...options.map((t) => {
      const r = reason(t);
      return el("li", { class: r ? "is-no" : "" }, art(t.id) ? el("img", { src: art(t.id), alt: "", width: "64", height: "64" }) : el("span"),
        el("div", {}, el("strong", {}, t.type), el("p", {}, `${does(t)}.`),
          el("p", { class: "hint" }, `${watts(t.buildDraw)} · ${Number(t.buildLimit) > 0 ? `you may have ${t.buildLimit}` : "as many as you can power"} · proof easy after ${duration(easyAge(t.buildDifficulty))}`)),
        r ? el("p", { class: "pick-no" }, r) : btn("Build", () => send("/structs.structs.MsgStructBuildInitiate", { playerId: S.account.playerId, structTypeId: t.id, operatingAmbit: AMBITS[ambit], slot: String(slot) }, out, { title: `Build ${t.type}?`, summary: `In ${where === "planet" ? "the planet's" : "the fleet's"} ${ambit}, slot ${slot}. Costs 1 charge and ${watts(t.buildDraw)} while it builds.`, says: `${t.type} is building.`, after: () => redraw() }), "primary"));
    })) : el("p", {}, `No ${where} struct can stand in this ambit.`),
    el("p", { class: "hint" }, "Building costs 1 ", term("charge"), " and the struct's power while it builds. Its ", term("proof-of-work"), " gets easier as it waits, and Hashing finishes it."),
    out));
}

// ------------------------------------------------------------------ autopilot
// Finishes builds, mines and refines by itself while the page is open: it waits until a
// proof is cheap on this machine, hashes, and submits. Raids are never automatic.
const AUTO = new Map(); // "kind:id" → { job, status: waiting|running|done|failed|blocked, ... }
let AUTO_ON = flags().autopilot !== false;
const automatic = automaticJobs(AUTO, stop);
// What the autopilot did, and why, kept in this browser so the Overnight list on Your planet
// can say why each of its rows happened. Per-viewer convenience: it may come back empty.
const AUTO_LOG_KEY = "structs-lab-autolog-v1";
const AUTO_LOG = (() => { try { return JSON.parse(localStorage.getItem(AUTO_LOG_KEY) || "[]").filter((x) => x && x.playerId === loadAccount()?.playerId); } catch { return []; } })();
function logAuto(e) {
  AUTO_LOG.unshift({ playerId: loadAccount()?.playerId, at: Date.now(), ...e });
  AUTO_LOG.length = Math.min(AUTO_LOG.length, 60);
  try { localStorage.setItem(AUTO_LOG_KEY, JSON.stringify(AUTO_LOG)); } catch { /* storage may be off: the log lives for this visit */ }
}
// Work requires a verified network and a matching proof protocol.
const availableJobs = () => S?.workReady ? findJobs(S) : Promise.resolve([]);
let WORK_PAUSED;
async function checkNetwork() {
  const v = await netVersion();
  const now = !supportedVersion(v);
  if (S) S.workReady = !now;
  if (now === WORK_PAUSED) return;
  WORK_PAUSED = now;
  const note = document.getElementById("lab-upgrade");
  if (note) note.hidden = !now;
  if (S) { renderChrome(); if (CURRENT === "hashing") redraw(); }
}
checkNetwork(); setInterval(checkNetwork, 15 * 60 * 1000);
// An upgrade stops the chain for a while. Say so, rather than show old numbers as if they were news.
let HALTED = false;
async function checkPause() {
  const now = paused();
  if (now === HALTED) return;
  HALTED = now;
  const note = document.getElementById("lab-pause");
  if (note) note.hidden = !now;
  renderChrome();
  if (now && S) redraw();
  announce(now ? "The network has stopped making blocks." : "The network is making blocks again.");
  if (!now) { // back, perhaps on another release: what was read and what failed before the pause no longer counts
    for (const [k, v] of AUTO) if (v.status === "failed") AUTO.delete(k);
    forget(); await netVersion(true); await refresh().catch(() => {}); checkNetwork(); if (S) redraw();
  }
  renderChrome();
}
function setAutopilot(on) {
  AUTO_ON = on; setFlag("autopilot", on);
  if (on) autopilot();
  // Off means off: a job autopilot started stops too, before it sends anything. One you started yourself goes on.
  else automatic.cancel();
  renderChrome();
}
const MINUTE = 60 * 1000;
let UNREAD = false; // the last try to read the jobs failed
/** Every entry says when to look again (`wake`, a clock time), so a tab in the background can sleep until then. */
async function autopilot() {
  const player = S?.account.playerId;
  const jobs = await automatic.discover(availableJobs, () =>
    AUTO_ON && !WORK_PAUSED && !HALTED && S?.workReady && S.account.playerId === player && !held());
  if (jobs === undefined) return;
  UNREAD = !jobs;
  if (!jobs) { renderChrome(); return; } // could not read them: the next refresh tries again
  const live = new Set();
  for (const job of jobs) {
    const key = `${job.kind}:${job.id}`, prev = AUTO.get(key), at = easyAt(job, S);
    live.add(key);
    if (job.kind === "raid") continue;
    if (prev?.status === "running") continue;
    if (prev?.status === "failed" && Date.now() < prev.wake) continue; // back off after a failure
    const block = (why) => AUTO.set(key, { job, status: "blocked", why, at, wake: Date.now() + 5 * MINUTE });
    if (!navigator.onLine || powerNumbers().margin < 0) { block(!navigator.onLine ? "You are offline." : "It waits until you are online."); continue; }
    if (job.blocked) { block(job.blocked); continue; }
    if (at > Date.now()) { AUTO.set(key, { job, status: "waiting", at, wake: at }); continue; }
    const target = jobTarget(job), account = loadAccount();
    job.aborted = false;
    AUTO.set(key, { job, status: "running", auto: true, wake: Date.now() + MINUTE });
    if (CURRENT === "hashing") redraw();
    runJob(job, account, target, (r) => { const e = AUTO.get(key); if (e) e.last = r; JOB_STATE.get(key)?.view?.(r); }).then(async (res) => {
      if (res.stage === "pending") {
        AUTO.set(key, { job, status: "failed", res, why: "It was sent but is not in a block yet", wake: Date.now() + 2 * MINUTE });
        note(el("span", {}, "Autopilot sent a proof that is not in a block yet. It checks again in 2 minutes. ", idLink(res.txhash)));
      } else {
        const ok = res.code === 0, lesson = ok ? null : explain(res.raw_log, res.code, res.codespace);
        AUTO.set(key, { job, status: ok ? "done" : "failed", res, wake: Date.now() + (ok ? 0 : 10 * MINUTE), why: ok ? null : (lesson.rows[0]?.meaning || res.raw_log || "rejected").replace(/`/g, "").slice(0, 160) });
        const what = KIND[job.kind].label.toLowerCase();
        logAuto({ height: Number(res.height || 0), kind: job.kind, id: job.id, ok, txhash: res.txhash || "",
          why: `Autopilot sent this (${what}, ${job.id}) by itself while the Lab was open: ${job.day ? "the day's puzzle was open and not yet solved" : "the proof had become one this machine finds in seconds"}.${ok ? "" : ` The chain refused it: ${AUTO.get(key).why}. It tries again after 10 minutes.`} Autopilot never raids; turn it off in Hashing.` });
        note(el("span", {}, ok ? `✓ ${doneSays(job)}. ` : `Autopilot was refused: ${AUTO.get(key).why}. It tries again in 10 minutes. `, idLink(res.txhash)), !ok);
      }
      // What landed stays landed, whether or not the next read works.
      forget(); await reread().catch(() => {}); renderChrome();
      if (CURRENT === "planet" || CURRENT === "hashing") redraw();
      autopilot(); // the next proof may be due already, and a hidden tab may not be woken for it
    }).catch((e) => {
      if (job.aborted || e.moved) AUTO.delete(key); // cancelled work can be resumed immediately
      else if (e.elsewhere || e.blocked) AUTO.set(key, { job, status: "blocked", why: e.message, at, wake: Date.now() + MINUTE });
      else AUTO.set(key, { job, status: "failed", why: e.message, wake: Date.now() + 10 * MINUTE });
      if (CURRENT === "hashing") redraw();
    });
  }
  for (const k of [...AUTO.keys()]) if (!live.has(k) && AUTO.get(k).status !== "running") AUTO.delete(k);
  // It never starts a build itself: it asks (L7). The asks wait on Your planet.
  if (placeAsks().length && CURRENT === "planet") redraw();
  renderChrome();
}
/** The strip's words: a phone drops the first one, and keeps what it is doing. */
function autoLabel() {
  const [, a, b] = autopilotSummary().match(/^(.*?autopilot:? )(.*)$/) || [];
  return a ? [el("span", { class: "strip-word" }, a), b.charAt(0) === "o" ? el("span", { class: "strip-only" }, "Autopilot ") : null, b].filter(Boolean) : autopilotSummary();
}
function autopilotSummary() {
  const v = [...AUTO.values()];
  const running = v.filter((x) => x.status === "running").length;
  const waiting = v.filter((x) => x.status === "waiting").sort((a, b) => a.at - b.at);
  if (WORK_PAUSED) return "autopilot paused until the network version is verified";
  if (HALTED) return "autopilot waits: the network has stopped";
  if (!AUTO_ON) return "autopilot off";
  if (S && powerNumbers().margin < 0) return "autopilot waits until you are online";
  if (UNREAD) return "autopilot: can't read your jobs";
  if (held()) return "⛏ autopilot paused while you sign";
  if (running) return `⛏ autopilot: hashing ${running}`;
  if (waiting.length) { const w = waiting[0], left = (w.at - Date.now()) / 1000; return `⛏ autopilot next: ${doing(w.job).toLowerCase()} ${left > 0 ? `in ${seconds(left)}` : "now"}${waiting.length > 1 ? `, +${waiting.length - 1} more` : ""}${v.some((x) => x.status === "blocked") ? `, ${v.filter((x) => x.status === "blocked").length} on hold` : ""}`; }
  const n = openAsks().length;
  return n ? `⛏ autopilot: ${n} question${n === 1 ? "" : "s"} for you` : "⛏ autopilot: idle";
}

// ------------------------------------------------------------------ area: hashing
let HASH_FOCUS = null;
const JOB_STATE = new Map(); // job key → progress view and current threshold
let lastReceipt = null;
const receiptForPlayer = () => lastReceipt?.player === S.account?.playerId ? lastReceipt : null;
async function renderHashing(main) {
  await fresh(); renderChrome();
  const v = S.daily ? 2 : 1;
  measureRate(v);
  const receipt = receiptForPlayer();
  if (receipt) put(main, receipt.render());
  if (receipt && S.height < receipt.height) {
    put(main, el("p", {}, "Waiting for the chain snapshot to reach the confirmed block."));
    return;
  }
  const jobs = (JOBS = await availableJobs()).map((job) => ({ job, at: easyAt(job, S) }))
    .sort((a, b) => (b.job.id === HASH_FOCUS) - (a.job.id === HASH_FOCUS) || !!a.job.blocked - !!b.job.blocked || a.at - b.at);
  const shown = new Set(jobs.map(({ job }) => `${job.kind}:${job.id}`));
  for (const key of JOB_STATE.keys()) if (!shown.has(key) && AUTO.get(key)?.status !== "running") JOB_STATE.delete(key);
  const open = jobs.filter((x) => !x.job.blocked), stuck = jobs.length - open.length, busy = jobs.some((x) => AUTO.get(`${x.job.kind}:${x.job.id}`)?.status === "running"), ready = open.filter((x) => x.at <= Date.now()).length, next = open.find((x) => x.at > Date.now());
  const wait = reading("local", "Next proof ready", "", "");
  if (next) ticking(wait, () => { wait.querySelector("b").textContent = clock((next.at - Date.now()) / 1000); });
  else wait.querySelector("b").textContent = "None";
  put(wait, el("small", {}, next ? doing(next.job) : open.length ? (busy ? "Hashing now" : "Everything you have is ready") : stuck ? "Nothing below can start yet" : "No clock is running"));
  const down = -powerNumbers().margin; // short of power: the chain refuses every proof
  put(main, board("Hashing",
    readings(
      reading("deployed-structs", "Autopilot", WORK_PAUSED ? "Stopped" : AUTO_ON ? (down > 0 ? "Waiting" : "On") : "Off", WORK_PAUSED ? "Waiting for a verified v0.24.0 network" : AUTO_ON && down > 0 ? "It starts again when you are online" : AUTO_ON ? "Finishes builds, ore and Alpha for you. Never raids" : "Proofs run only when you press a button", WORK_PAUSED ? "bad" : AUTO_ON ? (down > 0 ? "warn" : "good") : ""),
      reading("energy", "Ready now", String(ready), `${ready ? (WORK_PAUSED ? "Hash these with the release CLI" : busy ? "Hashing now" : down > 0 ? "Refused until you are online" : AUTO_ON ? "Autopilot takes these next" : "Hash them below") : "Nothing to hash yet"}${stuck ? `. ${stuck} can't start: see below` : ""}`, ready ? "good" : ""),
      next || !ready ? wait : null,
      reading("energy", "This machine", `${(rate(v) / 1e6).toLocaleString("en-US", { maximumFractionDigits: 1 })} M/s`, `Hashes a second, on ${THREADS} threads`)),
    down > 0 ? actLine(null, "Act now", "is-bad", "You are offline, so the chain refuses every proof", `Free ${shortBy(down)} and they carry on where they are. The clocks keep running.`, btn("Free some power", () => go("power"), "danger")) : null,
    WORK_PAUSED ? null : el("div", { class: "sit-part" }, el("div", { class: "row" }, btn(AUTO_ON ? "Turn autopilot off" : "Turn autopilot on", () => { setAutopilot(!AUTO_ON); redraw(); }, AUTO_ON ? "" : "primary"),
      el("span", { class: "hint" }, matchMedia("(pointer: coarse)").matches ? "Keep this tab in front while you want proofs done: phones pause pages you are not looking at." : `It works while this page is open, in a background tab too. ${v === 2 ? "Close it and builds only get easier, but a day without its step starts mining and refining over." : "Close it and nothing is lost: proofs only get easier."}`))),
    jobs.length ? jobs.map(({ job, at }) => jobCard(job, at)) : part("Your proofs", "", el("p", {}, "Nothing to hash. Start a build, or switch on an Extractor or a Refinery, and its proof appears here."))));
  put(main, el("details", { class: "card" }, el("summary", {}, "How proof-of-work works"), ...(v === 2 ? HOW2() : HOW1())));
}

const HOW1 = () => { const target = comfortableDifficulty(5); return [
  el("p", {}, "Builds, mines, refines and raids finish with a ", term("proof-of-work"), ". Your browser tries ", term("nonce", "nonces"), " (0, 1, 2 and so on) and hashes each one with SHA-256 until the hash starts with enough zeros. The number of zeros needed is the ", term("difficulty"), "."),
  el("p", {}, "It is the game's timer. Difficulty starts at 64, which is impossible, and falls as the job ages, so start early and finish late: wait until it is easy, then hash for a second."),
  el("pre", { class: "formula" }, "hash input = {id}{BUILD|MINE|REFINE}{start block}NONCE{nonce}\n           = {fleet}@{planet}RAID{start block}NONCE{nonce}\nproof      = sha256(hash input), as 64 hex characters\nvalid when = the proof starts with `difficulty` zeros\ndifficulty = 64 − max{k : range^k ≤ age^63}\nage        = current block − start block (difficulty is 64 while age ≤ 1)"),
  el("p", {}, `This machine finds a proof of difficulty ${target} in about ${seconds(expectedSeconds(target))}. Each extra zero takes 16 times longer.`),
  tryOne()]; };
const HOW2 = () => { const bits = comfortableDifficulty(5, 2); return [
  el("p", {}, "The chain gives every job its own ", el("strong", {}, "challenge"), ", 32 random-looking bytes. Your browser joins it to a number (a ", term("nonce"), "), hashes the pair with SHA-256, and reads the first 8 bytes of the result as a score. A low enough score is the proof."),
  el("p", {}, el("strong", {}, "Builds and raids"), " need less work as they age, so start early and finish late. Nothing can be handed in until the work has fallen to 31 bits, about 2 billion tries."),
  el("p", {}, el("strong", {}, "Mining and refining"), " take one step a day. The work is the same every day, and the day changes at 00:00 UTC. Switching the machine on opens the day's puzzle; handing in the proof switches it off again and gives you its power back."),
  el("pre", { class: "formula" }, "proof      = sha256(challenge + nonce as 8 bytes), as 64 hex characters\nscore      = the proof's first 8 bytes, as a number\nvalid when = score ≤ (2^64 − 1) ÷ work\nwork       = 2^bits for a build or a raid, fixed for a day's step\nbits       = 256 − max{k : range^k ≤ age^252}, never under 4"),
  el("p", {}, `This machine finds a proof of ${bits} bits in about ${seconds(expectedSeconds(bits, 2))}. Each extra bit takes twice as long. `, el("a", { href: "/knowledge/mechanics/hashing" }, "All the details"), ".")]; };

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

/** Difficulty against age: the falling line, where it is now, and the moment it is easy on this machine. */
function curve(job, h, target) {
  const small = window.innerWidth < 700, W = small ? 520 : 1040, H = 116, left = 10, right = W - 10, top = 24, base = H - 26;
  const at = job.v === 2 ? timedBits : difficulty, unit = job.v === 2 ? " bits" : "", most = job.v === 2 ? OPENING_BITS + 9 : 16;
  const ageReal = h - job.start, ageNow = Math.max(2, ageReal), ready = ageAt(job.v, target, job.range);
  const end = Math.max(ageNow * 1.4, ready * 1.25, 20), cap = Math.max(most, target + 6); // the first minutes at 64 would flatten the part that matters
  const x = (age) => left + (right - left) * (age / end), y = (d) => top + (base - top) * (1 - Math.min(d, cap) / cap);
  const NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.setAttribute("class", "curve"); svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", `Difficulty is ${at(ageNow, job.range)}${unit} at an age of ${duration(ageNow)}, and falls to ${target}, easy on this machine, at ${duration(ready)}.`);
  const add = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text) n.textContent = text; svg.append(n); return n; };
  const label = (age, yy, text, cls = "") => { const px = x(age), end_ = px > W * 0.7; add("text", { x: end_ ? px - 6 : px + 6, y: yy, "text-anchor": end_ ? "end" : "start", class: `curve-label ${cls}` }, text); };
  add("rect", { x: x(ready), y: top, width: Math.max(0, right - x(ready)), height: base - top, class: "curve-easy" });
  const pts = []; // difficulty falls in whole steps, so draw it as steps
  let last = null;
  for (let i = 0; i <= 400; i++) { const age = 2 + (end - 2) * (i / 400), d = at(age, job.range); if (last != null && d !== last) pts.push([age, last]); pts.push([age, d]); last = d; }
  add("polyline", { points: pts.map(([a, d]) => `${x(a).toFixed(1)},${y(d).toFixed(1)}`).join(" "), class: "curve-line" });
  add("line", { x1: x(ageNow), x2: x(ageNow), y1: 6, y2: base, class: "curve-now" });
  label(ageNow, 16, `Now: ${job.v === 2 && at(ageReal, job.range) > OPENING_BITS ? "too early to hand in" : `difficulty ${at(ageReal, job.range)}${unit}`}`, "is-now");
  label(ready, H - 8, `Easy from ${duration(ready)}`);
  if (x(ready) > W * 0.3) add("text", { x: left, y: H - 8, class: "curve-label" }, "Started");
  return svg;
}

/** What a job's proof just did, in words. From v0.24.0 only the last day's step pays out. */
function doneSays(job, who = "Autopilot") {
  if (job.kind === "build") return `${who} finished your ${job.type?.type || job.id}`;
  if (job.day && job.day.step < job.day.of) return `${who} did step ${job.day.step} of ${job.day.of} of ${job.kind === "mine" ? "mining 1 ore" : "refining 1 g of Alpha"}`;
  return job.kind === "mine" ? `${who} mined 1 ore` : job.kind === "refine" ? `${who} refined 1 g of Alpha` : `${who} finished the raid`;
}
function autoSays(key) {
  const a = AUTO.get(key);
  // "Done" was about the last proof. This card is the next one, so there is nothing to say yet.
  if (!a || !AUTO_ON || WORK_PAUSED || a.status === "done") return null;
  const says = { running: "Autopilot is on it now.", waiting: a.job.day?.solved ? "Autopilot does the next step when the day changes." : "Autopilot will do this when it is ready.", failed: a.why === "Stopped." ? "You stopped it. Autopilot tries again after 10 minutes." : `Autopilot was refused: ${a.why || "rejected"}. It tries again after 10 minutes.` }[a.status];
  return says ? el("small", { class: a.status === "failed" ? "bad" : "ok" }, says) : null;
}
/** One proof on the board: what it is, when it is ready, its falling difficulty, and the button. The working is folded. */
function jobCard(job, at) {
  const key = `${job.kind}:${job.id}`, day = job.day, v2 = job.v === 2;
  const opening = day?.ends ?? job.start, prior = JOB_STATE.get(key);
  const st = prior && prior.opening === opening ? prior : { opening, out: el("div", { class: "result" }) };
  st.target = jobTarget(job);
  JOB_STATE.set(key, st);
  const now = jobNow(job, S.height), type = job.type?.id;
  const targetInput = el("input", { type: "number", min: v2 ? "4" : "1", max: v2 ? String(OPENING_BITS) : "64", value: st.draft ?? String(st.target), size: "3", "aria-label": "Hash when difficulty is at most" });
  const live = el("div", { class: "live" }), out = st.out, when = el("b", { class: "job-clock" });
  const auto = AUTO.get(key), busy = auto?.status === "running";
  targetInput.disabled = busy;
  const validation = el("small", { class: "bad", role: "alert" }, st.error || "");
  targetInput.oninput = () => { st.draft = targetInput.value; };
  const saveTarget = () => {
    if (day) return true;
    try {
      setJobTarget(job, Number(targetInput.value));
      st.target = jobTarget(job);
      st.draft = st.error = null;
      validation.textContent = "";
      return true;
    } catch (e) {
      st.draft = targetInput.value;
      validation.textContent = st.error = e.message;
      return false;
    }
  };
  st.view = null;
  if (busy) { const v = progress(st.target); put(live, v.node); st.view = v.update; if (auto.last) v.update(auto.last); }
  const button = day ? (day.solved ? "" : "Do today's step") : now.d <= st.target ? (AUTO_ON ? "Do it now" : "Hash and submit") : "Wait, then hash and submit";
  const offline = !busy && !job.blocked && powerNumbers().margin < 0;
  const showDeadline = day && !day.solved && !busy && !offline && (!job.blocked || day.done);
  const small = el("small", {}, offline ? "It waits until you are online" : job.blocked ? (day ? "" : "Its clock keeps running") : busy || showDeadline ? "" : day ? "until the next step" : at <= Date.now() ? "Takes seconds to find" : "until it is easy here");
  const facts = day ? {
    "Today": day.solved ? `Done. The next step opens at 00:00 UTC` : `Step ${day.step} of ${day.of}. ${day.on ? "The machine is on and its puzzle is open" : "The machine is off: doing the step switches it on, which costs 2 charge"}`,
    ...(day.underRaid && !day.solved ? { "Visitor": raidProduction } : {}),
    "Work": `${fmt(day.work)} tries on average, the same every day: about ${seconds(now.expect)} on this machine`,
    "If you miss a day": "The count goes back to 0",
  } : {
    ...(v2 ? {} : { "Hash input": el("code", {}, job.prefix, el("span", { class: "hint" }, "{nonce}")) }),
    "Range": `${fmt(job.range)}, ${job.kind === "raid" ? "from the planet's shield" : "set by the struct type"}. Bigger falls slower.`,
    "Age": `${fmt(now.age)} blocks (${duration(now.age)})`,
    "Difficulty now": v2 ? (now.d > OPENING_BITS ? `Too early to hand in. That opens at ${OPENING_BITS} bits` : `${now.d} bits: about ${seconds(now.expect)} on this machine`) : `${now.d}: about ${seconds(now.expect)} on this machine`,
  };
  const node = el("section", { class: `sit-part job ${job.blocked ? "is-blocked" : at <= Date.now() ? "is-ready" : ""} ${job.id === HASH_FOCUS ? "is-focus" : ""}`.trim() },
    el("div", { class: "job-head" }, el("span", { class: "draw-pic" }, art(type) ? el("img", { src: art(type), alt: "", width: "64", height: "64" }) : null),
      el("div", {}, el("h3", { class: "job-name" }, doing(job)), el("small", {}, job.kind === "raid" ? ["Fleet ", idLink(job.id), " at ", idLink(job.target)] : [job.kind === "build" ? "" : `${job.type?.type || "Struct"} `, idLink(job.id)]), job.blocked ? el("small", { class: "warn" }, job.blocked) : autoSays(key)),
      el("div", { class: "job-when" }, day ? steps(day) : null, when, small)),
    !busy && !job.blocked && !day && at > Date.now() ? curve(job, S.height, st.target) : null,
    WORK_PAUSED ? null : el("div", { class: `row ${busy ? "is-busy" : ""}`.trim() },
      job.blocked || !button || powerNumbers().margin < 0 && !busy ? null : btn(button, async (e) => {
        const opener = e.currentTarget, row = opener.parentNode;
        if (!saveTarget() || (day && day.ends <= Date.now())) return;
        row.classList.add("is-busy");
        targetInput.disabled = true;
        try { await doJob(job, st.target, live, out); }
        finally {
          row.classList.remove("is-busy");
          targetInput.disabled = false;
          if (CURRENT === "hashing" && AUTO.get(key)?.status !== "done") await redraw();
        }
      }, `${AUTO_ON ? "" : "primary "}when-idle`),
      btn("Stop", () => { const j = AUTO.get(key)?.job || job; j.aborted = true; stop(j.id); }, "when-busy")),
    live, out,
    el("details", {}, el("summary", {}, "The working, and the same step in the CLI"),
      day ? null : el("label", { class: "row" }, "Hash when difficulty is at most ", targetInput, v2 ? " bits " : "", el("span", { class: "hint" }, `A lower number waits longer. This setting applies to this ${job.kind}${job.kind === "build" ? ", including Autopilot" : ""}.`)),
      day ? null : validation,
      kv(facts),
      !day && st.target % 4 ? el("p", { class: "hint" }, `The CLI accepts multiples of four bits. This command waits for ${4 * Math.floor(st.target / 4)} bits or less. The Lab starts at ${st.target} bits or less.`) : null,
      elsewhereBox(KIND[job.kind].msg, { [KIND[job.kind].key]: job.id }, { startBits: st.target })));
  if (job.blocked) when.textContent = "Can't start";
  else if (busy) when.textContent = "Hashing";
  if (showDeadline || (!job.blocked && !busy)) ticking(node, () => {
    if (AUTO.get(key)?.status === "running") return;
    if (day && day.ends <= Date.now()) {
      when.textContent = "Checking";
      small.textContent = "Waiting for the next production window";
      small.className = "";
      const action = node.querySelector(".when-idle");
      if (action) action.disabled = true;
      return;
    }
    if (!job.blocked) { const left = (at - Date.now()) / 1000; when.textContent = left > 0 ? clock(left) : "Ready"; }
    if (showDeadline) { const c = closes(day); small.textContent = c.text; small.className = c.tone; }
  });
  targetInput.onchange = () => {
    if (saveTarget()) return redraw();
  };
  return node;
}

/** Once a proof is found there is nothing left to stop: its card says Sending, and Stop goes. */
function sent(node) {
  const card = node.closest(".job");
  if (!card) return;
  card.querySelector(".job-clock").textContent = "Sending";
  const stopper = card.querySelector(".when-busy");
  if (stopper) stopper.style.display = "none";
}
/** A search as it runs: { node, update(r) }, fed by whoever started it, you or the autopilot. */
function progress(target) {
  const lines = { phase: el("p", { class: "big" }, "Starting…"), stats: el("p", {}), odds: el("div", { class: "bar" }, el("div")), best: el("pre", { class: "hashline" }), recent: el("pre", { class: "hashline dim" }) };
  const update = (r) => {
    const hard = (r.d || 0) % 1 || r.d > 16 ? `${Math.round(r.d * 10) / 10} bits` : r.d;
    if (r.phase === "starting") lines.phase.textContent = "Switching the machine on, which opens today's puzzle…";
    else if (r.phase === "waiting") lines.phase.textContent = r.d > 64 ? `Waiting at block ${fmt(r.height)}: too early for any proof. No CPU is used while waiting.` : `Waiting: difficulty ${hard} at block ${fmt(r.height)}. Hashing starts at ${target}. No CPU is used while waiting.`;
    else if (r.phase === "queued") lines.phase.textContent = `Ready. Another proof is using the cores; this one starts when it finishes.`;
    else if (r.phase === "hashing") {
      lines.phase.textContent = `Hashing at difficulty ${hard} on ${THREADS} thread${THREADS === 1 ? "" : "s"}…`;
      if (r.tried) {
        const p = -Math.expm1(-r.tried / r.avg);
        lines.stats.textContent = `${fmt(r.tried)} ${r.tried === 1 ? "try" : "tries"} in ${seconds(r.ms / 1000)} · ${fmt(Math.round(r.rate))} hashes/s · chance a proof was found by now: ${(p * 100).toFixed(1)}%`;
        lines.odds.firstChild.style.width = `${Math.min(100, p * 100)}%`;
        if (r.best?.bestHex) lines.best.replaceChildren(`best so far, nonce ${r.best.bestNonce}:\n`, hexZeros(r.best.bestHex, r.d <= 16 ? r.d : 0));
        lines.recent.textContent = "recent tries:\n" + r.recent.map((x) => `${String(x.nonce).padStart(10)}  ${x.hex}`).join("\n");
      }
    } else if (r.phase === "found") {
      lines.phase.textContent = `Found it after ${fmt(r.tried)} ${r.tried === 1 ? "try" : "tries"}, in ${seconds(r.ms / 1000)}. The average is ${fmt(Math.round(r.avg))}.`;
      lines.odds.firstChild.style.width = "100%";
      lines.stats.textContent = "Checked here: it clears what the chain asks for.";
      lines.best.replaceWith(lines.proof = el("details", {}, el("summary", {}, "The proof"), el("pre", { class: "hashline" }, `nonce ${r.nonce}\n`, hexZeros(r.hex))));
      sent(node);
    } else if (r.phase === "sending") { lines.recent.replaceChildren(); lines.phase.textContent = "Found it. Sending the proof…"; sent(node); }
  };
  const node = el("div", {}, Object.values(lines));
  return { node, update };
}
async function doJob(job, target, live, out) {
  const key = `${job.kind}:${job.id}`;
  if (AUTO.get(key)?.status === "running") { set(live, el("p", {}, "Autopilot is already hashing this one.")); return; }
  job.aborted = false;
  AUTO.set(key, { job, status: "running" });
  const v = progress(target), st = JOB_STATE.get(key);
  live.replaceChildren(v.node);
  if (st) st.view = v.update;
  let res;
  try { res = await runJob(job, loadAccount(), target, (r) => { const e = AUTO.get(key); if (e) e.last = r; (st?.view || v.update)(r); }); }
  catch (e) {
    AUTO.delete(key);
    set(out, el("p", { class: e.elsewhere ? "hint" : "bad" }, e.message), e.message === "Stopped." || e.elsewhere ? null : lessonCard(explain(e.message, errorCode(e))));
    return;
  }
  if (res.stage === "pending") {
    AUTO.set(key, { job, status: "failed", res, why: "It was sent but is not in a block yet", wake: Date.now() + 2 * MINUTE });
    set(out, el("p", {}, "Sent (", idLink(res.txhash), ") but not in a block yet. Don't send it again: open the transaction in a minute to see the result."));
    return;
  }
  AUTO.set(key, { job, status: res.code === 0 ? "done" : "failed", res, wake: Date.now() + (res.code === 0 ? 0 : 10 * MINUTE) });
  if (res.code !== 0) { set(out, el("p", { class: "bad" }, `✗ Rejected: ${res.codespace || ""} code ${res.code}`), el("pre", {}, res.raw_log || ""), lessonCard(explain(res.raw_log, res.code, res.codespace))); return; }
  // Keep the receipt outside the replaceable job cards, even when a build or raid disappears.
  const d = job.day, paid = d && d.step === d.of;
  const result = !d ? doneSays(job, "You") : !paid ? `Step ${d.step} of ${d.of} is done.`
    : job.kind === "mine" ? "You mined 1 ore. It is stealable until it is refined." : "1 ore became 1 g of Alpha in your vault.";
  const render = () => el("div", { class: "card" }, el("p", { class: "ok" }, `✓ Accepted in block ${fmt(res.height)}. Transaction `, idLink(res.txhash), "."), el("p", {}, result));
  lastReceipt = { player: S.account.playerId, height: Number(res.height), render };
  const card = out.closest(".job");
  if (st) st.out = el("div", { class: "result" });
  if (card) card.replaceChildren(render());
  else set(out, render());
  JOBS = JOBS.filter((j) => j.kind !== job.kind || j.id !== job.id);
  forget();
  try {
    await reread();
    JOBS = await availableJobs();
  } catch { renderChrome(); return; } // The next successful snapshot will refresh the board.
  renderChrome();
  if (CURRENT === "hashing") await redraw();
}

// ------------------------------------------------------------------ area: stream
// What each event category means, in plain words (skills/structs-streaming/SKILL.md).
const EVENT_SAYS = { struct_status: "a struct's state changed (built, online or offline)", struct_block_build_start: "a build started", struct_block_ore_mine_start: "a mining clock or puzzle started", struct_block_ore_refine_start: "a refining clock or puzzle started", raid_status: "a raid changed state", fleet_arrive: "a fleet arrived", fleet_depart: "a fleet left", shield_change: "a planet's shield changed", struct_attack: "a struct was attacked", struct_health: "a struct's health changed", block_raid_start: "a planet's shields went down", struct_move: "a struct moved", struct_defense_add: "a defender was assigned", struct_defense_remove: "a defender was removed", block: "a new block", consensus: "a new block" };
let NC = null, SUB = null, PAUSED = false, LAST_OWN = 0;
const OWN_PENDING = new Set(); let OWN_TIMER = null;
const EVENTS = [];
const own = (subject) => { const pl = S?.player?.Player; if (!pl) return false; const parts = subject.split("."); return parts.includes(pl.planetId) || parts.includes(S.account.playerId); };
/** One GRASS connection, made the first time something listens; the NATS client is a chunk of its own. */
let CONNECTING = null;
async function grassConnect() {
  CONNECTING ||= import("@nats-io/nats-core").then(({ wsconnect }) => wsconnect({ servers: CONFIG.grass, maxReconnectAttempts: -1, reconnectTimeWait: 2000 })).catch((e) => { CONNECTING = null; throw e; });
  return CONNECTING;
}
async function renderStream(main) {
  const a = loadAccount();
  const pl = S?.player?.Player;
  const presets = [
    pl?.planetId && ["My planet", `structs.planet.${pl.planetId}.*`, "Builds, ore, Alpha and raids on your planet. Can be quiet for hours"],
    a?.playerId && ["My grid", `structs.grid.*.*.${a.playerId}`, "Your ore, load and capacity as they change"],
    a?.playerId && ["Me", `structs.player.${a.guildId}.${a.playerId}`, "Changes to your player record. Rare"],
    ["Raids anywhere", "structs.planet.>", "Every raid in the galaxy", "raid_status"],
    ["Blocks", "consensus", `A new one about every ${Number(CONFIG.blockSeconds).toFixed(1)} seconds: proof the stream is live`],
    ["All planets", "structs.planet.>", "Every planet event. Busy"],
    ["Everything", "structs.>", "Every game event. Very busy"],
  ].filter(Boolean);
  const subject = el("input", { id: "lab-subject", value: SUB?.getSubject?.() || presets[0][1], spellcheck: "false", autocapitalize: "none", "aria-label": "Subject" });
  const cat = el("input", { id: "lab-category", placeholder: "only categories containing…", spellcheck: "false", autocapitalize: "none", "aria-label": "Category filter" });
  const list = el("div", { id: "lab-events", class: "events" });
  const status = el("p", { class: "hint", id: "lab-stream-status", role: "status" }, NC ? `Listening to ${SUB?.getSubject?.() || "?"}` : "Connecting to your planet's feed…");
  const pause = btn(PAUSED ? "Resume" : "Pause", (e) => { PAUSED = !PAUSED; e.target.textContent = PAUSED ? "Resume" : "Pause"; if (!PAUSED) drawEvents(list, cat.value); }, "quiet"), clear = btn("Clear", () => { EVENTS.length = 0; list.replaceChildren(); }, "quiet");
  const live = (ok) => { status.className = ok ? "hint" : "part-status is-warn"; pause.disabled = clear.disabled = !ok; };
  const start = async () => {
    live(true);
    try {
      if (!NC) { status.textContent = "Connecting to GRASS…"; NC = await grassConnect(); }
      SUB?.unsubscribe();
      SUB = NC.subscribe(subject.value.trim() || "structs.>");
      status.textContent = `Listening to ${SUB.getSubject()}`;
      (async () => { for await (const m of SUB) { let d; try { d = m.json(); } catch { continue; } pushEvent(m.subject, d); } })();
    } catch (e) { live(false); status.replaceChildren(`The stream did not answer (${e.message}). `, btn("Try again", start)); }
  };
  const listener = `import { wsconnect } from "@nats-io/nats-core";\nconst nc = await wsconnect({ servers: "${CONFIG.grass}" });\nfor await (const m of nc.subscribe("${subject.value}")) console.log(m.subject, m.json());`;
  put(main, board("Stream",
    part("Pick a feed", "every change in the galaxy, as it happens", el("ul", { class: "feeds" }, presets.map(([n, sub, why, filter]) => el("li", {}, el("button", { type: "button", onclick: () => { subject.value = sub; cat.value = filter || ""; drawEvents(list, cat.value); start(); } }, el("strong", {}, n), el("small", {}, why))))),
      el("details", {}, el("summary", {}, "Listen to something else"), el("div", { class: "row" }, el("label", { class: "field" }, "Subject", subject), el("label", { class: "field" }, "Only these categories", cat), btn("Listen", start, "primary")),
        el("p", { class: "hint" }, "In a ", term("subject"), ", ", el("code", {}, "*"), " matches one part between dots and ", el("code", {}, ">"), " matches the rest. ", el("a", { href: "/skills/structs-streaming/SKILL" }, "Every subject")))),
    part("Events", "", el("div", { class: "row" }, status, pause, clear), list),
    part("", "", el("details", {}, el("summary", {}, "Build your own listener"), el("p", { class: "hint" }, "The feed is ", term("grass", "GRASS"), ", a ", term("nats", "NATS"), " stream at ", el("code", {}, CONFIG.grass), ". Pausing here keeps collecting."), el("pre", {}, listener), btn("Copy listener", () => navigator.clipboard?.writeText(listener))))));
  cat.oninput = () => drawEvents(list, cat.value);
  drawEvents(list, "");
  if (!SUB) start(); // open on the first feed (your planet) so the area is never silent by default
}
/** Listen to one GRASS subject for a board; fn returning false stops it. Shares the stream's connection. */
async function listen(subject, fn) {
  if (!NC) NC = await grassConnect();
  const sub = NC.subscribe(subject);
  (async () => { for await (const m of sub) { let d; try { d = m.json(); } catch { continue; } if (fn(d, m.subject) === false) { sub.unsubscribe(); break; } } })();
  return () => sub.unsubscribe();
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
    if (!OWN_TIMER) OWN_TIMER = setTimeout(() => { note(el("span", {}, "Your planet: ", [...OWN_PENDING].join("; "), ".")); OWN_PENDING.clear(); OWN_TIMER = null; }, 3000);
    if (Date.now() - LAST_OWN > 10000) { LAST_OWN = Date.now(); forget("/player/"); refresh().then(() => { renderChrome(); if (CURRENT === "planet") redraw(); }); }
  }
}
function drawEvent(e) {
  const d = e.d, stub = d.stub === true || d.stub === "true";
  const fetchFull = stub && d.planet_id && d.seq ? btn("Fetch the full event", async (ev) => { const full = await apiData(`/planet-activity/planet/${d.planet_id}/event/${d.seq}?time=${encodeURIComponent(d.time)}`, { ttl: 600000 }); ev.target.replaceWith(el("pre", {}, ...linkify(pretty(full ?? "The Guild API did not return it.")))); }) : null;
  return el("details", { class: "event" },
    el("summary", {}, el("strong", {}, d.category ? (EVENT_SAYS[d.category] || d.category.replace(/_/g, " ")).replace(/^./, (c) => c.toUpperCase()) : "Event"), " ", d.category ? el("code", {}, d.category) : "", " ", el("span", { class: "hint" }, e.at.toLocaleTimeString(), " · ", ...linkify(e.subject)), own(e.subject) ? el("span", { class: "ok" }, " · yours") : ""),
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
    ["Explore a planet", "/structs.structs.MsgPlanetExplore", { playerId: pid }, "Your first action. It holds 5 ore, with room to build in space, on land and on water."],
    ["Build an Ore Extractor", "/structs.structs.MsgStructBuildInitiate", { playerId: pid, structTypeId: "14", operatingAmbit: AMBITS.land, slot: String(freeLand(0)) }, "Needs 500 W, your fleet home, and 1 charge."],
    ["Build an Ore Refinery", "/structs.structs.MsgStructBuildInitiate", { playerId: pid, structTypeId: "15", operatingAmbit: AMBITS.land, slot: String(freeLand(1)) }, "One charge action per block: send it a block after the extractor."],
    ["Switch a struct on", "/structs.structs.MsgStructActivate", { structId: "" }, "Needs 2 charge."],
    ["Switch a struct off", "/structs.structs.MsgStructDeactivate", { structId: "" }, "Frees power. Costs no charge, works even while offline."],
    ["Guard your Command Ship", "/structs.structs.MsgStructDefenseSet", { defenderStructId: S?.structs.find((x) => x.Struct.locationType === "fleet" && x.Struct.id !== S?.fleet?.Fleet.commandStruct)?.Struct.id || "", protectedStructId: S?.fleet?.Fleet.commandStruct || "" }, "A fleet ship guards your Command Ship: same ambit blocks, any ambit counters. Costs 1 charge."],
    ["Move the fleet", "/structs.structs.MsgFleetMove", { fleetId: S?.fleet?.Fleet.id || "", destinationLocationId: "" }, "Costs no charge. Your shields are down while the fleet is away."],
  ];
  const short = (t) => t.replace("/structs.structs.Msg", ""), types = msgUrls.filter((t) => short(t) !== "UpdateParams"); // that one is the network's, not a player's
  const MSG_GROUPS = [["Planet and structs", /^(Planet|Struct)/], ["Fleet", /^Fleet/], ["Guild", /^Guild/], ["Power and trade", /^(Reactor|Substation|Allocation|Provider|Agreement)/], ["Player, vault and keys", /./]];
  const form = el("div", { class: "form" });
  const out = el("div", { class: "result" });
  const typeSel = el("select", { "aria-label": "Message type", onchange: (e) => fill(e.target.value, {}, "") }, MSG_GROUPS.map(([label, test]) => el("optgroup", { label }, types.filter((t) => MSG_GROUPS.find(([, x]) => x.test(short(t)))[1] === test).map((t) => el("option", { value: t }, short(t).replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/^./, (c) => c.toUpperCase()))))));
  const fill = (typeUrl, values, why) => {
    typeSel.value = typeUrl;
    const schema = schemas[typeUrl] || {};
    form.replaceChildren(el("p", { class: "hint" }, el("code", {}, typeUrl), why ? el("span", {}, ". ", why) : ""),
      ...Object.entries(schema).filter(([n]) => n !== "creator").map(([n, spec]) => el("label", { class: "field" }, n,
        spec.type === "enum" && /ambit/i.test(n) ? el("select", { "data-field": n }, Object.entries(ambitChoices(typeUrl, AMBITS)).map(([k, v]) => el("option", { value: String(v), selected: Number(values[n]) === v || values[n] === k }, k)))
          : el("input", { "data-field": n, value: fieldText(spec, values[n]), placeholder: fieldHint(spec), spellcheck: "false", autocapitalize: "none", autocorrect: "off" }))));
    if (short(typeUrl) === "FleetDepotBuy") form.append(el("p", { class: "hint" }, "For depot delivery choose none, slot 0 and a separate recipient depot. For fleet delivery choose one ship, a valid ambit and a free slot. Leave recipientDepotId empty."));
    form.dataset.type = typeUrl;
  };
  const read = () => {
    const payload = {};
    for (const inp of form.querySelectorAll("[data-field]")) {
      const v = inp.value.trim();
      if (v === "") continue;
      const spec = (schemas[form.dataset.type] || {})[inp.dataset.field] || {};
      payload[inp.dataset.field] = fieldValue(spec, v);
    }
    return [form.dataset.type, payload];
  };
  const door = machineDoor(read);
  const submit = () => {
    try { return send(...read(), out); }
    catch (e) { set(out, el("p", { class: "bad", role: "alert" }, e.message)); }
  };
  put(main, card("Any message, checked first", "teal",
    el("p", {}, "Anything a player can do in Structs, as the message the chain takes. ", term("simulate", "Preview"), " asks the chain whether it would accept it, and sends nothing."),
    el("div", { class: "row" }, presets.map(([n, t, p, w]) => el("button", { class: "chip", type: "button", onclick: () => fill(t, p, w) }, n))),
    el("label", { class: "field" }, "Or any message", typeSel),
    form,
    el("div", { class: "row" }, btn("Preview", () => door.run(), "primary"), btn("Send", submit), el("span", { class: "hint" }, "Send checks it again, then asks you to approve it.")),
    out), door.node);
  if (PREFILL) { const p = PREFILL; PREFILL = null; fill(p.typeUrl, p.payload, p.why); if (Object.values(p.payload).every((v) => v !== "" && v != null)) door.run(); }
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
    card("Your Lab player", "teal", a ? kv({ "Name": a.username || "None", "Player": a.playerId ? idLink(a.playerId) : "waiting for the chain", "Address": el("code", {}, a.address), "Guild": `${a.guildName || ""} ${a.guildId}`, "Made": new Date(a.createdAt).toLocaleString() }) : el("p", {}, "No player yet."),
      a ? el("div", { class: "row" },
        btn("Show recovery phrase", (e) => {
          const next = e.target.parentNode.nextElementSibling;
          if (next?.classList.contains("secret")) { next.remove(); e.target.textContent = "Show recovery phrase"; return; }
          e.target.textContent = "Hide recovery phrase";
          e.target.parentNode.after(el("div", { class: "secret" }, el("p", {}, "Anyone with these words controls this player. To use it from the CLI: structsd keys add lab --recover, then paste them."), el("code", {}, a.mnemonic), btn("Copy", () => navigator.clipboard?.writeText(a.mnemonic))));
        }),
        el("button", { class: "btn danger", type: "button", "aria-haspopup": "dialog", "aria-label": "Forget this player, opens a destructive decision", onclick: async (e) => {
          if (!(await ask({ title: "Forget this Lab player?", text: ["Without the recovery phrase you cannot get it back. These docs then stop making players in this browser; you can make one again from Practice.", "Save the recovery phrase first (Show recovery phrase, above) if you might want it."], keep: "Keep this player", act: "Forget this player", danger: true, undoNone: true, opener: e.currentTarget }))) return;
          forgetAccount(); location.reload();
        } }, el("span", { "aria-hidden": "true" }, "▲\u00a0"), "Forget this player")) : null),
    card("About this key", "amber",
      el("ul", {},
        el("li", {}, "This is a real player on the Structs ", el("strong", {}, "testnet"), ". Testnet Alpha has no money value; never send real funds to this address."),
        el("li", {}, "The key lives only in this browser. Clearing this site's data, or using another browser, loses it unless you saved the recovery phrase."),
        el("li", {}, "Anyone with the recovery phrase controls this player. Never reuse it for anything you care about."),
        el("li", {}, "The Lab talks only to the chain (", el("code", {}, CONFIG.lcd), "), the guild's API (", el("code", {}, CONFIG.guildApi), ") and GRASS. Its page loads no outside code."))),
    card("Use a player you already have", "", el("p", {}, "Have a recovery phrase from an earlier Lab player? Paste it to use that player here. ", a ? "This replaces the current player in this browser, so save its phrase first." : ""),
      (() => { const ta = el("textarea", { rows: "3", spellcheck: "false", autocapitalize: "none", "aria-label": "Recovery phrase", style: "width:100%;background:var(--bg);color:var(--strong);border:2px solid var(--border);font:14px var(--mono);padding:8px" }); const out = el("div", { class: "result" });
        return el("div", {}, ta, btn("Use this phrase", async (ev) => {
          const opener = ev.currentTarget;
          try {
            const words = ta.value.trim().toLowerCase().split(/\s+/).join(" ");
            const w = await walletFromWords(words);
            const [acc] = await w.getAccounts();
            const pid = await playerIdFor(acc.address);
            if (!pid) { set(out, el("p", { class: "bad" }, `That phrase belongs to ${acc.address}, which has no player on this testnet.`)); return; }
            if (a && !(await ask({ title: "Replace the Lab player in this browser?", text: [`The current player, ${a.username || a.playerId}, is forgotten here. Without its recovery phrase it is gone.`, `The phrase you pasted plays ${pid}.`], keep: "Keep the current player", act: "Replace the player", danger: true, undoNone: true, opener }))) return;
            const p = (await lcdOr(`/structs/player/${pid}`))?.Player || {};
            saveAccount({ mnemonic: words, address: acc.address, pubkey: Array.from(acc.pubkey, (b) => b.toString(16).padStart(2, "0")).join(""), guildId: p.guildId, guildName: "", username: p.name || "", createdAt: new Date().toISOString(), playerId: pid });
            localStorage.removeItem(CONFIG.seenKey); localStorage.removeItem(CONFIG.flagsKey); location.reload();
          } catch (e) { set(out, el("p", { class: "bad" }, /mnemonic|checksum|word/i.test(e.message) ? "That is not a valid recovery phrase: " + e.message : "The chain could not be asked who that phrase plays, so nothing changed. Try again in a moment.")); }
        }), out); })()),
    card("Use this player from the CLI", "",
      el("p", {}, "Every \"same step elsewhere\" line is ready to paste once your terminal has this player's key:"),
      el("ol", {},
        el("li", {}, "Install structsd: ", el("a", { href: "/skills/structsd-install/SKILL" }, "structsd-install"), "."),
        el("li", {}, "Add the key under the name the lines use: ", el("code", {}, "structsd keys add lab --recover"), ", then paste the recovery phrase above."),
        el("li", {}, "Paste any line. They already name the testnet: ", el("code", {}, CLI_NET), ".")),
      el("p", { class: "hint" }, "Lines ending in -y send without asking; the others ask you to confirm. The Desktop app's MCP calls act on whichever player Desktop is signed in as, not on this Lab player.")),
    card("Where the Lab reads from", "", kv({ "Chain": `${CONFIG.chainId} · ${CONFIG.lcd}`, "Guild API": `${CONFIG.guildApi}${block ? ` · indexed to block ${fmt(block.height)}${Number(block.height) >= (S?.height || 0) ? " (up to date)" : `, ${fmt((S?.height || 0) - Number(block.height))} blocks behind the chain`}` : ""}`, "GRASS": CONFIG.grass, "Hashing": `${THREADS} threads · ${fmt(rate(2))} hashes/s`, "Block time": blockTimeLabel() }),
      el("p", { class: "hint" }, "Everything runs in your browser. The key never leaves it."),
      el("details", {}, el("summary", {}, `Requests this visit: ${API_LOG.filter((x) => Date.now() - x.at < 60000).length} in the last minute (latest ${API_LOG.length} listed)`), el("ul", { class: "log" }, API_LOG.map((x) => el("li", { class: x.ok ? "" : "bad" }, `${x.at.toLocaleTimeString()} ${x.host === "chain" ? "chain" : "Guild API"} GET ${x.host === "chain" ? "" : "/api"}${x.path.split("?")[0]}`))))),
    el("details", { class: "card" }, el("summary", {}, "Every dotted word, explained"), el("dl", { class: "kv" }, Object.entries(GLOSSARY).map(([k, v]) => [el("dt", {}, ({ w: "W", mw: "mW", ualpha: "ualpha (µg)", alpha: "Alpha" })[k] || k), el("dd", {}, v)]))),
    el("p", { class: "hint" }, "Building on Structs? ", pageLink("The parts this Lab is made of", "#system/parts")),
  );
}

// ------------------------------------------------------------------ inspector
const FIELD_HELP = {
  ore: "Stored ore on a player is stealable; ore on a planet is still in the ground.",
  lastAction: "Block of the last charge action. Charge = blocks since then.",
  isOnline: "Drawing power and able to act.",
  isBuilt: "Its build proof has been accepted.",
  blockStartBuild: "When the build started. The build proof is keyed on this block.",
  blockStartOreMine: "Mining clock. Read production for the active challenge and deadline.",
  blockStartOreRefine: "Refining clock. Read production for the active challenge and deadline.",
  blockStartRaid: "Raid clock. Check the front fleet’s raid-work for eligibility.",
  planetaryShield: "The raid proof's range: bigger is slower for a raider.",
  locationListStart: "A visiting fleet. While set, mining and refining submissions are blocked.",
  operatingAmbit: "The lane it stands in: space, air, land or water.",
  capacity: "Power supplied, in mW (1,000 mW = 1 W).",
  load: "Power drawn, in mW.",
  structsLoad: "Power your structs draw, in mW.",
  connectionCapacity: "Your share of your substation's power, in mW.",
  // struct.status and fleet.status differ: see fieldHelp()
  commandStruct: "The Command Ship that leads this fleet.",
  health: "Destroyed at 0.",
};
const PLAYER_ONLY = new Set(["capacity", "load", "structsLoad", "connectionCapacity", "lastAction", "ore"]);
function fieldHelp(kind, key, value) {
  if (PLAYER_ONLY.has(key) && !["player", "planet", "substation"].includes(kind)) return null;
  if (key === "status" && kind === "fleet") return "onStation means home; away means it has moved.";
  if (key === "status" && kind === "struct") return `A bitmask: ${structStates(value).join(", ") || "none"}.`;
  if (kind === "struct" && (key === "blockStartOreMine" || key === "blockStartOreRefine")) return "Unused on structs: the mine and refine clocks live on the planet.";
  return FIELD_HELP[key];
}
let RETURN_FOCUS = null;
function closeInspector() {
  const i = $("#lab-inspector"); if (!i || i.hidden) return;
  i.hidden = true; const b = $("#lab-backdrop"); if (b) b.hidden = true;
  behindPanel(false);
  // A board redraws itself while the panel is open, so the thing that opened it may have been replaced by its twin.
  const was = RETURN_FOCUS, key = (n) => (n.getAttribute("aria-label") || n.textContent || "").split(",")[0]; RETURN_FOCUS = null;
  const back = !was || was === document.body ? null : was.isConnected ? was : [...document.querySelectorAll(`#lab-main ${was.tagName}`)].find((n) => key(n) === key(was));
  (back || $("#lab-main h2, #lab-main h1"))?.focus({ preventScroll: true });
}
/** On a phone the panel is a sheet over the page, so the page behind it takes no taps, tabs or reading. */
const behindPanel = (off) => { for (const n of [$("#lab-strip"), $("#lab-main"), $(".rail"), $(".tabbar"), document.querySelector("body > header")]) if (n) n.inert = off; };
function openPanel(title, body) {
  const ins = $("#lab-inspector");
  if (ins.hidden) RETURN_FOCUS = document.activeElement;
  ins.hidden = false;
  const phone = matchMedia("(max-width: 760px)").matches;
  ins.setAttribute("role", phone ? "dialog" : "complementary");
  if (phone) ins.setAttribute("aria-modal", "true"); else ins.removeAttribute("aria-modal");
  ins.setAttribute("aria-label", title);
  const b = $("#lab-backdrop"); if (b) b.hidden = !phone;
  behindPanel(phone);
  const h = el("h2", { tabindex: "-1" }, title);
  ins.replaceChildren(el("div", { class: "ins-head" }, h, btn("Close", closeInspector)), body);
  ins.scrollTop = 0;
  h.focus({ preventScroll: true });
}
/** Words in the look-up box search the docs. Pages open in a new tab, so the Lab keeps running its proofs. */
// What you can do in the Lab, in the words people type for it. Search shows these before any page of the docs.
const PLACES = [["Infuse a reactor", "power/infuse", "infuse stake alpha capacity make power"], ["Take infused Alpha back", "power/defuse", "defuse unstake withdraw"], ["Fuel a generator", "power/fuel", "generator fuel burn"], ["Get back online", "power", "offline capacity overload no power switch off free"],
  ["Move your Command Ship", "war", "move ship command ambit"], ["Guard your Command Ship", "war", "guard defend defense shields"], ["Attack", "war", "attack shoot fire weapon fight enemy raider"], ["Find someone to raid", "war", "raid target open planet steal ore fleet send move"], ["Mine and refine", "industry", "mine refine ore alpha extractor refinery"], ["Your proofs", "hashing", "hash proof work build finish autopilot compute"],
  ["Build a struct", "planet", "build construct slot struct"], ["Buy power", "market", "buy power agreement rent market"], ["Sell power", "market/sell", "sell provider offer earn"], ["Your vault", "economy", "vault alpha balance wallet send money"], ["Guild tokens", "guild/bank", "token bank convert redeem buy mint"], ["Guild members", "guild/members", "guild members join request invite"], ["Your keys", "keys", "key address agent permission add"],
  ["Save your recovery phrase", "system", "recovery phrase backup save forget password mnemonic seed account"], ["Practice", "start", "practice tutorial learn"], ["Watch events live", "stream", "stream events live feed grass"], ["Send any message", "send", "message transaction send raw"], ["Contest standings", "watch/standings", "contest standings points leaderboard sector blitz"]];
/** Lab screens whose name or words hold every word typed, best first. The last word may be half typed. */
function places(q) {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w && !["my", "a", "the", "to", "i", "how", "do", "an", "your"].includes(w));
  if (!words.length || words.join("").length < 2) return [];
  return PLACES.map(([name, to, more]) => { const n = name.toLowerCase().split(" "), all = [...n, ...more.split(" ")]; return { name, to, all: words.every((w) => all.some((x) => x.startsWith(w))), score: words.filter((w) => n.some((x) => x.startsWith(w))).length }; }).filter((p) => p.all).sort((a, b) => b.score - a.score).slice(0, 4);
}
const placeLinks = (list, done) => list.map((p) => el("li", {}, el("a", { href: `#${p.to}`, onclick: done }, p.name)));
async function searchDocs(q) {
  const inLab = places(q);
  openPanel(`Search: ${q}`, el("p", {}, "Searching…"));
  let hits;
  try { const m = await import("./docs/search.js"); hits = m.rank(await m.loadIndex(), q).slice(0, 12); } catch (e) { openPanel(`Search: ${q}`, el("p", { class: "bad" }, `The search did not load: ${e.message}`)); return; }
  openPanel(`Search: ${q}`, hits.length || inLab.length ? el("div", {}, inLab.length ? [el("p", { class: "label" }, "In the Lab"), el("ul", { class: "found" }, placeLinks(inLab, closeInspector))] : null, hits.length ? [el("p", { class: "label" }, "In the docs"), el("ul", { class: "found" }, hits.map((r) => el("li", {}, el("a", { href: r.url, target: "_blank", rel: "noopener" }, r.title), r.text ? el("p", {}, String(r.text).slice(0, 150)) : null)))] : null) : el("p", {}, "No page says that. Try fewer words, or paste an ID like 5-12, a transaction hash, a four-digit error code or an address."));
}
async function inspect(raw) {
  let q = String(raw).trim();
  if (/^structs1/i.test(q)) q = q.toLowerCase(); // addresses are lower case; phones capitalise the first letter
  if (/^[0-9A-F]{64}$/i.test(q)) return inspectTx(q.toUpperCase());
  if (/^\d{4}$/.test(q)) return inspectError(q);
  if (/^structs1[0-9a-z]{20,}$/.test(q)) return inspectAddress(q);
  const m = q.match(/^(\d{1,2})-(\d+)$/);
  if (!m) return searchDocs(q);
  if (!KINDS[m[1]]) return searchDocs(q);
  const [kind, label] = KINDS[m[1]];
  openPanel(`${kind} ${q}`, el("p", {}, "Reading…"));
  let rec, guildApi;
  try {
    [rec, guildApi] = await Promise.all([lcdMaybe(`/structs/${kind}/${q}`), ["player", "planet", "struct", "guild"].includes(kind) ? apiData(`/${kind}/${q}`) : null]);
  } catch {
    openPanel(`${label} ${q}`, el("p", {}, "The chain read failed. Try again before drawing conclusions."));
    return;
  }
  const tabs = { Now: () => nowTab(kind, q, rec), History: () => historyTab(kind, q, rec), Links: () => linksTab(rec), Rules: () => rulesTab(kind), Raw: () => el("div", {}, fieldsList(kind, rec), rawBlock("Chain", `GET ${CONFIG.lcd}/structs/${kind}/${q}`, rec), guildApi ? rawBlock("Guild API", `GET /api/${kind}/${q}`, guildApi) : null) };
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
  const named = kind === "struct" ? S?.types?.[rec.Struct?.type]?.type : (rec.Player || rec.Guild || rec.Planet || rec.Substation)?.name;
  openPanel(named ? `${named} ${q}` : `${label} ${q}`, el("div", {}, tabRow, body));
  tabRow.firstChild.click();
}
const openTo = { openMarket: "Anyone", guildMarket: "Holders of PermProviderOpen on this provider", closedMarket: "Nobody: the seller paused it" };
/** Four to six plain facts about an object. The field names are under Raw. */
function facts(kind, rec) {
  const main = rec[Object.keys(rec).find((k) => /^[A-Z]/.test(k))] || {}, g = rec.gridAttributes || {}, pa = rec.planetAttributes || {}, a = rec.structAttributes || {};
  const id = (x, none = "None") => (x ? idLink(x) : none), t = S?.types?.[main.type], count = (o) => AMBIT_ORDER.reduce((n, k) => n + (o[k] || []).filter(Boolean).length, 0);
  const place = main.locationId ? el("span", {}, `${sentence(main.operatingAmbit || "")}, on ${main.locationType || "object"} `, idLink(main.locationId)) : "Nowhere";
  return {
    player: () => ({ "Name": main.name || "None yet", "Guild": id(main.guildId), "Power from": main.substationId ? el("span", {}, "substation ", idLink(main.substationId)) : "No substation", "Its structs draw": watts(g.structsLoad), "Last acted": Number(g.lastAction) && S ? `${duration(Math.max(0, S.height - Number(g.lastAction)))} ago` : "Never" }),
    struct: () => ({ "Owner": id(main.owner), "Stands": place, "Health": a.isDestroyed ? "Destroyed" : `${a.health ?? "?"} of ${t?.maxHealth ?? "?"}`, "Power it needs": watts(t?.passiveDraw), "What it does": t ? sentence(does(t)) : "Unknown", "Guarded by": (rec.structDefenders || []).length ? el("span", {}, rec.structDefenders.map((d, i) => [i ? ", " : "", idLink(d.defendingStructId || d.structId || d)])) : "Nothing" }),
    planet: () => ({ "Name": main.name || "None", "Owner": id(main.owner), "Ore still in the ground": fmt(g.ore), "Shield": `${fmt(pa.planetaryShield)}: a bigger one makes a raid slower`, "Raiders": main.locationListStart ? el("span", { class: "bad" }, "Fleet ", idLink(main.locationListStart), " is here") : Number(pa.blockStartRaid) ? "None here, but its shields are down" : "None", "Structs on it": String(count(main)) }),
    fleet: () => ({ "Owner": id(main.owner), "Where": el("span", {}, main.status === "onStation" ? "Home, at " : "Away, at ", id(main.locationId)), "Command Ship": id(main.commandStruct), "Other ships": String(count(main)) }),
    guild: () => ({ "Name": main.name || "None", "Owner": id(main.owner), "Reactor": id(main.primaryReactorId), "New members get power from": id(main.entrySubstationId, "Nothing"), "Alpha to join": Number(main.joinInfusionMinimum) ? grams(main.joinInfusionMinimum) : "None needed" }),
    reactor: () => ({ "Guild": id(main.guildId), "Owner": id(main.owner), "Alpha infused": grams(g.fuel), "Commission": `${(Number(main.defaultCommission) * 100).toFixed(0)}% of the power it makes`, "Power it keeps": watts(g.capacity) }),
    substation: () => ({ "Owner": id(main.owner), "Power in": watts(g.capacity), "Sends on": watts(g.load), "Connections including depots": fmt(g.connectionCount), "Each gets": watts(g.connectionCapacity) }),
    allocation: () => ({ "From": id(main.sourceObjectId), "To": id(main.destinationId, "Not connected"), "Power": watts(g.power), "Controlled by": id(main.controller) }),
    provider: () => ({ "Seller": id(main.owner), "From substation": id(main.substationId), "Who can buy": openTo[main.accessPolicy] || main.accessPolicy, "Sells": `${watts(main.capacityMinimum)} to ${watts(main.capacityMaximum)}`, "For": `${duration(Number(main.durationMinimum))} to ${duration(Number(main.durationMaximum))}`, "Offer page": el("a", { href: `#market/buy/${main.id}`, onclick: closeInspector }, "Price and terms") }),
    agreement: () => ({ "Buyer": id(main.owner), "Offer": id(main.providerId), "Power": watts(main.capacity), "Ends": S ? (Number(main.endBlock) > S.height ? `in ${duration(Number(main.endBlock) - S.height)}` : "It has ended") : `block ${fmt(main.endBlock)}`, "Its power": id(main.allocationId) }),
  }[kind]?.() || {};
}
/** Can this player be raided right now? The same test as your own At risk card. */
async function scout(player, out) {
  const P = player.Player || {}, ore = Number(player.gridAttributes?.ore || 0);
  const fleet = P.fleetId ? await lcdOr(`/structs/fleet/${P.fleetId}`) : null;
  const cs = fleet?.Fleet.commandStruct ? await lcdOr(`/structs/struct/${fleet.Fleet.commandStruct}`) : null;
  const home = fleet && fleet.Fleet.locationId === P.planetId;
  const csOnline = !!cs?.structAttributes?.isOnline && !cs?.structAttributes?.isDestroyed;
  const yes = !!P.planetId && (!home || !csOnline);
  put(out, el("div", { class: `card ${yes ? "red" : "teal"}` }, 
    el("p", { class: "big" }, !P.planetId ? "No planet: nothing to raid." : yes ? "Their shields are down." : "Their shields are up."),
    kv({ "Stored ore (a raid takes all of it)": String(ore), "Fleet": fleet ? el("span", {}, idLink(fleet.Fleet.id), home ? " · home" : ` · away at ${fleet.Fleet.locationId}`) : "none", "Command Ship": cs ? el("span", {}, idLink(cs.Struct.id), csOnline ? " · online" : " · offline or destroyed") : "none", "Planet": P.planetId ? idLink(P.planetId) : "none" }),
    el("p", { class: "hint" }, yes ? "A raid could complete while this lasts. Raiding costs a fleet move and a proof; your own shields are down while you are away." : "A raid needs their fleet away or their Command Ship offline. It can change at any moment.")));
}
function nowTab(kind, id, rec) {
  const main = rec[Object.keys(rec).find((k) => /^[A-Z]/.test(k))] || {};
  const out = el("div", {});
  if (kind === "player") scout(rec, out);
  if (kind === "struct") {
    const t = S?.types[main.type];
    const a = rec.structAttributes || {};
    put(out, codexName(main.type) ? el("p", { class: "hint" }, `In the world, the ${codexName(main.type)}`) : null, el("p", {}, a.isDestroyed ? "Destroyed." : !a.isBuilt ? "Waiting for its build proof." : a.isOnline ? `Online, drawing ${watts(t?.passiveDraw)}.` : S?.daily && ["14", "15"].includes(String(main.type)) ? "Off, as it is between daily steps." : "Built but offline."),
      main.owner === S?.account.playerId && !a.isBuilt ? btn("Finish it in Hashing", () => { HASH_FOCUS = id; go("hashing"); closeInspector(); }, "primary") : null,
      main.owner === S?.account.playerId && a.isBuilt && !a.isDestroyed ? orders(rec, id) : null);
  }
  if (kind === "fleet-depot" && rec.view?.depot) {
    put(out, kv(Object.fromEntries(depotFields(rec.view).map(([key, value]) => [key, ["Guild", "Substation"].includes(key) && /^\d+-\d+$/.test(value) ? idLink(value) : value]))));
    return out;
  }
  const list = facts(kind, rec);
  if (Object.keys(list).length) put(out, kv(list));
  if (kind === "planet" && main.owner === S?.account.playerId) put(out, el("div", { class: "row" }, btn("Open your planet", () => { go("planet"); closeInspector(); })));
  return out;
}
/** What you can order one of your own structs to do, from the panel its picture opens. Switching it off comes last. */
function orders(rec, id) {
  const o = el("div", { class: "result" }), a = rec.structAttributes, cs = commandShip(), me = rec.Struct, row = el("div", { class: "row" }), isCs = cs?.Struct.id === id, name = S.types[me.type]?.type || "Struct";
  const done = () => { redraw(); inspect(id); };
  const armed = a.isOnline && me.locationType === "fleet" && Number(S.types[me.type]?.primaryWeaponDamage) > 0;
  if (!isCs && cs && me.locationType === "fleet" && guardReady(rec, cs, S)) {
    const on = (cs.structDefenders || []).some((d) => (d.defendingStructId || d.structId || d) === id);
    row.append(on ? btn("Stop guarding", () => send("/structs.structs.MsgStructDefenseClear", { defenderStructId: id }, o, { summary: `${name} ${id} stops guarding your Command Ship.`, title: `Stop guarding with ${name}?`, says: `${name} stands down.`, after: done }))
      : btn("Guard the Command Ship", () => send("/structs.structs.MsgStructDefenseSet", { defenderStructId: id, protectedStructId: cs.Struct.id }, o, { summary: `${me.operatingAmbit === cs.Struct.operatingAmbit ? "It takes hits for your Command Ship" : `It can counter in range but cannot take hits from ${me.operatingAmbit}`}. Costs 1 charge.`, title: `Guard your Command Ship with ${name}?`, says: `${name} guards your Command Ship.`, after: done })));
  }
  if (armed) row.append(btn("Attack from this ship", () => { HOST.ship = id; closeInspector(); toWar(); }));
  if (isCs && a.isOnline) return el("div", {}, commandMoveRow(cs), armed ? row : null, el("div", { class: "row" }, onOffButton(id, true, o)), o);
  row.append(onOffButton(id, a.isOnline, o));
  return el("div", {}, row, o);
}
/** Every field of the record, with what the ones that matter mean. */
function fieldsList(kind, rec) {
  const dl = el("dl", { class: "kv" });
  const walk = (o, prefix = "") => {
    for (const [k, v] of Object.entries(o || {})) {
      if (v && typeof v === "object" && !Array.isArray(v)) { walk(v, prefix + k + "."); continue; }
      const help = fieldHelp(kind, k, v);
      dl.append(el("dt", {}, prefix ? [prefix, el("wbr")] : "", k), el("dd", {}, linkify(Array.isArray(v) ? v.map((x) => (x && typeof x === "object" ? JSON.stringify(x) : x)).join(", ") : String(v)), help ? el("span", { class: "hint" }, " " + help) : null));
    }
  };
  walk(rec);
  return el("details", { class: "raw" }, el("summary", {}, "Every field, explained"), dl);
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
  const signerPid = await playerIdFor(creator).catch(() => null);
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
    put(out, card("Created by", "teal",
      kv({ "Transaction": idLink(created.txhash), "Block": fmt(created.height), "Message": t.replace("/structs.structs.", ""), "Signer": el("span", {}, addrLink(creator), signerPid ? el("span", {}, " = player ", idLink(signerPid)) : "") }),
      el("p", {}, mine ? el("strong", { class: "ok" }, "Signed by the Lab key in this browser.") : el("span", {}, "Signed by another key, not by this Lab", signerPid ? el("span", {}, ": it belongs to player ", idLink(signerPid)) : "", ".")),
      elsewhereBox(t, payload)));
  } else put(out, el("p", {}, `No creating transaction among the creator's last ${LIMIT_FOR.get(id) || 20}.`), (LIMIT_FOR.get(id) || 20) < 100 ? btn("Search older (100)", () => { LIMIT_FOR.set(id, 100); inspect(id); }) : null);
  put(out, el("p", { class: "label" }, "Then"), table(["Block", "Message", "Result", "Tx"], hits.map((t) => [fmt(t.height), t.tx.body.messages.map((m) => m["@type"].replace("/structs.structs.Msg", "")).join(", "), t.code === 0 ? "ok" : `code ${t.code}`, idLink(t.txhash)])));
  if (kind === "player" || kind === "planet") {
    const rows = await apiData(`/planet-activity/${kind}/${id}/page/1?limit=20`);
    put(out, el("p", { class: "label" }, "Planet activity"), rowsTable(rows, ["block_height", "category", "planet_id"]));
  }
  return out;
}
function linksTab(rec) {
  const ids = [...new Set(JSON.stringify(rec).match(ID_RE) || [])];
  return el("div", {}, el("p", {}, "Everything this object names. Click to follow."), el("div", { class: "row" }, ids.map(idLink)));
}
function rulesTab(kind) {
  const words = { "fleet-depot": ["depot", "shipment"], struct: ["struct", "build", "command ship", "raid"], planet: ["planet", "raid", "ore", "shield"], player: ["player", "charge", "vault", "power"], fleet: ["fleet", "raid", "command ship"], guild: ["guild"], substation: ["substation", "power"], reactor: ["reactor", "infus"], provider: ["provider", "agreement"], agreement: ["agreement"], allocation: ["allocation"] }[kind] || [kind];
  const rules = KNOW.rules.filter((r) => words.some((w) => r.statement.toLowerCase().includes(w))).slice(0, 6);
  return el("div", {}, rules.length ? rules.map((r) => el("div", { class: "rule" }, el("code", {}, r.id), " ", r.statement, " ", el("a", { href: "/" + r.home.replace(/\.md$/, "").replace(/index$/, "") }, "read"))) : el("p", {}, "No rules cite this kind of object."));
}
async function inspectAddress(addr) {
  openPanel(`address ${addr.slice(0, 14)}…`, el("p", {}, "Reading…"));
  const pid = await playerIdFor(addr).catch(() => undefined);
  const mine = addr === loadAccount()?.address;
  const txs = await txsBy(addr, 10);
  openPanel(`address ${addr.slice(0, 14)}…`, el("div", {},
    kv({ "Address": el("code", {}, addr), "Belongs to": pid ? el("span", {}, "player ", idLink(pid)) : pid === undefined ? "unknown: the chain did not answer" : "no player (not registered)", "This Lab": mine ? "yes: it is the key in this browser" : "no" }),
    el("p", { class: "label" }, "Latest transactions it signed"),
    txs.length ? table(["Block", "Message", "Result", "Tx"], txs.map((t) => [fmt(t.height), t.tx.body.messages.map((m) => m["@type"].replace("/structs.structs.Msg", "")).join(", "), t.code === 0 ? "ok" : `code ${t.code}`, idLink(t.txhash)])) : el("p", { class: "hint" }, "None found.")));
}
const addrLink = (a) => el("button", { class: "id", type: "button", onclick: () => inspect(a) }, a);
async function inspectTx(hash) {
  openPanel(`transaction ${hash.slice(0, 10)}…`, el("p", {}, "Reading…"));
  const t = (await lcdOr(`/cosmos/tx/v1beta1/txs/${hash}`))?.tx_response;
  if (!t) { openPanel("transaction", el("p", {}, "The chain has no such transaction (yet).")); return; }
  const events = (t.events || []).filter((e) => e.type.startsWith("structs"));
  const signer = t.tx.body.messages[0]?.creator;
  const pid = signer ? await playerIdFor(signer).catch(() => null) : null;
  const fee = (t.tx.auth_info?.fee?.amount || []).map((c) => `${c.amount} ${c.denom}`).join(", ") || "0";
  openPanel(`transaction ${hash.slice(0, 10)}…`, el("div", {},
    kv({ "Block": fmt(t.height), "Time": t.timestamp ? new Date(t.timestamp).toLocaleString() : "—", "Result": t.code === 0 ? "accepted" : `failed: ${t.codespace} code ${t.code}`,
      "Signed by": signer ? el("span", {}, addrLink(signer), pid ? el("span", {}, " = player ", idLink(pid)) : "", signer === loadAccount()?.address ? " (this Lab)" : "") : "—",
      "Gas": `${fmt(t.gas_used)} used of ${fmt(t.gas_wanted)} · fee ${fee}` }),
    t.code ? lessonCard(explain(t.raw_log, t.code, t.codespace)) : null,
    ...t.tx.body.messages.map((m) => { const { "@type": ty, ...rest } = m; const payload = Object.fromEntries(Object.entries(rest).map(([k, v]) => [k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()), v])); if (payload.operatingAmbit && isNaN(payload.operatingAmbit)) payload.operatingAmbit = AMBITS[String(payload.operatingAmbit).toLowerCase()] || payload.operatingAmbit; return el("div", { class: "card" }, el("p", { class: "label" }, ty.replace("/structs.structs.", "")), kv(Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, typeof v === "string" && v.startsWith("structs1") ? addrLink(v) : linkify(typeof v === "object" ? JSON.stringify(v) : String(v))]))), elsewhereBox(ty, payload)); }),
    rawBlock(`Events (${events.length})`, "", events), rawBlock("Whole transaction", `GET /cosmos/tx/v1beta1/txs/${hash}`, t)));
}
function inspectError(code) {
  openPanel(`error ${code}`, el("div", {}, lessonCard(explain(`(${code})`, code)), el("a", { href: "/play/errors" }, "All error strings")));
}

// ------------------------------------------------------------------ terminal
let TERM_FROM = null;
async function toggleTerminal() {
  const t = $("#lab-terminal");
  if (t.hidden) TERM_FROM = document.activeElement;
  t.hidden = !t.hidden;
  if (!t.hidden) {
    if (!t.firstChild) { const m = await import("./boards/terminal.js"); if (!t.firstChild) m.buildTerminal(t, { inspect, openSend, go, focusHash: (id) => { HASH_FOCUS = id; }, toggleTerminal }); }
    t.querySelector("input").focus();
  }
  else { (TERM_FROM?.isConnected && TERM_FROM !== document.body ? TERM_FROM : $("#lab-main")).focus?.(); TERM_FROM = null; }
}
// ------------------------------------------------------------------ boot
async function boot() {
  const root = $("#lab");
  if (!root) return;
  renderShell(root);
  onGuildNumbers(() => follow());
  const terminalButton = el("button", { class: "btn term-toggle", type: "button", onclick: toggleTerminal }, "Terminal");
  $(".rail").append(terminalButton);
  loadKnowledge(); // lessons need it only after a failure; don't hold the first paint for it
  measureBlockSeconds().then(() => { if (S) renderChrome(); });
  show(location.hash.slice(1) || "planet");
  renderChrome();
  try {
    const made = await startGuest({ prefix: "Lab", log, report: (state, info) => { GUEST = state; if (state === "failed") log("✗ " + info.error.message); if (state !== "ready") { renderChrome(); if (!GUEST_AREAS.includes(parseHash(location.hash).area)) redraw(); } } });
    if (made) {
      await refresh();
      renderChrome();
      show(location.hash.slice(1) || "planet");
      autopilot();
    }
  } catch (e) { log("✗ " + e.message); }
  // Keeps running in a background tab (browsers may slow the timer there), so autopilot keeps working.
  setInterval(() => {
    if (!loadAccount()?.playerId) return;
    // In a hidden tab, only wake when autopilot has something to do in the next half minute.
    if (document.visibilityState !== "visible" && !(AUTO_ON && [...AUTO.values()].some((x) => x.status !== "running" && x.wake <= Date.now() + 30000))) return;
    refresh().then(async () => { await checkPause(); await checkNetwork(); JOBS = await availableJobs().catch(() => JOBS); renderChrome(); autopilot(); follow(); }).catch(checkPause); }, 30000);
}
boot();
