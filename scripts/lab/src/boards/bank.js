// L10 Guild bank, read live: #guild/bank. Supply is the bank's total of uguild.<guild>
// (/cosmos/bank/v1beta1/supply/by_denom), the backing is the ualpha in the guild's collateral
// pool (/structs/guild_bank_collateral_address/<guild>, then its balances), and the ratio is
// one over the other, read now (facts §4). The fees come from the chain's guild record.
// Live for your own tokens: Redeem (GuildBankRedeem), Buy with Alpha (GuildBankConvert), and
// moving tokens from your Lab key into your vault first (PlayerSend), since a redeem burns
// from the vault. Mint, Confiscate, Fees and Send from the guild vault need officer rights:
// they are a walkthrough with sample data (boards/bank-demo.js).

import { el, fmt, lcdOr, loadAccount, buildMsg, forget } from "../core.js";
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
import { coinOf, snapshot, uint } from "../chain/snapshot.js";
import { tradeQuote, defaultFloor, unitsText, toUnits } from "../chain/bank.js";

const sui = paged("bank");
const A = (u) => `${unitsText(u)} Alpha`;
const T = (u) => `${unitsText(u)} token${big(u) === 1000000n ? "" : "s"}`;
const big = (x) => BigInt(x ?? 0);
/** All the numbers in one quote must belong to the same block. */
async function readBank(which = "") {
  await fresh();
  const gid = which || S.player.Player.guildId, { playerId: pid, address: key } = S.account, denom = `uguild.${gid}`;
  const { height, data } = await snapshot(async () => {
    const [chainGuild, supply, collRes, guildVault, mine, keyTokens] = await Promise.all([
      lcdOr(`/structs/guild/${gid}`), coinOf(denom).catch(() => null),
      lcdOr(`/structs/guild_bank_collateral_address/${gid}`), vaultBalances(gid), vaultBalances(pid),
      coinOf(denom, key).catch(() => null),
    ]);
    const G = chainGuild?.Guild;
    if (G?.id !== gid) throw new Error("Could not verify the guild bank and its fees.");
    const collAddress = collRes?.internalAddressAssociation?.find((a) => a.objectId === gid)?.address;
    const collateral = collAddress ? await coinOf("ualpha", collAddress).catch(() => null) : null;
    return {
      gid, pid, key, denom, G, name: G.name || `guild ${gid}`, supply, collateral, collAddress,
      outFee: G.bankConvertOutFee, inFee: G.bankConvertInFee,
      guildVault, mine, myTokens: mine.by ? mine.by[denom] ?? 0n : null, keyTokens,
    };
  });
  return { ...data, height };
}

async function renderBank(main, route) {
  const which = /^0-\d+$/.test(route?.rest?.[0] || "") ? route.rest[0] : "";
  if (!S?.player?.Player?.guildId) await fresh();
  if (!which && !S.player.Player.guildId) { main.append(sui(GUILD_NAV("#guild/bank"), stateBlock("empty", "Your player is in no guild, so there is no Central Bank to read."))); return; }
  const B = await readBank(which); HOST.chrome();
  const theirs = B.gid !== S.player.Player.guildId;
  const lead = B.supply == null || B.collateral == null ? "The bank's supply or backing could not be verified."
    : B.supply === 0n ? `No tokens exist. The pool holds ${A(B.collateral)}. A guild mint is needed before trading.`
    : B.collateral === 0n ? "The pool has no Alpha. Trades need positive backing."
    : `${A(B.collateral)} backs ${T(B.supply)}, about ${(Number(B.collateral) / Number(B.supply)).toLocaleString("en-US", { maximumSignificantDigits: 6 })} Alpha each before fees and rounding.`;
  const mine = tradeQuote("out", B.myTokens, B);
  const gv = B.guildVault.by;

  main.append(sui(GUILD_NAV("#guild/bank"),
    el("p", { class: "part-headline" }, `Bank · ${B.name} token`),
    theirs ? el("p", {}, "You can trade without joining this guild. It can confiscate its own tokens from your vault. ", el("a", { href: "/tokenomics/guild-tokens" }, "How guild tokens work")) : null,
    el("p", { class: "bank-lead" }, lead),
    el("div", { class: "bank-rows" },
      row("Tokens in existence", B.supply == null ? "unknown" : unitsText(B.supply)),
      row("Alpha behind them", B.collateral == null ? "unknown" : unitsText(B.collateral)),
      row("Guild vault", gv ? `${A(gv.ualpha || 0n)} · ${T(gv[B.denom] || 0n)}` : "unknown"),
      row("Your tokens", B.myTokens == null ? "unknown" : B.myTokens === 0n ? "0" : `${unitsText(B.myTokens)} · ${mine.issue || `redeem for ${A(mine.output)}`}`),
      B.keyTokens == null ? row("On your Lab key", "unknown") : B.keyTokens > 0n ? row("On your Lab key", `${T(B.keyTokens)} · move them to your vault to redeem`) : null),
    el("p", { class: "hint" }, `A mint transfers Alpha from the guild treasury into the pool and issues tokens to the treasury. A mint below the current backing per token dilutes other holders. Read at block ${fmt(B.height)}.`),
    B.keyTokens > 0n ? keyPart(B) : null,
    tabs((theirs && !B.myTokens ? [1, 0] : [0, 1]).map((i) => [{ label: "Redeem", render: () => tradePart(B, "out") }, { label: "Buy with Alpha", render: () => tradePart(B, "in") }][i]), { label: "Trade with the bank" }),
    el("p", {}, "Minting, confiscating, setting fees and sending from the guild vault need officer rights or a direct grant: ", pageLink("See how an officer does this", "#guild/bank-officer")),
    disclosure("Where these numbers come from", () => [
      rawBlock("Supply", `GET /cosmos/bank/v1beta1/supply/by_denom?denom=${B.denom}`, { denom: B.denom, amount: B.supply?.toString() ?? null }),
      rawBlock("Collateral pool", `GET /structs/guild_bank_collateral_address/${B.gid}, then /cosmos/bank/v1beta1/spendable_balances/{address}/by_denom?denom=ualpha`, { address: B.collAddress, amount: B.collateral?.toString() ?? null }),
      rawBlock("Fees", `GET /structs/guild/${B.gid}`, { bankConvertInFee: B.G.bankConvertInFee, bankConvertOutFee: B.G.bankConvertOutFee }),
      rawBlock("Your vault", `GET /structs/vault/${B.pid}`, { address: B.mine.address, balances: B.mine.by && Object.fromEntries(Object.entries(B.mine.by).map(([k, v]) => [k, String(v)])) }),
    ])));
}

// A transaction is one bank operation or one key transfer. Other transactions
// can change the same vault within the block. Attribute only its own receipt.
function receipt(events, B, way, amount, minimum) {
  if (way === "move") {
    const moves = events.filter((e) => e.type === "transfer").filter((e) => {
      const a = Object.fromEntries(e.attributes.map(({ key, value }) => [key, value]));
      return a.sender === B.key && a.recipient === B.mine.address && a.amount === amount + B.denom;
    });
    return moves.length === 1 ? { paid: T(amount) } : null;
  }
  const kind = way === "in" ? "Convert" : "Redeem";
  const details = events.filter((e) => e.type === "structs.structs.EventGuildBank" + kind)
    .flatMap((e) => e.attributes.filter((a) => a.key === `eventGuildBank${kind}Detail`));
  if (details.length !== 1) return null;
  const d = JSON.parse(details[0].value);
  if (d.guildId !== B.gid || d.playerId !== B.pid) return null;
  const alpha = uint(d.amountAlpha), tokens = uint(d.amountToken), fee = uint(d.fee);
  if (way === "in") return alpha === amount && tokens >= minimum && fee < alpha ? { paid: T(tokens), fee } : null;
  // amountAlpha already excludes the fee on redemption.
  return tokens === amount && alpha >= minimum ? { paid: A(alpha), fee } : null;
}

async function readBack(res, B, way, amount, minimum) {
  let result;
  try { result = receipt(res.events, B, way, amount, minimum); } catch { /* no verifiable receipt */ }
  const text = result ? `${result.paid} paid into your vault in block ${fmt(res.height)}` +
      (result.fee === undefined ? "" : `. The pool kept ${A(result.fee)} in fees.`)
    : `Landed in block ${fmt(res.height)}. Could not verify the amount. Check transaction ${res.txhash}.`;
  forget("/player/");
  try { await refresh(); HOST.chrome(); } catch { /* the committed result still stands */ }
  return { text, next: [{ label: "Back to the bank", run: () => HOST.redraw() }] };
}

const inputText = (amount) => unitsText(amount).replace(/,/g, "");
function tradePart(B, way) {
  if (!B.mine.by) return [stateBlock("error", "Your vault could not be read. Reload to try again.")];
  const buy = way === "in", cost = buy ? A : T, get = buy ? T : A;
  const have = () => buy ? B.mine.by.ualpha ?? 0n : B.myTokens;
  if (!have()) return [stateBlock("empty", buy ? "Your vault holds no Alpha to pay with." :
    `Your vault holds no ${B.name} tokens to redeem. ${B.keyTokens > 0n ? "Move the ones on your Lab key into it first." : ""}`)];
  let refreshIssue = "", floorTouched = false, signed;
  const u = () => toUnits(amount.value()), minU = () => toUnits(floor.value());
  const quote = () => tradeQuote(way, u(), B);
  const floorText = () => { const { output } = quote(); return output ? inputText(defaultFloor(output)) : ""; };
  const amount = field({
    label: buy ? "Alpha from your vault" : "Tokens from your vault", value: buy ? "" : inputText(have()),
    required: true, inputmode: "decimal",
    validate: (v) => {
      const n = toUnits(v);
      return !(n > 0n) ? "Enter a positive amount with at most six decimal places."
        : n > have() ? `You hold ${cost(have())} in your vault.` : "";
    },
    onInput: () => { if (!floorTouched) floor.input.value = floorText(); redraw(); },
  });
  const floor = field({
    label: "Accept at least", value: floorText(), unit: buy ? "tokens" : "Alpha", required: true, inputmode: "decimal",
    hint: "If the trade would pay less than this, it fails and you keep the full amount.",
    validate: (v) => {
      const n = toUnits(v);
      return !(n > 0n) || n >= (1n << 64n) ? "Enter a positive minimum within the bank limit, with at most six decimal places." : "";
    },
    onInput: () => { floorTouched = true; redraw(); },
  });
  const view = () => {
    const q = quote();
    if (q.issue || refreshIssue) return { q: buy ? "Buy tokens with Alpha?" : "Redeem tokens for Alpha?", cells: { costs: "Quote unavailable" } };
    return {
      q: `${buy ? "Spend" : "Redeem"} ${cost(u())} for ${buy ? "tokens" : "Alpha"}?`,
      cells: { costs: q.fee ? `${A(q.fee)} fee kept in the pool` : "This guild charges no fee",
        takes: `${cost(u())} ${buy ? "paid" : "burned"} from your vault, ${get(q.output)} paid into it`,
        others: !buy && u() === B.supply ? "No tokens remain. Any retained fee stays in the pool."
          : "Fees and rounding favor the pool. Each remaining token shares in its backing.",
        undo: !buy && u() === B.supply ? "Trading needs a new guild mint." : "A reverse trade uses the rate and fees at that time." },
    };
  };
  const why = () => refreshIssue || amount.problem(true) || quote().issue || floor.problem(true)
    || (quote().output < minU() ? `The quote, ${get(quote().output)}, is below Accept at least, ${get(minU())}` : "");
  const sign = {
    label: buy ? "Buy tokens" : "Redeem", signs: true, unavailable: why(), check: () => amount.check() || floor.check() || why(),
    msgs: () => {
      signed = { bank: B, amount: u(), min: minU() };
      const payload = buy ? { guildId: B.gid, amountAlpha: String(u()), minAmountToken: String(minU()) }
        : { amountToken: { denom: B.denom, amount: String(u()) }, minAmountAlpha: String(minU()) };
      return [buildMsg("/structs.structs.MsgGuildBank" + (buy ? "Convert" : "Redeem"), payload, loadAccount())];
    },
    summary: () => `${buy ? "Spend" : "Redeem"} ${cost(signed.amount)} at ${B.name} (${B.denom}) · at least ${get(signed.min)}, or it fails`,
    onLanded: (res) => readBack(res, signed.bank, way, signed.amount, signed.min),
  };
  const meta = el("p", { class: "part-status is-meta" });
  const describe = () => { meta.textContent = `Quote read at block ${fmt(B.height)} · your vault holds ${cost(have())}`; };
  describe();
  const answers = [{ label: "Not now", notnow: true }, sign];
  const dec = decision({ label: buy ? "Buy with Alpha" : "Redeem", ...view(), kids: [amount.node, floor.node, meta], answers });
  dec.region.addEventListener("dashed", () => { amount.check(); floor.check(); });
  function redraw() { dec.update(view()); sign.unavailable = why(); dec.answers(answers); }
  const newQuote = el("button", { type: "button", class: "sui-screen-btn sui-mod-secondary part-btn", onclick: async () => {
    newQuote.disabled = true;
    refreshIssue = "Reading a new quote…";
    redraw();
    try {
      // Preserve the selected guild and the player's exact minimum on refresh.
      const next = await readBank(B.gid);
      if (next.pid !== B.pid || next.key !== B.key || next.denom !== B.denom || !next.mine.by) throw new Error();
      B = next;
      refreshIssue = "";
      amount.invalid(amount.problem(false));
      describe();
    } catch {
      refreshIssue = "Could not verify your balance and guild quote. Try again.";
    } finally {
      newQuote.disabled = false;
      redraw();
    }
  } }, "Get a new quote");
  return [dec.node, el("div", { class: "part-answers" }, newQuote), el("p", { class: "hint" }, buy
    ? "Your Alpha goes into the collateral pool in full. The bank rounds the fee up before calculating and rounding down the tokens."
    : "Any holder can redeem. The bank rounds your share of the backing down and the fee up.")];
}

// A redemption burns tokens from the vault. Move tokens on the signing key there first.
function keyPart(B) {
  if (!B.mine.address) return stateBlock("warning", "Your vault's address could not be read. Try again before moving tokens.");
  const dec = decision({ label: "Move to vault", q: `Move ${T(B.keyTokens)} from your Lab key into your vault?`, quiet: true,
    cells: { costs: "Free", takes: `${T(B.keyTokens)} from your Lab key into your vault`, others: "Nothing new", undo: "Send them back to the key" },
    answers: [{ label: "Not now", notnow: true }, { label: "Move them", signs: true,
      msgs: () => [buildMsg("/structs.structs.MsgPlayerSend", { fromAddress: B.key, toAddress: B.mine.address, amount: [{ denom: B.denom, amount: String(B.keyTokens) }] }, loadAccount())],
      summary: () => `Move ${T(B.keyTokens)} of ${B.name} from your Lab key into your vault`,
      onLanded: (res) => readBack(res, B, "move", B.keyTokens) }] });
  return dec.node;
}

export function registerBank() {
  page("guild", "bank", "Bank", renderBank);
}
