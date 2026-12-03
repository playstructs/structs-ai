// L6 Codex: #codex (the topics) and #codex/<topic>, one page per topic with four depths as
// in-page tabs: Story, Rules, Moves and Data. Read only, from the docs' own atoms
// (/rules.json, /facts.json, /errors.json, the same files loadKnowledge() reads) and the
// structsd command signatures. Nothing here is written for the Lab: every sentence is a rule
// or fact the docs state, with its source and the chain version it was checked against.
//
// #codex/<topic>/ar is a layout test of a translated page (right to left, Arabic, a system
// face, the English parts marked lang="en"): the docs have no Arabic, so it is drawn as sample
// text in a sample frame. #codex/<topic>/es says plainly that no Spanish exists yet.
// #codex/raids/play is a practice band: a tiny counter-fire board played in this browser only.

import { el, KNOW, loadKnowledge } from "../core.js";
import { tabs, dataTable } from "../ui/region.js";
import { card, row, stateBlock, button } from "../ui/sui.js";
import { demoFrame, practiceFrame } from "../ui/demo.js";
import { page, pageLink, localNav, backLink } from "../ui/nav.js";
const fill = (n, ...kids) => n.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));

const sui = (...kids) => el("div", { class: "sui-scope codex" }, ...kids);
const CMD = "structsd tx structs";
const FLAGS = "--from [key-name] --gas auto --gas-adjustment 1.5 --";
/** Each topic: its lead (a rule's own words, shortened), the atoms it uses, its moves (signatures from generated/structsd-signatures.txt), and which error rows belong. */
export const TOPICS = {
  raids: { title: "Raids", lead: "A raid takes the ore stored on a planet whose gate is open.", home: "/knowledge/mechanics/defense",
    rules: ["R.raid.gate", "R.raid.loot", "R.refine.under-raid", "R.grass.raid-status", "R.grass.subjects"],
    facts: ["F.planet.start_ore", "F.pipeline.exposure", "F.grass.raid_statuses", "F.grass.planet_subject"],
    moves: [["fleet-move", "[fleet id] [destination location id]", "Move your fleet to the planet you raid; your own planet is open to raids while it is away"],
      ["planet-raid-compute", "[fleet id]", "Hash the raid's proof and complete it while the defender's gate is open"],
      ["struct-attack", "[operating struct id] [target struct id,target struct id2,...] [weapon system]", "Shoot a struct where your fleet is; it can be evaded, blocked or countered"]],
    errors: /raid|on_station|queue/i, play: true },
  power: { title: "Power", lead: "Load above capacity takes a player offline: no building, attacking, moving or mining.", home: "/knowledge/mechanics/energy",
    rules: ["R.power.offline", "R.grid.infusion-not-substation", "R.grid.allocation-source", "R.reactor.bonded-only", "R.reactor.commission-fixed", "R.reactor.is-validator", "R.reactor.location"],
    facts: ["F.power.player", "F.power.cmd", "F.power.extractor", "F.power.refinery", "F.power.onboarding", "F.energy.unit", "F.substation.passthrough", "F.reactor.commission", "F.reactor.stake_cap"],
    moves: [["reactor-infuse", "[reactor address] [amount]", "Stake Alpha from your vault for power of your own"],
      ["reactor-defuse", "[reactor address] [amount]", "Take staked Alpha back to your vault, after a wait"],
      ["struct-deactivate", "[struct id]", "Switch a struct off to free its power"]],
    errors: /capacity|offline|power|delegat/i },
  mining: { title: "Mining and refining", lead: "Mined ore can be raided; refined Alpha can't. Refining keeps it safe.", home: "/knowledge/mechanics/hashing",
    rules: ["R.refine.parallel", "R.compute.same-key", "R.pow.d-gate", "R.build.difficulty-700"],
    facts: ["F.pow.formula", "F.mine.range", "F.refine.range", "F.mine.d3", "F.refine.d3", "F.build.extractor.difficulty", "F.build.refinery.difficulty"],
    moves: [["struct-ore-mine-compute", "[struct ID]", "Hash the mining proof and submit it"], ["struct-ore-refine-compute", "[struct ID]", "Hash the refining proof and submit it"], ["struct-build-compute", "[struct ID]", "Hash a build's proof and submit it"]],
    errors: /mine|refin|proof|difficulty|sequence/i },
  players: { title: "Players and charge", lead: "A new key becomes a player through guild signup or a native staking delegate.", home: "/knowledge/mechanics/building",
    rules: ["R.player.create", "R.cmd.granted", "R.charge.cost", "R.guild.entry-substation", "R.tx.y-flag"],
    facts: ["F.charge.build_initiate", "F.charge.per_block", "F.chain.id", "F.planet.slots"],
    moves: [["planet-explore", "[player id] [name]", "Claim your first planet"], ["struct-build-initiate", "[player id] [struct type id] [operating ambit] [slot]", "Start a build; it costs 1 charge"], ["guild-membership-join", "[guild id] [infusion id,infusion id 2,...]", "Join a guild directly"]],
    errors: /charge|player|guild|2021/i },
};
const LANGS = [["English", "en", ""], ["Español", "es", "es"], ["العربية", "ar", "ar"]];
let DEPTH = 0; // you arrive on the depth you left

let META = null;
async function meta() {
  if (!META) META = await fetch("/rules.json").then((r) => r.json()).then((d) => ({ version: d.verified_against, at: d.verified_at })).catch(() => ({ version: "", at: "" }));
  if (!KNOW.rules.length) await loadKnowledge();
  return META;
}
const ruleOf = (id) => KNOW.rules.find((r) => r.id === id);
const factOf = (id) => KNOW.facts.find((f) => f.id === id);
const OBSERVED = (f) => /^(usual|assumed)\b/i.test(f.text || "") || f.modality === "known_issue";
const homeHref = (h) => "/" + String(h || "").replace(/\.md$/, "").replace(/index$/, "");

function langNav(topic, on) {
  return el("nav", { class: "part-localnav codex-langs", "aria-label": "Language" },
    el("ul", {}, LANGS.map(([label, code, path], i) => el("li", {}, el("a", { href: `#codex/${topic}${path ? `/${path}` : ""}`, hreflang: code, lang: code, dir: code === "ar" ? "rtl" : null, "aria-current": i === on ? "page" : null }, label)))));
}
const CODEX_NAV = (cur) => localNav("Codex", Object.entries(TOPICS).map(([k, t]) => ({ label: t.title, href: `#codex/${k}` })), cur);

// ---------------------------------------------------------------- #codex
export async function renderCodex(main) {
  const m = await meta();
  main.append(sui(CODEX_NAV(""),
    el("p", {}, "The same facts told as a story, as rules, as moves and as data. Each topic draws on the docs' own rules and facts, stated once with their source in the chain release they were checked against", m.version ? ` (${m.version.split(" (")[0]}, checked ${m.at})` : "", "."),
    el("ul", { class: "part-links" }, Object.entries(TOPICS).map(([k, t]) => el("li", {}, pageLink(t.title, `#codex/${k}`), el("span", { class: "part-why" }, t.lead))))));
}

// ---------------------------------------------------------------- #codex/<topic>
async function renderTopic(main, key, route) {
  const t = TOPICS[key];
  const sub = (route.rest || [])[0] || "";
  if (sub === "play" && t.play) return renderPlay(main, key);
  const m = await meta();
  if (sub === "ar") return renderArabic(main, key, m);
  const story = () => [
    ...t.rules.map(ruleOf).filter(Boolean).map((r) => el("p", { class: "codex-para" }, r.statement, " ", el("span", { class: "codex-tag" }, r.id))),
    el("p", { class: "hint" }, "Told from the docs: ", el("a", { href: t.home }, t.home.replace(/^\//, "")), ", and each rule's own page. Facts it uses: ",
      t.facts.map(factOf).filter(Boolean).map((f, i) => [i ? " · " : "", el("span", { class: "codex-tag" }, f.id), ` ${f.value}`])),
  ];
  const rules = () => [
    ...t.rules.map(ruleOf).filter(Boolean).map((r) => card(r.modality === "known_issue" ? "Observation · measured · can change" : `Chain ${r.modality === "fact" ? "fact" : `rule (${r.modality.replace(/_/g, " ")})`} · in force in ${m.version.split(" (")[0] || "the checked release"}`, [
      el("p", {}, r.statement), el("p", { class: "hint" }, r.id, " · source ", el("code", { class: "part-code" }, r.source), " · ", el("a", { href: homeHref(r.home) }, "read more"))])),
    ...t.facts.map(factOf).filter(Boolean).map((f) => card(OBSERVED(f) ? "Observation · measured · can change" : "Chain fact", [
      row(f.text, String(f.value)), el("p", { class: "hint" }, f.id, " · source ", el("code", { class: "part-code" }, f.source))])),
  ];
  const errs = KNOW.errors.filter((e) => t.errors.test(`${e.match} ${e.meaning}`)).slice(0, 6);
  const moves = () => [
    card("Move: synopsis", t.moves.map(([cli, args, what]) => el("div", { class: "codex-move" }, el("p", {}, what), el("pre", { class: "agent-code" }, `${CMD} ${cli} ${FLAGS} ${args}`)))),
    card("Preview fields · errors · history", [
      el("p", {}, "Before any of these signs, the Lab shows the same preview as every decision: Costs, Takes, Others and Undo."),
      errs.length ? dataTable({ caption: "Errors these moves can meet", cols: ["the chain says", "what it means"], rows: errs.map((e) => [el("code", { class: "part-code" }, String(e.match).replace(/`/g, "")), e.meaning.replace(/`/g, "")]) }) : null,
      el("p", { class: "hint" }, "Signatures from structsd's own --help; rules checked against ", m.version.split(" (")[0] || "the pinned release", m.at ? ` on ${m.at}` : "", "."),
    ]),
  ];
  const data = () => {
    const obj = { topic: key, version: m.version, lang: "en", rules: t.rules.filter(ruleOf), facts: Object.fromEntries(t.facts.map(factOf).filter(Boolean).map((f) => [f.id, f.value])) };
    return [el("pre", { class: "agent-code", "aria-label": "This page as data" }, JSON.stringify(obj, null, 2)),
      el("p", {}, "One copy of each atom, no second copy to drift: ", el("a", { href: "/rules.json" }, "/rules.json"), " · ", el("a", { href: "/facts.json" }, "/facts.json"), " · ", el("a", { href: "/errors.json" }, "/errors.json"))];
  };
  const body = [
    CODEX_NAV(`#codex/${key}`),
    el("h3", { class: "part-headline" }, t.title),
    el("p", { class: "codex-lead" }, t.lead),
    langNav(key, sub === "es" ? 1 : 0),
    sub === "es" ? stateBlock("info", el("span", { lang: "es" }, "Español: aún no traducido. "), "Not translated yet: the docs have no Spanish text for this page, so it shows in English.") : null,
    row("Rules version", m.version ? `${m.version.split(" (")[0]}, checked ${m.at}` : "the pinned release"),
    tabs([{ label: "Story", render: story }, { label: "Rules", render: rules }, { label: "Moves", render: moves }, { label: "Data", render: data }].map((x, i) => ({ ...x, render: () => { DEPTH = i; return x.render(); } })), { on: DEPTH, label: "Depth" }),
    t.play ? el("p", {}, pageLink("Try it on a board", `#codex/${key}/play`)) : null,
  ];
  main.append(sub === "es" ? sui(el("div", { lang: "en" }, body)) : sui(...body));
}

// ---------------------------------------------------------------- #codex/<topic>/ar · a layout test
function renderArabic(main, key) {
  const tabsAr = [["القصة", () => card("القصة", [el("p", {}, "الغارة تأخذ الخام المخزَّن على كوكبٍ بوابتُه مفتوحة.")])],
    ["القواعد", () => card("القواعد", [el("p", { lang: "en", dir: "ltr" }, "Raids take stored ore only.")])],
    ["الحركات", () => card("الحركات", [el("pre", { class: "agent-code", lang: "en", dir: "ltr" }, `${CMD} planet-raid-compute ${FLAGS} [fleet id]`)])],
    ["البيانات", () => card("البيانات", [el("pre", { class: "agent-code", lang: "en", dir: "ltr" }, '{ "facts": [ … ], "lang": "ar" }')])]];
  main.append(sui(CODEX_NAV(`#codex/${key}`), demoFrame("A layout test: the Arabic is sample text, not a reviewed translation",
    el("div", { class: "codex-rtl", dir: "rtl", lang: "ar" },
      el("h3", { class: "codex-rtl-title" }, "الغارات"),
      el("p", { class: "codex-lead" }, "الغارة تأخذ الخام المخزَّن على كوكبٍ بوابتُه مفتوحة."),
      langNav(key, 2),
      el("div", { lang: "en", dir: "ltr" }, row("Rules version", "the one you play")),
      tabs(tabsAr.map(([label, render]) => ({ label, render })), { on: 0, label: "العمق" }),
      dataTable({ caption: "جدول", cols: ["الاسم", "الحالة"], rows: [["…", "…"], ["…", "…"]] }),
      card("لم تُترجم بعد", [el("p", { lang: "en", dir: "ltr" }, "Raids take stored ore only.")]),
      card("الترجمات · تُرجمت ورُوجعت", [el("ul", { class: "part-list" }, el("li", { lang: "en", dir: "ltr" }, "Translated by Name · reviewed on date"), el("li", { lang: "en", dir: "ltr" }, "Checked by Name · on date"))]),
      el("p", { lang: "en", dir: "ltr" }, pageLink("Try it on a board", `#codex/${key}/play`))))));
}

// ---------------------------------------------------------------- #codex/raids/play · practice
/** A tiny counter-fire board: your Starfighters A (1 HP), B (2 HP), C (3 HP) against one defender (3 HP). Every second shot is evaded; the defender counters each shot, hit or miss. */
export function fireModel() {
  const st = { ships: { A: 1, B: 2, C: 3 }, defender: 3, shots: 0, log: [], lost: null };
  return {
    st,
    fire(id) {
      if (st.ships[id] <= 0 || st.defender <= 0) return st;
      st.shots++;
      const evaded = st.shots % 2 === 0;
      st.log.push(evaded ? `shot ${st.log.length + 1} · ${id} missed` : `shot ${st.log.length + 1} · ${id} hit · defender −1 HP`);
      if (!evaded) st.defender--;
      if (st.defender > 0) { st.ships[id]--; st.log.push(`shot ${st.log.length + 1} · ${evaded ? `defender hit ${id}` : "counter-fire"} · ${id} −1 HP`); }
      st.lost = evaded ? id : null;
      return st;
    },
  };
}
function renderPlay(main, key) {
  let m = fireModel();
  const board = el("div", {}), log = el("ol", { class: "part-list", role: "log", "aria-live": "polite", "aria-label": "Counter-fire log" }), why = el("div", {});
  function draw(focusWhy = false) {
    const s = m.st;
    const ships = Object.entries(s.ships);
    fill(board, el("p", { class: "watch-scene-state", role: "img", "aria-label": `Tiny practice board: ${ships.map(([k, hp]) => (hp > 0 ? `${k} ${hp} HP` : `Starfighter ${k} destroyed`)).join(" · ")} · defender ${s.defender} HP` },
      ships.map(([k, hp]) => (hp > 0 ? `${k} ${hp} HP` : `Starfighter ${k} destroyed`)).join(" · "), ` · defender ${s.defender > 0 ? `${s.defender} HP` : "destroyed"}`),
      el("div", { class: "part-answers" }, ships.map(([k, hp]) => button(`Fire ${k}${hp > 0 ? ` · ${hp} HP` : ""}`, { reason: s.defender <= 0 ? "the defender is destroyed" : hp > 0 ? "" : "destroyed by the counter-fire", onClick: () => { m.fire(k); draw(true); } }))));
    fill(log, s.log.length ? s.log.map((l) => el("li", {}, l)) : [el("li", {}, "No shots yet")]);
    const done = s.lost || s.defender <= 0;
    const box = done ? card(s.defender <= 0 ? "The defender is destroyed" : "What happened, on the board", [
      el("p", {}, s.defender <= 0 ? "A destroyed struct can't counter: that is why the last shot came back unanswered." : `${s.lost}'s shot missed: this defender evades every second shot here. It countered anyway: counter-fire doesn't need your shot to land.`),
      el("p", { class: "hint" }, "Practice numbers, kept small. The real rules: ", el("a", { href: "/knowledge/mechanics/combat" }, "combat")),
      el("div", { class: "part-answers" }, button("Try again", { mod: "primary", cls: "is-rec", onClick: () => { m = fireModel(); draw(); board.querySelector("button")?.focus(); } }))]) : null;
    const head = box?.querySelector("h3");
    if (head) head.tabIndex = -1;
    fill(why, box);
    if (focusWhy && head) head.focus();
  }
  draw();
  main.append(sui(CODEX_NAV(`#codex/${key}`), el("p", {}, backLink("Back to Raids", `#codex/${key}`)),
    practiceFrame("played in this browser only, with no chain", el("h3", { class: "part-headline" }, "Raids · try it"),
      el("p", {}, "Fire a ship at the defender. Watch what comes back."), board, el("p", { class: "part-caption" }, "Counter-fire log"), log, why)));
}

export function registerCodex() {
  for (const [k, t] of Object.entries(TOPICS)) page("codex", k, t.title, (main, route) => renderTopic(main, k, route));
}
