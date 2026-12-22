// Where you are, and how to move: the crumb, the local nav, links, and #area/page routes.
// What a control opens decides its role: a page is a link with →; a dialog is a button that
// says so; a part in place is a button or a disclosure (ROLE_RULE). A link points on with →;
// only Back to and the 320 px crumb's one link point back, with ‹ (BACK_RULE).
// Routes extend the old #area hash: #economy still opens Economy; #system/parts opens a page.

import { el } from "../core.js";
import { parseHash, hashFor } from "./rules.js";

export { parseHash, hashFor };

/** A link to a page: its words and →. */
export const pageLink = (text, href, cls = "") => el("a", { href, class: `part-link ${cls}`.trim() }, text, el("span", { "aria-hidden": "true" }, "\u00a0→"));
/** The one way back: ‹ and "Back to …". */
export const backLink = (text, href) => el("a", { href, class: "part-link part-back" }, el("span", { "aria-hidden": "true" }, "‹\u00a0"), text);

/**
 * crumb([{ label, href }]) → nav. The last item is the page (aria-current). At 320 px only the
 * one link back shows, with ‹.
 */
export function crumb(items) {
  const parent = items[items.length - 2];
  return el("nav", { class: "part-crumb", "aria-label": "Breadcrumb" },
    el("ol", {}, items.map((it, i) => el("li", {}, i === items.length - 1 ? el("span", { "aria-current": "page" }, it.label) : el("a", { href: it.href }, it.label)))),
    parent ? el("a", { class: "part-crumb-back", href: parent.href }, el("span", { "aria-hidden": "true" }, "‹\u00a0"), parent.label) : null);
}

/** localNav(name, [{ label, href }], current) → nav. The current section has the thick underline. */
export function localNav(name, items, current) {
  return el("nav", { class: "part-localnav", "aria-label": name },
    el("ul", {}, items.map((it, i) => el("li", {}, el("a", { href: it.href, "aria-current": i === current || it.href === current ? "page" : null }, it.label)))));
}

// ---- routes ---------------------------------------------------------------------
const PAGES = new Map(); // "area/page" → { label, render(main, route) }
/** Register a page under an area: #area/page. */
export function page(area, name, label, render) { PAGES.set(`${area}/${name}`, { area, name, label, render }); }
/** The page a hash names, if one is registered. */
export function pageFor(hash) {
  const r = parseHash(hash);
  return r.page ? { ...r, ...PAGES.get(`${r.area}/${r.page}`) } : null;
}
export const pages = (area) => [...PAGES.values()].filter((p) => !area || p.area === area);
