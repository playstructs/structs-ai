// A modal dialog: named by its title (an H2: the page keeps its one H1); the page behind it is inert; Tab stays inside; Escape
// is its dismiss answer; on close, focus returns to its opener unless the caller names
// where it goes (a landing's result line, a wait's status).

import { el } from "../core.js";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * openDialog({ title, body, onDismiss, cls }) → { node, body, close(focusTo?) }.
 * title becomes the H2 that names the dialog and takes focus on open. onDismiss runs on
 * Escape (default: close). The opener is whatever had focus when it opened.
 */
export function openDialog({ title, body = [], onDismiss, cls = "", opener = document.activeElement } = {}) {
  const hid = `dlg-${Math.random().toString(36).slice(2, 9)}`;
  const h1 = el("h2", { id: hid, class: "part-dlg-title", tabindex: "-1" }, title);
  const inner = el("div", { class: "part-dlg-body" }, body);
  const node = el("dialog", { class: `part-dlg sui-scope ${cls}`.trim(), "aria-labelledby": hid, "aria-modal": "true" }, h1, inner);
  let open = true;
  // Everything else on the page goes inert while the dialog is open (showModal does this for
  // the top layer; this also covers browsers and assistive tech that read the DOM order).
  const others = [...document.body.children].filter((n) => n !== node && !n.inert);
  node.addEventListener("cancel", (e) => { e.preventDefault(); if (onDismiss) onDismiss(); else close(); });
  node.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const f = [...node.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent !== null || x === document.activeElement);
    if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === h1)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  document.body.append(node);
  others.forEach((n) => { n.inert = true; });
  node.showModal();
  h1.focus();
  function close(focusTo) {
    if (!open) return;
    open = false;
    others.forEach((n) => { n.inert = false; });
    node.close();
    node.remove();
    const to = typeof focusTo === "function" ? focusTo() : focusTo;
    const target = to?.isConnected ? to : opener?.isConnected ? opener : null;
    if (target) { if (!target.matches(FOCUSABLE) && !target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1"); target.focus(); }
  }
  return { node, body: inner, title: h1, close, get open() { return open; } };
}

/**
 * ask({ title, text, keep, act, danger, undoNone, opener }) → Promise<boolean>. A small
 * decision in a dialog, in place of window.confirm(): the answer that does nothing comes
 * first and is recommended; the act sits last, ▲ after a divider when danger, said in words
 * (DZ_SAY). Escape answers keep.
 */
export function ask({ title, text = [], keep = "Not now", act, danger = false, undoNone = false, opener = document.activeElement } = {}) {
  return new Promise((resolve) => {
    let d = null;
    const done = (ok) => { if (!d?.open) return; d.close(); resolve(ok); };
    const name = danger ? `${act}, ${undoNone ? "cannot be undone" : "destructive"}` : null;
    d = openDialog({
      title, opener, onDismiss: () => done(false),
      body: [
        ...[].concat(text).map((t) => (typeof t === "string" ? el("p", {}, t) : t)),
        el("div", { class: "part-answers" },
          el("button", { type: "button", class: "sui-screen-btn sui-mod-primary part-btn is-rec", onclick: () => done(false) }, keep),
          danger ? el("hr", { class: "part-divider" }) : null,
          el("button", { type: "button", class: `sui-screen-btn sui-mod-${danger ? "destructive" : "secondary"} part-btn`, "aria-label": name, onclick: () => done(true) },
            danger ? el("span", { "aria-hidden": "true" }, "▲\u00a0") : null, act)),
      ],
    });
  });
}
