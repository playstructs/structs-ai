// Sending, explained: simulate or sign one message and render what happened, with the
// lesson on failure and the same step as a structsd command and a Desktop MCP call.
// Every real send opens the signing sheet after the chain accepts it in simulation; a risky
// message says what it hands over. The sheet holds the signing queue until it closes. Decisions (ui/decision.js)
// sign through ui/sign.js directly.

import { CONFIG, el, pretty, fmt, loadAccount, buildMsg, simulateFull, feeLine, priced, broadcastNow, hold, forget, landed, lessonCard, explain, errorCode, elsewhere, codeLabel } from "./core.js";
import { reread } from "./state.js";
import { idLink, set, btn, announce, toast } from "./ui/base.js";
import { signSheet } from "./ui/sign.js";
import { assertLive } from "./ui/demomode.js";
import { chargeWait } from "./ui/rules.js";

// After a send lands, main.js redraws the status strip; it registers that here so the
// modules do not import each other.
let CHANGED = () => {};
export function onChanged(fn) { CHANGED = fn; }

export function elsewhereBox(typeUrl, payload, extra) {
  const e = elsewhere(typeUrl, payload, extra);
  if (!e) return null;
  return el("div", { class: "elsewhere" }, el("p", { class: "label" }, "The same step elsewhere"),
    el("code", { class: "cli" }, e.cli), e.mcp && el("code", { class: "mcp" }, e.mcp),
    el("div", { class: "row" }, btn("Copy CLI", () => navigator.clipboard?.writeText(e.cli)), e.mcp && btn("Copy MCP", () => navigator.clipboard?.writeText(e.mcp))));
}

/** The last few things you signed here that landed, newest first: { height, says, txhash }. */
export const ORDERS = [];
const plain = (lesson, text) => { const r = lesson.rows[0]; const words = (r ? `${r.meaning} ${r.fix || ""}` : String(text).split("\n")[0].slice(0, 200)).replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/`/g, ""); return words; };
// Messages that hand over control, money or permissions: always ask before sending.
export const RISKY = { PlayerUpdatePrimaryAddress: "hands control of this player to another key", VaultSend: "sends Alpha out of your vault", PlayerSend: "sends Alpha to another player", AddressRegister: "lets another key act for this player", AddressRevoke: "removes a key from this player", GuildUpdateOwnerId: "gives a guild to someone else", AllocationTransfer: "gives an allocation to someone else", PermissionGrantOnAddress: "gives permissions to another key", PermissionSetOnAddress: "changes another key's permissions", PermissionGrantOnObject: "gives permissions on one of your objects", PermissionSetOnObject: "changes permissions on one of your objects", StructTrash: "destroys a struct for good" };
/**
 * Simulate or send a message and render what happened, with the lesson on failure.
 * Risky messages, and any send with { sheet: true }, ask in the signing sheet first; a
 * refusal in simulation never opens it. summary is the sheet's line saying what it signs.
 */
export async function send(typeUrl, payload, out, { really = true, after, sheet = false, summary = "", title = "", says = "" } = {}) {
  try { assertLive(out); } catch (e) { set(out, el("p", { class: "hint" }, e.message)); return null; }
  const account = loadAccount();
  const risky = RISKY[typeUrl.replace("/structs.structs.Msg", "")];
  // Every send the Lab signs goes through the sheet: checked with the chain first, then
  // Approve and sign or Reject. `sheet` is kept for callers that ask for it by name.
  const useSheet = really;
  const opener = document.activeElement;
  setTimeout(() => out.scrollIntoView?.({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 50);
  set(out, el("p", {}, really ? "Checking with the chain before you sign…" : "Simulating (nothing is sent)…"));
  let msg;
  try { msg = buildMsg(typeUrl, payload, account); } catch (e) { set(out, el("p", { class: "bad" }, "Could not build the message: " + e.message)); return null; }
  const shown = el("details", { class: "raw" }, el("summary", {}, "The message"), el("pre", {}, pretty({ typeUrl, value: { ...payload, creator: account.address } })));
  const also = elsewhereBox(typeUrl, payload);
  try {
    let res;
    // The sheet holds the signing queue from the check to the broadcast, so nothing else
    // (the autopilot included) takes the account's sequence number in between.
    const release = useSheet ? await hold() : null;
    try {
      const { gas, fee } = await simulateFull(account, msg);
      if (!really) { announce(`The chain would accept this. Nothing was sent.`); set(out, el("p", { class: "ok" }, `✓ The chain would accept this (simulated gas ${fmt(gas)}). Nothing was sent. ${priced(typeUrl) ? feeLine(fee) : ""}`), shown, also); return { simulated: true }; }
      if (useSheet) {
        const ok = await signSheet({ msgs: [msg], fee, title, summary: [summary, risky ? `This message ${risky}. It cannot be undone from the Lab.` : ""].filter(Boolean).join(" ") || `Send ${typeUrl.replace("/structs.structs.Msg", "")}`, account, opener });
        if (!ok) { const line = el("p", { class: "part-status is-result", tabindex: "-1" }, "You cancelled it. Nothing was sent."); set(out, line, shown, also); line.focus(); return null; }
        set(out, el("p", { role: "status" }, "Signing and sending…"));
        res = await broadcastNow(account, msg, { fee });
      }
    } finally { release?.(); }
    if (res.stage === "pending") { set(out, el("p", {}, "Sent (", idLink(res.txhash), ") but not in a block yet. Don't send it again: it is waiting for a block. Open the transaction in a minute to see the result."), shown, also); setTimeout(() => { forget(); reread().then(() => CHANGED()).catch(() => {}); }, 30000); }
    else if (landed(res)) {
      const events = (res.events || []).filter((e) => e.type.startsWith("structs"));
      toast(el("span", {}, says ? `✓ ${says} ` : `✓ Included in block ${fmt(res.height)}. `, idLink(res.txhash)));
      ORDERS.unshift({ height: Number(res.height), says: says || typeUrl.replace("/structs.structs.Msg", "").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase(), txhash: res.txhash }); ORDERS.length = Math.min(ORDERS.length, 30);
      set(out, el("p", { class: "ok" }, `✓ ${says ? `${says} ` : ""}Included in block ${fmt(res.height)}. Transaction `, idLink(res.txhash), "."), shown, also,
        el("details", { class: "raw" }, el("summary", {}, `Events the chain emitted (${events.length})`), el("pre", {}, pretty(events))));
      forget("/player/"); forget("/struct/");
      // It landed. Whatever happens to the next read cannot undo that, so it must not read as a refusal.
      try { await reread(); CHANGED(); after?.(res); }
      catch { out.append?.(el("p", { class: "hint" }, "Your numbers could not be read again just now, so this page may still show the old ones. Reload in a moment.")); }
    } else {
      set(out, el("p", { class: "bad" }, `✗ ${res.stage === "check" ? "Rejected before it reached a block" : `Failed in block ${res.height}`}: ${codeLabel(res.code, res.codespace)}`), el("pre", {}, res.raw_log || ""), lessonCard(explain(res.raw_log, res.code, res.codespace)), shown, also);
    }
    return res;
  } catch (e) {
    const text = e.message || String(e);
    if (e.network) { set(out, el("p", { class: "bad" }, "✗ ", text), shown); return null; }
    if (e.demo) { set(out, el("p", { class: "hint" }, e.message)); return null; }
    const lesson = explain(text, errorCode(e)), wait = chargeWait(text);
    if (really) {
      const again = btn("Try again", () => send(typeUrl, payload, out, { really, after, sheet, summary, title, says }));
      const why = el("p", { class: "bad", role: "alert" }, wait ? `Not enough charge: you have ${wait.have} of ${wait.need}. Nothing was sent.` : `Refused, so nothing was sent. ${plain(lesson, text)}`);
      announce(why.textContent);
      set(out, why, el("div", { class: "row" }, again), el("details", { class: "raw" }, el("summary", {}, "What the chain said"), el("pre", {}, text.slice(0, 1200)), lessonCard(lesson), shown, also));
      if (wait) { const ready = Date.now() + 1000 * (wait.need - wait.have + 1) * CONFIG.blockSeconds, t = setInterval(tick, 500); again.disabled = true; tick(); function tick() { const left = Math.ceil((ready - Date.now()) / 1000); if (left <= 0 || !again.isConnected && left < 0) { clearInterval(t); again.disabled = false; again.textContent = "Try again"; } else again.textContent = `Ready in ${left} s`; } }
      return null;
    }
    announce(really ? "Refused before sending. Nothing was sent. The reason is below." : "The chain would refuse this. The reason is below.");
    set(out, el("p", { class: "bad" }, really ? "✗ The chain refused it in its check before sending: nothing was sent and nothing changed." : "✗ The chain would refuse this. Nothing was sent."), el("pre", {}, text.slice(0, 1200)), lessonCard(explain(text, errorCode(e))), shown, also);
    return null;
  }
}
