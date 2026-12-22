// L5 Operator, running fifty players, as a walkthrough with sample data: #operator/players
// (what needs you, with the guard decision for a raider in orbit), #operator/who-can-act
// (permission cards, the revoke batch of the old keys, Fell's cancel and revoke) and
// #operator/rename. Everything is sample data from src/demo/operator.js inside one
// demoFrame; every signing answer opens the walkthrough wallet, which signs nothing.
//
// The revoke batch follows the chain's two caps (facts §0): one transaction holds at most 40
// messages, so 48 revokes go as two of 24 (50 as two of 25); and a player's keys may send at
// most 40 Structs messages a block, so a batch of B is refused (2040, codespace structs-ante)
// when the other keys already sent more than 40 − B, unless the primary key signs it (its
// revokes are exempt). The walkthrough's second block is a busy one, so the refusal can be seen.

import { el } from "../core.js";
import { demoFrame } from "../ui/demo.js";
import { decision } from "../ui/decision.js";
import { field, radios, checks, chips } from "../ui/form.js";
import { dataTable, disclosure } from "../ui/region.js";
import { stateBlock, button } from "../ui/sui.js";
import { page, localNav } from "../ui/nav.js";
import { demoAnswer, demoSheet } from "../ui/demosign.js";
import { walkDialog, dialogButton, resultSlot, OPERATOR_NAV, OPERATOR_WALKS, setAnswers } from "./demo-kit.js";
import { splitEven, capCheck, MSG_CAP_BLOCK } from "../chain/tx.js";
import * as D from "../demo/operator.js";
const fill = (n, ...kids) => n.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));

const sui = (...kids) => el("div", { class: "sui-scope operator-demo" }, ...kids);
const nav = (cur) => [localNav("Operator", OPERATOR_NAV, "#operator/players"), localNav("The example", OPERATOR_WALKS, cur)];
const frame = (label, cur, ...kids) => sui(...nav(cur), demoFrame(label, ...kids));
const STEPS = ["Choose", "Transaction 1", "Transaction 2", "Lands"];
const range = (n) => Array.from({ length: n }, (_, i) => i);
const words = (n) => ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"][n] || String(n);

/** What a batch costs, said from the cap arithmetic. */
export function batchCosts(sizes, signer) {
  const sigs = `${words(sizes.length)} signature${sizes.length === 1 ? "" : "s"}${sizes.length > 1 ? " in separate blocks" : ""}`;
  if (signer === "primary") return `Free · ${sigs}, by your primary key, exempt from the 40-a-block cap`;
  const from = capCheck({ batch: Math.max(...sizes) }).refusedFrom;
  return `Free · ${sigs}; ${sizes.length > 1 ? "either" : "it"} fails if your other keys sent ${from} or more messages in that block`;
}

// ================================================================ #operator/players (L5 1, 1b, 2)
function renderPlayers(main) {
  let show = "needs";
  const tableSlot = el("div", {}), guardSlot = el("div", {});
  const result = resultSlot();
  function draw() {
    const rows = D.NEEDS.filter((p) => show === "needs" || show === "all" || p.kind === show);
    fill(tableSlot, 
      dataTable({ caption: "Your players", cols: ["player", "Command Ship HP", "gate", "ore", "power", "needs you", "orders"],
        rows: rows.map((p) => [el("span", {}, p.name, p.record ? disclosure(`Record of ${p.name}`, [el("p", {}, p.record)]) : null), p.hp, p.gate, String(p.ore), p.power, p.needs, p.orders]) }),
      show === "all" ? el("p", { class: "hint" }, `The other ${D.PLAYERS_TOTAL - D.NEEDS.length} need nothing: their gates are shut and they can act.`) : null);
    fill(guardSlot, show === "raider" ? guardDecision().node : "");
  }
  function guardDecision() {
    let ship = D.GUARD.ships[0];
    const r = radios({ legend: "Guard with", items: D.GUARD.ships, value: ship.value, onChange: (v) => { ship = D.GUARD.ships.find((s) => s.value === v); dec.update({ q: `Guard Wren's Command Ship with ${ship.value}?`, cells: D.guardCells(ship.value, ship.hp) }); } });
    const dec = decision({ label: "Wren", q: D.GUARD.q, cells: D.guardCells(ship.value, ship.hp), kids: [r.node],
      answers: [{ label: "Not now", notnow: true }, demoAnswer("Guard it now", { walk: () => ({ lines: [`Guard Wren's Command Ship with ${ship.value}`, "Message: struct defense set", "Signer: your operator key"], landed: `Wren's Command Ship is guarded by ${ship.value} · Wren's charge spent · read back at block N` }) })] });
    dec.status("meta", D.GUARD.why);
    return dec;
  }
  const f = chips({ items: D.FILTERS, value: show, total: D.PLAYERS_TOTAL, noun: "player", onChange: (v) => { show = v; draw(); } });
  draw();
  main.append(frame("an operator's fifty players", "#operator/players",
    el("p", { class: "part-headline" }, `Your ${D.PLAYERS_TOTAL} players · ${D.NEEDS.length} need you`),
    result.node,
    el("p", {}, "Needs you counts exactly five things, and each row says which: a raider in orbit, an open gate, can't act, out of date, and a kept-back key that has become ready to revoke (none today)."),
    f.node, tableSlot, guardSlot,
    el("ul", { class: "part-links" },
      el("li", {}, el("a", { class: "part-link", href: "#operator/who-can-act" }, "Old keys: 48 ready to revoke · 1 you can free now · 1 waiting on a redelegation", el("span", { "aria-hidden": "true" }, " →"))),
      el("li", {}, el("a", { class: "part-link", href: "#operator/who-can-act" }, "Who can act", el("span", { "aria-hidden": "true" }, " →"))),
      el("li", {}, el("a", { class: "part-link", href: "#operator/rename" }, "Rename players", el("span", { "aria-hidden": "true" }, " →")))),
    el("p", { class: "hint" }, "Names on the surface, IDs one step away: each player's Record holds its IDs.")));
}

// ================================================================ #operator/who-can-act (L5 3, 4, 4a–4c, 5–5f)
function renderWhoCanAct(main) {
  const st = { ticked: [], fellFreed: false, signer: "operator", busy: D.BUSY_BLOCK, done: false, oldRow: true, gone: [] };
  const result = resultSlot();
  const cardsSlot = el("div", {}), oldSlot = el("div", {});
  const held = () => D.HELD.filter((h) => !(h.name === "Fell" && st.fellFreed));
  const count = () => D.OLD_KEYS - D.HELD.length + st.ticked.filter((n) => held().some((h) => h.name === n)).length;
  const sizes = () => splitEven(range(count())).map((b) => b.length);

  function drawCards() {
    fill(cardsSlot, el("p", { class: "part-caption" }, "Permission cards · most recently used first"),
      el("ul", { class: "part-list" }, D.CARDS.filter((c) => (!c.old || st.oldRow) && !st.gone.includes(c.who)).map((c) => el("li", {}, el("span", {}, `${c.who} · ${c.how}`),
        el("span", { class: "part-row-verbs" },
          c.old ? el("a", { class: "part-link", href: "#operator/who-can-act", onclick: (e) => { e.preventDefault(); document.getElementById("op-old")?.focus(); }, "aria-label": "Revoke the 50 old keys (the decision below), opens a destructive decision" }, el("span", { "aria-hidden": "true" }, "▲\u00a0"), "Revoke", el("span", { "aria-hidden": "true" }, " ↓"))
            : c.who === "API token" ? button("End it now", { onClick: () => { st.gone.push(c.who); drawCards(); result.polite("API token ended · it signs nothing, so nothing was signed"); } })
            : dialogButton("Revoke", (b) => openCard(c, b), { danger: true, name: `Revoke ${c.who.split(" · ")[0]}, opens a destructive decision` }))))),
      el("p", { class: "hint" }, "Editing what an agent player may do is laid out like the key edit on the Keys page, signed in two transactions of 25 here."),
      el("ul", { class: "part-links" }, el("li", {}, el("a", { class: "part-link", href: "#guild/officer" }, "Officers · on the guild page", el("span", { "aria-hidden": "true" }, " →")))));
  }
  function openCard(c, opener) {
    const who = c.who.split(" · ")[0];
    const sz = splitEven(range(D.PLAYERS_TOTAL)).map((b) => b.length);
    walkDialog({ title: `Revoke ${who}`, opener, build: (close) => {
      const dec = decision({ label: "Revoke", q: `Take away ${who}'s rights on your ${D.PLAYERS_TOTAL} players?`, kind: "destructive",
        cells: { costs: batchCosts(sz, "operator"), takes: `${who}'s permissions on each of your ${D.PLAYERS_TOTAL} players`, others: `${who} stops acting for your players; its own player and keys stay`, undo: `Grant ${who} its rights again` },
        answers: [{ label: "Keep them", run: () => close() }, demoAnswer("Review and sign", { danger: true, keepLabel: true, walk: () => ({ lines: [`Transaction 1 of ${sz.length} · ${sz[0]} players`, `Message ×${sz[0]} · permission revoke on object`, "Signer: your operator key"],
          onApprove: () => { st.gone.push(c.who); close(() => result.node); drawCards(); result.say(`${who} can no longer act on your players · the walkthrough folds its ${sz.length} transactions into one approval · read back at block N`); } }) })] });
      return [dec.node];
    } });
  }

  // ---- the batch decision
  function drawOld() {
    if (st.done) return;
    const heldList = checks({ legend: "Held by a delegation · revoking now loses their stake", items: held().map((h) => ({ label: `${h.name} · ${h.alpha} Alpha delegated · ${h.why} · loses ${h.loses} W if revoked now`, value: h.name, checked: st.ticked.includes(h.name) })),
      onChange: (v) => { st.ticked = v; drawOld(); } });
    const fellBtn = held().some((h) => h.cancel) ? dialogButton("Cancel Fell's defusion, then revoke", (b) => openFell(b), { danger: true }) : null;
    const signer = radios({ legend: "Signer", items: D.SIGNERS, value: st.signer, onChange: (v) => { st.signer = v; drawOld(); } });
    const busy = field({ label: "Walkthrough: messages your other keys have already sent in transaction 2's block", value: String(st.busy), inputmode: "numeric", hint: `sample only: at ${capCheck({ batch: sizes()[1] || sizes()[0] }).refusedFrom} or more, an operator-key batch of ${sizes()[1] || sizes()[0]} is refused`, validate: (v) => (!/^\d+$/.test(v) || Number(v) > MSG_CAP_BLOCK ? `A whole number from 0 to ${MSG_CAP_BLOCK}.` : ""), onInput: (v) => { if (/^\d+$/.test(v)) st.busy = Number(v); } });
    const sz = sizes(), n = count(), all = n === D.OLD_KEYS;
    const tickedHeld = held().filter((h) => st.ticked.includes(h.name)), keptHeld = held().filter((h) => !st.ticked.includes(h.name));
    const lost = tickedHeld.reduce((a, h) => a + h.loses, 0);
    const q = all ? `Revoke the old keys on all ${n} players?` : `Revoke the old keys on ${n} players${keptHeld.length ? `, all but ${keptHeld.map((h) => h.name).join(" and ")}` : ""}?`;
    const cells = {
      costs: batchCosts(sz, st.signer),
      takes: tickedHeld.length ? `Each old key's coins and settled stake move into its player's vault; ${tickedHeld.map((h) => `${h.name}'s ${h.alpha} Alpha`).join(" and ")} stay${tickedHeld.length === 1 ? "s" : ""} on ${tickedHeld.length === 1 ? "its" : "their"} old key${tickedHeld.length === 1 ? "" : "s"}` : "Each old key's coins and settled stake move into its player's vault",
      others: [...keptHeld.map((h) => `${h.name} ${h.keeps}`), ...(tickedHeld.length ? [`${tickedHeld.map((h) => h.name).join("'s and ")}'s stuck delegation${tickedHeld.length === 1 ? " is" : "s are"} disowned: ${tickedHeld.map((h) => `${h.name} loses ${h.loses} W and ${h.after}`).join("; ")}`] : [])].join("; ") || "Nothing new",
      undo: tickedHeld.length ? D.REREG_HELD : D.REREG,
    };
    const dec = decision({ label: "Revoke", q, kind: "destructive", steps: STEPS, warn: tickedHeld.length ? (tickedHeld.length === 2 ? D.STUCK_WARN : `${tickedHeld[0].name}'s stake stays on its old key; once this lands, whoever holds the key can claim it.`) : null,
      cells, kids: [signer.node, busy.node], answers: [] });
    dec.track(1);
    let second = st.signer;
    const keepRest = (left) => ({ label: `Keep the other ${left} old keys`, rec: true, run: (d) => { d.busy(false); d.answers([]); d.status("result", `${sz[0]} of ${n} revoked · ${left} players keep their old keys; revoke them later from here`); } });
    const secondCells = (signerKey) => ({ costs: signerKey === "primary" ? "Free · one signature by your primary key, exempt from the 40-a-block cap" : `Free · one signature; refused if your other keys already sent ${capCheck({ batch: sz[1] }).refusedFrom} or more messages in its block`,
      takes: `${sz[1]} old keys are revoked; ${keptHeld.length ? `${keptHeld.map((h) => h.name).join("'s and ")}'s stay untouched` : "that is all of them"}`, others: cells.others, undo: cells.undo });
    const signSecond = (signerKey) => ({ label: "Review and sign", signs: true, danger: true, keepLabel: true, run: async (d, b) => {
      d.wait("Waiting for you to sign · walkthrough, nothing is signed"); d.track(3);
      const ok = await demoSheet({ opener: b, lines: [`Transaction 2 of 2 · ${sz[1]} players`, `Message ×${sz[1]} · address revoke`, `Signer: your ${signerKey} key`] });
      if (!ok) { d.busy(false); d.track(3, { fail: true }); d.answers([keepRest(sz[1]), signSecond(signerKey)]); d.status("result", `The first ${sz[0]} are revoked. You cancelled the second transaction, so ${sz[1]} players keep their old keys.`); return; }
      const cap = capCheck({ already: st.busy, batch: sz[1], exempt: signerKey === "primary" });
      if (!cap.ok) {
        d.busy(false); d.track(3, { fail: true });
        d.answers([{ label: `Revoke the other ${sz[1]}`, signs: true, danger: true, keepLabel: true, run: (d2) => preview5f(d2) }, { label: "Back to who can act", run: (d2) => { d2.answers([]); d2.status("result", `${sz[0]} of ${n} revoked · old keys on ${sz[1]} players are still active`); } }]);
        const box = d.region.querySelector(".part-dec-answers .part-answers"), rb = box && [...box.children].find((n) => n.textContent.includes("Revoke the other"));
        if (rb) box.prepend(rb);
        d.meta("code 2040, codespace structs-ante");
        d.status("result", `Failed in block N · the first ${sz[0]} stay revoked. In that block your other keys had already sent ${st.busy} messages, and ${sz[1]} more would pass the ${MSG_CAP_BLOCK} a player may send in one; the other ${sz[1]} can go in the next, if those keys leave room, or now with your primary key, whose revokes the cap does not count.`);
        return;
      }
      st.done = true; st.oldRow = false;
      const lands = `${n} of ${n} revoked · transaction 2 of 2 landed · read back at block N`;
      d.landed(lands, []);
      oldSlot.append(
        tickedHeld.length ? el("div", {}, el("p", { class: "part-caption" }, `Stuck delegations disowned · ${lost} W lost`), el("ul", { class: "part-list" }, tickedHeld.map((h) => el("li", {}, `${h.name} loses ${h.loses} W and ${h.after}`)))) : null,
        keptHeld.some((h) => h.cancel) ? el("div", {}, el("p", { class: "part-caption" }, "Needs you on Home"), el("ul", { class: "part-list" }, el("li", {}, "Fell · old key kept · cancel its defusion, then revoke with no loss"))) : null,
        keptHeld.some((h) => !h.cancel) ? el("div", {}, el("p", { class: "part-caption" }, "Waiting on the chain"), el("ul", { class: "part-list" }, el("li", {}, "Lark · old key kept · revoke once its redelegation clears"))) : null);
      drawCards();
    } });
    function preview5f(d) {
      second = "primary";
      const r = radios({ legend: "Signer", items: D.SIGNERS, value: "primary", onChange: (v) => { second = v; d.update({ cells: secondCells(v) }); d.answers([keepRest(sz[1]), signSecond(v)]); } });
      d.meta(); d.busy(false); d.track(3);
      d.update({ q: `Revoke the other ${sz[1]}?`, cells: secondCells("primary"), warn: null });
      signer.node.replaceWith(r.node); signer.node = r.node;
      d.answers([keepRest(sz[1]), signSecond("primary")]);
      d.status("meta", `The first ${sz[0]} are revoked · your primary key is chosen: the key chosen first just hit the cap, and the primary key's revokes are exempt`);
    }
    setAnswers(dec, [{ label: "Keep them", notnow: true, notnowText: "Nothing to sign. The old keys stay where they are." },
      { label: "Review and sign", signs: true, danger: true, keepLabel: true, run: async (d, b) => {
        d.wait("Waiting for you to sign · walkthrough, nothing is signed");
        const ok = await demoSheet({ opener: b, lines: [`Transaction 1 of ${sz.length} · ${sz[0]} players`, `Message ×${sz[0]} · address revoke`, `Signer: your ${st.signer} key`] });
        if (!ok) { d.rejected("You cancelled it. Nothing changed, and nothing was signed."); return; }
        if (sz.length === 1) { st.done = true; d.landed(`${n} of ${n} revoked · read back at block N`, []); return; }
        d.update({ q: `Revoke the other ${sz[1]}?`, cells: secondCells(second), warn: null });
        d.partial(`Transaction 1 of 2 landed · read back at block N · ${sz[0]} of ${n} revoked`, [keepRest(sz[1]), signSecond(second)]);
      } }]);
    fill(oldSlot, 
      el("h3", { class: "part-card-head", id: "op-old", tabindex: "-1" }, `Old keys on your ${D.OLD_KEYS} players`),
      heldList.node, fellBtn ? el("div", { class: "part-answers" }, fellBtn) : null,
      st.fellFreed ? el("p", { class: "hint" }, "Fell's old key was revoked with its stake, in its own transaction.") : null,
      dec.node,
      el("p", { class: "hint" }, `Lark and Fell start unticked: revoking theirs disowns a stuck delegation. One transaction holds at most 40 messages, whoever signs, so ${n} revokes go as ${sz.map(String).join(" + ")}. Nothing revokes a key on its own: a key held by a delegation stays registered, with its access, until someone revokes it.`));
  }

  // ---- Fell's cancel and revoke, one transaction (L5 4c)
  function openFell(opener) {
    walkDialog({ title: "Fell · a 0.2 Alpha defusion holds its old key", opener, build: (close) => {
      const dec = decision({ label: "Revoke key", q: D.FELL.q, kind: "destructive", cells: D.FELL.cells,
        answers: [{ label: "Keep the key", run: () => close() }, demoAnswer("Review and sign", { danger: true, keepLabel: true, walk: () => ({
          lines: ["Cancel Fell's defusion, then revoke its old key", "Message 1 · reactor cancel defusion", "Message 2 · address revoke", "Signer: your primary key", "2 of at most 40 messages in one transaction"],
          onApprove: () => { st.fellFreed = true; st.ticked = st.ticked.filter((n) => n !== "Fell"); close(() => result.node); drawOld(); result.say(D.FELL.lands); } }) })] });
      return [dec.node, el("p", { class: "hint" }, "The cancel needs the defusion still waiting (until date F). If Halcyon is jailed when it lands, the cancel is refused (staking, code 7), so the revoke does not land either: nothing changes and the key stays yours. Its own transaction, apart from the batch: if the cancel is refused, the batch still goes.")];
    } });
  }

  drawCards(); drawOld();
  main.append(frame("who can act on an operator's fifty players", "#operator/who-can-act",
    el("p", { class: "part-headline" }, "Who can act on your players"),
    result.node, cardsSlot, oldSlot));
}

// ================================================================ #operator/rename (L5 6)
function renderRename(main) {
  const sz = splitEven(range(D.PLAYERS_TOTAL)).map((b) => b.length);
  const dec = decision({ label: "Rename 50", q: `Rename all ${D.PLAYERS_TOTAL}?`, steps: STEPS,
    cells: { costs: batchCosts(sz, "operator"), takes: `All ${D.PLAYERS_TOTAL} players get new names: ${D.RENAMES.slice(0, 2).map(([a, b]) => `${a} → ${b}`).join(", ")}, …`, others: "Old names stay in the record, linked to the new ones", undo: "Rename again; the record keeps every name" },
    answers: [] });
  dec.track(1);
  const tx = (i) => ({ label: i ? `Sign transaction ${i + 1} of ${sz.length}` : `Rename all ${D.PLAYERS_TOTAL}`, signs: true, keepLabel: true, run: async (d, b) => {
    d.wait("Waiting for you to sign · walkthrough, nothing is signed"); d.track(i + 2);
    const ok = await demoSheet({ opener: b, lines: [`Transaction ${i + 1} of ${sz.length} · ${sz[i]} players`, `Message ×${sz[i]} · player update name`, "Signer: your operator key"] });
    if (!ok) { d.busy(false); d.track(i + 2, { fail: true }); d.answers([{ label: "Keep the names", notnow: true }, tx(i)]); d.status("result", i ? `Transaction ${i} of ${sz.length} landed. You cancelled the next one, so ${sz[i]} players keep their names.` : "You cancelled it. Nothing changed, and nothing was signed."); return; }
    if (i + 1 < sz.length) { d.partial(`Transaction ${i + 1} of ${sz.length} landed · ${sz.slice(0, i + 1).reduce((a, x) => a + x, 0)} of ${D.PLAYERS_TOTAL} renamed`, [tx(i + 1), { label: "Stop here", run: (x) => x.landed(`Stopped after transaction ${i + 1} of ${sz.length}. The rest keep their names.`, []) }]); return; }
    d.landed(`${D.PLAYERS_TOTAL} of ${D.PLAYERS_TOTAL} renamed · old names stay in the record · read back at block N`, []);
  } });
  setAnswers(dec, [{ label: "Keep the names", notnow: true }, tx(0)]);
  main.append(frame("renaming an operator's fifty players", "#operator/rename",
    el("p", { class: "part-headline" }, "Rename your players"),
    stateBlock("warning", D.RENAME_WHY),
    el("p", { class: "part-caption" }, "New names · preview"),
    el("ul", { class: "part-list" }, D.RENAMES.map(([a, b]) => el("li", {}, `${a} → ${b}`)), el("li", {}, "…")),
    dec.node,
    el("p", { class: "hint" }, `Honest: old names stay in the record. A transaction holds at most 40 messages, and there are ${D.PLAYERS_TOTAL}, so it is ${sz.join(" + ")}; a rename counts toward the 40-a-block cap whichever key signs.`)));
}

export function registerOperatorDemo() {
  page("operator", "players", "Your 50 players · walkthrough", renderPlayers);
  page("operator", "who-can-act", "Who can act · walkthrough", renderWhoCanAct);
  page("operator", "rename", "Rename players · walkthrough", renderRename);
}
export { OPERATOR_DEMO_PAGES } from "./demo-pages.js";
