// SUI parts, ported from develop/ui/examples/sui-kit.js onto the Lab's `el`: card, row,
// button, badge, icon and stateBlock. SUI's markup contracts live here once. Every part is
// drawn inside a `.sui-scope` region, where the Lab hands SUI's look back (see lab.html).

import { el } from "../core.js";

/** A Structicons glyph. Only icons use <i>: structicons.css sets its font on every <i>. */
export const icon = (name, size = "sm", label = "") => el("i", { class: `sui-icon sui-icon-${size} ${name}`, "aria-hidden": label ? null : "true", role: label ? "img" : null, "aria-label": label || null });

/** A labelled box: SUI's data card, its header an H3 unless told otherwise. */
export function card(title, kids = [], { theme = "player", level = 3, cls = "" } = {}) {
  return el("section", { class: `sui-data-card sui-theme-${theme} part-card ${cls}`.trim() },
    title ? el(`h${level}`, { class: "sui-data-card-header part-card-head" }, title) : null,
    el("div", { class: "sui-data-card-body" }, kids));
}

/** Label and value: plain text, no inset, no stop (L0 11). */
export function row(label, value, valueClass = "") {
  return el("div", { class: "sui-data-card-row part-row" }, el("span", { class: "sui-text-label part-row-label" }, label), el("span", { class: `sui-num ${valueClass}`.trim() }, value));
}

/**
 * A button. mod: "primary" (filled: recommended, one per frame), "secondary" or
 * "destructive". `name` overrides the accessible name (▲ wording); `reason` dashes it as
 * unavailable, keeps its stop, and describes it by the reason under it.
 */
export function button(text, { mod = "secondary", onClick, iconName = "", name = "", reason = "", type = "button", cls = "", haspopup = null, describedby = "" } = {}) {
  const rid = reason ? `why-${Math.random().toString(36).slice(2, 9)}` : "";
  const b = el("button", {
    type, class: `sui-screen-btn sui-mod-${mod} part-btn ${reason ? "is-unavailable" : ""} ${cls}`.trim(),
    "aria-label": name && name !== text ? name : null, "aria-disabled": reason ? "true" : null,
    "aria-describedby": [rid, describedby].filter(Boolean).join(" ") || null, "aria-haspopup": haspopup,
    onclick: (e) => { if (b.getAttribute("aria-disabled") === "true") { e.preventDefault(); b.dispatchEvent(new CustomEvent("unavailable", { bubbles: true })); return; } onClick?.(e); },
  }, iconName ? icon(iconName) : null, el("span", {}, text));
  if (!reason) return b;
  return el("span", { class: "part-btn-wrap" }, b, el("span", { class: "part-why", id: rid }, reason));
}

/** A badge. SUI has four: default, warning, destructive, solid. */
export function badge(text, mod = "default") {
  if (!["default", "warning", "destructive", "solid"].includes(mod)) mod = "default";
  return el("span", { class: `sui-badge sui-mod-${mod} part-badge` }, text);
}

/** One state component for loading, empty, info, warning and error (needs sui-patch.css). */
const STATE = {
  loading: { mod: "sui-mod-secondary", icon: "icon-in-progress" },
  empty: { mod: "sui-mod-secondary", icon: "icon-info" },
  info: { mod: "sui-mod-primary", icon: "icon-info" },
  warning: { mod: "sui-mod-warning", icon: "icon-alert" },
  error: { mod: "sui-mod-destructive", icon: "icon-alert" },
};
export function stateBlock(kind, ...text) {
  const k = STATE[kind] || STATE.info;
  return el("div", { class: `sui-message-inline-alert ${k.mod} part-state` }, icon(k.icon, "md"), el("div", { class: "sui-message-inline-alert-text" }, el("span", {}, ...text)));
}
