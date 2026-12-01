// Two signatures on one decision, with one four-step tracker (TRACK_RULE): the second needs an
// ID the first creates, so it opens only after the first lands. Each signature goes through
// signAndSend (simulate, the sheet, broadcast) on a view of the decision that keeps the tracker
// on its own step: decision.wait() would move it to step 2, so the view moves it back.
// When only the first lands, the decision shows the partial landing: its line takes focus and
// the second transaction's answer comes next (FOCUS_RULE), with the way to undo the first.

import { signAndSend } from "./sign.js";

/**
 * A view of `dec` for the signature on tracker step `step`. Overrides, all optional:
 *   landed(text, next)   what a landing draws (default: the decision's landed)
 *   rejected(text)       what a wallet rejection draws (default: the decision's rejected)
 *   refused(reason, o)   what a refusal draws (default: the decision's refused, on `step`)
 */
export function sigView(dec, step, { landed, rejected, refused } = {}) {
  return {
    ...dec,
    wait(text) { const line = dec.wait(text); dec.track(step); return line; },
    refused(reason, o = {}) { if (refused) return refused(reason, o); return dec.refused(reason, { ...o, step }); },
    rejected(text) { if (rejected) return rejected(text); const line = dec.rejected(text); dec.track(step, { fail: true }); return line; },
    landed(text, next) { return landed ? landed(text, next) : dec.landed(text, next); },
  };
}

/**
 * The second signature's outcomes keep the partial state: a rejection or refusal redraws the
 * partial landing (its line, then the second transaction's answer and the undo), with the
 * tracker's step marked ended.
 */
export function partialView(dec, step, { line, answers }) {
  const back = (text, o = {}) => {
    const l = dec.partial(text, answers());
    dec.track(step, { fail: true });
    if (o.code || o.lesson) dec.meta(o.code || "", o.lesson || "");
    return l;
  };
  return sigView(dec, step, {
    rejected: () => back(line({ rejected: true })),
    refused: (reason, o) => back(line({ refused: reason }), o),
  });
}

/** Sign one step of a multi-signature decision. Returns the transaction response, or null. */
export function signStep({ view, msgs, summary, opener, onLanded }) {
  return signAndSend({ dec: view, msgs, summary, opener, onLanded });
}
