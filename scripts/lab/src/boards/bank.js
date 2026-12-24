// L10 Guild bank, read live: #guild/bank. Supply is the bank's total of uguild.<guild>
// (/cosmos/bank/v1beta1/supply/by_denom), the backing is the ualpha in the guild's collateral
// pool (/structs/guild_bank_collateral_address/<guild>, then its balances), and the ratio is
// one over the other, read now (facts §4). The fees come from the chain's guild record.
// Live for your own tokens: Redeem (GuildBankRedeem), Buy with Alpha (GuildBankConvert), and
// moving tokens from your Lab key into your vault first (PlayerSend), since a redeem burns
// from the vault. Mint, Confiscate, Fees and Send from the guild vault need officer rights:
// they are a walkthrough with sample data (boards/bank-demo.js).

import { el, fmt, height, lcdOr, loadAccount, buildMsg, forget } from "../core.js";
import { S, fresh, refresh } from "../state.js";
import { rawBlock } from "../ui/base.js";
import { decision } from "../ui/decision.js";
import { field } from "../ui/form.js";
import { tabs, disclosure } from "../ui/region.js";
import { row, stateBlock } from "../ui/sui.js";
import { pageLink, page } from "../ui/nav.js";
import { paged } from "../ui/board.js";
import { HOST } from "../host.js";
import { GUILD_NAV } from "./guildnav.js";
import { vaultBalances } from "../chain/reads.js";
import { pct } from "../chain/market.js";
import { redeemQuote, convertQuote, defaultFloor, unitsText, toUnits, ratioOf } from "../chain/bank.js";

const sui = paged("bank");
const A = (u) => `${unitsText(u)} Alpha`;
const T = (u) => `${unitsText(u)} token${big(u) === 1000000n ? "" : "s"}`;
const big = (x) => BigInt(x ?? 0);
const ratioText = (x) => (x == null ? "—" : x.toLocaleString("en-US", { maximumSignificantDigits: 6 }));
/** Tokens to one Alpha, for a token worth far less than an Alpha. */
const perAlpha = (each) => (each > 0 ? Math.round(1 / each).toLocaleString("en-US") : "—");

/** Everything the page reads, from the chain. */
async function readBank(which = "") {
  await fresh();
  const gid = which || S.player.Player.guildId, pid = S.account.playerId, denom = `uguild.${gid}`;
  const [chainGuild, supplyRes, collRes, guildVault, mine, onKey] = await Promise.all([
    lcdOr(`/structs/guild/${gid}`), lcdOr(`/cosmos/bank/v1beta1/supply/by_denom?denom=${encodeURIComponent(denom)}`),
    lcdOr(`/structs/guild_bank_collateral_address/${gid}`), vaultBalances(gid), vaultBalances(pid),
    lcdOr(`/cosmos/bank/v1beta1/balances/${S.account.address}`),
  ]);
  const collAddress = collRes?.internalAddressAssociation?.[0]?.address || "";
  const collBal = collAddress ? await lcdOr(`/cosmos/bank/v1beta1/balances/${collAddress}`) : null;
  const G = chainGuild?.Guild;
  if (G?.id !== gid) throw new Error("Could not verify the guild bank and its fees.");
  const keyTokens = big((onKey?.balances || []).find((b) => b.denom === denom)?.amount || 0);
  return {
    gid, pid, denom, G, name: G.name || `guild ${gid}`,
    supply: supplyRes?.amount ? big(supplyRes.amount.amount) : null,
    collateral: collBal ? big((collBal.balances || []).find((b) => b.denom === "ualpha")?.amount || 0) : null,
    collAddress, outFee: G.bankConvertOutFee || "0", inFee: G.bankConvertInFee || "0",
    guildVault, mine, myTokens: mine.by ? big(mine.by[denom] || 0n) : null, keyTokens, at: Date.now(), height: await height(),
    raw: { supply: supplyRes, collateral: collRes, collBal, guildVault, mine },
  };
}

async function renderBank(main, route) {
  const which = /^0-\d+$/.test(route?.rest?.[0] || "") ? route.rest[0] : "";
  if (!S?.player?.Player?.guildId) await fresh();
  if (!which && !S.player.Player.guildId) { main.append(sui(GUILD_NAV("#guild/bank"), stateBlock("empty", "Your player is in no guild, so there is no Central Bank to read."))); return; }
  const B = await readBank(which); HOST.chrome();
  const theirs = B.gid !== S.player.Player.guildId;
  const outPct = pct(B.outFee);
  const known = B.supply != null && B.collateral != null;
  const r = known ? ratioOf({ collateral: B.collateral, supply: B.supply, outFee: B.outFee }) : { each: null, pays: null };
  const lead = !known ? "The chain did not return this bank's supply or backing, so the ratio is unknown."
    : B.supply === 0n ? "No tokens exist yet: nothing backs anything."
    : r.each >= 0.01 ? `${A(B.collateral)} backs ${T(B.supply)}, ${ratioText(r.each)} Alpha each; after the ${outPct}% redeem fee each pays out ${ratioText(r.pays)} Alpha.`
    : `${A(B.collateral)} backs ${T(B.supply)}: about ${perAlpha(r.each)} tokens to an Alpha${outPct ? `, and ${perAlpha(r.pays)} after the ${outPct}% redeem fee` : ", with no redeem fee"}.`;
  const myQuote = known && B.myTokens ? redeemQuote({ amount: B.myTokens, collateral: B.collateral, supply: B.supply, outFee: B.outFee }).net : 0n;
  const gv = B.guildVault.by;

  main.append(sui(GUILD_NAV("#guild/bank"),
    el("p", { class: "part-headline" }, `Bank · ${B.name} token`),
    theirs ? el("p", {}, "This is not your guild. Its bank still sells to you and buys back from you, and it can take its own tokens out of your vault. ", el("a", { href: "/tokenomics/guild-tokens" }, "How guild tokens work")) : null,
    el("p", { class: "bank-lead" }, lead),
    el("div", { class: "bank-rows" },
      row("Tokens in existence", B.supply == null ? "unknown" : unitsText(B.supply)),
      row("Alpha behind them", B.collateral == null ? "unknown" : unitsText(B.collateral)),
      row("Guild vault", gv ? `${A(gv.ualpha || 0n)} · ${T(gv[B.denom] || 0n)}` : "unknown"),
      row("Your tokens", B.myTokens == null ? "unknown" : B.myTokens === 0n ? "0" : `${unitsText(B.myTokens)} · redeem for ${A(myQuote)}`),
      B.keyTokens > 0n ? row("On your Lab key", `${T(B.keyTokens)} · move them to your vault to redeem`) : null),
    el("p", { class: "hint" }, `How a mint works: the guild vault (the treasury in Structs.app) pays Alpha into the collateral pool, and every new token goes into the guild vault. A mint that adds less Alpha per token than the pool holds lowers what every token redeems for. Read at block ${fmt(B.height)}.`),
    B.keyTokens > 0n ? keyPart(B) : null,
    tabs((theirs && !B.myTokens ? [1, 0] : [0, 1]).map((i) => [{ label: "Redeem", render: () => redeemPart(B) }, { label: "Buy with Alpha", render: () => buyPart(B) }][i]), { label: "Trade with the bank" }),
    el("p", {}, "Minting, confiscating, setting fees and sending from the guild vault need officer rights or a direct grant: ", pageLink("See how an officer does this", "#guild/bank-officer")),
    disclosure("Where these numbers come from", () => [
      rawBlock("Supply", `GET /cosmos/bank/v1beta1/supply/by_denom?denom=${B.denom}`, B.raw.supply),
      rawBlock("Collateral pool", `GET /structs/guild_bank_collateral_address/${B.gid}, then /cosmos/bank/v1beta1/balances/{address}`, { address: B.collAddress, balances: B.raw.collBal?.balances }),
      rawBlock("Fees", `GET /structs/guild/${B.gid}`, { bankConvertInFee: B.G.bankConvertInFee, bankConvertOutFee: B.G.bankConvertOutFee }),
      rawBlock("Your vault", `GET /structs/vault/${B.pid}`, { address: B.mine.address, balances: Object.fromEntries(Object.entries(B.mine.by || {}).map(([k, v]) => [k, String(v)])) }),
    ])));
}

/** After a landing: re-read, and say what changed in your vault. */
async function readBack(before, denom) {
  forget("/player/"); await refresh(); HOST.chrome();
  const v = await vaultBalances(S.account.playerId);
  return { alpha: big(v.by?.ualpha || 0n) - big(before.alpha), tokens: big(v.by?.[denom] || 0n) - big(before.tokens), height: S.height };
}
const again = [{ label: "Back to the bank", run: () => HOST.redraw() }];

// ---- Redeem (L10 3, 3c, 3d, 3f, 3g)
const floorText = (amount) => unitsText(defaultFloor(amount)).replace(/,/g, "");
function redeemPart(B) {
  if (B.myTokens == null) return [stateBlock("error", "Your vault could not be read, so what you can redeem is unknown. Reload to try again.")];
  let have = B.myTokens, refreshIssue = "", floorTouched = false;
  if (B.myTokens === 0n) return [stateBlock("empty", `Your vault holds no ${B.name} tokens, so there is nothing to redeem. ${B.keyTokens > 0n ? "Move the ones on your Lab key into it first." : "Buy some with Alpha in the next tab, or be paid in them."}`), el("p", { class: "hint" }, "Any holder can redeem, member or not. You get your tokens' share of the Alpha behind them, less the redeem fee.")];
  const known = () => B.supply != null && B.collateral != null && B.supply > 0n;
  const quote = (u) => (known() && u ? redeemQuote({ amount: u, collateral: B.collateral, supply: B.supply, outFee: B.outFee }) : { gross: 0n, fee: 0n, net: 0n });
  const amount = field({ label: "Tokens from your vault", value: have ? unitsText(have, 6).replace(/,/g, "") : "", required: true, inputmode: "decimal", emptyError: "Enter how many tokens to redeem.",
    validate: (v) => { const u = toUnits(v); return u == null || u <= 0n ? "Enter a number of tokens above 0." : u > have ? `You hold ${unitsText(have, 6)} in your vault.` : ""; }, onInput: () => { if (!floorTouched) floor.input.value = floorText(quote(u()).net); redraw(); } });
  const floor = field({ label: "Accept at least", value: floorText(quote(have).net), unit: "Alpha", required: true, inputmode: "decimal",
    hint: "If the redeem would pay less than this, it fails and your tokens stay in your vault.", validate: (v) => (toUnits(v) == null || toUnits(v) <= 0n ? "Enter an amount of Alpha above 0: the chain needs a floor." : ""), onInput: () => { floorTouched = true; redraw(); } });
  const u = () => toUnits(amount.value()) || 0n;
  const minU = () => toUnits(floor.value()) || 0n;
  const view = () => {
    const q = quote(u());
    return {
      q: u() ? `Redeem ${T(u())} for ${A(q.net)}?` : "Redeem tokens for Alpha?",
      cells: { costs: pct(B.outFee) ? `The ${pct(B.outFee)}% redeem fee: ${A(q.fee)}, kept in the pool` : "Free: this guild charges no redeem fee", takes: `${T(u())} burned from your vault; ${A(q.net)} paid into it`,
        others: !known() ? "Backing unknown" : q.fee > 0n ? `The ${A(q.fee)} fee stays: the other ${unitsText(B.supply - u())} tokens share it` : `Nothing new: the other ${unitsText(B.supply - u())} tokens keep the same backing each`,
        undo: `Buy back with Alpha${pct(B.inFee) || pct(B.outFee) ? `, about ${pct(B.outFee) + pct(B.inFee)}% short` : ""}` },
    };
  };
  const why = () => refreshIssue || (!known() ? "The bank's supply or backing is unknown, so nothing can be quoted"
    : !have ? `You hold no ${B.name} tokens in your vault${B.keyTokens > 0n ? "; move the ones on your Lab key there first" : ""}`
    : amount.problem(false) || floor.problem(false) || (quote(u()).net < minU() ? `The quote, ${A(quote(u()).net)}, is below Accept at least, ${A(minU())}` : ""));
  const sign = {
    label: "Redeem", signs: true, unavailable: why(), check: () => amount.check() || floor.check(),
    msgs: () => [buildMsg("/structs.structs.MsgGuildBankRedeem", { amountToken: { denom: B.denom, amount: String(u()) }, minAmountAlpha: String(minU()) }, loadAccount())],
    summary: () => `Redeem ${T(u())} of ${B.name} (${B.denom}) · at least ${A(minU())}, or it fails · the ${pct(B.outFee)}% fee stays in the pool`,
    onLanded: async () => { const d = await readBack({ alpha: B.mine.by?.ualpha || 0n, tokens: B.mine.by?.[B.denom] || 0n }, B.denom); return { text: `${A(d.alpha)} paid into your vault · read back at block ${fmt(d.height)}`, next: again }; },
  };
  const meta = el("p", { class: "part-status is-meta" }, `Quote read at block ${fmt(B.height)} · redeem fee ${pct(B.outFee)}%, set by the guild`);
  const dec = decision({ label: "Redeem", ...view(), kids: [amount.node, floor.node, meta], answers: [{ label: "Not now", notnow: true }, sign] });
  dec.region.addEventListener("dashed", () => { amount.check(); floor.check(); });
  function redraw() { dec.update(view()); sign.unavailable = why(); dec.answers([{ label: "Not now", notnow: true }, sign]); }
  const newQuote = el("button", { type: "button", class: "sui-screen-btn sui-mod-secondary part-btn", onclick: async () => {
    newQuote.disabled = true;
    refreshIssue = "Reading a new quote…";
    redraw();
    try {
      // Keep this tab's selected guild and the player's minimum, even if their membership changes.
      const next = await readBank(B.gid);
      if (next.pid !== B.pid || next.denom !== B.denom || next.myTokens == null) throw new Error();
      B = next;
      have = B.myTokens;
      refreshIssue = "";
      amount.invalid(amount.problem(false));
      meta.textContent = `Quote read at block ${fmt(B.height)} · redeem fee ${pct(B.outFee)}% · Accept at least is still ${A(minU())}`;
    } catch {
      refreshIssue = "Could not verify your balance and guild quote. Try again.";
    } finally {
      newQuote.disabled = false;
      redraw();
    }
  } }, "Get a new quote");
  return [dec.node, el("div", { class: "part-answers" }, newQuote), el("p", { class: "hint" }, "Any holder can redeem, member or not. A redeem burns from your vault and pays floor(tokens × backing ÷ supply), less the redeem fee rounded up, into it.")];
}

// ---- Buy with Alpha (GuildBankConvert)
function buyPart(B) {
  if (!B.mine.by) return [stateBlock("error", "Could not read your vault. Reload to try again.")];
  const have = big(B.mine.by.ualpha);
  if (!have) return [stateBlock("empty", "Your vault holds no Alpha to pay with. ", pageLink("Mine and refine some", "#industry"))];
  const known = B.supply != null && B.collateral != null;
  const quote = (a) => (known ? convertQuote({ alpha: a, collateral: B.collateral, supply: B.supply, inFee: B.inFee }) : null);
  const amount = field({ label: "Alpha from your vault", value: "", unit: "Alpha", required: true, inputmode: "decimal", emptyError: "Enter how much Alpha to pay in.",
    hint: `your vault holds ${A(have)}`, validate: (v) => { const u = toUnits(v); return u == null || u <= 0n ? "Enter an amount of Alpha above 0." : u > have ? `Your vault holds ${A(have)}.` : ""; }, onInput: () => { if (!floorTouched) floor.input.value = floorText(quote(a())?.tokens || 0n); redraw(); } });
  let floorTouched = false;
  const floor = field({ label: "Accept at least", value: "", unit: "tokens", required: true, inputmode: "decimal", hint: "If it would buy fewer tokens than this, it fails and your Alpha stays in your vault.",
    validate: (v) => (toUnits(v) == null || toUnits(v) <= 0n ? "Enter a number of tokens above 0: the chain needs a floor." : ""), onInput: () => { floorTouched = true; redraw(); } });
  const a = () => toUnits(amount.value()) || 0n;
  const minU = () => toUnits(floor.value()) || 0n;
  const view = () => {
    const q = quote(a()) || { fee: 0n, tokens: 0n };
    return {
      q: a() ? `Buy ${T(q.tokens)} with ${A(a())}?` : "Buy tokens with Alpha?",
      cells: { costs: q.fee > 0n ? `The ${pct(B.inFee)}% fee to buy: ${A(q.fee)}, kept in the pool` : "Free: this guild charges no fee to buy",
        takes: `${A(a())} from your vault into the collateral pool; ${T(q.tokens)} into your vault`,
        others: q.fee > 0n ? `The ${A(q.fee)} fee stays in the pool: every other token's backing rises by it` : "Nothing new: you buy at the pool's own ratio",
        undo: `Redeem them, less the ${pct(B.outFee)}% redeem fee` },
    };
  };
  const why = () => (!known ? "The bank's supply or backing is unknown, so nothing can be quoted"
    : B.supply === 0n || B.collateral === 0n ? "The bank holds nothing to price against: the chain needs supply and backing above 0"
    : !have ? "Your vault holds no Alpha"
    : amount.problem(false) || floor.problem(false) || ((quote(a())?.tokens || 0n) < minU() ? `The quote, ${T(quote(a())?.tokens || 0n)}, is below Accept at least, ${T(minU())}` : ""));
  const sign = {
    label: "Buy tokens", signs: true, unavailable: why(), check: () => amount.check() || floor.check(),
    msgs: () => [buildMsg("/structs.structs.MsgGuildBankConvert", { guildId: B.gid, amountAlpha: String(a()), minAmountToken: String(minU()) }, loadAccount())],
    summary: () => `Convert ${A(a())} at ${B.name}'s Central Bank (${B.denom}) for at least ${T(minU())}, or it fails`,
    onLanded: async () => { const d = await readBack({ alpha: B.mine.by?.ualpha || 0n, tokens: B.mine.by?.[B.denom] || 0n }, B.denom); return { text: `${T(d.tokens)} paid into your vault · read back at block ${fmt(d.height)}`, next: again }; },
  };
  const dec = decision({ label: "Buy with Alpha", ...view(), kids: [amount.node, floor.node], answers: [{ label: "Not now", notnow: true }, sign]});
  dec.region.addEventListener("dashed", () => { amount.check(); floor.check(); });
  function redraw() { dec.update(view()); sign.unavailable = why(); dec.answers([{ label: "Not now", notnow: true }, sign]); }
  return [dec.node, el("p", { class: "hint" }, "Your Alpha goes into the collateral pool in full, the fee included; you get floor((Alpha − fee) × supply ÷ backing) tokens.")];
}

// ---- Tokens on a key (L10 3e): a redeem burns from your vault, so tokens on a key move there first
function keyPart(B) {
  const dec = decision({ label: "Move to vault", q: `Move ${T(B.keyTokens)} from your Lab key into your vault?`, quiet: true,
    cells: { costs: "Free", takes: `${T(B.keyTokens)} from your Lab key into your vault`, others: "Nothing new", undo: "Send them back to the key" },
    answers: [{ label: "Not now", notnow: true }, { label: "Move them", signs: true,
      msgs: () => [buildMsg("/structs.structs.MsgPlayerSend", { fromAddress: S.account.address, toAddress: B.mine.address, amount: [{ denom: B.denom, amount: String(B.keyTokens) }] }, loadAccount())],
      summary: () => `Move ${T(B.keyTokens)} of ${B.name} from your Lab key into your vault`,
      onLanded: async () => { const d = await readBack({ alpha: 0n, tokens: B.mine.by?.[B.denom] || 0n }, B.denom); return { text: `${T(d.tokens)} moved into your vault · read back at block ${fmt(d.height)}`, next: [{ label: "Then redeem", run: () => HOST.redraw() }] }; } }] });
  return B.mine.address ? dec.node : stateBlock("warning", "Your vault's address could not be read, so tokens on your key can't be moved there from here.");
}

export function registerBank() {
  page("guild", "bank", "Bank", renderBank);
}
