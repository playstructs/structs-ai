// What the officer and operator walkthroughs share: their local nav, the viewer switch, a
// dialog that holds a walkthrough decision, and the page's result line. Walkthrough pages are
// drawn from src/demo/*.js inside one demoFrame, run with demo mode on, and sign through the
// walkthrough wallet only (ui/demosign.js). Nothing here imports signing code.

import { el } from "../core.js";
import { localNav } from "../ui/nav.js";
import { radios } from "../ui/form.js";
import { openDialog } from "../ui/dialog.js";
const fill = (n, ...kids) => n.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));

/** The guild walkthroughs, one per board. */
export const GUILD_WALKS = [
  { label: "Members and requests", href: "#guild/officer" },
  { label: "Settings", href: "#guild/officer-settings" },
  { label: "Ranks", href: "#guild/officer-ranks" },
  { label: "Bank", href: "#guild/bank-officer" },
  { label: "Guild power", href: "#guild/power-officer" },
  { label: "As a removed member", href: "#guild/removed" },
];
/** The operator board's pages: the live operator of one, then the fifty-player walkthrough. */
export const OPERATOR_NAV = [
  { label: "Operator", href: "#operator" },
  { label: "Example: 50 players", href: "#operator/players" },
];
/** The example's own pages. */
export const OPERATOR_WALKS = [
  { label: "The players", href: "#operator/players" },
  { label: "Who can act", href: "#operator/who-can-act" },
  { label: "Rename them", href: "#operator/rename" },
];
export const walkNav = (cur, items = GUILD_WALKS, name = "Officer walkthroughs") => localNav(name, items, cur);

/** Set a decision's answers and keep them as its own, so a rejection or Back redraws them. */
export const setAnswers = (dec, list) => { dec.opts.answers = list; dec.answers(list); };

/** "See it as": the viewer the sample is drawn for. */
export function viewerSwitch({ value, items, onChange }) {
  return radios({ legend: "See it as", items, value, onChange }).node;
}

/** The page's result line: a landing told on the page after its dialog closes; it takes focus. */
export function resultSlot() {
  const node = el("div", { class: "part-dec-status" });
  return {
    node,
    say(text, kids = []) {
      const line = el("p", { class: "part-status is-result", tabindex: "-1" }, text);
      fill(node, line, ...kids);
      line.focus();
      return line;
    },
    polite(text) { fill(node, el("p", { class: "part-status is-late", role: "status" }, text)); },
    clear() { fill(node); },
  };
}

/**
 * A dialog that holds a walkthrough: build(close) returns its body. close(focusTo) closes it;
 * its opener gets focus back unless a result line is named.
 */
export function walkDialog({ title, opener, build, onDismiss }) {
  let d = null;
  const close = (to) => d?.close(to);
  d = openDialog({ title, opener, cls: "walk-dlg", onDismiss: onDismiss || (() => close()), body: [] });
  fill(d.body, ...[].concat(build(close)).filter(Boolean));
  return d;
}

/** A plain button that opens a dialog and says so. */
export const dialogButton = (text, onClick, { mod = "secondary", danger = false, name = "" } = {}) =>
  el("button", { type: "button", class: `sui-screen-btn sui-mod-${danger ? "destructive" : mod} part-btn`, "aria-haspopup": "dialog", "aria-label": name || (danger ? `${text}, opens a destructive decision` : null), onclick: (e) => onClick(e.currentTarget) },
    danger ? el("span", { "aria-hidden": "true" }, "▲\u00a0") : null, text);
