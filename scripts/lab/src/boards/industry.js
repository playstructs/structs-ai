// Industry: ore on its way from the ground to the vault, drawn as the five places it passes through,
// then every struct you power, heaviest first. The two machines carry the clocks.

import { el, fmt, grams, watts, duration, apiData, CONFIG } from "../core.js";
import { S, fresh, commandShip, storedOre, vaultUalpha, fleetHome, powerNumbers, typeName } from "../state.js";
import { ageFor } from "../pow.js";
import { comfortableDifficulty } from "../engine.js";
import { idLink, rawBlock, btn, put } from "../ui/base.js";
import { art } from "../ui/art.js";
import { board, part, clock, gauge, icon, ticking } from "../ui/board.js";
import { send } from "../send.js";
import { HOST } from "../host.js";

const stop = (pic, label, value, note, { cls = "", bar = null, act = null } = {}) => el("li", { class: `flow-stop ${cls}`.trim() },
  el("span", { class: "flow-pic" }, pic), el("small", {}, label), el("b", {}, value), bar, note ? el("small", {}, note) : null, act);
const sprite = (type) => el("img", { src: art(type), alt: "", width: "64", height: "64" });

/** A machine on the line: its struct, when its next proof is easy, and what stops it. */
function machine(type, name, { start, range, idle, verb }) {
  const s = S.structs.find((x) => x.Struct.type === String(type) && x.Struct.owner === S.account.playerId && !x.structAttributes?.isDestroyed);
  const pic = sprite(type), a = s?.structAttributes || {};
  if (!s) return stop(pic, name, "Not built", "Nothing passes this point", { cls: "is-off", act: btn("Build one", () => HOST.build("land", Math.max(0, (S.planet?.Planet.land || []).findIndex((x) => !x)), type)) });
  if (!a.isBuilt) return stop(pic, name, "Building", "Its proof is under Hashing", { cls: "is-off", act: btn("Open Hashing", () => HOST.focusJob(s.Struct.id)) });
  if (!a.isOnline) return stop(pic, name, "Off", "Its clock has stopped", { cls: "is-off" });
  if (idle) return stop(pic, name, "Idle", idle, { cls: "is-idle" });
  const need = ageFor(comfortableDifficulty(5), range), age = Math.max(0, S.height - Number(start));
  const at = S.at + (need - age) * CONFIG.blockSeconds * 1000;
  const node = stop(pic, name, "", "", { bar: gauge(age / need) }), value = node.querySelector("b");
  const note = el("small");
  put(node, note);
  if (at <= Date.now() && !HOST.autopilotOn()) put(node, btn("Open Hashing", () => HOST.focusJob(s.Struct.id)));
  return ticking(node, () => { const left = (at - Date.now()) / 1000; value.textContent = left > 0 ? clock(left) : "Ready"; note.textContent = left > 0 ? verb : HOST.autopilotOn() ? "Autopilot takes it next" : "Its proof takes seconds"; });
}

function line() {
  const pa = S.planet?.planetAttributes || {}, left = Number(S.planet?.gridAttributes?.ore || 0), ore = storedOre();
  const raided = S.planet?.Planet.locationListStart ? "Paused while a raider is here" : "";
  return el("ol", { class: "flow", "aria-label": "Ore, from the ground to your vault" },
    stop(icon("undiscovered-ore"), "In the ground", left ? `${left} ore` : "Mined out", left ? "Safe: nobody can take it here" : "This planet has given all it had", { cls: left ? "" : "is-off" }),
    machine(14, "Ore Extractor", { start: pa.blockStartOreMine, range: Number(S.types[14]?.oreMiningDifficulty), idle: raided || (left ? "" : "Nothing left to dig"), verb: "to the next ore" }),
    stop(icon("alpha-ore"), "Stored ore", ore ? `${fmt(ore)} ore` : "None", ore ? "A raid can take all of it" : "Nothing for a raid to take", { cls: ore ? "is-warn" : "" }),
    machine(15, "Ore Refinery", { start: pa.blockStartOreRefine, range: Number(S.types[15]?.oreRefiningDifficulty), idle: raided || (ore ? "" : "Waiting for ore"), verb: "to the next gram of Alpha" }),
    stop(icon("alpha-matter"), "Your vault", grams(vaultUalpha()), "Safe: a raid cannot reach it", { cls: "is-good" }));
}

function movingOn() {
  if (!S.planet || Number(S.planet.gridAttributes?.ore ?? 1) > 0) return null;
  const ore = storedOre(), out = el("div", { class: "result" });
  return part("This planet is finished", "", el("p", {}, ore ? `Refine your last ${ore} ore first. ` : "", "Your structs here keep working until you explore the next planet. That is the moment everything on this one is destroyed; your fleet comes with you."),
    ore ? null : fleetHome() ? el("div", { class: "row" }, btn("Explore a new planet", () => send("/structs.structs.MsgPlanetExplore", { playerId: S.account.playerId }, out, { sheet: true, summary: "Explore a new planet. Every struct on your old planet is destroyed.", after: () => HOST.redraw() }), "primary")) : el("p", { class: "warn" }, "Bring your fleet home before you explore."), out);
}

const STATE = (a) => (a.isDestroyed ? "destroyed" : !a.isBuilt ? "building" : a.isOnline ? "on" : "off");
function draws() {
  const out = el("div", { class: "result" }), cs = commandShip()?.Struct.id;
  const rows = S.structs.filter((s) => !s.structAttributes?.isDestroyed).map((s) => ({ s, a: s.structAttributes || {}, w: Number(S.types[s.Struct.type]?.passiveDraw || 0) }))
    .sort((x, y) => !!y.a.isOnline - !!x.a.isOnline || y.w - x.w);
  const top = Math.max(1, ...rows.map((r) => r.w));
  const flip = ({ s, a }) => btn(a.isOnline ? "Switch off" : "Switch on", () => send(a.isOnline ? "/structs.structs.MsgStructDeactivate" : "/structs.structs.MsgStructActivate", { structId: s.Struct.id }, out, {
    sheet: true, after: () => HOST.redraw(),
    summary: !a.isOnline ? `Switch on ${s.Struct.id}. Costs 2 charge and its power.` : s.Struct.id === cs ? `Switch off your Command Ship ${s.Struct.id}. While it is off, your planet can be raided and your fleet cannot move or build.` : `Switch off ${s.Struct.id}. Frees its power and costs no charge.` }), "quiet");
  return [rows.length ? el("ul", { class: "draws" }, rows.map((r) => el("li", { class: `is-${STATE(r.a)}` }, el("span", { class: "draw-pic" }, art(r.s.Struct.type) ? el("img", { src: art(r.s.Struct.type), alt: "", width: "64", height: "64" }) : null),
    el("span", {}, el("strong", {}, typeName(r.s)), el("small", {}, idLink(r.s.Struct.id), ` ${r.s.Struct.id === cs ? "leads your fleet" : r.s.Struct.locationType === "fleet" ? `fleet, ${r.s.Struct.operatingAmbit}` : `planet, ${r.s.Struct.operatingAmbit}`}`)),
    gauge(r.a.isOnline ? r.w / top : 0), el("b", {}, r.a.isOnline ? watts(r.w) : r.a.isBuilt ? `Off (${watts(r.w)})` : "Building"), r.a.isBuilt ? flip(r) : el("span")))) : el("p", { class: "hint" }, "You have no structs yet."), out];
}

export async function renderIndustry(main) {
  await fresh(); HOST.chrome();
  if (!S.planet) { put(main, board("Industry", part("No planet yet", "", el("p", {}, "Explore your first planet, then build an Ore Extractor and an Ore Refinery on it."), el("div", { class: "row" }, btn("See your next step", () => HOST.go("planet"), "primary"))))); return; }
  const pw = powerNumbers(), o = S.oreStats;
  put(main, board("Industry", line(), movingOn(),
    part("What draws your power", pw.margin < 0 ? `${watts(-pw.margin)} too much: switch something off to come back online` : `${watts(pw.load)} used of ${watts(pw.capacity)}`, draws())),
    el("p", { class: "hint" }, o ? `So far you have mined ${fmt(o.mined)} ore${Number(o.seized) ? `, taken ${fmt(o.seized)} from others` : ""}${Number(o.forfeited) ? ` and lost ${fmt(o.forfeited)} to raids` : ""}. ` : "", "Times are when this machine finds the proof in seconds; ", el("a", { href: "/knowledge/mechanics/resources" }, "how mining and refining work"), "."));
  const work = await apiData(`/work/player/${S.account.playerId}`);
  if (work) put(main, rawBlock("Pending work, as the Guild API sees it", `GET /api/work/player/${S.account.playerId}`, work));
}
