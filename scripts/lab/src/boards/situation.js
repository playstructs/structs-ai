// The situation board at the top of Home: your planet and fleet drawn as they stand, the four
// readings that decide what you can do, and a clock for every job that is running. It replaces a
// paragraph of words. Everything comes from the last snapshot of the chain; the clocks count down
// between snapshots at the measured block time.

import { el, fmt, AMBIT_ORDER, CONFIG } from "../core.js";
import { S, structById, commandShip, charge, storedOre, fleetHome, raidable, powerNumbers } from "../state.js";
import { ageFor } from "../pow.js";
import { art } from "../ui/art.js";

const W = (mw) => `${Math.floor(Number(mw) / 1000).toLocaleString("en-US")} W`;
const icon = (n) => el("img", { src: `/assets/sui/img/sui/icon/icon-${n}.png`, alt: "", width: "24", height: "24" });
const clock = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, "0")} min` : m ? `${m} min ${String(s % 60).padStart(2, "0")} s` : `${s} s`; };
const DOING = { build: (t) => `Building ${t}`, mine: () => "Mining 1 ore", refine: () => "Refining 1 g of Alpha", raid: () => "Raiding" };
let TICK = 0;

/** hooks: { inspect(id), build(ambit, slot, where, commandShip), target } ; jobs from engine.findJobs. */
export function situation(jobs, { inspect, build, target }) {
  const P = S.planet?.Planet, F = S.fleet?.Fleet, cs = commandShip();
  if (!P) return null;
  const pw = powerNumbers(), r = raidable(), ore = storedOre(), home = fleetHome(), left = Number(S.planet.gridAttributes?.ore || 0), visitor = P.locationListStart;
  const tile = (id, ambit, i, where) => {
    const s = id && structById(id);
    if (!s) return where === "planet" || home ? el("button", { type: "button", class: "sit-slot", "aria-label": `Empty ${ambit} slot ${i} ${where === "planet" ? "on your planet" : "in your fleet"}. Build here`, onclick: () => build(ambit, i, where) }) : el("span", { class: "sit-slot" });
    const a = s.structAttributes || {}, name = S.types[s.Struct.type]?.type || "Struct", hp = Number(a.health ?? 0), max = Number(S.types[s.Struct.type]?.maxHealth || hp);
    const state = a.isDestroyed ? "destroyed" : !a.isBuilt ? "building" : a.isOnline ? "online" : "offline";
    return el("button", { type: "button", class: `sit-slot has is-${state}`, title: `${name} ${s.Struct.id}: ${state}, ${hp} of ${max} health`, "aria-label": `${name} ${s.Struct.id}, ${state}, ${hp} of ${max} health`, onclick: () => inspect(s.Struct.id) },
      art(s.Struct.type) ? el("img", { src: art(s.Struct.type), alt: "", width: "64", height: "64" }) : el("span", {}, name),
      state === "online" ? el("i", {}, ...Array.from({ length: max }, (_, k) => el("b", { class: k < hp ? "on" : "" }))) : el("em", {}, state));
  };
  const map = (label, note, O, where) => el("section", { class: "sit-map", "aria-label": label },
    el("p", { class: "sit-cap" }, label, el("span", {}, note), where === "fleet" && cs ? el("span", { class: "sit-cs" }, "Command Ship") : null),
    ...AMBIT_ORDER.map((a) => el("div", { class: `sit-row ${a}` }, el("span", {}, a),
      ...Array.from({ length: Number(O?.[`${a}Slots`] || 4) }, (_, i) => tile(O?.[a]?.[i], a, i, where)),
      where === "fleet" ? (cs && cs.Struct.operatingAmbit === a ? tile(cs.Struct.id, a, 0, where) : el("span", { class: "sit-slot is-cs" })) : null)));
  const reading = (ic, label, value, note, cls = "", bar = null) => el("div", { class: `sit-read ${cls}` }, el("small", {}, icon(ic), label), el("b", {}, value), bar, el("small", {}, note));
  const gauge = (f, cls = "") => el("i", { class: `sit-bar ${cls}` }, el("i", { style: `width:${Math.min(100, Math.max(0, 100 * f))}%` }));
  const q = Math.max(0, Math.min(5, charge()));

  // Every running job, soonest first. "Ready" is when this machine finds its proof in seconds.
  const now = Date.now();
  const rows = jobs.map((j) => { const need = ageFor(target, j.range), age = Math.max(0, S.height - j.start); return { j, need, age, at: S.at + (need - age) * CONFIG.blockSeconds * 1000 }; }).sort((a, b) => !!a.j.blocked - !!b.j.blocked || a.at - b.at);
  const lines = rows.map(({ j, need, age, at }) => {
    const t = el("b", {}, "");
    const fill = el("i", { style: `width:${Math.min(100, (100 * age) / need)}%` });
    const paint = () => { const s = (at - Date.now()) / 1000; t.textContent = j.blocked ? "Waiting" : s > 0 ? clock(s) : "Ready now"; };
    paint();
    return { paint, node: el("li", { class: j.blocked ? "is-blocked" : at <= now ? "is-ready" : "" }, el("span", {}, DOING[j.kind](j.type?.type || ""), el("small", {}, j.blocked || (at <= now ? "The proof takes seconds to find" : "Until the proof is easy"))), j.blocked ? el("span") : el("i", { class: "sit-bar" }, fill), t) };
  });
  clearInterval(TICK);
  if (lines.length) TICK = setInterval(() => { if (!lines[0].node.isConnected) { clearInterval(TICK); return; } lines.forEach((l) => l.paint()); }, 1000);

  return el("section", { class: "sit", "aria-label": "Your situation" },
    el("div", { class: "sit-reads" },
      reading(r.yes || visitor ? "enemy-shield-health" : "deflector-shield", "Raid", visitor ? "Raider" : r.yes ? "Open" : "Safe", visitor ? `Fleet ${visitor} is at your planet` : r.yes ? "Your Command Ship is not guarding it" : "Command Ship home and online", r.yes || visitor ? "is-bad" : "is-good"),
      reading(pw.margin < 0 ? "energy-insufficient" : "energy", pw.margin < 0 ? "Short of power by" : "Power free", W(1000 * Math.abs(Math.floor(pw.margin / 1000))), pw.margin < 0 ? `Offline: ${W(pw.load)} needed, ${W(pw.capacity)} there` : `${W(pw.load)} used of ${W(pw.capacity)}`, pw.margin < 0 ? "is-bad" : "", gauge(pw.capacity ? pw.load / pw.capacity : 1, pw.margin < 0 ? "is-bad" : "")),
      reading("alpha-ore", "Ore a raid could take", ore ? fmt(ore) : "None", left ? `${left} still in the ground` : "This planet is mined out", ore ? "is-warn" : ""),
      reading("attacker", "Charge", q >= 5 ? "Full" : `${q} of 5`, q >= 5 ? "Ready for any action" : `Full in ${clock((5 - q) * CONFIG.blockSeconds)}`, "", el("i", { class: "sit-pips" }, ...Array.from({ length: 5 }, (_, i) => el("i", { class: i < q ? "on" : "" }))))),
    el("div", { class: "sit-maps" },
      map(P.name || "Your planet", ` ${P.id}`, P, "planet"),
      map("Your fleet", F ? (home ? " home" : ` away at ${F.locationId}`) : " none yet", F, "fleet")),
    lines.length ? el("div", { class: "sit-jobs" }, el("p", { class: "sit-cap" }, "Running now"), el("ul", {}, ...lines.map((l) => l.node))) : null);
}
