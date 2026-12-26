// Industry: ore on its way from the ground to the vault, drawn as the five places it passes through,
// and what it has come to so far. The two machines carry the clocks.

import { el, fmt, grams, watts, apiData } from "../core.js";
import { S, fresh, storedOre, vaultUalpha, fleetHome, powerNumbers, leaves } from "../state.js";
import { ageAt, comfortableDifficulty, easyAt, findJobs } from "../engine.js";
import { rawBlock, btn, put } from "../ui/base.js";
import { art } from "../ui/art.js";
import { board, part, clock, closes, gauge, icon, shortBy, steps, ticking } from "../ui/board.js";
import { send } from "../send.js";
import { rigPlan, raidProduction } from "../chain/readiness.js";
import { HOST } from "../host.js";

const stop = (pic, label, value, note, { cls = "", bar = null, act = null } = {}) => el("li", { class: `flow-stop ${cls}`.trim() },
  el("span", { class: "flow-pic" }, pic), el("small", {}, label), el("b", {}, value), bar, note ? el("small", {}, note) : null, act);
const sprite = (type) => el("img", { src: art(type), alt: "", width: "64", height: "64" });

/** A machine on the line: its struct, when its next proof is easy, and what stops it. */
function machine(type, name, { job, idle, verb, unread }) {
  const plan = rigPlan(S), s = type === 14 ? plan.ex : plan.rf;
  const pic = sprite(type), a = s?.structAttributes || {};
  if (!s) {
    const wait = (type === 14 ? !plan.needMine : !plan.needRefine) ? idle : plan.why(type);
    return stop(pic, name, "Not built", wait || "Nothing passes this point", { cls: "is-off", act: wait ? null : btn("Build one", () => HOST.buildOne(String(type))) });
  }
  if (!a.isBuilt) return stop(pic, name, "Building", "Its proof is under Hashing", { cls: "is-off", act: btn("Open Hashing", () => HOST.focusJob(s.Struct.id)) });
  if (!S.daily && !a.isOnline) return stop(pic, name, "Off", "Its clock has stopped", { cls: "is-off" });
  if (unread) return stop(pic, name, "Unknown", "The chain did not say where its day stands. Try again in a moment", { cls: "is-idle", act: btn("Try again", () => { S.jobs = null; HOST.redraw(); }) });
  if (idle || !job || job.blocked) return stop(pic, name, job?.day?.underRaid && job.day.on ? "On" : "Idle", idle || job?.blocked || "It has nothing to work on", { cls: "is-idle", bar: job?.day ? steps(job.day) : null });
  const at = easyAt(job, S), day = job.day;
  const node = stop(pic, name, "", "", { bar: day ? steps(day) : gauge(Math.max(0, S.height - job.start) / ageAt(job.v, comfortableDifficulty(5, job.v), job.range)) }), value = node.querySelector("b");
  const note = el("small"), down = powerNumbers().margin < 0; // an offline player's proof is refused, so autopilot holds it
  put(node, note);
  if (at <= Date.now() && !HOST.autopilotOn()) put(node, btn("Open Hashing", () => HOST.focusJob(s.Struct.id)));
  return ticking(node, () => {
    const left = (at - Date.now()) / 1000, auto = HOST.autopilotOn();
    const due = day && !day.solved && left <= 0 ? closes(day) : null;
    value.textContent = left > 0 ? clock(left) : day?.solved ? "Done" : day ? `Step ${day.step} of ${day.of}` : down ? "Waiting" : auto ? "On it" : "Ready";
    note.className = due?.tone || "";
    if (left > 0) note.textContent = day ? `to the next step: ${day.done} of ${day.of} done` : verb;
    else if (due) note.textContent = due.text + (auto ? (down ? ". It waits until you are online" : ". Autopilot is on it") : "");
    else if (day) note.textContent = "The day has just changed";
    else note.textContent = down ? "It waits until you are online" : auto ? "Autopilot is finding its proof" : "Its proof takes seconds";
  });
}

function line(jobs) {
  const unread = !jobs; jobs ||= [];
  const left = Number(S.planet?.gridAttributes?.ore || 0), ore = storedOre();
  return el("ol", { class: "flow", "aria-label": "Ore, from the ground to your vault" },
    stop(icon("undiscovered-ore"), "In the ground", left ? `${left} ore` : "Mined out", left ? "Safe: nobody can take it here" : "This planet has given all it had", { cls: left ? "" : "is-off" }),
    machine(14, "Ore Extractor", { job: jobs.find((j) => j.kind === "mine"), idle: left ? "" : "Nothing left to dig", verb: "to the next ore", unread }),
    stop(icon("alpha-ore"), "Stored ore", ore ? `${fmt(ore)} ore` : "None", ore ? "A raid can take all of it" : "Nothing for a raid to take", { cls: ore ? "is-warn" : "" }),
    machine(15, "Ore Refinery", { job: jobs.find((j) => j.kind === "refine"), idle: ore ? "" : "Waiting for ore", verb: "to the next gram of Alpha", unread }),
    stop(icon("alpha-matter"), "Your vault", grams(vaultUalpha()), "Safe: a raid cannot reach it", { cls: "is-good" }));
}

/** The same line before there is a planet: what the game is about, in one picture. */
export const goal = () => el("section", { class: "sit-part" }, el("h3", { class: "sit-cap" }, "What you are here to do"),
  el("p", {}, "Dig up ore, refine it into Alpha before someone raids it, and spend the Alpha on power to build more."),
  el("ol", { class: "flow is-goal", "aria-label": "Ore, from the ground to your vault" },
    stop(icon("undiscovered-ore"), "In the ground", "5 ore", "Every new planet holds this much"),
    stop(sprite(14), "Ore Extractor", "Digs it up", "One ore at a time"),
    stop(icon("alpha-ore"), "Stored ore", "At risk", "A raider can take it", { cls: "is-warn" }),
    stop(sprite(15), "Ore Refinery", "Makes Alpha", "1 ore becomes 1 gram"),
    stop(icon("alpha-matter"), "Your vault", "Safe", "No raid reaches it", { cls: "is-good" })));

function movingOn() {
  if (!S.planet || Number(S.planet.gridAttributes?.ore ?? 1) > 0) return null;
  const ore = storedOre(), out = el("div", { class: "result" });
  return part("This planet is finished", "", el("p", {}, ore ? `Refine your last ${ore} ore first. ` : "", leaves() ? `Your structs here keep working until you explore the next planet. That destroys ${leaves()} for good; your fleet comes with you.` : "Nothing stands here, so exploring the next planet costs you nothing. Your fleet comes with you."),
    ore ? null : fleetHome() ? el("div", { class: "row" }, btn("Explore a new planet", () => send("/structs.structs.MsgPlanetExplore", { playerId: S.account.playerId }, out, { sheet: true, summary: leaves() ? `Explore a new planet. This destroys ${leaves()} on ${S.planet.Planet.id}, and cannot be undone.` : "Explore a new planet.", after: () => HOST.redraw() }), leaves() ? "danger" : "primary")) : el("p", { class: "warn" }, "Bring your fleet home before you explore."), out);
}

const tally = (label, n, tone = "") => el("div", {}, el("b", { class: tone }, `${fmt(n || 0)} ore`), el("small", {}, label));
export async function renderIndustry(main) {
  await fresh(); HOST.chrome();
  if (!S.planet) { put(main, board("Industry", part("No planet yet", "", el("p", {}, "Explore your first planet, then build an Ore Extractor and an Ore Refinery on it."), el("div", { class: "row" }, btn("See your next step", () => HOST.go("planet"), "primary"))))); return; }
  const pw = powerNumbers(), o = S.oreStats;
  const jobs = await findJobs(S).catch(() => null);
  put(main, board("Industry", line(jobs),
    S.planet.Planet.locationListStart || jobs?.some((j) => j.day?.underRaid) ? el("p", { class: "warn" }, raidProduction) : null, movingOn(),
    o ? part("So far", "", el("div", { class: "tally" }, tally("Mined", o.mined), tally("Taken from others", o.seized), tally("Lost to raids", o.forfeited, Number(o.forfeited) ? "bad" : ""))) : null,
    part("What runs it", "", el("p", {}, pw.margin < 0 ? `You are ${shortBy(-pw.margin)} short, so nothing here can move. ` : `Your structs use ${watts(pw.load)} of ${watts(pw.capacity)}. `, el("a", { href: "#power" }, pw.margin < 0 ? "Free some power" : "See and switch each one, in Power")))),
    el("p", { class: "hint" }, S.daily ? "A day changes at 00:00 UTC, and a missed day starts the count again; " : "Times are when this machine finds the proof in seconds; ", el("a", { href: "/knowledge/mechanics/resources" }, "how mining and refining work"), "."));
  const work = await apiData(`/work/player/${S.account.playerId}`);
  if (work) put(main, rawBlock("Pending work, as the Guild API sees it", `GET /api/work/player/${S.account.playerId}`, work));
}
