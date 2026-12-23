// A decision: every signed act, with its preview. The parts follow L0 and gen.py's rules:
// - Cells read Costs, What changes, Other players, Undo; Other players is left out when nobody is affected.
// - The answer that signs nothing comes first; ▲ sits last after a divider, never takes
//   initial focus, and is said in words (DZ_RULE, DZ_SAY); each ▲ answer of a decision
//   with more than one signed answer gets its own group, H3 and preview (ALT_RULE).
// - The recommended answer follows the decision's kind (L0 6).
// - Status lines: result (takes focus, not live), wait and late (polite), warn ("Before you
//   sign", read as the signing answers' description), meta (small, silent).
// - What must come first (FIRST) goes before the decision, which is folded under it until then.
// - Focus by outcome (FOCUS_RULE): landed, the result line; refused, the reason, then the
//   recovery, then the way back; rejected, the rejection line, then the decision's first
//   control as before the wallet; a partial landing, its line, then the next transaction's answer.

import { el } from "../core.js";
import { cellPlan, orderAnswers, recommended, dzName, signWords, ONE_TX_STEPS, DZ } from "./rules.js";
import { tracker as makeTracker } from "./tracker.js";
import { signAndSend } from "./sign.js";

let SEQ = 0;
const uid = (p) => `${p}${++SEQ}`;

/** A preview: the four cells as a description list, read before the answers. */
export function cellsList(cells, { quiet = false, costsId = "" } = {}) {
  return el("dl", { class: "part-cells" }, cellPlan(cells, { quiet }).map((c) =>
    el("div", { class: `part-cell is-${c.span}`, "data-k": c.keys.join(","), id: c.keys.includes("costs") ? costsId || null : null },
      el("dt", {}, c.name), el("dd", {}, [].concat(c.value).flatMap((v, i) => (i ? [el("br"), v] : [v]))))));
}

/** What has to happen before a decision can start, with its button; href may be a function that opens a sheet in place. "Refine ore first: your vault is empty" reads as a button and its reason. */
export function firstLink(text, href) {
  const [act, why] = text.split(": ");
  return el("div", { class: "part-first" }, why ? el("p", {}, `${why.charAt(0).toUpperCase()}${why.slice(1)}.`) : null,
    el("button", { type: "button", class: "btn primary", onclick: typeof href === "function" ? href : () => { location.hash = href; } }, act));
}

/**
 * decision(opts) → the decision's API. opts:
 *   label    small label above the question ("Choice", "Infuse")
 *   q        the question, the region's H2
 *   why      a line under the question
 *   warn     the "Before you sign" warning
 *   cells    { costs, takes, others, undo }; quiet merges Costs and Others
 *   kind     safe | grant | destructive | policy | undo-none | agent | withdraw-own | others-assets
 *   kids     inputs drawn between the preview and the answers (fields, radios)
 *   stop     why it cannot go ahead at all yet, in amber above the preview: a string or nodes
 *   first    { text, href }: what has to come first. The decision is then folded under it, since it cannot be signed yet
 *   steps    tracker steps (default Choose › Wallet › Lands)
 *   answers  [{ label, signs, danger, opens, href, run(dec, button), msgs(), summary(),
 *               check(), onLanded(res, dec), unavailable, group, cells, rec }]
 * Returns { node, region, status, track, answers, wait, landed, refused, rejected, partial, notnow, busy, reset }.
 */
export function decision(opts) {
  const o = { kind: "safe", steps: ONE_TX_STEPS, ...opts };
  const hid = uid("dq"), warnId = uid("dw"), costsId = uid("dc");
  const h2 = el("h3", { id: hid, class: "part-dec-q", tabindex: "-1" }, o.q);
  const trk = makeTracker(o.steps);
  const statusSlot = el("div", { class: "part-dec-status" });
  const warnSlot = el("div", {});
  const cellsSlot = el("div", {});
  const kidsSlot = el("div", { class: "part-dec-kids" }, o.kids || []);
  const answersSlot = el("div", { class: "part-dec-answers" });
  const metaSlot = el("div", {});
  const region = el("section", { class: "part-dec sui-scope", role: "region", "aria-labelledby": hid },
    o.label ? el("p", { class: `part-dec-label${o.label.toLowerCase() === document.querySelector(".area-title")?.textContent.toLowerCase() ? " sr-only" : ""}` }, o.label) : null, trk.node, h2, statusSlot,
    o.why ? el("p", { class: "part-dec-why" }, o.why) : null, warnSlot, ...(o.kidsFirst ? [kidsSlot, cellsSlot] : [cellsSlot, kidsSlot]), answersSlot, metaSlot);
  const node = el("div", { class: "part-dec-wrap" }, o.first ? [firstLink(o.first.text, o.first.href), el("details", {}, el("summary", {}, "What this will ask you"), region)] : region);

  let current = o.answers || [];
  let quiet = false;
  const api = { node, region, h2, opts: o, track: (s, f) => trk.set(s, f) };

  function drawPreview(show) {
    warnSlot.replaceChildren(show && o.stop ? el("p", { class: "part-status is-warn" }, ...[].concat(o.stop)) : "", show && o.warn ? el("p", { class: "part-status is-warn", id: warnId }, el("strong", {}, "Before you sign: "), o.warn) : "");
    cellsSlot.replaceChildren(show && o.cells ? cellsList(o.cells, { quiet: o.quiet, costsId }) : "");
  }
  const undoNone = () => /^none\b/i.test(String(o.cells?.undo || ""));

  function answerNode(a, isRec) {
    if (a.href) return a.back
      ? el("a", { class: `part-link part-back ${isRec ? "is-rec" : ""}`, href: a.href }, el("span", { "aria-hidden": "true" }, "‹\u00a0"), a.label)
      : el("a", { class: `part-link ${isRec ? "is-rec" : ""}`, href: a.href }, a.label, el("span", { "aria-hidden": "true" }, "\u00a0→"));
    const signs = !!(a.signs || a.msgs);
    const text = signs && !a.keepLabel ? signWords(o.kind, a.label) : a.label;
    const name = dzName(text, { danger: a.danger, signs, undoNone: a.undoNone ?? undoNone(), opens: a.opens });
    const rid = a.unavailable ? uid("why") : "";
    const describedby = [signs && o.warn && !a.danger ? warnId : "", signs && o.cells ? costsId : "", a.danger && o.warn ? warnId : "", rid].filter(Boolean).join(" ");
    const b = el("button", {
      type: "button", class: `sui-screen-btn sui-mod-${a.danger ? "destructive" : isRec ? "primary" : "secondary"} part-btn ${isRec ? "is-rec" : a.notnow ? "is-plain" : ""} ${a.unavailable ? "is-unavailable" : ""}`.trim(),
      "aria-label": name !== text ? name : null, "aria-describedby": describedby || null, "aria-disabled": a.unavailable ? "true" : null,
      "aria-haspopup": a.opens === "dialog" ? "dialog" : null,
    }, a.danger ? el("span", { "aria-hidden": "true" }, `${DZ} `) : null, text);
    b.addEventListener("click", () => press(a, b));
    if (!a.unavailable) return b;
    return el("span", { class: "part-btn-wrap" }, b, el("span", { class: "part-why", id: rid }, a.unavailable));
  }

  function drawAnswers(list) {
    current = list;
    const rec = recommended(o.kind, list);
    const { main, groups } = orderAnswers(list);
    answersSlot.replaceChildren(
      el("div", { class: "part-answers" }, main.map((a) => (a === "divider" ? el("hr", { class: "part-divider" }) : answerNode(a, a === rec)))),
      ...groups.map((g) => {
        const gid = uid("dg");
        return el("div", { class: "part-alt", role: "group", "aria-labelledby": gid },
          el("h4", { id: gid, class: "part-alt-title" }, g.title), g.cells ? cellsList(g.cells) : null,
          el("hr", { class: "part-divider" }), el("div", { class: "part-answers" }, g.answers.map((a) => answerNode(a, false))));
      }));
  }

  async function press(a, b) {
    if (b.getAttribute("aria-disabled") === "true") {
      // A dashed answer pressed: the field that dashed it turns invalid with its error (FLD_RULE).
      region.dispatchEvent(new CustomEvent("dashed", { detail: a }));
      return;
    }
    if (a.notnow) return api.notnow(a.notnowText);
    if (a.run) return a.run(api, b);
    if (a.msgs) {
      const why = a.check?.();
      if (why) { region.dispatchEvent(new CustomEvent("dashed", { detail: a })); return; }
      try { return await signAndSend({ dec: api, msgs: await a.msgs(), summary: a.summary?.() || o.q, opener: b, onLanded: a.onLanded, recovery: a.recovery }); }
      catch (e) {
        if (e.demo) { api.status("late", e.message); return null; }
        api.refused(e.message || String(e)); return null;
      }
    }
  }

  // ---- status lines -----------------------------------------------------------------
  function status(kind, ...text) {
    if (kind === "none" || !text.length) { statusSlot.replaceChildren(); return null; }
    const live = kind === "wait" || kind === "late";
    const line = el("p", { class: `part-status is-${kind}`, tabindex: kind === "result" || kind === "wait" ? "-1" : null, role: live ? "status" : null }, ...text);
    statusSlot.replaceChildren(line);
    if (!quiet && (kind === "result" || kind === "wait")) line.focus({ preventScroll: false });
    return line;
  }
  function meta(...text) { metaSlot.replaceChildren(text.length ? el("p", { class: "part-status is-meta" }, ...text) : ""); }
  function busy(on) {
    for (const b of answersSlot.querySelectorAll("button")) {
      if (on) { if (b.dataset.wasDisabled === undefined) b.dataset.wasDisabled = b.getAttribute("aria-disabled") || ""; b.setAttribute("aria-disabled", "true"); }
      else if (b.dataset.wasDisabled !== undefined) { if (b.dataset.wasDisabled) b.setAttribute("aria-disabled", b.dataset.wasDisabled); else b.removeAttribute("aria-disabled"); delete b.dataset.wasDisabled; }
    }
    region.toggleAttribute("aria-busy", on);
  }
  /** Once it has landed the heading states what was done; before that it asks. */
  let done = false;
  const ask = (landed = done) => { done = landed; h2.textContent = done ? `Done: ${o.q.replace(/\?$/, "")}` : o.q; };
  const back = () => o.backTo ? [{ label: o.backTo.label, href: o.backTo.href, back: true }] : [];

  Object.assign(api, {
    status, meta, busy,
    /** Run outcome calls without moving focus (to draw a sample state on render). */
    quietly(fn) { quiet = true; try { fn(api); } finally { quiet = false; } return api; },
    /** Change the question or the preview (an amount typed into a field). */
    update({ q, cells, warn, stop } = {}) {
      if (q != null) { o.q = q; ask(); }
      if (cells) o.cells = cells;
      if (warn !== undefined) o.warn = warn;
      if (stop !== undefined) o.stop = stop;
      if (cellsSlot.firstChild || warnSlot.firstChild) drawPreview(true);
      return api;
    },
    answers: (list) => drawAnswers(list),
    /** Back to the decision as it was before any outcome. */
    reset() { ask(false); trk.set(1); status("none"); meta(); drawPreview(true); kidsSlot.hidden = false; drawAnswers(o.answers || []); },
    /** The wallet wait: tracker at Wallet, a polite status that takes focus. */
    wait(text = "Waiting for you to sign") { trk.set(2); busy(true); return status("wait", text); },
    /** Checking before the wallet opens: a polite status; focus stays where it is. */
    checking(text = "Checking with the chain. Nothing is sent yet.") { busy(true); return status("late", text); },
    /** A landing: the result line takes focus; the preview goes; next answers replace them. */
    landed(text, next = null) {
      busy(false); ask(true); trk.set(o.steps.length); drawPreview(false); kidsSlot.hidden = true; meta();
      drawAnswers(next || [{ label: "Do it again", run: () => api.reset() }, ...back()]);
      return status("result", text);
    },
    /** A landing told late (it landed while you were elsewhere): polite, focus stays. */
    late(text) { busy(false); return status("late", text); },
    /** A refusal: the reason takes focus; the recovery comes next (▲ or not), then the way back; the code last. */
    refused(reason, { code = "", recovery = [], lesson = null, step = 2 } = {}) {
      busy(false); trk.set(step, { fail: true }); drawPreview(false); kidsSlot.hidden = false;
      drawAnswers([...recovery, { label: "Back", run: () => api.reset() }].map((a, i) => ({ ...a, rec: i === 0 && !a.danger })));
      // A refusal's recovery comes first, ▲ or not: put it ahead of the rest by hand.
      const btns = answersSlot.querySelector(".part-answers");
      const firstRec = recovery[0] && [...btns.children].find((n) => (n.textContent || "").includes(recovery[0].label));
      if (firstRec) btns.prepend(firstRec);
      meta(code, lesson);
      return status("result", reason);
    },
    /** A rejection in the wallet: the rejection line takes focus; the decision stands as before. */
    rejected(text = "You cancelled it. Nothing was sent.") {
      busy(false); trk.set(2, { fail: true }); drawPreview(true); kidsSlot.hidden = false; meta(); drawAnswers(o.answers || []);
      return status("result", text);
    },
    /** One of two transactions landed: its line takes focus; next, the first answer for the second. */
    partial(text, next) { busy(false); trk.set(o.steps.length - 1); drawAnswers(next); return status("result", text); },
    /** Not now: nothing signed, no tracker. */
    notnow(text = "Nothing to sign. The choice stays here.") { trk.set(1); return status("result", text); },
  });
  drawPreview(true);
  drawAnswers(current);
  return api;
}
