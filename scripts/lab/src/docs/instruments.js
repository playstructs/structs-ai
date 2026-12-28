// The working instruments. Each starts from the reader's own player when there is one, and from
// a stated example when there is not. The arithmetic is plan.js; this file only draws it.
//   power       what you have, what you use, and what one more struct would do
//   work        a build or raid proof: the work the chain asks for against the hashes you have done
//   production  the daily streaks, and the ore they leave exposed
//   reach       pick a ship, see what it can hit and what hits back
//   galaxy      members and the power per connection at each guild’s entry substation
//   guild       one guild: the share it gives, against what you have now, and how to get in

import { structTypes, lcd, CONFIG, measureBlockSeconds, blockTimeLabel } from "../core.js";
import { BINARY_BENCHMARK } from "../engine.js";
import { generatorOutput } from "../chain/power.js";
import { unitsText } from "../chain/bank.js";
import { pages, snapshot, uint } from "../chain/snapshot.js";
import * as P from "./plan.js";

const fill = (n, ...kids) => n.replaceChildren(...kids.flat(9).filter((k) => k != null && k !== false));
const spaced = (s) => String(s || "").replace(/([a-z])([A-Z])/g, "$1 $2");
const num = (v) => Math.floor(v + 1e-6).toLocaleString("en-US"); // down, like the status bar: never show power that is not there
const short = (v) => (v < 1e4 ? num(v) : v < 1e6 ? `${+(v / 1e3).toPrecision(2)} thousand` : v < 1e9 ? `${+(v / 1e6).toPrecision(2)} million` : v < 1e12 ? `${+(v / 1e9).toPrecision(2)} billion` : `${+(v / 1e12).toPrecision(2)} trillion`);
const span = (s) => { s = Math.round(s); if (s < 1) return "under 1 s"; if (s < 60) return `${s} s`; if (s < 3600) return `${Math.floor(s / 60)} min${s % 60 && s < 600 ? ` ${s % 60} s` : ""}`; if (s < 172800) return `${Math.floor(s / 3600)} h${s % 3600 >= 60 ? ` ${Math.floor((s % 3600) / 60)} min` : ""}`; return `${+(s / 86400).toPrecision(2)} days`; };
/** Put the planner and the Lab on the same block clock. */
const blockTime = async () => P.setBlock(await measureBlockSeconds());
const copyable = (h, text) => h("p", { class: "cx-cmd" }, h("code", {}, text.split(/( )/).map((w) => (w === " " ? w : h("span", { class: "nb" }, w)))), h("button", { type: "button", class: "cx-link", "data-k": "copy", onclick: async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; } catch { b.textContent = "Select it to copy"; } } }, "Copy"));
/** A reading: the numbers large, their units small beside them. */
const big = (h, text) => h("b", {}, String(text).split(" ").map((t, i) => (/^\d/.test(t) ? [i ? " " : null, h("span", { class: i ? "nx" : "" }, t)] : h("span", { class: "u" }, ` ${t}`))));
const icon = (n) => `/assets/sui/img/sui/icon/icon-${n}.png`;
const chain = async (body, h) => { fill(body, h("p", {}, "Reading struct types")); try { return await structTypes(); } catch { fill(body, h("p", {}, "The chain did not answer. Reload to try again.")); return null; } };
const segs = (h, label, opts, get, set) => h("div", { class: "cx-segs", role: "group", "aria-label": label }, opts.map(([v, t]) => h("button", { type: "button", "aria-pressed": String(get() === v), onclick: () => set(v) }, t)));
/** Redraw without losing the keyboard's place: controls carry data-k. */
const keep = (body, draw) => () => { const k = document.activeElement?.dataset?.k; draw(); if (k) body.querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true }); };

export const INSTRUMENTS = { power: ["Power board", powerBoard], work: ["Work planner", workPlanner], production: ["Production planner", productionPlanner], reach: ["Who can hit whom", reachBoard], galaxy: ["Power by guild, now", galaxy], guild: ["Power and entry, now", guild] };

// ------------------------------------------------------------------ power
const RIGS = ["1", "14", "15"];
async function powerBoard(body, ctx) {
  const { h, snap, onChange, art } = ctx, types = await chain(body, h);
  if (!types) return;
  const value = (w) => w.toLocaleString("en-US", { maximumFractionDigits: 3 });
  const W = (v) => `${value(v)} W`;
  let base, plan, revision = 0;
  const read = async () => {
    const S = snap(), output = {};
    if (!S) return { own: 0, share: 9100, out: 0, counts: { 1: 1 }, output, who: null };
    const g = S.player.gridAttributes, counts = {}, me = S.player.Player.id, checks = [];
    const all = S.effectivePower, out = Number(g.load);
    let known = 25000 + out;
    for (const x of S.structs) {
      const { type, owner, id } = x.Struct, a = x.structAttributes;
      if (owner !== me || a?.isDestroyed || !a?.isOnline) continue;
      counts[type] = (counts[type] || 0) + 1;
      known += Number(types[type].passiveDraw);
      // Usable capacity already includes the player's share of every active generator,
      // including those operated by other players. Only remove the share on this machine.
      if (Number(types[type].generatingRate)) checks.push(pages(`/structs/infusion_by_destination/${id}`, "Infusion")
        .then((Infusion) => { output[type] = generatorOutput({ Infusion }, id, me); })
        .catch(() => { output[type] = null; }));
    }
    await Promise.all(checks);
    if (known > all.load || ![all.usablePrimaryCapacity, all.source, all.load, out].every(Number.isSafeInteger)) return null;
    return { own: all.usablePrimaryCapacity / 1000, share: all.source / 1000, out: out / 1000,
      extra: (all.load - known) / 1000, counts, output, who: S.player.Player.name || me };
  };
  const reset = async () => {
    const key = ++revision, current = await read();
    if (key !== revision) return;
    if (!current) return fill(body, h("p", {}, "The live power and struct readings disagree. Reload to try again."));
    base = current;
    plan = { ...base, grams: 0, fuel: {}, counts: { ...base.counts } };
    draw();
  };
  const draw = keep(body, () => {
    const lost = Object.entries(base.output).reduce((sum, [id, mw]) => sum + (plan.counts[id] ? 0 : mw), 0);
    const made = plan.own - lost / 1000 + plan.grams * 960 + Object.entries(plan.fuel).reduce((t, [id, g]) => t + (plan.counts[id] ? g * Number(types[id].generatingRate) * 1000 : 0), 0);
    const now = P.power({ ...plan, own: made, out: plan.out + (plan.extra || 0) }, types);
    const was = P.power({ ...base, out: base.out + (base.extra || 0) }, types);
    const top = Math.max(now.have, now.use, 1), pc = (v) => `${(100 * v) / top}%`;
    const over = now.use - now.have, known = (id) => Math.min(plan.counts[id] || 0, base.counts[id] || 0) * Number(types[id].passiveDraw) / 1000;
    let at = 0;
    const parts = [["You", 25, false], ...(plan.out + (plan.extra || 0) ? [[plan.extra ? "Sent on, and building" : "Sent on", plan.out + (plan.extra || 0), false]] : []), ...now.rows.flatMap((r) => { const k = known(r.id), n = spaced(types[r.id].type); return [k ? [n, k, false, art(r.id)] : null, r.draw - k ? [n, r.draw - k, true, art(r.id)] : null].filter(Boolean); })];
    const bar = h("div", { class: "cx-load", role: "img", "aria-label": `${W(now.use)} used of ${W(now.have)}` },
      h("div", { class: "cx-load-have", style: `width:${pc(now.have)}` }),
      parts.map(([n, v, added, src]) => { const x = at; at += v; return h("i", { class: added ? "is-plan" : "", title: `${n}: ${W(v)}`, style: `left:${pc(x)};width:max(2px, calc(${pc(v)} - 2px))` }, src && v / top > 0.04 ? h("img", { class: "cx-pixel", src, alt: "", width: "64", height: "64" }) : null); }),
      over > 0 ? h("em", { style: `left:${pc(now.have)}`, title: `${W(over)} more than you have` }) : null,
      h("b", { style: `left:${pc(now.have)}` }));
    const show = [...new Set([...RIGS, ...Object.keys(base.counts), ...Object.keys(plan.counts).filter((k) => plan.counts[k] > 0)])].sort((a, b) => a - b);
    const step = (key, name, note, value, minus, plus, src) => h("li", {}, h("img", { class: "cx-pixel", src, alt: "", width: "64", height: "64" }), h("span", {}, h("b", {}, name), h("small", {}, note)),
      h("span", { class: "cx-step" }, h("button", { type: "button", "data-k": `${key}-`, "aria-label": `One less: ${name}`, disabled: !minus, onclick: minus }, "−"), h("output", {}, value), h("button", { type: "button", "data-k": `${key}+`, "aria-label": `One more: ${name}`, disabled: !plus, onclick: plus }, "+")));
    const burn = (id) => (plan.fuel[id] || 0) * Number(types[id].generatingRate) * 1000;
    const room = (id) => P.slotsFit({ ...plan.counts, [id]: (plan.counts[id] || 0) + 1 }, types);
    const bump = (id, d) => () => { plan.counts[id] = (plan.counts[id] || 0) + d; draw(); };
    const changed = now.use !== was.use || now.have !== was.have;
    fill(body,
      h("p", { class: "cx-who" }, base.who ? `Starting from ${base.who}, live` : "An example player. Yours shows here once you have one", changed ? h("button", { type: "button", class: "cx-link", onclick: reset }, "Reset") : null),
      h("div", { class: "cx-sum is-sum", "aria-live": "polite" },
        h("div", {}, h("small", {}, "Your own"), h("b", {}, value(made))), h("i", {}, "+"),
        h("div", {}, h("small", {}, "Substation share"), h("b", {}, value(plan.share))), h("i", {}, "−"),
        h("div", {}, h("small", {}, "Load"), h("b", {}, value(now.use))), h("i", {}, "="),
        h("div", { class: now.online ? "is-good" : "is-bad" }, h("small", {}, now.online ? "Free" : "Short by"), big(h, W(Math.abs(now.free))))),
      bar,
      h("div", { class: "cx-scale" }, h("span", {}, "0"), h("span", {}, now.online ? `${W(now.have)}, everything you have` : `${W(now.use)} needed, ${W(now.have)} there`)),
      h("p", { class: "cx-who cx-made" }, "Your load: ", [["you", 25], plan.out ? ["sent to others", plan.out] : null, plan.extra ? ["builds under way", plan.extra] : null, ["structs", now.rows.reduce((t, r) => t + r.draw, 0)]].filter(Boolean).map(([n, v], i) => [i ? " + " : "", `${n} `, h("b", {}, W(v))])),
      h("p", { class: `cx-verdict${now.online ? "" : " is-bad"}` }, h("img", { class: "cx-pixel", src: icon(now.online ? "energy" : "energy-insufficient"), alt: "", width: "24", height: "24" }), now.online ? (now.free === 0 ? "Online, with nothing to spare" : "Online") : "Offline. Switch off a struct or add power to recover."),
      h("ul", { class: "cx-steps" },
        show.map((id) => { const t = types[id], have = plan.counts[id] || 0, cap = Number(t.buildLimit) || (id === "1" ? 1 : 99), draws = W(Number(t.passiveDraw) / 1000), fits = room(id);
          const rate = Number(t.generatingRate), existing = base.output[id];
          const generator = () => {
            const drawW = Number(t.passiveDraw) / 1000, perGram = rate * 1000;
            const net = existing === null ? "Your current output is unknown." : `${W((existing || 0) / 1000 + burn(id) - drawW)} net to you.`;
            return step(`f${id}`, `Alpha you burn in the ${spaced(t.type)}`, `${W(perGram)} per gram while online. ${value(drawW / perGram)} g covers its draw. ${net}`, `${plan.fuel[id] || 0} g`,
              burn(id) > 0 && (() => { plan.fuel[id]--; draw(); }), () => { plan.fuel[id] = (plan.fuel[id] || 0) + 1; draw(); }, icon("alpha-matter"));
          };
          return [step(`t${id}`, spaced(t.type), have >= cap ? `${draws}, limit ${cap}` : fits ? draws : `${draws}, no slot left`, have, have > 0 && existing !== null && bump(id, -1), have < cap && fits && bump(id, 1), art(id) || icon("deployed-structs")),
            have && rate ? generator() : null]; }),
        step("grams", "Alpha staked in a reactor", "960 W per gram on an active validator before any change to your diversity bonus. Check deposit room first. Slashing can reduce your stake and withdrawals take time.", `${plan.grams} g`, plan.grams > 0 && (() => { plan.grams--; draw(); }), () => { plan.grams++; draw(); }, icon("alpha-matter"))),
      h("p", { class: "cx-who" }, "You get the power from your fuel even in someone else’s generator. Its operator covers the draw and controls the switch. Burned Alpha is gone. Output stops while offline and ends on destruction."),
      h("label", { class: "cx-field cx-add" }, "Add another struct", h("select", { "data-k": "add", onchange: (e) => { if (e.target.value) bump(e.target.value, 1)(); } }, h("option", { value: "" }, "Choose one"), Object.values(types).filter((t) => !show.includes(t.id) && room(t.id)).sort((a, b) => a.id - b.id).map((t) => h("option", { value: t.id }, `${spaced(t.type)}, ${W(Number(t.passiveDraw) / 1000)}`)))));
  });
  onChange(reset);
  await reset();
}

// ------------------------------------------------------------------ work: build and raid proofs
const RATES = [[1e6, "1 million"], [1e7, "10 million"], [1e8, "100 million"], [1e9, "1 billion"]];
const rateRow = (h, get, set) => {
  const note = h("span", { class: "cx-who" }, "hashes a second");
  const m = h("button", { type: "button", onclick: async () => {
    if (MEASURED) return set(MEASURED);
    m.disabled = true; m.textContent = "Measuring";
    // The same worker the Lab hashes with. One core, one second.
    const w = new Worker("/assets/lab/hash-worker.js", { type: "module" });
    let r = 0; w.onmessage = (e) => { if (e.data.type === "progress") r = e.data.tried / (e.data.ms / 1000); };
    w.postMessage({ ...BINARY_BENCHMARK, start: 0, stride: 1 });
    await new Promise((ok) => setTimeout(ok, 1300)); w.terminate();
    if (r) { MEASURED = Number(r.toPrecision(2)); set(MEASURED); } else { m.disabled = false; m.textContent = "Could not measure"; }
  } }, MEASURED ? `One core here: ${short(MEASURED)}` : "Measure one core here");
  if (MEASURED) m.setAttribute("aria-pressed", String(get() === MEASURED));
  const row = segs(h, "Hashes a second", RATES, get, set); row.append(m);
  return h("div", { class: "cx-row" }, row, note);
};
let MEASURED = 0;

/** Each kind of proof: where its range comes from, and the command that finds it. */
const JOBS = {
  build: ["Build", (t, o) => Number(t[o.type].buildDifficulty), "struct-build-compute", "[struct-id]"],
  raid: ["Raid", (t, o) => P.raidRange(o.shield), "planet-raid-compute", "[fleet-id]"],
};
async function workPlanner(body, ctx) {
  const { h } = ctx;
  const [types] = await Promise.all([chain(body, h), blockTime()]);
  if (!types) return;
  const list = Object.values(types).sort((a, b) => a.id - b.id);
  const o = { kind: "build", type: "18", shield: 25, rate: 1e6, delay: 5 };
  const draw = keep(body, () => {
    const job = JOBS[o.kind], range = job[1](types, o), plan = P.timedPlan;
    // A short job can cross two delay thresholds in one block. Keep the chosen CLI delay.
    const choices = [0, 7, 5, 3].map((d) => ({ d, ...plan(range, o.rate, d) }));
    const pick = choices.find((p) => p.d === o.delay), first = choices[0];
    const plans = choices.filter((p, i) => !i || p.from > choices[i - 1].from).map((p) => p.from === pick.from ? pick : p);
    const set = (k) => (v) => { o[k] = v; draw(); }, wait = pick.from * P.BLOCK, later = (pick.age - first.age) * P.BLOCK, saved = Math.floor(100 * (1 - pick.busy / first.busy));
    const best = plans.reduce((a, p) => (p.busy < a.busy ? p : a));
    fill(body,
      h("div", { class: "cx-row" }, segs(h, "What the proof is for", Object.entries(JOBS).map(([k, j]) => [k, j[0]]), () => o.kind, set("kind")),
        o.kind === "build" ? h("label", { class: "cx-field" }, h("span", { class: "cx-sr" }, "Struct"), h("select", { "data-k": "type", onchange: (e) => set("type")(e.target.value) }, list.map((t) => h("option", { value: t.id, selected: t.id === o.type }, spaced(t.type)))))
          : o.kind === "raid" ? h("label", { class: "cx-field cx-inline" }, "Their shield", h("input", { "data-k": "shield", type: "number", min: "25", max: "2000", value: String(o.shield), onchange: (e) => set("shield")(Math.min(2000, Math.max(25, Math.round(Number(e.target.value)) || 25))) })) : null),
      rateRow(h, () => o.rate, set("rate")),
      h("div", { class: "cx-sum is-three", "aria-live": "polite" },
        h("div", {}, h("small", {}, "Start hashing"), big(h, pick.d ? span(wait) : "now"), h("small", {}, pick.d ? `${num(pick.from)} blocks into the job` : "when the job starts")),
        h("div", { class: pick.busy > 3600 ? "is-warn" : "" }, h("small", {}, "Mean hashing time"), big(h, span(pick.busy)), h("small", {}, `${short(pick.hashes)} hashes`)),
        h("div", { class: "is-good" }, h("small", {}, "Ready to submit"), big(h, span(pick.age * P.BLOCK)), h("small", {}, `after ${+pick.age.toFixed(1)} blocks on average`))),
      h("p", { class: "cx-say" }, pick.d ? `Waiting ${span(wait)} saves ${saved > 0 ? `about ${saved}%` : "less than 1%"} of the expected hashing time. The proof is ready ${later < 2 ? "at about the same time" : `about ${span(later)} later`}.`
        : best !== pick ? `To save work, start after ${span(best.from * P.BLOCK)}. Then expect to hash for ${span(best.busy)}.` : "Waiting would save nothing here."),
      timeline(h, range, plans, pick, set("delay")),
      copyable(h, `structsd tx structs ${job[2]} ${pick.d ? `-D ${pick.d} ` : ""}--from [key-name] --gas auto --gas-adjustment 1.5 -- ${job[3]}`),
      h("p", { class: "cx-who" }, pick.d ? `-D ${pick.d} makes the worker wait until the target reaches ${4 * pick.d} bits or less. ` : "", `Estimates assume a fresh job, a steady rate and an unchanged range. With --gas auto the CLI waits for a committed opening to simulate. Allow extra time for polling, signing and inclusion in a later block. ${blockTimeLabel()}.`));
  });
  draw();
}

/** Each row shows mean hashing time, time holding a candidate and submission readiness. */
function timeline(h, range, plans, pick, choose) {
  const open = P.firstLegal(range), end = Math.max(...plans.map((p) => p.age), open) * 1.06, pc = (a) => `${(100 * a) / end}%`, secs = end * P.BLOCK;
  const every = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 14400, 28800, 86400].find((t) => secs / t <= 6) || 172800;
  const marks = [0.25, 0.5, 0.75, 0.97].map((f) => Math.round(end * f)).filter((a) => a > open && P.asksAt(a, range) < 1e13);
  return h("div", { class: "cx-time" },
    h("div", { class: "hd" }, h("span", {}, "Mean tries at age"), h("div", {}, marks.map((a, i) => h("span", { class: `n${i}`, style: `left:${pc(a)}` }, short(P.asksAt(a, range))))), h("span", {}, "Hashing")),
    plans.map((p) => { const busy = Math.min(p.busy / P.BLOCK, p.age - p.from), on = p === pick;
      return h("button", { type: "button", "data-k": `d${p.d}`, "aria-pressed": String(on), "aria-label": `Start ${p.d ? `after ${span(p.from * P.BLOCK)}` : "now"}, hash for ${span(p.busy)} on average, ready to submit after ${span(p.age * P.BLOCK)}`, onclick: () => choose(p.d) },
        h("span", {}, p.d ? `After ${span(p.from * P.BLOCK)}` : "Now"),
        h("div", {}, open ? h("em", { style: `width:${pc(open)}` }) : null, h("i", { class: "hold", style: `left:${pc(p.from)};width:${pc(p.age - p.from)}` }), h("i", { class: "busy", style: `left:${pc(p.from)};width:max(4px,${pc(busy)})` }), h("b", { style: `left:${pc(p.age)}` })),
        h("span", {}, span(p.busy))); }),
    h("div", { class: "ax" }, h("span", {}), h("div", {}, Array.from({ length: Math.floor(secs / every) + 1 }, (_, i) => h("span", { style: `left:${pc((i * every) / P.BLOCK)}` }, i ? span(i * every) : "0"))), h("span", {})),
    h("p", { class: "cx-keys" }, h("span", { class: "k-busy" }, "Hashing"), h("span", { class: "k-end" }, "Ready to submit"), ...(open ? [h("span", { class: "k-hold" }, "Holding a candidate until the opening"), h("span", { class: "k-shut" }, `Submission closed for the first ${num(open)} blocks`)] : [])));
}

// ------------------------------------------------------------------ production
async function productionPlanner(body, { h }) {
  const DAYS = 14, start = Math.floor(Date.now() / 864e5), missed = new Set();
  let offset = 0, selected = 0, players = 1, rate = 1e6, d, tick;
  const date = (i, f) => new Date((start + offset + i) * 864e5).toLocaleDateString("en-GB", { timeZone: "UTC", ...f });
  const full = (i) => date(i, { day: "numeric", month: "long" });
  const calendar = h("div"), rates = h("div"), schedule = h("div");
  const picker = h("select", { "data-k": "production-day", onchange: (e) => { selected = offset + Number(e.target.value); estimate(); } });
  const estimate = () => {
    const cost = P.productionTime(d[selected - offset], players, rate);
    tick = productionBudget(h, schedule, cost, selected === offset);
    tick?.();
  };
  const drawRate = () => fill(rates, rateRow(h, () => rate, (v) => { rate = v; drawRate(); estimate(); }));
  const draw = keep(calendar, () => {
    // Keep streaks and missed dates anchored to the start of this example across UTC midnight.
    offset = Math.max(0, Math.floor(Date.now() / 864e5) - start);
    selected = Math.max(selected, offset);
    d = P.production(offset + DAYS, missed).slice(offset);
    const paid = d.findIndex((x) => x.paid), most = Math.max(...d.map((x) => x.ore));
    const row = (label, src, cell) => h("tr", {}, h("th", { scope: "row" }, h("img", { class: "cx-pixel", src, alt: "", width: "24", height: "24" }), label), d.map((x, i) => h("td", { class: x.missed ? "is-missed" : "" }, cell(x, i))));
    const pips = (n, of, done, word) => (n ? h("span", { class: `cx-streak${done ? " is-done" : ""}`, title: done ? word : `Step ${n} of ${of}` }, done ? h("b", {}, word) : `${n}/${of}`) : "");
    fill(calendar,
      h("div", { class: "cx-sum is-three", "aria-live": "polite" },
        h("div", { class: "is-good" }, h("small", {}, "Next gram of Alpha"), big(h, paid < 0 ? "none in 14 days" : date(paid, { day: "numeric", month: "short" }))),
        h("div", {}, h("small", {}, "In the next 14 days"), big(h, `${d.filter((x) => x.paid).length} g`)),
        h("div", { class: most ? "is-warn" : "" }, h("small", {}, "Most ore a raid could take"), big(h, `${most} ore`))),
      h("div", { class: "cx-tablewrap" }, h("table", { class: "cx-days" },
        h("thead", {}, h("tr", {}, h("th", {}, "Day, UTC"), d.map((x, i) => h("th", { scope: "col" }, h("button", { type: "button", "data-k": `day${i}`, "aria-pressed": String(x.missed), "aria-label": `${full(i)}: ${x.missed ? "missed. Press to work it" : "worked. Press to miss it"}`, onclick: () => { x.missed ? missed.delete(offset + i) : missed.add(offset + i); draw(); } }, h("small", {}, date(i, { weekday: "short" })), date(i, { day: "numeric" })))))),
        h("tbody", {}, row("Mine", icon("undiscovered-ore"), (x) => pips(x.mine, 3, x.mined, "+1 ore")), row("Refine", icon("alpha-matter"), (x) => pips(x.refine, 6, x.paid, "+1 g")), row("Stored ore", icon("alpha-ore"), (x) => (x.ore ? h("span", { class: "cx-ore", title: `${x.ore} ore a raid could take` }, x.ore) : h("span", { class: "cx-zero" }, "0")))))),
      h("p", { class: "cx-who" }, d.some((x) => x.missed) ? "A missed day starts both streaks again. " : "Press a day to miss it. ", d.some((x) => x.missed) ? h("button", { type: "button", class: "cx-link", onclick: () => { d.forEach((_, i) => missed.delete(offset + i)); draw(); } }, "Work every day") : null));
    fill(picker, d.map((x, i) => h("option", { value: String(i), selected: offset + i === selected },
      `${i ? full(i) : "Today"} · ${x.mine && x.refine ? "Mine and refine" : x.mine ? "Mine" : x.refine ? "Refine" : "No proofs"}`)));
    estimate();
  });
  fill(body,
    h("p", { class: "cx-who" }, `Each player in this example starts on ${full(0)} with five buried ore and no stored ore.`),
    calendar, h("h3", {}, "What it costs to hash"), rates,
    h("div", { class: "cx-row" },
      h("label", { class: "cx-field cx-inline" }, "Plan for", picker),
      h("label", { class: "cx-field cx-inline" }, "Players you run", h("input", { "data-k": "players", type: "number", min: "1", max: "10000", value: String(players),
        onchange: (e) => { players = Math.min(1e4, Math.max(1, Math.round(Number(e.target.value)) || 1)); e.target.value = String(players); estimate(); } }))),
    schedule);
  drawRate(); draw();
  const timer = setInterval(() => {
    if (!body.isConnected) { clearInterval(timer); return; }
    if (start + offset !== Math.floor(Date.now() / 864e5)) draw();
    else if (selected === offset) tick?.();
  }, 1000);
  return () => clearInterval(timer);
}

/** Reserve the 95th percentile for hashing and a separate ten minutes for transactions. */
function productionBudget(h, schedule, { jobs, mean, p95, capacity }, today) {
  if (!jobs) { fill(schedule, h("p", { class: "cx-verdict" }, "No proofs scheduled for this day.")); return; }
  const spare = P.PRODUCTION_RESERVE, work = p95 < 600 ? Math.ceil(p95) : Math.ceil(p95 / 60) * 60;
  const last = 86400 - work - spare, clock = h("div");
  const duration = (s) => s < 86400 ? span(s) : `${num(s / 86400)} d ${Math.floor(s / 3600) % 24} h ${Math.floor(s / 60) % 60} min`;
  fill(schedule,
    h("p", {}, `${num(jobs)} ${jobs === 1 ? "proof" : "proofs"} · ${duration(mean)} of hashing on average. Allow ${duration(work)} for a 95% chance of finding all proofs at this steady rate.`),
    clock,
    h("p", { class: "cx-who" }, "The plan reserves 10 extra minutes in total for activation, signing and block inclusion. Allow more for many players or slow blocks. Only committed proofs count."));
  let previous;
  return () => {
    const left = today ? 86400 - (Date.now() / 1000) % 86400 : 86400, fits = work + spare <= left;
    const start = last < 0 ? `The 95% budget and reserve exceed a full day. At most ${num(capacity)} ${capacity === 1 ? "player fits" : "players fit"} this schedule.`
      : !fits ? "The 95% budget and reserve no longer fit today."
      : `Start by ${new Date(last * 1000).toISOString().slice(11, last % 60 ? 19 : 16)} UTC.`;
    const text = today ? `${span(left)} left today. ${start}` : start;
    if (text === previous) return;
    previous = text;
    fill(clock, dayBar(h, work, left, spare, today),
      h("p", { class: `cx-verdict${last < 0 ? " is-bad" : !fits ? " is-warn" : ""}` }, text));
  };
}

/** The selected UTC window, with the hashing budget and recommended start time. */
function dayBar(h, work, left, spare, today) {
  const pc = (s) => `${(100 * Math.min(86400, Math.max(0, s))) / 86400}%`, now = 86400 - left, last = 86400 - work - spare, fits = work + spare <= left;
  return h("div", { class: "cx-daybox" }, h("div", { class: "cx-day", role: "img", "aria-label": `${span(left)} left in this window, ${span(work)} hashing budget` },
    h("em", { style: `width:${pc(now)}` }), fits ? h("i", { style: `left:${pc(now)};width:${pc(work)}` }) : work > 86400 - spare ? h("i", { class: "is-over", style: "left:0;width:100%" }) : h("i", { class: "is-over", style: `left:${pc(now)};width:${pc(left)}` }),
    today ? h("b", { style: `left:${pc(now)}` }, h("span", {}, "now")) : null, fits && (last - now) / 86400 > 0.06 ? h("b", { class: "is-last", style: `left:${pc(last)}` }, h("span", {}, "start by")) : null),
    h("div", { class: "cx-scale" }, h("span", {}, "00:00"), h("span", {}, "24:00 UTC")));
}

// ------------------------------------------------------------------ reach
async function reachBoard(body, { h, art }) {
  const [types] = await Promise.all([chain(body, h), blockTime()]);
  if (!types) return;
  const ships = Object.values(types).filter((t) => t.category === "fleet").sort((a, b) => a.id - b.id);
  const o = { me: "11", at: null, to: ["9", "land"] };
  const draw = keep(body, () => {
    const a = types[o.me], from = o.me === "1" ? o.at || o.to[1] : P.homes(a)[0], b = types[o.to[0]], S = P.shots(a, from, b, o.to[1]), hit = P.answer(a, from, b, o.to[1]);
    const A = spaced(a.type), Bn = spaced(b.type), moves = o.me === "1";
    const pic = (t, foe) => [h("img", { class: `cx-pixel${foe ? " is-foe" : ""}`, src: art(t.id), alt: "", width: "64", height: "64" }), h("span", {}, spaced(t.type).replace("High Altitude ", ""))];
    /** How this target stands to you: safe to hit, hits back, a threat you cannot answer, or neither can reach. */
    const stand = (t, lane) => { const src = moves ? lane : from, can = P.shots(a, src, t, lane).length > 0; return can ? (P.answer(a, src, t, lane) ? "back" : "safe") : P.shots(t, lane, a, from).length ? "threat" : "out"; };
    const SAY = { back: "can counter", safe: "cannot counter", threat: "can hit you, and you cannot reach it", out: "neither can reach the other" };
    const list = P.LANES.flatMap((l) => ships.filter((t) => P.homes(t).includes(l)).map((t) => stand(t, l))), now = stand(b, o.to[1]), theirs = P.shots(b, o.to[1], a, from);
    const hurts = (S, t) => S.map((x) => { const n = Math.ceil(Number(t.maxHealth) / x.max); return { x, dmg: `${x.min === x.max ? x.max : `${x.min} to ${x.max}`} of ${t === a ? "your" : "its"} ${t.maxHealth} health`, hits: x.min === x.max ? n : `${n} to ${Math.ceil(Number(t.maxHealth) / x.min)}` }; });
    fill(body,
      h("p", { class: "cx-hint" }, "Compares two ships at full health with both owners online. Guards and planetary defenses are outside this comparison."),
      h("div", { class: "cx-ships", role: "group", "aria-label": "Your ship" }, ships.map((t) => h("button", { type: "button", "data-k": `me${t.id}`, "aria-pressed": String(t.id === o.me), onclick: () => { o.me = t.id; const lane = P.LANES.find((l) => ships.some((x) => P.homes(x).includes(l) && P.shots(t, t.id === "1" ? l : P.homes(t)[0], x, l).length)); if (!P.shots(t, t.id === "1" ? o.to[1] : P.homes(t)[0], types[o.to[0]], o.to[1]).length) o.to = [ships.find((x) => x.id !== "1" && P.homes(x).includes(lane)).id, lane]; draw(); } }, pic(t)))),
      h("p", { class: "cx-verdict" }, `Your ${A} `, h("span", { class: "cx-who" }, moves ? "moves to any ambit, then fires inside it" : `fires from ${from}`)),
      h("div", { class: "cx-lanes" }, P.LANES.map((lane) => {
        const can = P.shots(a, moves ? lane : from, types[2], lane).length > 0, foes = ships.filter((t) => P.homes(t).includes(lane));
        return h("div", { class: `cx-lane ${lane}` }, h("span", { class: "nm" }, lane, h("small", { class: can ? "" : "is-no" }, can ? "In reach" : "Out of reach")), h("div", {}, foes.map((t) => {
          const how = stand(t, lane);
          return h("button", { type: "button", "data-k": `${lane}${t.id}`, class: `is-${how}`, "aria-pressed": String(o.to[0] === t.id && o.to[1] === lane), "aria-label": `${spaced(t.type)} in ${lane}, ${SAY[how]}`, onclick: () => { o.to = [t.id, lane]; draw(); } }, pic(t, true));
        })));
      })),
      h("p", { class: "cx-keys cx-legend" }, ["safe", "back", "threat"].filter((k) => list.includes(k)).map((k) => h("span", { class: `k-${k}` }, { safe: "It cannot counter", back: "It can counter", threat: "It can hit you, and you cannot reach it" }[k]))),
      h("div", { class: "cx-duel", "aria-live": "polite" }, h("p", { class: `cx-verdict${now === "threat" ? " is-bad" : now === "out" ? " is-warn" : ""}` }, S.length ? `${A} hits ${Bn}` : now === "threat" ? `${Bn} hits you, and ${A} cannot reach ${o.to[1]}` : `${A} and ${Bn} cannot reach each other`),
        h("dl", { class: "cx-kv" }, hurts(S, b).map(({ x, dmg, hits }) => [h("dt", {}, x.weapon === "primaryWeapon" ? "Main weapon" : "Second weapon"), h("dd", {}, `${dmg}${x.pierces ? ", through its armour" : ""}. ${hits} hits to destroy it. ${x.charge} charge, so ${+(x.charge * P.BLOCK).toFixed(1)} s between shots`, x.evade ? h("em", {}, ` ${x.evade[0]} in ${x.evade[1]} of these miss: it dodges ${x.control} weapons`) : "")]),
          S.length ? [h("dt", {}, "It hits back"), h("dd", {}, hit ? `${hit} of your ${a.maxHealth} health if it survives to counter` : a.attackCounterable === false ? "Never. Nothing can answer Mobile Artillery's shots" : `No. Its guns do not reach ${moves ? o.to[1] : from}`)] : null,
          theirs.length && !S.length ? hurts(theirs, a).map(({ x, dmg, hits }) => [h("dt", {}, x.weapon === "primaryWeapon" ? "Its main weapon" : "Its second weapon"), h("dd", {}, `${dmg}. ${hits} hits to destroy you`)]) : null,
          now === "threat" ? [h("dt", {}, "Who can reach it"), h("dd", {}, ships.filter((t) => P.homes(t).some((l) => P.shots(t, t.id === "1" ? o.to[1] : l, b, o.to[1]).length)).map((t) => spaced(t.type)).join(", ") || "Nothing you can build")] : null),
        S.length ? h("p", { class: "cx-cmd" }, h("code", {}, `struct-attack [your-${A.toLowerCase().replace(/ /g, "-")}-id] [their-${Bn.toLowerCase().replace(/ /g, "-")}-id] ${S[0].weapon}`), h("a", { href: "/reference/commands/combat#struct-attack" }, "How to send it")) : null));
  });
  draw();
}

// ------------------------------------------------------------------ galaxy
const watts = (mw) => `${unitsText(mw * 1000n)} W`;
async function entryStation(id) {
  if (!id) return { count: 0n, distributed: 0n, each: 0n, joining: 0n };
  const { Substation: s, gridAttributes } = await lcd(`/structs/substation/${id}`);
  if (s?.id !== id) throw new Error("Wrong substation");
  return P.stationPower(gridAttributes, !!(s.deletionPending || s.deletion_pending));
}

async function galaxy(body, { h, snap, onChange }, host) {
  fill(body, h("p", {}, "Reading every guild"));
  const read = async () => {
    const guilds = await pages("/structs/guild", "Guild");
    const ids = new Set(guilds.map((g) => g.entrySubstationId).filter(Boolean));
    const stations = new Map(await Promise.all([...ids].map(async (id) => [id, await entryStation(id)])));
    return { guilds, stations };
  };
  let rows, height, distributed = 0n, connections = 0n;
  try {
    const [block, dir] = await Promise.all([snapshot(read), fetch(`${CONFIG.guildApi}/guild/directory`, { credentials: "omit", signal: AbortSignal.timeout(20000) }).then((r) => r.ok ? r.json() : null).catch(() => null)]);
    height = block.height;
    const { guilds, stations } = block.data;
    for (const s of stations.values()) { distributed += s.distributed; connections += s.count; }
    const named = new Map((dir?.data || []).map((d) => [d.guild_id, d]));
    rows = guilds.map((g) => {
      const s = stations.get(g.entrySubstationId), info = named.get(g.id);
      return { id: g.id, name: info?.name || g.name || `Guild ${g.id}`, members: /^\d+$/.test(info?.members) ? Number(info.members) : null,
        count: s?.count || 0n, each: s?.count ? s.each : 0n };
    });
  } catch { fill(body, h("p", {}, "The network did not answer. Reload to try again.")); return; }
  rows.sort((a, b) => Number(b.each - a.each || b.count - a.count));
  const limit = Number(host.dataset.limit) || Infinity, top = Number(rows[0]?.each || 1n);
  let all = rows.length <= limit;
  const pageOf = Object.fromEntries([...document.querySelectorAll(".cx-article table a[href]")].filter((a) => !/^http/.test(a.getAttribute("href"))).map((a) => [a.closest("tr")?.querySelector("code")?.textContent, a.getAttribute("href")]));
  const draw = () => {
    const mine = snap()?.player?.Player?.guildId;
    const largest = new Set([...rows].sort((a, b) => Number(b.count - a.count)).slice(0, limit).map((r) => r.id));
    const show = all ? rows : rows.filter((r) => largest.has(r.id) || r.id === mine);
    fill(body,
      h("div", { class: "cx-sum is-three is-list" },
        h("div", {}, h("small", {}, "Connections"), h("b", {}, connections.toLocaleString("en-US"))),
        h("div", {}, h("small", {}, "Power shared"), h("b", {}, watts(distributed))),
        h("div", {}, h("small", {}, "Block"), h("b", {}, num(height)))),
      all ? null : h("p", {}, "Showing the busiest entry stations and your guild."),
      h("div", { class: "cx-guilds", role: "table", "aria-label": "Power by guild" },
        h("div", { class: "hd", role: "row" }, h("span", { role: "columnheader" }, "Guild"), h("span", { role: "columnheader" }, "Members"), h("span", { role: "columnheader" }), h("span", { role: "columnheader" }, "Per connection")),
        show.map((r) => h("div", { role: "row", class: r.id === mine ? "is-you" : "" },
          h("span", { role: "cell", style: "white-space:normal;overflow-wrap:anywhere" }, pageOf[r.id] ? h("a", { href: pageOf[r.id] }, r.name) : r.name, " ", h("small", {}, r.id === mine ? "yours" : r.id, ` · ${r.count} connection${r.count === 1n ? "" : "s"}`)),
          h("span", { role: "cell" }, r.members === null ? "—" : num(r.members)),
          h("span", { role: "cell", class: "tr" }, r.each ? h("i", { style: `width:${100 * Number(r.each) / top}%` }) : null),
          h("span", { role: "cell", style: "overflow-wrap:anywhere" }, r.count ? watts(r.each) : "—")))),
      all ? null : h("p", {}, h("button", { type: "button", class: "cx-link", onclick: () => { all = true; draw(); } }, `Show all ${rows.length}`)),
      h("p", { class: "cx-who" }, "Each share goes to a current connection at the guild’s entry substation. Depots count too. Shared stations count once in the totals. Member counts come from the guild directory. A new connection can lower the share or leave it at the cap. ", location.pathname.startsWith("/guilds") ? null : h("a", { href: "/guilds/" }, "Meet the guilds")));
  };
  draw(); onChange(draw);
}

// ------------------------------------------------------------------ one guild
async function guild(body, { h, snap, onChange }, host) {
  const id = host.dataset.guild;
  fill(body, h("p", {}, "Reading the guild"));
  let G, S, minimum;
  try {
    ({ data: { G, S } } = await snapshot(async () => {
      const { Guild: G } = await lcd(`/structs/guild/${id}`);
      if (G?.id !== id) throw new Error("Wrong guild");
      return { G, S: await entryStation(G.entrySubstationId) };
    }));
    minimum = uint(G.joinInfusionMinimum);
  } catch { fill(body, h("p", { class: "cx-verdict is-warn" }, "The network did not answer"), h("p", {}, "Reload to try again.")); return; }
  const draw = () => {
    const player = snap(), connected = !!G.entrySubstationId && player?.player.Player.substationId === G.entrySubstationId;
    const share = connected ? S.each : S.joining;
    let forecast;
    if (player && !S.closing) {
      const g = player.player.gridAttributes, uses = uint(g.load) + uint(g.structsLoad);
      const after = uint(player.effectivePower.diversity.usablePrimaryCapacity) + share;
      forecast = `${watts(after)} against ${watts(uses)} of load. ${after >= uses ? "Online" : "Offline"} if your own power and load stay the same.`;
    }
    fill(body,
      h("p", { class: `cx-verdict${share >= 1075000n ? "" : " is-warn"}` }, S.closing ? "The entry substation is closing." : !G.entrySubstationId ? "No entry substation." : `${watts(share)} ${connected ? "on your connection" : "for a new connection"}.`),
      h("dl", { class: "cx-kv" },
        h("dt", {}, "Connections including depots"), h("dd", {}, S.count.toLocaleString("en-US")),
        h("dt", {}, "Current share per connection"), h("dd", {}, S.count ? watts(S.each) : "—"),
        h("dt", {}, "Direct join"), h("dd", {}, minimum ? `At least ${unitsText(minimum)} Alpha in eligible infusions` : "No minimum stake"),
        G.joinByRankPurchaseEnabled ? [h("dt", {}, "Or buy a rank"), h("dd", {}, "Yes, in its token")] : null,
        forecast ? [h("dt", {}, connected ? "On this grid" : "If you moved here"), h("dd", {}, forecast)] : null));
  };
  draw(); onChange(draw);
}
