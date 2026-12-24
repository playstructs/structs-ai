// Signing, made visible. The Lab's key lives in this browser, so its "wallet" is an in-page
// sheet: it names what is signed, by which key, and the network fee, and asks
// Approve and sign or Reject. It replaces window.confirm().
//
// - The chain is asked first (simulate): a refusal is shown on the decision and never opens the sheet.
// - While the sheet is open it holds the one signing queue (core.hold), so the autopilot's
//   submissions wait and nothing else can take the account's sequence number.
// - Over 40 messages, the batch is split into transactions of at most 40 (core.chunk), each
//   with its own sheet; a partial landing says "Transaction 1 of 2 landed".
// - Nothing signs in demo mode: signSheet and signAndSend throw.

import { el, pretty, loadAccount, simulateFull, feeLine, priced, broadcastNow, hold, chunk, MSG_CAP_TX, codeLabel, codespaceOf, errorCode, explain, lessonCard } from "../core.js";
import { SHEET_TITLE, WALLET_FEE, messageLines } from "./rules.js";
import { openDialog } from "./dialog.js";
import { DemoError, assertLive } from "./demomode.js";
import { settled } from "../state.js";

export { DemoError };
const short = (a) => (a && a.length > 20 ? `${a.slice(0, 12)}…${a.slice(-6)}` : a || "");

/** The sheet's lines: what it signs, by whom, the fee and the cap count. */
export function sheetLines({ typeUrls, address, fee, index = 0, count = 1 }) {
  return [
    count > 1 ? `Transaction ${index + 1} of ${count}` : null,
    ...messageLines(typeUrls),
    `Signer: your Lab key · ${short(address)}`,
    typeUrls.some(priced) ? feeLine(fee) : WALLET_FEE,
    `${typeUrls.length} of at most ${MSG_CAP_TX} messages in one transaction`,
  ].filter(Boolean);
}

/** Draw the sheet; answer(true|false) is called once with Approve or Reject (Escape rejects). */
function sheet({ title = "", lines, summary, json, opener, note, answer, rawLabel = "The messages, as signed" }) {
  let done = false;
  const finish = (ok) => { if (done) return; done = true; dlg.close(ok ? null : opener); answer(ok); };
  const dlg = openDialog({
    title: title || SHEET_TITLE, cls: "part-wallet", opener, onDismiss: () => finish(false),
    body: [
      summary ? el("p", { class: "part-wallet-what" }, summary) : null,
      title ? el("details", { class: "raw" }, el("summary", {}, "What is signed, and by which key"), el("ul", { class: "part-wallet-lines" }, [SHEET_TITLE, ...lines].map((l) => el("li", {}, l)))) : el("ul", { class: "part-wallet-lines" }, lines.map((l) => el("li", {}, l))),
      json ? el("details", { class: "raw" }, el("summary", {}, rawLabel), el("pre", {}, json)) : null,
      el("p", { class: "part-wallet-note" }, note),
      el("div", { class: "part-answers" },
        el("button", { type: "button", class: "sui-screen-btn sui-mod-primary part-btn is-rec", onclick: () => finish(true) }, "Approve and sign"),
        el("button", { type: "button", class: "sui-screen-btn sui-mod-secondary part-btn", onclick: () => finish(false) }, "Reject")),
    ],
  });
  return dlg;
}

/**
 * The signing sheet. Resolves true on Approve and sign, false on Reject (or Escape).
 * msgs are built messages ({ typeUrl, value }). Throws in demo mode.
 */
export function signSheet({ msgs, title = "", summary = "", fee, account = loadAccount(), index = 0, count = 1, opener = document.activeElement } = {}) {
  assertLive(opener);
  const paid = msgs.some((m) => priced(m.typeUrl));
  if (paid && !fee) throw new Error("Review the network fee before signing.");
  return new Promise((resolve) => sheet({ title,
    lines: sheetLines({ typeUrls: msgs.map((m) => m.typeUrl), address: account?.address, fee, index, count }),
    summary, json: pretty(msgs.map((m) => ({ typeUrl: m.typeUrl, value: m.value }))), opener,
    note: paid ? feeLine(fee) : "The autopilot waits while this is open. Testnet only: this key holds nothing of value.", answer: resolve,
  }));
}

/**
 * The signing sheet for a message that is not a transaction: a proof, or a guild's join
 * request. Nothing goes on chain from the signature itself. lines say what it signs and why;
 * text is the exact message. Resolves true on Approve and sign. Throws in demo mode.
 */
export function signTextSheet({ lines = [], summary = "", text = "", signer = "", opener = document.activeElement } = {}) {
  assertLive(opener);
  return new Promise((resolve) => sheet({
    lines: [...lines, signer || `Signer: your Lab key · ${short(loadAccount()?.address)}`, WALLET_FEE].filter(Boolean),
    summary, json: text || null, rawLabel: "The exact words signed", opener,
    note: "A signature, not a transaction. Testnet only: this key holds nothing of value.", answer: resolve,
  }));
}

/** The same sheet for the parts gallery: sample lines, and neither answer signs anything. */
export function sampleSheet({ typeUrls, summary, opener = document.activeElement, answer = () => {} }) {
  return sheet({ lines: sheetLines({ typeUrls, address: "structs1sample000000000000000000000000000" }), summary, opener,
    note: "Sample data · not on chain. Neither answer signs anything here.", answer });
}

/** The plain reason for a failure, from the docs' error table when it knows it. */
function reasonOf(text, code, codespace) {
  const lesson = explain(text, code, codespace);
  const plain = lesson.rows[0]?.meaning?.replace(/`/g, "") || String(text || "").split("\n")[0].slice(0, 240);
  return { plain, lesson: lesson.rows.length || lesson.rules.length ? el("details", { class: "raw" }, el("summary", {}, "Why it happened"), lessonCard(lesson)) : null };
}

/**
 * Simulate, show the sheet, sign, broadcast, and tell the decision what happened.
 * dec is a decision() API. Returns the last transaction's response, or null.
 */
export async function signAndSend({ dec, msgs, summary, opener, onLanded, recovery = [] }) {
  assertLive(dec?.region || opener);
  const account = loadAccount();
  if (!account?.playerId) { dec.refused("You have no Lab player yet, so there is nothing to sign with. Nothing was sent."); return null; }
  const txs = chunk(msgs, MSG_CAP_TX);
  let res = null;
  for (let i = 0; i < txs.length; i++) {
    const tx = txs[i], of = txs.length > 1 ? ` (transaction ${i + 1} of ${txs.length})` : "";
    dec.checking(`Checking with the chain${of}. Nothing is sent yet.`);
    const release = await hold();
    let approved = false;
    try {
      let fee;
      try { ({ fee } = await simulateFull(account, tx)); }
      catch (e) {
        const text = e.message || String(e);
        if (e.network) { dec.refused(text, { recovery }); return null; }
        const code = errorCode(e), { plain, lesson } = reasonOf(text, code, e.codespace);
        const lead = i ? `Transaction ${i} of ${txs.length} landed; the chain would refuse the next one, so it was not sent. ` : "The chain would refuse this, so nothing was sent. ";
        dec.refused(lead + plain, { code: code ? codeLabel(code, e.codespace || codespaceOf(text, code)) : "", lesson, recovery });
        return null;
      }
      dec.wait(`Waiting for you to sign${of}`);
      // The sheet asks the decision's own question and says its cost; the technical lines fold under it.
      const title = dec.opts?.q || "", costs = [].concat(dec.opts?.cells?.costs || []).join(" · ");
      approved = await signSheet({ msgs: tx, fee, title, summary: [summary && summary !== title ? summary.replace(/([^.!?])$/, "$1.") : "", costs ? `Costs: ${costs[0].toLowerCase() + costs.slice(1)}.`.replace(/\.\.$/, ".") : ""].filter(Boolean).join(" "), account, index: i, count: txs.length, opener });
      if (!approved) { if (i) dec.partial(`Transaction ${i} of ${txs.length} landed. You cancelled the next one; it was not sent.`, [{ label: "Back", run: () => dec.reset() }]); else dec.rejected(); return null; }
      dec.wait(`Signing and sending${of}. Waiting for a block…`);
      res = await broadcastNow(account, tx, { fee });
    } catch (e) {
      if (e.demo) throw e;
      dec.refused(e.message || String(e), { recovery });
      return null;
    } finally { release(); }
    if (res.stage === "pending") { dec.late(`Sent${of} but not in a block yet: transaction ${short(res.txhash)}. Don't send it again; it is waiting for a block.`); return res; }
    if (res.code !== 0) {
      const { plain, lesson } = reasonOf(res.raw_log, res.code, res.codespace);
      const lead = res.stage === "check" ? "Rejected before it reached a block · nothing changed. " : `Failed in block ${res.height}${tx.some((m) => priced(m.typeUrl)) ? " · check the fee on the receipt" : ""}. `;
      dec.refused((i ? `Transaction ${i} of ${txs.length} stays landed. ` : "") + lead + plain, { code: codeLabel(res.code, res.codespace), lesson, recovery, step: dec.opts.steps.length });
      return res;
    }
    if (i < txs.length - 1) {
      const go = await new Promise((r) => dec.partial(`Transaction ${i + 1} of ${txs.length} landed`, [
        { label: `Sign transaction ${i + 2} of ${txs.length}`, signs: true, keepLabel: true, run: () => r(true) },
        { label: "Stop here", run: () => r(false) }]));
      if (!go) { dec.landed(`Stopped after transaction ${i + 1} of ${txs.length}. The rest were not sent.`); return res; }
    }
  }
  // It landed. The page re-reads your state next; if that fails, the landing still stands.
  let told = null;
  try { await settled(); told = onLanded ? await onLanded(res, dec) : null; }
  catch { told = { text: `Landed in block ${Number(res.height).toLocaleString("en-US")} · transaction ${short(res.txhash)}. Your numbers could not be read again just now: reload in a moment to see them.` }; }
  dec.landed(told?.text || `Landed in block ${Number(res.height).toLocaleString("en-US")} · transaction ${short(res.txhash)}`, told?.next || null);
  return res;
}
