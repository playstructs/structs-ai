// Sample data is never presented as real. It renders only inside a demoFrame: a hatched
// band with a persistent "Sample data · not on chain" banner, read first. Demo IDs are
// plain text, never Inspector links, and nothing signs while demo mode is on (sign.js
// throws), so a sample answer can be pressed but never reaches the chain.

import { el } from "../core.js";
export { inDemo, setDemo, isDemoNode, DemoError, assertLive } from "./demomode.js";

export const DEMO_BANNER = "Sample data · not on chain";

/** demoFrame(label, ...kids): a labelled region whose first words are the banner. */
export function demoFrame(label, ...kids) {
  const id = `demo-${Math.random().toString(36).slice(2, 9)}`;
  return el("section", { class: "demo-frame sui-scope", "aria-labelledby": id, "data-demo": "1" },
    el("p", { class: "demo-banner", id }, el("span", {}, DEMO_BANNER), label ? el("span", { class: "demo-label" }, ` · ${label}`) : null),
    el("div", { class: "demo-body" }, kids));
}

export const PRACTICE_BANNER = "Practice · nothing here is saved";
/**
 * practiceFrame(label, ...kids): a toy played in this browser only, with no chain at all. It
 * is not sample data dressed as real: its banner says it is practice, and it sits in the same
 * hatched band as a demoFrame, so nothing inside it can sign (assertLive refuses any node in it).
 */
export function practiceFrame(label, ...kids) {
  const id = `prac-${Math.random().toString(36).slice(2, 9)}`;
  return el("section", { class: "demo-frame practice-frame sui-scope", "aria-labelledby": id, "data-demo": "practice" },
    el("p", { class: "demo-banner", id }, el("span", {}, PRACTICE_BANNER), label ? el("span", { class: "demo-label" }, ` · ${label}`) : null),
    el("div", { class: "demo-body" }, kids));
}
