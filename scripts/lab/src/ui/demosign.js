// The walkthrough wallet: what a demo decision opens in place of the signing sheet. It says
// plainly that nothing is signed, names what the real wallet would show, and answers
// Approve or Reject. It never builds, simulates, signs or broadcasts anything: this module
// imports no signing code (test/demo.test.mjs checks), and demo pages run with demo mode on,
// so a real signing path reached by mistake throws DemoError.

import { el } from "../core.js";
import { openDialog } from "./dialog.js";
import { WALLET_FEE } from "./rules.js";

export const DEMO_SHEET_TITLE = "Walkthrough wallet · sample";
export const DEMO_SHEET_NOTE = "This is a walkthrough. Nothing is signed.";

/** The walkthrough sheet. Resolves true on Approve, false on Reject or Escape. Signs nothing. */
export function demoSheet({ lines = [], summary = "", opener = document.activeElement } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (ok) => { if (done) return; done = true; dlg.close(ok ? null : opener); resolve(ok); };
    const all = lines.includes(WALLET_FEE) ? lines : [...lines, WALLET_FEE];
    const dlg = openDialog({
      title: DEMO_SHEET_TITLE, cls: "part-wallet is-demo", opener, onDismiss: () => finish(false),
      body: [
        el("p", { class: "demo-sheet-note" }, el("strong", {}, DEMO_SHEET_NOTE), " A real wallet would show these lines; here neither answer reaches the chain."),
        summary ? el("p", { class: "part-wallet-what" }, summary) : null,
        el("ul", { class: "part-wallet-lines" }, all.map((l) => el("li", {}, l))),
        el("div", { class: "part-answers" },
          el("button", { type: "button", class: "sui-screen-btn sui-mod-primary part-btn is-rec", onclick: () => finish(true) }, "Approve · nothing is signed"),
          el("button", { type: "button", class: "sui-screen-btn sui-mod-secondary part-btn", onclick: () => finish(false) }, "Reject")),
      ],
    });
  });
}

/**
 * Walk one signature through a decision: the wallet wait, the walkthrough sheet, then the
 * sample landing (or the rejection). o: { lines, summary, opener, step, landed, next,
 * onApprove(dec), onReject(dec), waitText }. step is the tracker step the wallet stands on
 * (2 for one signature; 3 for the second of two).
 */
export async function demoSign(dec, o = {}) {
  dec.wait(o.waitText || "Waiting for your wallet · walkthrough, nothing is signed");
  if (o.step) dec.track(o.step);
  const ok = await demoSheet({ lines: o.lines, summary: o.summary, opener: o.opener });
  if (!ok) {
    if (o.onReject) o.onReject(dec); else dec.rejected("You rejected it in the walkthrough wallet. Nothing changed, and nothing was signed.");
    if (o.step) dec.track(o.step, { fail: true });
    return false;
  }
  if (o.onApprove) { await o.onApprove(dec); return true; }
  dec.landed(o.landed || "Lands · read back at block N", o.next || null);
  return true;
}

/**
 * A decision answer that walks through signing. walk() is read when it is pressed and returns
 * { lines, summary, landed, next, onApprove, onReject, step }, or null to stop (a field to fix).
 */
export function demoAnswer(label, { walk, ...rest } = {}) {
  return {
    label, signs: true, ...rest,
    run: async (dec, b) => {
      const w = walk ? await walk(dec) : {};
      if (!w) return null;
      return demoSign(dec, { opener: b, ...w });
    },
  };
}
