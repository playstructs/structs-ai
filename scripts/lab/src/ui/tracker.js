// The tracker: Choose › Wallet › Lands, or four steps for two signatures. ✓ done, ● now,
// ✕ ended, by the step's name alone; the result line says how it ended (TRACK_MARKS).
// A one-transaction preview draws none (TRACK_RULE): the decision shows it from the wallet on.

import { el } from "../core.js";
import { ONE_TX_STEPS, TRACK_X, trackState, showTracker } from "./rules.js";

const MARK = { done: ["✓ ", "done: "], now: ["● ", ""], ended: ["✕ ", `${TRACK_X}: `] };

/** tracker(steps?) → { node, set(step, { fail }) }. Hidden until the rule says to draw it. */
export function tracker(steps = ONE_TX_STEPS) {
  const node = el("ol", { class: "part-steps", "aria-label": "Progress", hidden: true });
  function set(step, { fail = false } = {}) {
    node.hidden = !showTracker(steps, step, fail);
    node.replaceChildren(...trackState(steps, step, fail).map(({ name, state }) => {
      const [glyph, sr] = MARK[state] || ["", ""];
      return el("li", { class: `is-${state}`, "aria-current": state === "now" || state === "ended" ? "step" : null },
        glyph ? el("span", { "aria-hidden": "true" }, glyph) : null, sr ? el("span", { class: "sr-only" }, sr) : null, name);
    }));
    return api;
  }
  const api = { node, set, steps };
  return set(1);
}
