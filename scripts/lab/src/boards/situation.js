// The situation board at the top of Home: your planet and fleet drawn as they stand, the four
// readings that decide what you can do, and a clock for every job that is running. It replaces a
// paragraph of words. Everything comes from the last snapshot of the chain; the clocks count down
// between snapshots at the measured block time.

import { el, fmt, AMBIT_ORDER, AMBIT_BIT, CONFIG } from "../core.js";
import { S, structById, commandShip, charge, storedOre, fleetHome, raidable, powerNumbers } from "../state.js";
import { ageAt, comfortableDifficulty, easyAt } from "../engine.js";
import { art } from "../ui/art.js";
import { idLink } from "../ui/base.js";
import { clock, closes, gauge, reading, readings, shortBy, steps, ticking } from "../ui/board.js";

const W = (mw) => `${Math.floor(Number(mw) / 1000).toLocaleString("en-US")} W`;
/** A job in words, with the step it is on when it takes one a day. */
export const doing = ({ kind, type, day }) => ({ build: `Building ${type?.type || ""}`, mine: "Mining 1 ore", refine: "Refining 1 g of Alpha", raid: "Raiding" })[kind] + (day && !day.solved ? `, step ${day.step} of ${day.of}` : "");

/** Who is at your planet: the raider's ships, their Command Ship first, each on its own ground. Pressing one aims at it. */
function raiders(aim) {
  const R = S.raider;
  if (!R) return null;
  const ships = [...R.structs].sort((a, b) => (b.Struct.id === R.fleet.commandStruct) - (a.Struct.id === R.fleet.commandStruct) || AMBIT_ORDER.indexOf(a.Struct.operatingAmbit) - AMBIT_ORDER.indexOf(b.Struct.operatingAmbit));
  return el("section", { class: "sit-raid", "aria-label": "The raider's fleet" },
    el("p", { class: "sit-cap" }, R.name ? `${R.name}'s fleet` : "Raider's fleet", el("span", {}, " ", idLink(R.fleet.id), " of ", idLink(R.fleet.owner), fleetHome() ? ". Press a ship to aim at it" : "")),
    el("div", { class: "sit-raid-row" }, ships.map((s) => {
      const id = s.Struct.id, a = s.structAttributes || {}, t = S.types[s.Struct.type], name = t?.type || "Struct", hp = Number(a.health ?? 0), max = Number(t?.maxHealth || hp), lead = id === R.fleet.commandStruct;
      return el("button", { type: "button", class: `sit-slot has sit-row ${s.Struct.operatingAmbit} ${lead ? "is-lead" : ""}`.trim(), title: `${name} ${id} in ${s.Struct.operatingAmbit}, ${hp} of ${max} health`, "aria-label": `${lead ? "Their Command Ship" : name} ${id} in ${s.Struct.operatingAmbit}, ${hp} of ${max} health. Aim at it`, onclick: () => aim?.(id) },
        art(s.Struct.type) ? el("img", { src: art(s.Struct.type), alt: "", width: "64", height: "64" }) : el("span", {}, name), el("i", {}, ...Array.from({ length: max }, (_, k) => el("b", { class: k < hp ? "on" : "" }))));
    })));
}

/** hooks: { inspect(id), build(ambit, slot, where, commandShip), next } ; jobs from engine.findJobs; next is the one-line next step;
    auto: the autopilot is taking the proofs that are ready; unread: the jobs could not be read; halted: no blocks are being made; move(ambit) moves the Command Ship; secs: how long a daily proof takes here;
    aim(id): a struct of the raider's was chosen. */
export function situation(jobs, { inspect, build, next = null, unread = false, halted = false, move = null, secs = 0, auto = false, aim = null }) {
  const P = S.planet?.Planet, F = S.fleet?.Fleet, cs = commandShip();
  if (!P) return null;
  const pw = powerNumbers(), r = raidable(), ore = storedOre(), home = fleetHome(), left = Number(S.planet.gridAttributes?.ore || 0), visitor = P.locationListStart;
  // The chain refuses every build but the Command Ship until one is home and on, so the empty slots say so.
  const stuck = !home ? "Your fleet is away, and builds need it home" : !cs ? "Build a Command Ship first" : !cs.structAttributes?.isBuilt ? "Finish your Command Ship first" : !cs.structAttributes?.isOnline ? "Switch your Command Ship on first" : "";
  // Some slots take nothing: no planet struct stands in the air, for one. They say so instead of offering a build.
  const fits = (ambit, where) => Object.values(S.types).some((t) => t.category === where && String(t.id) !== "1" && Number(t.possibleAmbit) & AMBIT_BIT[ambit]);
  const tile = (id, ambit, i, where) => {
    const s = id && structById(id);
    if (!s && !fits(ambit, where)) return el("span", { class: "sit-slot is-none", title: `Nothing ${where === "planet" ? "on a planet" : "in a fleet"} stands in ${ambit}` });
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
          : cs?.structAttributes?.isOnline && home && move ? el("button", { type: "button", class: "sit-slot is-cs is-move", "aria-label": `Move your Command Ship to ${a}`, title: `Move your Command Ship to ${a}`, onclick: () => move(a) })
            : el("span", { class: "sit-slot is-cs" })) : null)));
  const q = Math.max(0, Math.min(5, charge()));

  // Every running job, soonest first. "Ready" is when this machine finds its proof in seconds.
  const now = Date.now(), hands = (j) => auto && j.kind !== "raid";
  const rows = jobs.map((j) => { const need = j.day ? 1 : ageAt(j.v, comfortableDifficulty(5, j.v), j.range), age = Math.max(0, S.height - j.start); return { j, need, age, at: easyAt(j, S) }; }).sort((a, b) => !!a.j.blocked - !!b.j.blocked || a.at - b.at);
  const lines = rows.map(({ j, need, age, at }) => {
    const t = el("b", {}, "");
    // A bar is a wait. Once the proof is easy it is a search, which has no known length, so the bar moves instead of filling.
    const bar = j.day ? steps(j.day) : at > now ? el("i", { class: "sit-bar" }, el("i", { style: `width:${Math.min(100, (100 * age) / need)}%` })) : hands(j) ? el("i", { class: "sit-bar is-search" }) : el("span");
    const note = el("small"), late = j.day && !j.day.solved && (!j.blocked || j.day.done);
    const paint = () => { if (late) { const c = closes(j.day, secs); note.textContent = j.blocked ? `${j.blocked} ${c.text}` : c.text; note.className = c.tone; } const s = (at - Date.now()) / 1000; t.textContent = j.blocked ? "Stopped" : s > 0 ? clock(s) : hands(j) ? "Finding proof" : "Ready now"; };
    paint();
    return { paint, node: el("li", { class: j.blocked ? "is-blocked" : at <= now ? "is-ready" : "" }, el("span", {}, doing(j), late ? note : el("small", {}, j.blocked || (j.day ? `Today's step is done, ${j.day.done} of ${j.day.of} so far. The next opens at 00:00 UTC` : at <= now ? (hands(j) ? "Autopilot is on it" : "The proof takes seconds to find") : "Until the proof is easy"))), j.blocked ? el("span") : bar, t) };
  });
  if (lines.length) ticking(lines[0].node, () => lines.forEach((l) => l.paint()));

  return el("section", { class: "sit", "aria-label": "Your situation" },
    readings(
      reading(r.yes ? "enemy-shield-health" : "deflector-shield", "Your shields", r.yes ? "Down" : "Up", r.yes ? r.why.replace(/, so.*$/, "").replace(/\.$/, "") : visitor ? `Fleet ${visitor} is at your planet` : "Command Ship home and online", r.yes ? "bad" : visitor ? "warn" : "good"),
      reading(pw.margin < 0 ? "energy-insufficient" : "energy", pw.margin < 0 ? "Short of power by" : "Power free", pw.margin < 0 ? shortBy(-pw.margin) : W(pw.margin), pw.margin < 0 ? `Offline: ${W(pw.load)} needed, ${W(pw.capacity)} there` : `${W(pw.load)} used of ${W(pw.capacity)}`.replace(/ W/g, "\u00a0W"), pw.margin < 0 ? "bad" : "", gauge(pw.capacity ? pw.load / pw.capacity : 1, pw.margin < 0 ? "is-bad" : "")),
      reading("alpha-ore", "Ore a raid could take", ore ? fmt(ore) : "None", left ? `${left} still in the ground` : "This planet is mined out", ore ? "warn" : ""),
      reading("attacker", "Charge", q >= 5 ? "Full" : `${q} of 5`, q >= 5 ? (halted ? "Nothing can land until blocks return" : pw.margin < 0 ? "But you are offline, so most actions are refused" : "Ready for any action") : `Full in ${clock((5 - q) * CONFIG.blockSeconds)}`, "", el("i", { class: "sit-pips" }, ...Array.from({ length: 5 }, (_, i) => el("i", { class: i < q ? "on" : "" }))))),
    next,
    raiders(aim),
    el("div", { class: "sit-maps" },
      map(P.name || "Your planet", ` ${P.id}`, P, "planet"),
      map("Your fleet", F ? (home ? " home" : ` away at ${F.locationId}`) : " none yet", F, "fleet")),
    unread ? el("div", { class: "sit-jobs" }, el("p", { class: "sit-cap" }, "Jobs"), el("p", { class: "hint warn", role: "status" }, "Your jobs could not be read just now. The Lab tries again every half minute.")) :
    lines.length ? el("div", { class: "sit-jobs" }, el("p", { class: "sit-cap" }, "Jobs"), el("ul", {}, ...lines.map((l) => l.node))) : null);
}
