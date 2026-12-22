// #system/parts: every shared part, drawn with sample content (L0, "How to read these").
// Everything here sits in one demoFrame: sample data, not on chain; nothing signs.

import { el } from "../core.js";
import { demoFrame } from "../ui/demo.js";
import { card, row, button, badge, icon, stateBlock } from "../ui/sui.js";
import { decision, cellsList, firstLink } from "../ui/decision.js";
import { tracker } from "../ui/tracker.js";
import { sampleSheet } from "../ui/sign.js";
import { field, picker, radios, chips, meter } from "../ui/form.js";
import { disclosure, tabs, dataTable } from "../ui/region.js";
import { openDialog } from "../ui/dialog.js";
import { crumb, localNav, pageLink, backLink } from "../ui/nav.js";
import { sortFixes, dzName, signWords, TWO_SIG_STEPS, WALLET_FEE } from "../ui/rules.js";
import * as D from "../demo/parts.js";

/** A numbered part with its rule under it, as on L0. */
const part = (n, title, kids, note) => el("section", { class: "parts-item" },
  el("h3", { class: "parts-title" }, el("span", { class: "parts-n", "aria-hidden": "true" }, `${n} `), title),
  el("div", { class: "parts-sample" }, kids), note ? el("p", { class: "parts-note" }, note) : null);

/** A sample answer: it draws an outcome on its decision and never signs. */
const sample = (label, fn, extra = {}) => ({ label, run: (dec) => fn(dec), ...extra });

export function renderParts(main) {
  let n = 0;
  const N = () => ++n;

  // Decision: the answers draw sample outcomes in place.
  const choice = decision({
    label: "Choice", q: "Do it?", cells: D.CELLS, answers: [
      { label: "Not now", notnow: true },
      sample("Do it", (d) => { d.wait(); setTimeout(() => d.landed("Result line: what was read back · block N", [sample("Next step", (x) => x.reset())]), 1200); }, { signs: true }),
    ],
  });
  const destructive = decision({
    label: "Kind: destructive", q: "Delete it?", kind: "destructive", warn: "The thing is taken away for good, and what it held with it.", cells: D.DESTROY_CELLS,
    answers: [{ label: "Keep it", notnow: true, notnowText: "Kept. Nothing to sign." }, sample("Review and sign", (d) => d.rejected(), { danger: true, signs: true, undoNone: true })],
  });
  const quiet = decision({ label: "A quiet act", q: "Infuse 1 g into reactor 3-N?", quiet: true, cells: D.QUIET_CELLS, answers: [{ label: "Not now", notnow: true }, sample("Infuse", (d) => d.landed("Infused 1 g · read back at block N: capacity 2,308 W"), { signs: true })] });
  const alt = decision({
    label: "Two signed answers", q: "Change or remove the agent key?", kind: "grant", cells: { costs: "Free", takes: "the agent key's build permission", others: "Nothing new", undo: "Grant it again" },
    answers: [{ label: "Not now", notnow: true }, sample("Keep play, drop build", (d) => d.rejected(), { signs: true, keepLabel: true }),
      sample("Revoke the agent key", (d) => d.rejected(), { danger: true, signs: true, keepLabel: true, group: "Revoke the agent key", cells: { costs: "Free", takes: "every permission on the key", others: "Your agent stops acting", undo: "Register it again, if you still hold the key" } })],
  });
  const outcomes = [
    ["Landed", (d) => d.landed("Landed in block N · read back: guard set", [{ label: "Back to the page before", href: "#system/parts", back: true }])],
    ["Refused", (d) => d.refused("Rejected before it reached a block · nothing changed. Your keys sent more than 40 messages in this block.", { code: "code 2040, codespace structs-ante", recovery: [sample("Try again next block", (x) => x.reset())] })],
    ["Rejected", (d) => d.rejected()],
    ["Partial", (d) => d.partial("Transaction 1 of 2 landed", [sample("Sign transaction 2 of 2", (x) => x.reset(), { signs: true, keepLabel: true })])],
    ["Late", (d) => d.late("It landed at block N while you were elsewhere.")],
    ["Wait", (d) => d.wait()],
  ].map(([name, fn]) => { const d = decision({ label: name, q: "Question?", cells: D.CELLS, answers: [{ label: "Not now", notnow: true }, sample("Do it", (x) => x.reset(), { signs: true })] }); d.quietly(fn); return d.node; });

  const two = tracker(TWO_SIG_STEPS).set(2), one = tracker().set(3), bad = tracker().set(2, { fail: true });

  const amount = field({ label: "Amount", value: "1", unit: "g of Alpha", hint: "What the number means", validate: (v) => (Number(v) > 0 ? (Number(v) > 3 ? "Your vault holds 3 g." : "") : "Enter a number above 0.") });
  const req = field({ label: "Name", required: true, emptyError: "Enter a name: 3 to 20 letters or digits." });
  const fixes = sortFixes(D.FIXES);
  const dialogBtn = button("Open a dialog", { haspopup: "dialog", onClick: (e) => {
    const opener = e.currentTarget;
    const d = openDialog({ title: "A dialog", opener, body: [el("p", {}, "What it asks. The page behind is inert; Tab stays inside; Escape closes it and focus returns to its opener."), el("div", { class: "part-answers" }, button("Close", { onClick: () => d.close() }))] });
  } });
  const sheetOut = el("p", { class: "part-status is-meta", role: "status" });
  const sheetBtn = button("Open the signing sheet", { haspopup: "dialog", onClick: (e) => sampleSheet({ typeUrls: ["/structs.structs.MsgStructDefenseSet"], summary: "Guard the Command Ship with Starfighter 2", opener: e.currentTarget, answer: (ok) => { sheetOut.textContent = ok ? "Sample: you approved. Nothing was signed." : "Sample: you rejected. Nothing was signed."; } }) });
  const live = el("p", { class: "part-status is-late", role: "status" });

  main.append(demoFrame("the parts every Lab page is built from",
    el("p", { class: "parts-lede" }, "Every page is built from these parts only, and each part means one thing. The samples below answer in place and never sign."),
    el("div", { class: "parts-grid" },
      part(N(), "Where you are", [crumb([{ label: "Home", href: "#planet" }, { label: "Guild", href: "#guild" }, { label: "Bank", href: "#system/parts" }]), localNav("Guild", ["Members", "Ranks", "Bank", "Guild power", "Settings"].map((l) => ({ label: l, href: "#system/parts" })), 2)],
        "The crumb names the page; the local nav marks its section. At 320 px the crumb is one link back, with ‹."),
      part(N(), "Headline", [el("p", { class: "part-headline" }, "What is true, and what is waiting")], "One sentence. Counts what is left; never says done early."),
      part(N(), "Decision", [choice.node], "Every signed act, with one preview per signed answer. Cells read Costs, What changes, Other players, Undo, and Other players is left out when nobody else is affected. The answer that signs nothing comes first. Press Do it to see the wait and the landing."),
      part(N(), "Quiet act", [quiet.node], "Your own things, free, affecting no one: the first line says so under Costs."),
      part(N(), "Decision kinds", [destructive.node], `Safe: the signing verb is recommended. Grant, destructive, policy, Undo none, an agent's ask: the answer that signs nothing is, and the signing answer says “${signWords("destructive", "Delete")}”. ▲ sits last after a divider and is said in words: “${dzName("Review and sign", { danger: true, signs: true, undoNone: true })}”.`),
      part(N(), "Two signed answers", [alt.node], "Each ▲ answer gets its own group: an H3, its own preview and its answer; the answer that signs nothing comes first."),
      part(N(), "Outcomes", [el("div", { class: "parts-outcomes" }, outcomes)], "Focus by outcome: landed, the result line; refused, the reason, then the recovery, then the way back; rejected, the rejection line, then the decision's first control; a partial landing, its line, then the next transaction's answer. A code is said with its own codespace."),
      part(N(), "Tracker", [one.node, two.node, bad.node], "✓ done, ● now, ✕ ended, by the step's name alone. A one-transaction preview draws none; two signatures draw it from the first step."),
      part(N(), "Signing sheet", [el("ul", { class: "part-wallet-lines" }, ["Guard the Command Ship with Starfighter 2", "Message · struct defense set", "Signer: your Lab key", WALLET_FEE].map((l) => el("li", {}, l))), sheetBtn, sheetOut],
        "The Lab's key is in this browser, so signing is a sheet over the page: “Lab key · this browser · testnet”. The chain is asked first; a refusal never opens it. Approve and sign, or Reject; Escape rejects."),
      part(N(), "List", [el("ul", { class: "part-list" }, D.OVERNIGHT.map((r) => el("li", {}, el("span", {}, `${r.who} · ${r.what}`), disclosure(r.record ? "Record" : "Why", [el("p", {}, r.record || r.why)]))))],
        "Rows of text; a verb at the end is that row's action. Record and Why show more in place: buttons that say open or closed."),
      part(N(), "Link rows", [el("p", { class: "part-caption" }, "Fixes · online soonest first"), el("ul", { class: "part-links" }, fixes.map((f) => el("li", {}, f.unavailable ? el("span", { class: "is-unavailable" }, f.label, el("span", { class: "part-why" }, f.unavailable)) : pageLink(f.label, "#system/parts"))))],
        "A link row opens its screen; an unavailable one is greyed, with its reason. A Fixes list orders by most players online, then soonest, then least lost, then the one you can start yourself."),
      part(N(), "Field, value, picker", [amount.node, req.node, row("Member", "Saltglass · rank 12"), picker({ label: "Player", items: D.PLAYERS, noun: "player" }).node],
        "A field is inset, its unit after it. aria-invalid marks a value the form refuses; a required field opens empty and valid, and turns invalid when it loses focus empty. A picker: type to filter, arrows move, Enter chooses."),
      part(N(), "Meter", [meter({ used: 1575, cap: 2308 }), meter({ used: 2900, cap: 2308 })], "A fill, a tick at capacity, both numbers in text. Past capacity the overflow is hatched past the tick, and the bar has no meter role: its words are read as text."),
      part(N(), "Card, disclosure", [card("Card", [el("p", {}, "A labelled box.")]), disclosure("Details", [el("p", {}, "Shown in place.")])], "A disclosure is a button, ▸ closed or ▾ open, that shows its region in place."),
      part(N(), "Buttons", [el("div", { class: "part-answers" }, button("Recommended", { mod: "primary" }), button("Other"), button("Unavailable", { reason: "why not" })), el("hr", { class: "part-divider" }),
        el("div", { class: "part-answers" }, el("button", { type: "button", class: "sui-screen-btn sui-mod-destructive part-btn", "aria-label": dzName("Destructive", { danger: true, opens: "decision" }) }, el("span", { "aria-hidden": "true" }, "▲\u00a0"), "Destructive"))],
        "Filled = recommended, one per frame. Unavailable keeps its stop and says why. ▲ marks an act that takes away access or standing orders, takes players offline, or takes value from others; it sits last, after a divider, and never takes initial focus."),
      part(N(), "Tabs", [tabs([{ label: "Selected", render: () => el("p", {}, "Its panel.") }, { label: "Other", render: () => el("p", {}, "Another panel.") }, { label: "Third", render: () => el("p", {}, "A third panel.") }], { label: "Sample tabs" })], "Arrows move between tabs; the panel changes in place and focus stays on the tab."),
      part(N(), "Navigation", [pageLink("Another page", "#system/parts"), el("br"), backLink("Back to System", "#system")], "What a control opens decides its role: a page is a link with →; a dialog is a button that says so. Only Back to points back, with ‹."),
      part(N(), "Radio group", [radios({ legend: "Who approves", items: [{ label: "Closed", value: "closed" }, { label: "With permission", value: "perm" }, { label: "Any member", value: "any", unavailable: "why not" }], value: "perm" }).node], "One answer from a few; an unavailable item is greyed, its reason under it."),
      part(N(), "Filter", [chips({ items: [{ label: "Needs you", value: "needs", count: 4 }, { label: "All", value: "all", count: 50 }], total: 50, noun: "player" }).node], "One choice, a radio group named Show; a status line says how many rows show."),
      part(N(), "Table", [dataTable({ caption: "Rows of things", cols: ["Name", "State", "Value", "Action"], rows: D.ROWS.map((r) => [pageLink(r[0], "#system/parts"), r[1], r[2], button(`Edit ${r[0]}`, r[1] === "off" ? { reason: "why not" } : {})]) })], "A name that opens a page is a link; a row action is named with its row. Narrow, rows become cards."),
      part(N(), "Code", [el("pre", { class: "part-code" }, '{ "field": … }')], "What a machine sends or gets, shown as text."),
      part(N(), "Status and dialog", [live, button("Say something", { onClick: () => { live.textContent = "North Ring went offline"; } }), dialogBtn], "A status line is filled only if something happens while you are here. A dialog is a box over the page; the page behind is inert."),
      part(N(), "Do this first", [firstLink("Refine ore first", "#system/parts"), cellsList({ costs: "Free", takes: "1 g", others: "Nothing new", undo: "Defuse it" })], "A do-this-first link goes before its decision, never in it."),
      part(N(), "SUI marks", [el("p", {}, badge("default"), " ", badge("warning", "warning"), " ", badge("destructive", "destructive"), " ", badge("solid", "solid")), el("p", { class: "parts-icons" }, ["icon-planet", "icon-mine", "icon-refine", "icon-raid", "icon-defend", "icon-alert"].map((i) => icon(i, "md"))),
        stateBlock("info", "Info: what is true."), stateBlock("warning", "Warning: before you sign."), stateBlock("error", "Error: what failed, and why.")], "Badges, Structicons and the one state block, from SUI."),
    )));
}
