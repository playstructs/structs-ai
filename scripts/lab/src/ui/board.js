// The console board: a steel frame holding a row of readings and then sections. Home, Industry,
// War, Vault and Guild are all drawn with it, so a number sits in the same place on every screen.

import { el } from "../core.js";
import { dailySeconds } from "../engine.js";

export const icon = (n) => el("img", { src: `/assets/sui/img/sui/icon/icon-${n}.png`, alt: "", width: "24", height: "24" });
/** A time left, in the units you would plan with: "3 h 08 min", "4 min 09 s". */
export const clock = (s) => { s = Math.max(0, Math.round(s)); const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d} d ${h} h` : h ? `${h} h ${String(m).padStart(2, "0")} min` : m ? `${m} min ${String(s % 60).padStart(2, "0")} s` : `${s} s`; };
export const gauge = (f, cls = "") => el("i", { class: `sit-bar ${cls}`.trim() }, el("i", { style: `width:${Math.min(100, Math.max(0, 100 * (f || 0)))}%` }));
/** The days of a daily job: one pip for each, lit when it is done. */
export const steps = (day) => el("i", { class: "sit-pips is-days", role: "img", "aria-label": `${day.done} of ${day.of} steps done` }, ...Array.from({ length: day.of }, (_, i) => el("i", { class: i < day.done ? "on" : i === day.done && !day.solved ? "is-now" : "" })));
/** Leave room for three average searches, and at least fifteen minutes. */
export function closes(day) {
  const left = (day.ends - Date.now()) / 1000;
  return { text: left > 0 ? `Closes in ${clock(left)}${day.done ? `, or ${day.done} step${day.done === 1 ? " is" : "s are"} lost` : ""}` : "The day has just changed", tone: left < Math.max(900, 3 * dailySeconds(day)) ? "bad" : left < 6 * 3600 ? "warn" : "", left };
}
/** Guild-sized power, in the unit it reads in: 100.4 MW, 9,097 W. */
export const bigWatts = (mw) => { const w = Number(mw || 0) / 1000; return Math.abs(w) >= 1e6 ? `${(w / 1e6).toLocaleString("en-US", { maximumFractionDigits: 1 })} MW` : `${Math.floor(w).toLocaleString("en-US")} W`; };
/** One reading: what it is, the figure, a bar if it has one, and what the figure means. tone: good, warn, bad. */
export const reading = (ic, label, value, note = "", tone = "", bar = null) => el("div", { class: `sit-read ${tone ? `is-${tone}` : ""}`.trim() },
  el("small", {}, icon(ic), label), el("b", {}, value), bar, note ? el("small", {}, note) : null);
export const readings = (...r) => el("div", { class: "sit-reads", style: `--n:${r.filter(Boolean).length}` }, r.filter(Boolean));
/** A part of the board, under a rule: its name, a quiet note beside it, and what it holds. */
export const part = (title, note, ...kids) => el("section", { class: "sit-part" }, title ? el("h3", { class: "sit-cap" }, title, note ? el("span", {}, " ", note) : null) : null, ...kids.flat(Infinity).filter((k) => k != null && k !== false));
/**
 * A page that is one frame: paged("bank")(nav, ...kids) draws the local nav above and the rest
 * inside the steel. Anything appended later goes inside too.
 */
export const paged = (cls) => (...kids) => {
  const all = kids.flat(Infinity).filter((k) => k != null && k !== false), nav = all[0]?.classList?.contains("part-localnav") ? all.shift() : null;
  const inner = el("div", { class: `page ${cls}` }, all), outer = el("div", { class: "sui-scope" }, nav, inner);
  outer.append = (...more) => inner.append(...more);
  return outer;
};
/** Watts short, rounded up: a shortfall must never look smaller than it is. */
export const shortBy = (mw) => `${Math.ceil(Math.max(0, Number(mw)) / 1000).toLocaleString("en-US")} W`;
export const board = (label, ...kids) => el("section", { class: "sit", "aria-label": label }, ...kids.flat(Infinity).filter(Boolean));

/** Clocks that count down on the page: each { at, paint } is repainted every second until its node leaves. */
export function ticking(node, paint) {
  paint();
  const t = setInterval(() => { if (!node.isConnected) { if (++ticking.gone[t] > 5) clearInterval(t); return; } paint(); }, 1000);
  ticking.gone[t] = 0;
  return node;
}
ticking.gone = {};
