// The situation board at the top of Home: your planet and fleet drawn as they stand, the four
// readings that decide what you can do, and a clock for every job that is running. It replaces a
// paragraph of words. Everything comes from the last snapshot of the chain; the clocks count down
// between snapshots at the measured block time.

import { el, fmt, AMBIT_ORDER, CONFIG } from "../core.js";
import { S, structById, commandShip, charge, storedOre, fleetHome, raidable, powerNumbers } from "../state.js";
import { ageAt, comfortableDifficulty, easyAt } from "../engine.js";
import { art } from "../ui/art.js";
import { clock, gauge, reading, readings, steps } from "../ui/board.js";

const W = (mw) => `${Math.floor(Number(mw) / 1000).toLocaleString("en-US")} W`;
/** A job in words, with the step it is on when it takes one a day. */
export const doing = ({ kind, type, day }) => ({ build: `Building ${type?.type || ""}`, mine: "Mining 1 ore", refine: "Refining 1 g of Alpha", raid: "Raiding" })[kind] + (day && !day.solved ? `, step ${day.step} of ${day.of}` : "");
let TICK = 0;

/** hooks: { inspect(id), build(ambit, slot, where, commandShip), next } ; jobs from engine.findJobs; next is the one-line next step. */
export function situation(jobs, { inspect, build, next = null }) {
  const P = S.planet?.Planet, F = S.fleet?.Fleet, cs = commandShip();
  if (!P) return null;
  const pw = powerNumbers(), r = raidable(), ore = storedOre(), home = fleetHome(), left = Number(S.planet.gridAttributes?.ore || 0), visitor = P.locationListStart;
  // The chain refuses every build but the Command Ship until one is home and on, so the empty slots say so.
  const stuck = !home ? "Your fleet is away, and builds need it home" : !cs ? "Build a Command Ship first" : !cs.structAttributes?.isBuilt ? "Finish your Command Ship first" : !cs.structAttributes?.isOnline ? "Switch your Command Ship on first" : "";
  const tile = (id, ambit, i, where) => {
    const s = id && structById(id);
    if (!s) return stuck ? el("span", { class: "sit-slot is-stuck", title: stuck }) : el("button", { type: "button", class: "sit-slot", "aria-label": `Empty ${ambit} slot ${i} ${where === "planet" ? "on your planet" : "in your fleet"}. Build here`, onclick: () => build(ambit, i, where) });
    const a = s.structAttributes || {}, name = S.types[s.Struct.type]?.type || "Struct", hp = Number(a.health ?? 0), max = Number(S.types[s.Struct.type]?.maxHealth || hp);
    // A rig switches itself off when its daily step is done, so off is not a fault: say where its day stands.
    const day = !a.isDestroyed && a.isBuilt && !a.isOnline && jobs.find((j) => j.id === s.Struct.id)?.day;
    const state = a.isDestroyed ? "destroyed" : !a.isBuilt ? "building" : a.isOnline ? "online" : day ? (day.solved ? "done today" : "to do today") : "offline";
    return el("button", { type: "button", class: `sit-slot has is-${state.replaceAll(" ", "-")}`, title: `${name} ${s.Struct.id}: ${state}, ${hp} of ${max} health`, "aria-label": `${name} ${s.Struct.id}, ${state}, ${hp} of ${max} health`, onclick: () => inspect(s.Struct.id) },
      art(s.Struct.type) ? el("img", { src: art(s.Struct.type), alt: "", width: "64", height: "64" }) : el("span", {}, name),
      state === "online" ? el("i", {}, ...Array.from({ length: max }, (_, k) => el("b", { class: k < hp ? "on" : "" }))) : el("em", {}, state));
  };
  const map = (label, note, O, where) => el("section", { class: "sit-map", "aria-label": label },
    el("p", { class: "sit-cap" }, label, el("span", {}, note), where === "fleet" && F ? el("span", { class: "sit-cs" }, "Command Ship") : null),
    ...AMBIT_ORDER.map((a) => el("div", { class: `sit-row ${a}` }, el("span", {}, a),
      ...Array.from({ length: Number(O?.[`${a}Slots`] || 4) }, (_, i) => tile(O?.[a]?.[i], a, i, where)),
      where === "fleet" ? (cs && cs.Struct.operatingAmbit === a ? tile(cs.Struct.id, a, 0, where)
        : !cs && F && home && a === "space" ? el("button", { type: "button", class: "sit-slot is-cs is-wanted", "aria-label": "Build a Command Ship here", onclick: () => build("space", 0, "fleet", true) }, "Build it")
          : el("span", { class: "sit-slot is-cs" })) : null)));
  const q = Math.max(0, Math.min(5, charge()));

  // Every running job, soonest first. "Ready" is when this machine finds its proof in seconds.
  const now = Date.now();
  const rows = jobs.map((j) => { const need = j.day ? 1 : ageAt(j.v, comfortableDifficulty(5, j.v), j.range), age = Math.max(0, S.height - j.start); return { j, need, age, at: easyAt(j, S) }; }).sort((a, b) => !!a.j.blocked - !!b.j.blocked || a.at - b.at);
  const lines = rows.map(({ j, need, age, at }) => {
    const t = el("b", {}, "");
    const bar = j.day ? steps(j.day) : el("i", { class: "sit-bar" }, el("i", { style: `width:${Math.min(100, (100 * age) / need)}%` }));
    const paint = () => { const s = (at - Date.now()) / 1000; t.textContent = j.blocked ? "Stopped" : s > 0 ? clock(s) : "Ready now"; };
    paint();
    return { paint, node: el("li", { class: j.blocked ? "is-blocked" : at <= now ? "is-ready" : "" }, el("span", {}, doing(j), el("small", {}, j.blocked || (j.day ? (j.day.solved ? "Today's step is done. The next opens at 00:00 UTC" : "Today's step is open") : at <= now ? "The proof takes seconds to find" : "Until the proof is easy"))), j.blocked ? el("span") : bar, t) };
  });
  clearInterval(TICK);
  if (lines.length) TICK = setInterval(() => { if (!lines[0].node.isConnected) { clearInterval(TICK); return; } lines.forEach((l) => l.paint()); }, 1000);

  return el("section", { class: "sit", "aria-label": "Your situation" },
    readings(
      reading(r.yes || visitor ? "enemy-shield-health" : "deflector-shield", "Raid", visitor ? "Raider" : r.yes ? "Open" : "Safe", visitor ? `Fleet ${visitor} is at your planet` : r.yes ? r.why.replace(/, so.*$/, "").replace(/\.$/, "") : "Command Ship home and online", r.yes || visitor ? "bad" : "good"),
      reading(pw.margin < 0 ? "energy-insufficient" : "energy", pw.margin < 0 ? "Short of power by" : "Power free", W(1000 * Math.abs(Math.floor(pw.margin / 1000))), pw.margin < 0 ? `Offline: ${W(pw.load)} needed, ${W(pw.capacity)} there` : `${W(pw.load)} used of ${W(pw.capacity)}`.replace(/ W/g, "\u00a0W"), pw.margin < 0 ? "bad" : "", gauge(pw.capacity ? pw.load / pw.capacity : 1, pw.margin < 0 ? "is-bad" : "")),
      reading("alpha-ore", "Ore a raid could take", ore ? fmt(ore) : "None", left ? `${left} still in the ground` : "This planet is mined out", ore ? "warn" : ""),
      reading("attacker", "Charge", q >= 5 ? "Full" : `${q} of 5`, q >= 5 ? "Ready for any action" : `Full in ${clock((5 - q) * CONFIG.blockSeconds)}`, "", el("i", { class: "sit-pips" }, ...Array.from({ length: 5 }, (_, i) => el("i", { class: i < q ? "on" : "" }))))),
    next,
    el("div", { class: "sit-maps" },
      map(P.name || "Your planet", ` ${P.id}`, P, "planet"),
      map("Your fleet", F ? (home ? " home" : ` away at ${F.locationId}`) : " none yet", F, "fleet")),
    lines.length ? el("div", { class: "sit-jobs" }, el("p", { class: "sit-cap" }, "Jobs"), el("ul", {}, ...lines.map((l) => l.node))) : null);
}
