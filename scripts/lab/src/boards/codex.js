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
import { paged } from "../ui/board.js";
import { art } from "../ui/art.js";
const fill = (n, ...kids) => n.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));

const sui = paged("codex");
const CMD = "structsd tx structs";
const FLAGS = "--from [key-name] --gas auto --gas-adjustment 1.5 --";
/** Each topic: its lead (a rule's own words, shortened), the atoms it uses, its moves (signatures from generated/structsd-signatures.txt), and which error rows belong. */
export const TOPICS = {
  raids: { title: "Raids", lead: "A raid takes the ore stored on a planet whose shields are down.", home: "/knowledge/mechanics/defense",
    story: ["Your shields hold while your Command Ship is home and online. A visiting fleet still blocks mining and refining submissions.", "Only the fleet at the front of the queue can finish a raid. Its proof must meet the current limit while your shields are down.", "A successful raid takes your stored Ore. Buried Ore and the Alpha in your vault stay safe.", "When the last raider leaves, check your production job and its deadline before submitting a saved proof."],
    rules: ["R.raid.gate", "R.raid.loot", "R.work.timed", "R.refine.under-raid", "R.grass.raid-status", "R.grass.subjects"],
    facts: ["F.planet.start_ore", "F.work.opening", "F.grass.raid_statuses", "F.grass.planet_subject"],
    moves: [["fleet-move", "[fleet id] [destination location id]", "Move your fleet to the planet you raid; your own planet is open to raids while it is away"],
      ["planet-raid-compute", "[fleet ID]", "Hash the raid's proof and complete it while the defender's shields are down"],
      ["struct-attack", "[operating struct id] [target struct id,target struct id2,...] [weapon system]", "Shoot a struct where your fleet is; it can be evaded, blocked or countered"]],
    errors: /raid|on_station|queue/i, play: true },
  power: { title: "Power", lead: "Load above capacity takes a player offline: no building, attacking, moving or mining.", home: "/knowledge/mechanics/energy",
    story: ["Everything you switch on uses power. Use more than you have and you go offline: no building, moving, attacking or mining until you fix it.", "A new player's power comes from their guild, through a substation that shares its power among the players on it.", "For power of your own, infuse Alpha from your vault into a reactor. Its operator keeps a small fixed share; the rest is yours to use.", "Infused Alpha stays yours. You can take it back, but it takes a while to arrive.", "If you go offline, switch something off or infuse more."],
    rules: ["R.power.offline", "R.grid.infusion-not-substation", "R.grid.allocation-source", "R.reactor.bonded-only", "R.reactor.commission-fixed", "R.reactor.is-validator", "R.reactor.location"],
    facts: ["F.power.player", "F.power.cmd", "F.power.extractor", "F.power.refinery", "F.power.onboarding", "F.energy.unit", "F.substation.passthrough", "F.reactor.commission", "F.reactor.stake_cap"],
    moves: [["reactor-infuse", "[reactor address] [amount]", "Stake Alpha from your vault for power of your own"],
      ["reactor-defuse", "[reactor address] [amount]", "Take staked Alpha back to your vault, after a wait"],
      ["struct-deactivate", "[struct id]", "Switch a struct off to free its power"]],
    errors: /capacity|offline|power|delegat/i },
  mining: { title: "Mining and refining", lead: "Each successful proof earns one daily credit. The final credit in a streak pays out.", home: "/knowledge/mechanics/hashing",
    story: ["A new planet has five buried Ore. Activate an Ore Extractor and submit its proof after the activation block and before the UTC window ends.", "A successful step switches the rig off. Activate it again in the next window. Missing a window breaks the streak.", "With the default rules, three consecutive mining credits put one Ore in storage. Raiders can take it there.", "An Ore Refinery needs stored Ore. With six consecutive refining credits it turns one Ore into one Alpha in your vault.", "You can earn both credits in the same window if you have the inputs and power. Check production-window for the live rules."],
    rules: ["R.production.credit", "R.refine.parallel", "R.refine.under-raid", "R.compute.same-key", "R.pow.d-gate", "R.build.difficulty-700"],
    facts: ["F.production.window", "F.production.work", "F.mine.steps", "F.refine.steps", "F.refine.payout", "F.build.extractor.difficulty", "F.build.refinery.difficulty"],
    moves: [["struct-activate", "[struct id]", "Start a production attempt on a supplied rig"], ["struct-ore-mine-compute", "[struct ID]", "Submit one mining step for the active attempt"], ["struct-ore-refine-compute", "[struct ID]", "Submit one refining step for the active attempt"], ["struct-build-compute", "[struct ID]", "Hash a build's proof and submit it"]],
    errors: /mine|refin|proof|difficulty|sequence/i },
  players: { title: "Players and charge", lead: "A new key becomes a player through guild signup or a native staking delegate.", home: "/knowledge/mechanics/building",
    story: ["Making a player is free. You join through a guild's signup, or by staking Alpha.", "Your fleet and Command Ship appear on first use, usually when you explore. The Command Ship needs 50 W to start online.", "Building, moving, attacking and switching things on all need charge. It fills up a little with every block.", "Acting empties it, so big moves need a wait before them. Only one of these actions fits in a block.", "Hashing costs no charge: your machine can work on proofs the whole time."],
    rules: ["R.player.create", "R.cmd.granted", "R.charge.cost", "R.guild.entry-substation", "R.tx.y-flag"],
    facts: ["F.charge.build_initiate", "F.charge.per_block", "F.chain.id", "F.planet.slots"],
    moves: [["planet-explore", "[player id] [name]", "Claim your first planet"], ["struct-build-initiate", "[player id] [struct type id] [operating ambit] [slot]", "Start a build; it costs 1 charge"], ["guild-membership-join", "[guild id] [infusion id,infusion id 2,...]", "Join a guild directly"]],
    errors: /charge|player|guild|2021/i },
};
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

const CODEX_NAV = (cur) => localNav("Codex", Object.entries(TOPICS).map(([k, t]) => ({ label: t.title, href: `#codex/${k}` })), cur);

// ---------------------------------------------------------------- #codex
export async function renderCodex(main) {
  const m = await meta();
  main.append(sui(CODEX_NAV(""),
    el("p", {}, "The rules of the game, one topic at a time: the short story, the exact rules, the commands, and the same facts as data."),
    el("ul", { class: "part-links" }, Object.entries(TOPICS).map(([k, t]) => el("li", {}, pageLink(t.title, `#codex/${k}`), el("span", { class: "part-why" }, t.lead)))),
    m.version ? el("p", { class: "hint" }, `Checked against ${m.version.split(" (")[0]} on ${m.at}.`) : null));
}

// ---------------------------------------------------------------- #codex/<topic>
async function renderTopic(main, key, route) {
  const t = TOPICS[key];
  const sub = (route.rest || [])[0] || "";
  if (sub === "play" && t.play) return renderPlay(main, key);
  const m = await meta();
  const story = () => [
    el("ol", { class: "codex-story" }, t.story.map((s) => el("li", {}, s))),
    el("p", {}, el("a", { href: t.home }, "The full page in the docs")),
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
      el("p", {}, "Before any of these signs, the Lab shows the same preview as every decision: what it costs, what changes, who else it touches and how to undo it."),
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
    el("p", { class: "codex-lead" }, t.lead),
    tabs([{ label: "Story", render: story }, { label: "Rules", render: rules }, { label: "Moves", render: moves }, { label: "Data", render: data }].map((x, i) => ({ ...x, render: () => { DEPTH = i; return x.render(); } })), { on: DEPTH, label: "Depth" }),
    t.play ? el("p", {}, pageLink("Try it on a board", `#codex/${key}/play`)) : null,
  ];
  main.append(sui(...body));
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
    const full = { A: 1, B: 2, C: 3 };
    const ship = (name, type, hp, max, foe, act) => el("div", { class: `duel-ship ${foe ? "is-foe" : ""} ${hp > 0 ? "" : "is-gone"}`.trim() },
      el("img", { src: art(type), alt: "", width: "64", height: "64" }), el("strong", {}, name),
      el("span", { class: "duel-hp", role: "img", "aria-label": hp > 0 ? `${hp} of ${max} health` : "destroyed" }, Array.from({ length: max }, (_, i) => el("i", { class: i < hp ? "is-on" : "" }))),
      hp > 0 ? null : el("small", {}, "Destroyed"), act);
    fill(board, el("div", { class: "duel" }, ship("Enemy ship", 4, s.defender, 3, true)),
      el("div", { class: "duel" }, ships.map(([k, hp]) => ship(`Starfighter ${k}`, 3, hp, full[k], false, button(`Fire ${k}`, { reason: s.defender <= 0 ? "the defender is destroyed" : hp > 0 ? "" : "destroyed by the counter-fire", onClick: () => { m.fire(k); draw(true); } })))));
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
    practiceFrame("played in this browser only, with no chain", el("p", {}, "Your three Starfighters face one enemy. Each square is one health. Fire, and watch what comes back."), board, el("p", { class: "part-caption" }, "Counter-fire log"), log, why)));
}

export function registerCodex() {
  for (const [k, t] of Object.entries(TOPICS)) page("codex", k, t.title, (main, route) => renderTopic(main, k, route));
}
