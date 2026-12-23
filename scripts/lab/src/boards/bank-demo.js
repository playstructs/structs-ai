// L10 Guild bank, the officer acts, as a walkthrough with sample data: #guild/bank-officer.
// Mint (▲ when it adds less Alpha per token than the pool holds: it moves redeem value from
// the other holders to the guild vault), Confiscate and burn, the redeem fee (raising it is
// ▲), and Send from the guild vault. The bank is Tidewright Union's sample bank from
// src/demo/bank.js, inside one demoFrame; every answer opens the walkthrough wallet, which
// signs nothing. The figures come from chain/bank.js, the same arithmetic the live page uses.

import { el } from "../core.js";
import { demoFrame } from "../ui/demo.js";
import { decision } from "../ui/decision.js";
import { field, picker } from "../ui/form.js";
import { row } from "../ui/sui.js";
import { page } from "../ui/nav.js";
import { demoAnswer } from "../ui/demosign.js";
import { backLink } from "../ui/nav.js";
import { walkNav, resultSlot, walkDialog, dialogButton, setAnswers } from "./demo-kit.js";
import { mintEffect, burnEffect } from "../chain/bank.js";
import * as D from "../demo/bank.js";
const fill = (n, ...kids) => n.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));

const sui = (...kids) => el("div", { class: "sui-scope bank-demo" }, ...kids);
const n0 = (x) => Math.round(x).toLocaleString("en-US");
const n1 = (x) => x.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const n2 = (x) => x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signed = (x) => `${x < 0 ? "−" : "+"}${n0(Math.abs(x))}`;
const notNow = (close, label = "Not now") => ({ label, run: () => close() });

function renderBankOfficer(main) {
  const bank = { ...D.BANK };
  const result = resultSlot();
  const body = el("div", {});
  const ratio = () => bank.collateral / bank.supply;
  const pays = () => ratio() * (1 - bank.outFee);

  function draw() {
    fill(body, 
      el("p", { class: "part-headline" }, `Bank · ${D.BANK.token}`),
      result.node,
      el("p", { class: "bank-lead" }, `${n0(bank.collateral)} Alpha backs ${n0(bank.supply)} tokens, ${n2(ratio())} Alpha each; after the ${n0(bank.outFee * 100)}% redeem fee each pays out ${n2(pays())} Alpha.`),
      el("div", { class: "bank-rows" },
        row("Tokens in existence", n0(bank.supply)),
        row("Alpha behind them", `${n0(bank.collateral)} · in collateral; raids cannot touch it`),
        row("Guild vault", `${n0(bank.vaultAlpha)} Alpha · ${n0(bank.vaultTokens)} tokens`),
        row("Your tokens", `${n0(bank.yours)} · redeem for ${n1(bank.yours * pays())} Alpha`)),
      el("p", { class: "hint" }, "How a mint works: the guild vault pays the Alpha into the collateral pool, the Alpha that backs every token, and every new token goes into the guild vault. A mint that adds less Alpha per token than the pool holds lowers what every token redeems for."),
      el("div", { class: "part-answers" },
        dialogButton("Mint", (b) => openMint(b)), dialogButton("Set the redeem fee", (b) => openFee(b)), dialogButton("Send", (b) => openSend(b), { name: "Send from the guild vault, opens a decision" })),
      el("hr", { class: "part-divider" }),
      el("div", { class: "part-answers" }, dialogButton("Confiscate tokens", (b) => openConfiscate(b), { danger: true })),
      el("p", { class: "hint" }, "Redeem is live for your own tokens on the bank page: ", el("a", { class: "part-link", href: "#guild/bank" }, "Bank", el("span", { "aria-hidden": "true" }, "\u00a0→"))),
    );
  }
  const landed = (close, text) => { close(() => result.node); draw(); result.say(text); };

  // ---- Mint (L10 2, 2a, 2b)
  function openMint(opener) {
    walkDialog({ title: "Mint tokens", opener, build: (close) => {
      const alphaIn = field({ label: "Alpha in", value: String(D.MINT.alphaIn), required: true, inputmode: "numeric", validate: (v) => (!/^\d+$/.test(v) || Number(v) <= 0 ? "A whole number of Alpha above 0." : Number(v) > bank.vaultAlpha ? `At most ${n0(bank.vaultAlpha)}: the guild vault holds ${n0(bank.vaultAlpha)} Alpha` : ""), onInput: () => redraw() });
      const tokensOut = field({ label: "Tokens out", value: String(D.MINT.tokensOut), required: true, inputmode: "numeric", validate: (v) => (!/^\d+$/.test(v) || Number(v) <= 0 ? "A whole number of tokens above 0." : ""), onInput: () => redraw() });
      const fx = () => mintEffect({ collateral: bank.collateral, supply: bank.supply, fee: bank.outFee, vaultTokens: bank.vaultTokens, vaultAlpha: bank.vaultAlpha, alphaIn: Number(alphaIn.value()) || 0, tokensOut: Number(tokensOut.value()) || 0 });
      const view = () => {
        const e = fx(), a = Number(alphaIn.value()) || 0, t = Number(tokensOut.value()) || 0;
        return {
          q: `Mint ${n0(t)} tokens for ${n0(a)} Alpha?`, kind: e.dilutes ? "destructive" : "undo-none",
          warn: e.dilutes ? `Every token, the new ${n0(t)} included, is then backed by ${n2(e.after)} Alpha and redeems for ${n2(e.paysAfter)}; your ${n0(bank.yours)} for about ${n1(bank.yours * e.paysAfter)}.` : null,
          cells: { costs: `${n0(a)} Alpha from the guild vault`, takes: `${n0(t)} new tokens into the guild vault; the Alpha goes into collateral`,
            others: e.dilutes
              ? [`The ${n0(e.others)} tokens outside the guild vault, your ${n0(bank.yours)} tokens included: about ${signed(e.othersDelta)} Alpha of redeem value`, `The guild vault: about ${signed(e.vaultTotalDelta)} Alpha in all, its tokens ${signed(e.vaultTokensDelta)} Alpha less the ${n0(a)} Alpha it pays in`, `About ${n0(e.feeKept)} Alpha stays in the pool: the ${n0(bank.outFee * 100)}% redeem fee on this ${n0(a)} Alpha, which no holder's redeem value includes`, `Guild log: ${bank.actor} minted ${n0(t)} tokens for ${n0(a)} Alpha`]
              : [`Every token stays backed by ${n2(e.after)} Alpha or more: no holder loses redeem value`, `Guild log: ${bank.actor} minted ${n0(t)} tokens for ${n0(a)} Alpha`],
            undo: "None" },
        };
      };
      const hint = el("p", { class: "part-fld-hint" });
      const dec = decision({ label: "Mint", ...view(), kids: [], answers: [] });
      const answers = () => [notNow(close), demoAnswer("Review and sign", { danger: fx().dilutes, keepLabel: true, undoNone: true,
        unavailable: alphaIn.problem(false) ? (fx().vaultShort ? `Alpha in is above the ${n0(bank.vaultAlpha)} Alpha the guild vault holds` : alphaIn.problem(false)) : tokensOut.problem(false),
        walk: () => {
          if (alphaIn.check() || tokensOut.check()) return null;
          const a = Number(alphaIn.value()), t = Number(tokensOut.value());
          return { lines: [`Mint ${n0(t)} Tidewright tokens for ${n0(a)} Alpha`, "Message: guild bank mint", `Signer: ${bank.actor}'s key`],
            onApprove: () => { bank.collateral += a; bank.supply += t; bank.vaultAlpha -= a; bank.vaultTokens += t; landed(close, `${n0(t)} tokens minted into the guild vault · read back at block N`); } };
        } })];
      function redraw() {
        const e = fx(), w = view();
        hint.textContent = `${n0(e.parTokens)} tokens keep every token at ${n2(e.before)} Alpha; minting more lowers what each token redeems for`;
        dec.opts.kind = w.kind; dec.update(w); setAnswers(dec, answers());
      }
      dec.region.addEventListener("dashed", () => { alphaIn.check(); tokensOut.check(); });
      redraw();
      return [el("div", { class: "part-row-fields" }, alphaIn.node, tokensOut.node), hint, dec.node,
        el("p", { class: "hint" }, "You choose both numbers, so a mint can dilute. It can't be undone, so Not now is recommended. Needs mint and spend rights on the guild, which ranks 1 and Thistle hold.")];
    } });
  }

  // ---- Confiscate and burn (L10 4, 4a, 4b)
  function openConfiscate(opener) {
    walkDialog({ title: "Confiscate and burn", opener, build: (close) => {
      const slot = el("div", {});
      const pick = picker({ label: "Holder", items: D.CONFISCATE.holders, noun: "address", hint: "each address is confiscated separately", onChoose: (x) => drawFor(D.CONFISCATE.holders.find((h) => h.value === x.value)) });
      function drawFor(h) {
        const pool = h.value === "pool", most = pool ? h.tokens - h.owed : h.tokens;
        const who = pool ? "offer 10-3's owner" : "Vesk";
        const tokens = field({ label: "Tokens", value: String(h.tokens), required: true, inputmode: "numeric", validate: (v) => (!/^\d+$/.test(v) || Number(v) <= 0 ? "A whole number of tokens above 0." : Number(v) > most ? (pool ? `At most ${most}: offer 10-3's collateral pool owes its buyers ${h.owed} of its ${h.tokens} tokens` : `At most ${h.tokens}: the holder has ${h.tokens}`) : ""), onInput: () => redraw() });
        const reason = field({ label: "Reason", value: pool ? "Offer 10-3 was paid for with stolen tokens" : D.CONFISCATE.reason, required: true, emptyError: "Required: write a reason", hint: D.CONFISCATE.reasonHint.replace("Vesk", who), onInput: () => redraw() });
        const view = () => {
          const t = Number(tokens.value()) || 0, e = burnEffect({ collateral: bank.collateral, supply: bank.supply, burned: t, vaultTokens: bank.vaultTokens });
          return { q: `Confiscate and burn ${n0(t)} tokens from ${pool ? "offer 10-3's collateral pool" : h.value === "key" ? "Vesk's agent key" : "Vesk's vault"}?`,
            warn: `${pool ? "Offer 10-3's pool" : "Vesk"} loses ${n0(t)} tokens for good, and the Alpha behind them stays in the bank: the guild vault, which you control, gains about ${n0(e.vaultGain)} Alpha of backing; other holders gain about ${n0(e.othersGain)}.`,
            cells: { costs: "Free", takes: `${n0(t)} of ${pool ? "the pool's" : "Vesk's"} tokens, gone for good`,
              others: [`The guild vault's ${n0(bank.vaultTokens)} tokens gain about ${n0(e.vaultGain)} Alpha of backing; the other ${n0(e.others)} tokens gain about ${n0(e.othersGain)} between them`, `Guild log: ${bank.actor} burned ${n0(t)} tokens from ${pool ? "offer 10-3" : "Vesk"}; ${who} gets your reason as a message`], undo: "None" } };
        };
        const dec = decision({ label: "Confiscate and burn", ...view(), kind: "destructive", answers: [] });
        const answers = () => [notNow(close, "Keep the tokens"), demoAnswer("Review and sign", { danger: true, keepLabel: true, undoNone: true,
          unavailable: tokens.problem(false) ? `Tokens is above ${most}, the most that can be taken${pool ? " while its agreements run" : ""}` : !reason.value() ? "Required: write a reason" : "",
          walk: () => {
            if (tokens.check() || reason.check()) return null;
            const t = Number(tokens.value());
            return { lines: [`Confiscate and burn ${n0(t)} Tidewright tokens`, "Message: guild bank confiscate and burn", `Signer: ${bank.actor}'s key`],
              onApprove: () => { bank.supply -= t; landed(close, `${n0(t)} tokens burned · ${n0(bank.supply)} left behind ${n0(bank.collateral)} Alpha · read back at block N`); } };
          } })];
        function redraw() { dec.update(view()); setAnswers(dec, answers()); }
        dec.region.addEventListener("dashed", () => { tokens.check(); reason.check(); });
        setAnswers(dec, answers());
        fill(slot, tokens.node, reason.node, dec.node);
      }
      return [pick.node, el("p", { class: "hint" }, "Type Vesk, or Offer, to choose a holder."), slot, el("p", { class: "hint" }, "The strongest power a guild has over holders. No rank holds it in this guild. The burn carries no reason: it goes to the holder as a separate message.")];
    } });
  }

  // ---- Fees (L10 5): raising the redeem fee is ▲
  function openFee(opener) {
    walkDialog({ title: `Redeem fee · ${n0(bank.outFee * 100)}%`, opener, build: (close) => {
      const now = bank.outFee * 100;
      const f = field({ label: "New redeem fee", value: String(now + 1), unit: "%", required: true, inputmode: "decimal", hint: "0 to under 100%", validate: (v) => (!/^\d+(\.\d+)?$/.test(v) || Number(v) >= 100 ? "A percent from 0 to under 100." : Number(v) === now ? `The fee is already ${now}%.` : ""), onInput: () => redraw() });
      const view = () => {
        const p = Number(f.value()) || 0, up = p > now, each = ratio() * (1 - p / 100);
        return { q: `Set the redeem fee to ${p}%?`, kind: up ? "destructive" : "policy",
          cells: { costs: "Free", takes: `The redeem fee: ${now}% → ${p}%, from the next redeem`,
            others: [`Every holder: each token redeems for ${n2(each)} Alpha, not ${n2(pays())}; your ${n0(bank.yours)} for ${n1(bank.yours * each)}, not ${n1(bank.yours * pays())}; the fee stays in the pool`, `Guild log: ${bank.actor} set the redeem fee to ${p}%; every holder is told the new fee`],
            undo: `Set the redeem fee back to ${now}%` }, up };
      };
      const dec = decision({ label: "Fees", ...view(), answers: [] });
      const answers = () => [notNow(close, `Keep the fee at ${now}%`), demoAnswer("Review and sign", { danger: view().up, keepLabel: true, unavailable: f.problem(false), walk: () => {
        if (f.check()) return null;
        const p = Number(f.value());
        return { lines: [`Set the redeem fee to ${p}%`, "Message: guild update bank convert out fee", `Signer: ${bank.actor}'s key`], onApprove: () => { bank.outFee = p / 100; landed(close, `Redeem fee ${p}% · each token pays out ${n2(pays())} Alpha · read back at block N`); } };
      } })];
      function redraw() { const w = view(); dec.opts.kind = w.kind; dec.update(w); setAnswers(dec, answers()); }
      redraw();
      return [el("ul", { class: "part-list", "aria-label": "Fees now" }, el("li", {}, `Fee to buy tokens · ${n0(bank.inFee * 100)}%`), el("li", {}, `Fee to redeem · ${n0(now)}%`)), f.node, dec.node,
        el("p", { class: "hint" }, "Owner or a direct admin grant only. A rise takes value from every holder, so keeping the fee is recommended; no message can schedule it for later.")];
    } });
  }

  // ---- Send from the guild vault (L10 6, 6a)
  function openSend(opener) {
    walkDialog({ title: "Send from the guild vault", opener, build: (close) => {
      let to = null;
      const amount = field({ label: "Amount", value: "20", unit: "Alpha", required: true, inputmode: "numeric", hint: `the guild vault holds ${n0(bank.vaultAlpha)} Alpha`, validate: (v) => (!/^\d+$/.test(v) || Number(v) <= 0 ? "A whole number of Alpha above 0." : Number(v) > bank.vaultAlpha ? `The guild vault holds ${n0(bank.vaultAlpha)} Alpha.` : ""), onInput: () => redraw() });
      const pick = picker({ label: "To", items: D.SEND_TO, noun: "member", hint: "any player or guild vault can receive; members first, others marked \"not your guild\"", onChoose: (x) => { to = x.value; redraw(); } });
      const view = () => {
        const a = Number(amount.value()) || 0;
        return { q: to ? `Send ${n0(a)} Alpha from the guild vault to ${to} (${to === "Brannoc" ? "1-12" : "1-77"})?` : `Send ${n0(a)} Alpha from the guild vault?`,
          cells: { costs: `${n0(a)} Alpha from the guild vault`, takes: `It goes into ${to ? `${to}'s vault` : "the vault you choose"}`,
            others: [`The guild vault, which ${D.SPENDERS} can spend: ${n0(bank.vaultAlpha)} → ${n0(bank.vaultAlpha - a)} Alpha`, `Guild log: ${bank.actor} sent ${n0(a)} Alpha from the guild vault${to ? ` to ${to}` : ""}`],
            undo: `None: only ${to || "the receiver"} can send it back` } };
      };
      const dec = decision({ label: "Send", ...view(), kind: "others-assets", answers: [] });
      const answers = () => [notNow(close), demoAnswer("Review and sign", { keepLabel: true, unavailable: !to ? "choose who receives it first" : amount.problem(false), walk: () => {
        if (amount.check()) return null;
        const a = Number(amount.value());
        return { lines: [`Send ${n0(a)} Alpha from the guild vault to ${to}`, "Message: vault send", `Signer: ${bank.actor}'s key`], onApprove: () => { bank.vaultAlpha -= a; landed(close, `${n0(a)} Alpha sent from the guild vault to ${to} · read back at block N`); } };
      } })];
      function redraw() { dec.update(view()); setAnswers(dec, answers()); }
      setAnswers(dec, answers());
      return [pick.node, amount.node, dec.node, el("p", { class: "hint" }, "A rank grant can move money: Others names who can spend the guild vault.")];
    } });
  }

  draw();
  main.append(sui(backLink("Back to your guild", "#guild/bank"), demoFrame(`${D.BANK.token}: the bank, as its owner runs it`,
    walkNav("#guild/bank-officer"),
    el("p", {}, "Minting, confiscating, setting fees and sending from the guild vault need officer rights or a direct grant. This walkthrough draws them on a sample bank: 10,000 Alpha behind 10,000 tokens, a 1% redeem fee. Every answer opens the walkthrough wallet, which signs nothing."),
    body)));
}

export function registerBankDemo() {
  page("guild", "bank-officer", "Bank · walkthrough", renderBankOfficer);
}
export { BANK_DEMO_PAGES } from "./demo-pages.js";
