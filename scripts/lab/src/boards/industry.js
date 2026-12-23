// Industry: ore on its way from the ground to the vault, drawn as the five places it passes through,
// then every struct you power, heaviest first. The two machines carry the clocks.

import { el, fmt, grams, watts, apiData } from "../core.js";
import { S, fresh, commandShip, storedOre, vaultUalpha, fleetHome, powerNumbers, typeName, leaves, flipSays } from "../state.js";
import { ageAt, comfortableDifficulty, easyAt, expectedSeconds, findJobs } from "../engine.js";
import { idLink, rawBlock, btn, put } from "../ui/base.js";
import { art } from "../ui/art.js";
import { board, part, clock, closes, gauge, icon, shortBy, steps, ticking } from "../ui/board.js";
import { send } from "../send.js";
import { HOST } from "../host.js";

const stop = (pic, label, value, note, { cls = "", bar = null, act = null } = {}) => el("li", { class: `flow-stop ${cls}`.trim() },
  el("span", { class: "flow-pic" }, pic), el("small", {}, label), el("b", {}, value), bar, note ? el("small", {}, note) : null, act);
const sprite = (type) => el("img", { src: art(type), alt: "", width: "64", height: "64" });

/** A machine on the line: its struct, when its next proof is easy, and what stops it. */
function machine(type, name, { job, idle, verb, unread }) {
  const s = S.structs.find((x) => x.Struct.type === String(type) && x.Struct.owner === S.account.playerId && !x.structAttributes?.isDestroyed);
  const pic = sprite(type), a = s?.structAttributes || {};
  if (!s) return stop(pic, name, "Not built", "Nothing passes this point", { cls: "is-off", act: btn("Build one", () => HOST.build("land", Math.max(0, (S.planet?.Planet.land || []).findIndex((x) => !x)), type)) });
  if (!a.isBuilt) return stop(pic, name, "Building", "Its proof is under Hashing", { cls: "is-off", act: btn("Open Hashing", () => HOST.focusJob(s.Struct.id)) });
  if (!S.daily && !a.isOnline) return stop(pic, name, "Off", "Its clock has stopped", { cls: "is-off" });
  if (unread) return stop(pic, name, "Unknown", "The chain did not say where its day stands. Try again in a moment", { cls: "is-idle", act: btn("Try again", () => { S.jobs = null; HOST.redraw(); }) });
  if (idle || !job || job.blocked) return stop(pic, name, "Idle", idle || job?.blocked || "It has nothing to work on", { cls: "is-idle", bar: job?.day ? steps(job.day) : null });
  const at = easyAt(job, S), day = job.day;
  const node = stop(pic, name, "", "", { bar: day ? steps(day) : gauge(Math.max(0, S.height - job.start) / ageAt(job.v, comfortableDifficulty(5, job.v), job.range)) }), value = node.querySelector("b");
  const note = el("small"), down = powerNumbers().margin < 0; // an offline player's proof is refused, so autopilot holds it
  put(node, note);
  if (at <= Date.now() && !HOST.autopilotOn()) put(node, btn("Open Hashing", () => HOST.focusJob(s.Struct.id)));
  return ticking(node, () => { const left = (at - Date.now()) / 1000; value.textContent = left > 0 ? clock(left) : day ? `Step ${day.step} of ${day.of}` : "Ready"; note.textContent = left > 0 ? (day ? `to the next step: ${day.done} of ${day.of} done` : verb) : day ? closes(day, expectedSeconds(comfortableDifficulty(5, 2), 2)).text + (HOST.autopilotOn() ? (down ? ". It waits until you are online" : ". Autopilot takes it next") : "") : down ? "It waits until you are online" : HOST.autopilotOn() ? "Autopilot takes it next" : "Its proof takes seconds"; });
}

function line(jobs) {
  const unread = !jobs; jobs ||= [];
  const left = Number(S.planet?.gridAttributes?.ore || 0), ore = storedOre();
  const raided = S.planet?.Planet.locationListStart ? "Paused while a raider is here" : "";
  return el("ol", { class: "flow", "aria-label": "Ore, from the ground to your vault" },
    stop(icon("undiscovered-ore"), "In the ground", left ? `${left} ore` : "Mined out", left ? "Safe: nobody can take it here" : "This planet has given all it had", { cls: left ? "" : "is-off" }),
    machine(14, "Ore Extractor", { job: jobs.find((j) => j.kind === "mine"), idle: raided || (left ? "" : "Nothing left to dig"), verb: "to the next ore", unread }),
    stop(icon("alpha-ore"), "Stored ore", ore ? `${fmt(ore)} ore` : "None", ore ? "A raid can take all of it" : "Nothing for a raid to take", { cls: ore ? "is-warn" : "" }),
    machine(15, "Ore Refinery", { job: jobs.find((j) => j.kind === "refine"), idle: raided || (ore ? "" : "Waiting for ore"), verb: "to the next gram of Alpha", unread }),
    stop(icon("alpha-matter"), "Your vault", grams(vaultUalpha()), "Safe: a raid cannot reach it", { cls: "is-good" }));
}

function movingOn() {
  if (!S.planet || Number(S.planet.gridAttributes?.ore ?? 1) > 0) return null;
  const ore = storedOre(), out = el("div", { class: "result" });
  return part("This planet is finished", "", el("p", {}, ore ? `Refine your last ${ore} ore first. ` : "", leaves() ? `Your structs here keep working until you explore the next planet. That destroys ${leaves()} for good; your fleet comes with you.` : "Nothing stands here, so exploring the next planet costs you nothing. Your fleet comes with you."),
    ore ? null : fleetHome() ? el("div", { class: "row" }, btn("Explore a new planet", () => send("/structs.structs.MsgPlanetExplore", { playerId: S.account.playerId }, out, { sheet: true, summary: leaves() ? `Explore a new planet. This destroys ${leaves()} on ${S.planet.Planet.id}, and cannot be undone.` : "Explore a new planet.", after: () => HOST.redraw() }), leaves() ? "danger" : "primary")) : el("p", { class: "warn" }, "Bring your fleet home before you explore."), out);
}

const STATE = (a) => (a.isDestroyed ? "destroyed" : !a.isBuilt ? "building" : a.isOnline ? "on" : "off");
function draws() {
  const out = el("div", { class: "result" }), cs = commandShip()?.Struct.id;
  const rows = S.structs.filter((s) => !s.structAttributes?.isDestroyed).map((s) => ({ s, a: s.structAttributes || {}, w: Number(S.types[s.Struct.type]?.passiveDraw || 0) }))
    .sort((x, y) => !!y.a.isOnline - !!x.a.isOnline || y.w - x.w);
  const top = Math.max(1, ...rows.map((r) => r.w));
  const flip = ({ s, a }) => btn(a.isOnline ? "Switch off" : "Switch on", () => send(a.isOnline ? "/structs.structs.MsgStructDeactivate" : "/structs.structs.MsgStructActivate", { structId: s.Struct.id }, out, { ...flipSays(s.Struct.id, !!a.isOnline, HOST.jobs()), after: () => HOST.redraw() }), "quiet");
  return [rows.length ? el("ul", { class: "draws" }, rows.map((r) => el("li", { class: `is-${STATE(r.a)}` }, el("span", { class: "draw-pic" }, art(r.s.Struct.type) ? el("img", { src: art(r.s.Struct.type), alt: "", width: "64", height: "64" }) : null),
    el("span", {}, el("strong", {}, typeName(r.s)), el("small", {}, idLink(r.s.Struct.id), ` ${r.s.Struct.id === cs ? "leads your fleet" : r.s.Struct.locationType === "fleet" ? `fleet, ${r.s.Struct.operatingAmbit}` : `planet, ${r.s.Struct.operatingAmbit}`}`)),
    gauge(r.a.isOnline ? r.w / top : 0), el("b", {}, r.a.isOnline ? watts(r.w) : r.a.isBuilt ? `Off (${watts(r.w)})` : "Building"), r.a.isBuilt ? flip(r) : el("span")))) : el("p", { class: "hint" }, "You have no structs yet."), out];
}

export async function renderIndustry(main) {
  await fresh(); HOST.chrome();
  if (!S.planet) { put(main, board("Industry", part("No planet yet", "", el("p", {}, "Explore your first planet, then build an Ore Extractor and an Ore Refinery on it."), el("div", { class: "row" }, btn("See your next step", () => HOST.go("planet"), "primary"))))); return; }
  const pw = powerNumbers(), o = S.oreStats;
  put(main, board("Industry", line(await findJobs(S).catch(() => null)), movingOn(),
    part("What draws your power", pw.margin < 0 ? `${shortBy(-pw.margin)} too much: switch something off to come back online` : `${watts(pw.load)} used of ${watts(pw.capacity)}`, draws())),
    el("p", { class: "hint" }, o ? `So far you have mined ${fmt(o.mined)} ore${Number(o.seized) ? `, taken ${fmt(o.seized)} from others` : ""}${Number(o.forfeited) ? ` and lost ${fmt(o.forfeited)} to raids` : ""}. ` : "", S.daily ? "A day changes at 00:00 UTC, and a missed day starts the count again; " : "Times are when this machine finds the proof in seconds; ", el("a", { href: "/knowledge/mechanics/resources" }, "how mining and refining work"), "."));
  const work = await apiData(`/work/player/${S.account.playerId}`);
  if (work) put(main, rawBlock("Pending work, as the Guild API sees it", `GET /api/work/player/${S.account.playerId}`, work));
}
