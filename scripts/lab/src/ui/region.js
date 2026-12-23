// Regions: a disclosure (shows its region in place), tabs (the panel changes in place and
// focus stays on the tab), and a table whose rows become cards at 320 px and 200% zoom.

import { el } from "../core.js";

let SEQ = 0;
const uid = (p) => `${p}${++SEQ}`;

/** disclosure(label, kids, { open }) → node. A button, ▸ closed or ▾ open, that shows its region in place. */
export function disclosure(label, kids = [], { open = false, onToggle } = {}) {
  const rid = uid("dr");
  const mark = el("span", { "aria-hidden": "true" }, open ? "▾ " : "▸ ");
  const b = el("button", { type: "button", class: "part-disc-btn", "aria-expanded": String(open), "aria-controls": rid }, mark, label);
  const panel = el("div", { id: rid, class: "part-disc-panel", hidden: !open }, typeof kids === "function" ? [] : kids);
  let filled = typeof kids !== "function";
  b.addEventListener("click", () => {
    const now = b.getAttribute("aria-expanded") !== "true";
    if (now && !filled) { panel.replaceChildren(...[].concat(kids())); filled = true; }
    b.setAttribute("aria-expanded", String(now)); mark.textContent = now ? "▾ " : "▸ "; panel.hidden = !now; onToggle?.(now);
  });
  return el("div", { class: "part-disc" }, b, panel);
}

/**
 * tabs(items: [{ label, render() }], { on, label }) → node. In-page tabs on a line: arrows move
 * between tabs, Home and End jump, the selected tab's panel holds every part under it.
 */
export function tabs(items, { on = 0, label = "Sections" } = {}) {
  const ids = items.map(() => [uid("t"), uid("tp")]);
  const list = el("div", { class: "part-tabs", role: "tablist", "aria-label": label });
  const panel = el("div", { class: "part-tabpanel", role: "tabpanel", tabindex: "0" });
  const btns = items.map((it, i) => el("button", { type: "button", role: "tab", id: ids[i][0], class: "part-tab", onclick: () => select(i) }, it.label));
  function select(i, focus = false) {
    on = i;
    btns.forEach((b, j) => { b.setAttribute("aria-selected", String(j === i)); b.tabIndex = j === i ? 0 : -1; if (j === i) b.setAttribute("aria-controls", ids[i][1]); else b.removeAttribute("aria-controls"); });
    panel.id = ids[i][1]; panel.setAttribute("aria-labelledby", ids[i][0]);
    panel.replaceChildren(...[].concat(items[i].render()));
    if (focus) btns[i].focus();
  }
  list.addEventListener("keydown", (e) => {
    const n = btns.length, k = { ArrowRight: on + 1, ArrowLeft: on - 1, Home: 0, End: n - 1 }[e.key];
    if (k === undefined) return;
    e.preventDefault(); select((k + n) % n, true);
  });
  list.append(...btns);
  select(on);
  return el("div", { class: "part-tabs-wrap" }, list, panel);
}

/**
 * dataTable({ caption, cols, rows }) → node. rows are arrays of cells (text or nodes), one per
 * column. A name that opens a page is a link with its own stop; a row action is named with its
 * row. Under 600 px of room (a phone, 320 px, 200% zoom) each row becomes a card.
 */
export function dataTable({ caption, cols, rows }) {
  return el("div", { class: "part-table" },
    el("table", {}, caption ? el("caption", {}, caption) : null,
      el("thead", {}, el("tr", {}, cols.map((c) => el("th", { scope: "col" }, c)))),
      el("tbody", {}, rows.map((r) => el("tr", {}, r.map((c, i) => el(i === 0 ? "th" : "td", { scope: i === 0 ? "row" : null, "data-label": cols[i] || "" }, c)))))));
}
