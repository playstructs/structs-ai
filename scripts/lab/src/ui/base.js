// Small DOM helpers every area uses: ID links, key-value lists, tables, cards, buttons,
// screen-reader announcements and toasts.

import { $, el, pretty } from "../core.js";

// idLink opens the Inspector, which lives in main.js; main registers it here so the
// modules do not import each other.
let INSPECT = () => {};
export function onInspect(fn) { INSPECT = fn; }

export const ID_RE = /(?<![\d-])\b(\d{1,2}-\d+)\b(?![-\d])/g;
export function idLink(id) { return el("button", { class: "id", type: "button", title: id.length > 40 ? id : null, onclick: () => INSPECT(id) }, id.length > 40 ? `${id.slice(0, 8)}…${id.slice(-6)}` : id); }
/** Text with every N-M id turned into an Inspector link. */
export function linkify(text) {
  const s = String(text ?? ""), out = [];
  let last = 0;
  for (const m of s.matchAll(ID_RE)) { out.push(s.slice(last, m.index)); out.push(idLink(m[1])); last = m.index + m[0].length; }
  out.push(s.slice(last));
  return out;
}
export function kv(obj) {
  const dl = el("dl", { class: "kv" });
  for (const [k, v] of Object.entries(obj)) dl.append(el("dt", {}, k), el("dd", {}, v));
  return dl;
}
export function table(head, rows) {
  return el("div", { class: "tablewrap" }, el("table", {}, el("thead", {}, el("tr", {}, head.map((h) => el("th", {}, h)))), el("tbody", {}, rows.map((r) => el("tr", {}, r.map((c, i) => el("td", { "data-label": typeof head[i] === "string" ? head[i] : "" }, c)))))));
}
/** Rows of unknown shape (undocumented Guild API responses): show every column, link IDs. */
export function rowsTable(rows, prefer = []) {
  if (!Array.isArray(rows) || !rows.length) return el("p", { class: "hint" }, "Nothing here yet.");
  const cols = [...new Set([...prefer.filter((c) => c in rows[0]), ...Object.keys(rows[0])])].filter((c) => typeof rows[0][c] !== "object" || rows[0][c] === null).slice(0, 8);
  return table(cols, rows.map((r) => cols.map((c) => linkify(r[c] ?? ""))));
}
export function rawBlock(label, path, data) {
  return el("details", { class: "raw" }, el("summary", {}, label), el("p", { class: "raw-path" }, el("code", {}, path)), el("pre", {}, pretty(data)));
}
export function card(title, color, ...kids) { return el("section", { class: `card ${color || ""}` }, el("h3", { class: "label" }, title), ...kids); }
export const set = (n, ...kids) => { n.replaceChildren(); return put(n, ...kids); };
export const put = (n, ...kids) => { n.append(...kids.flat(Infinity).filter((k) => k != null && k !== false)); return n; };
export const btn = (text, onclick, cls = "") => el("button", { class: `btn ${cls}`, type: "button", onclick }, text);
/** Tell screen readers about a result without moving focus. */
export function announce(text) { const l = $("#lab-live"); if (l) { l.textContent = ""; setTimeout(() => { l.textContent = text; }, 50); } }
export function toast(node) {
  const t = $("#lab-toast");
  if (!t) return;
  const item = el("div", { class: "toast-item" }, node, btn("×", () => item.remove()));
  t.append(item);
  setTimeout(() => item.remove(), 12000);
}
