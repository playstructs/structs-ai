// L13 The power market: #market (Buy), #market/buy/<offer>, #market/yours, #market/connect/<agreement>,
// #market/agreement/<id>/<power|time|close>, #market/sell and #market/offer/<id>[/<withdraw|access|delete>].
// Offers come from the Guild API's storefront (GET /api/provider/market, behind the Lab's
// Guild API login); every number a decision signs on is re-read from the chain: the provider,
// its substation, your vault, the agreement and its allocation. Selling needs a substation of
// your own, so until you own one Sell shows the way to make one (L12's own-substation path).

import { el, fmt, height, readPlayerPower, lcdOr, lcdMaybe, apiData, loadAccount, buildMsg, forget, createdIds, duration, CONFIG } from "../core.js";
import { S, fresh, refresh, powerNumbers, vaultUalpha } from "../state.js";
import { idLink, rawBlock } from "../ui/base.js";
import { decision } from "../ui/decision.js";
import { field, radios } from "../ui/form.js";
import { dataTable, disclosure } from "../ui/region.js";
import { stateBlock } from "../ui/sui.js";
import { pageLink, backLink, localNav, page } from "../ui/nav.js";
import { HOST } from "../host.js";
import { paged, board, part } from "../ui/board.js";
import { elsewhereBox } from "../send.js";
import { sigView, partialView } from "../ui/twosig.js";
import { signAndSend } from "../ui/sign.js";
import { mwToW, smallestStep, alphaText } from "../chain/power.js";
import { tokenAlpha, alphaPerKwh, priceText, tokensPerKwh, amountText, tokenName, collateral, agreementBlocker, offerFits, durationFits, moveForecast, shareMw, usableMw, closeEarly, heldBack, addTime, addPower, pendingEarnings, providerStatus, earningsPreview, floorOf, stepOf, num, pct, pctToDec, POLICY } from "../chain/market.js";
import { BUY_STEPS, PARTIAL_LINE, powerAfterText } from "../chain/ownsub.js";
import { accessFor, vaultBalances, allocationOf, substationFacts, substationsOwnedBy, providersOwnedBy, myAgreements } from "../chain/reads.js";

const W = (mw) => `${mwToW(mw).toLocaleString("en-US")} W`;
// "1–1 W" reads as a range; a fixed size reads as one figure.
const span = (a, b, unit) => (a === b ? `${fmt(a)} ${unit}` : `${fmt(a)}–${fmt(b)} ${unit}`);
const sui = paged("market");
const bare = (...kids) => el("div", { class: "sui-scope market" }, ...kids);
const NAV = (cur) => localNav("Market", [{ label: "Buy", href: "#market" }, { label: "Sell", href: "#market/sell" }, { label: "Yours", href: "#market/yours" }], cur);
const owner = (id) => el("span", {}, String(id).startsWith("0-") ? "guild " : "player ", idLink(id));
const bs = () => Number(CONFIG.blockSeconds) || 6;
const left = (blocks) => (blocks > 0 ? `${duration(blocks)} left` : "ended");
/** The ▲ link to a page holding a destructive decision, said in words (DZ_SAY). */
const dzLink = (text, href) => el("a", { href, class: "part-link", "aria-label": `${text}, opens a destructive decision` }, el("span", { "aria-hidden": "true" }, "▲\u00a0"), text, el("span", { "aria-hidden": "true" }, " →"));
const offerName = (p) => `offer ${p.id}`;
const back = (label, href) => ({ label, href, back: true });
const big = (x) => BigInt(x || 0);
/** "1 player", "2 players": a count said with its noun. */
const n_ = (n, one, many = `${one}s`) => `${fmt(n)} ${Number(n) === 1 ? one : many}`;

/** The storefront, each row with its token's Alpha value and ≈ Alpha per kWh (null when unknown). */
async function readOffers() {
  const [market, banks] = await Promise.all([apiData("/provider/market", { ttl: 15000 }), apiData("/guild-bank", { ttl: 15000 })]);
  const byDenom = new Map((Array.isArray(banks) ? banks : []).map((bank) => [bank.denom, bank]));
  let rows = market;
  // The chain has every offer too; only what a guild token is worth in Alpha needs the Guild API.
  if (!Array.isArray(rows)) {
    const chain = await lcdOr("/structs/provider?pagination.limit=200");
    if (!chain?.Provider) return null;
    rows = chain.Provider.map((r) => ({ id: r.id, owner: r.owner, closing: r.closing, reserve_set_aside: r.reserveSetAside, substation_id: r.substationId, rate_amount: r.rate.amount, rate_capacity: r.rateCapacity, rate_denom: r.rate.denom, access_policy: r.accessPolicy, capacity_minimum: r.capacityMinimum, capacity_maximum: r.capacityMaximum, duration_minimum: r.durationMinimum, duration_maximum: r.durationMaximum, provider_cancellation_penalty: r.providerCancellationPenalty, consumer_cancellation_penalty: r.consumerCancellationPenalty }));
  }
  // Read the price step directly from the chain if the Guild API omits it.
  else if (S?.daily && rows.some((r) => r.rate_capacity == null)) {
    const chain = await lcdOr("/structs/provider?pagination.limit=200");
    if (!chain?.Provider) return null;
    const step = Object.fromEntries(chain.Provider.map((r) => [r.id, stepOf(r)]));
    rows = rows.map((r) => ({ ...r, rate_capacity: r.rate_capacity ?? step[r.id] }));
  }
  return rows.map((r) => {
    const ratio = tokenAlpha({ denom: r.rate_denom, bank: byDenom.get(r.rate_denom) });
    return { ...r, ratio, akwh: alphaPerKwh(r.rate_amount, r.rate_denom, ratio, bs(), stepOf(r)) };
  }).sort((a, b) => (a.akwh ?? Infinity) - (b.akwh ?? Infinity));
}
/** A guild token's Alpha value, from any offer priced in it (the Central Bank's ratio). */
const ratioOf = (offers, denom) => (denom === "ualpha" ? 1 : (offers || []).find((o) => o.rate_denom === denom && o.ratio != null)?.ratio ?? null);

// ---------------------------------------------------------------- #market (Buy)
/** What was asked for last, kept while the page is open. */
const NEED = { w: "", d: "" };
export async function renderMarket(main) {
  await fresh(); HOST.chrome();
  const [offers, vault] = await Promise.all([readOffers(), vaultBalances(S.account.playerId)]);
  if (!offers) { main.append(sui(NAV(0), stateBlock("error", "Neither the guild's API nor the chain answered, so no offer can be shown. Try again in a minute."))); return; }
  const open = offers.filter((o) => o.access_policy !== "closedMarket" && !agreementBlocker(o)), closed = offers.length - open.length, unknown = offers.some((o) => o.ratio == null && o.rate_denom !== "ualpha");
  // The same purchase on every row: the power and the days you type, so offers with different steps and tokens can be compared.
  const short = powerNumbers().margin, want = NEED.w || (short < 0 ? Math.ceil(-short / 100_000) * 100 : 500);
  const need = () => ({ mw: (Number(watts.value) || 0) * 1000, blocks: Math.round((Number(days.value) || 0) * 86400 / bs()) });
  const num0 = (v, label) => el("input", { value: String(v), inputmode: "decimal", size: "7", autocomplete: "off", "aria-label": label, oninput: () => draw() });
  const watts = num0(want, "Watts you need"), days = num0(NEED.d || 1, "Days you need them for"), list = el("div");
  const short3 = (x) => (x < 0.001 ? "Under 0.001" : x.toLocaleString("en-US", { maximumFractionDigits: x < 1 ? 3 : x < 100 ? 2 : 0 }));
  /** What `n` costs from this offer, or why it cannot be bought there: { mw, pay, alpha } or { no }. */
  const quote = (o, n) => {
    const per = stepOf(o), mw = Math.ceil(n.mw / per) * per, lo = Number(o.capacity_minimum), hi = Number(o.capacity_maximum), dlo = Number(o.duration_minimum), dhi = Number(o.duration_maximum);
    if (mw < lo) return { no: `sells ${W(lo)} or more` };
    if (mw > hi) return { no: `sells ${W(hi)} at most` };
    if (n.blocks < dlo) return { no: `for ${duration(dlo)} or longer` };
    if (n.blocks > dhi) return { no: `for ${duration(dhi)} at most` };
    const pay = collateral({ durationBlocks: n.blocks, capacityMw: mw, rate: o.rate_amount, per });
    return { mw, pay, alpha: o.rate_denom === "ualpha" ? Number(pay) / 1e6 : o.ratio == null ? null : Number(pay) * o.ratio / 1e6 };
  };
  const has = (o, pay) => big(vault?.by?.[o.rate_denom] || 0) >= big(pay);
  const purse = (o, q) => {
    if (!vault?.by) return null;
    if (has(o, q.pay)) return el("small", { class: "ok" }, "You can pay");
    if (o.rate_denom === "ualpha") return el("small", { class: "warn" }, `Your vault holds ${alphaText(vault.by.ualpha || 0)}, too little`);
    return el("small", { class: "warn" }, `Needs ${tokenName(o.rate_denom)}`, /^uguild\.0-\d+$/.test(o.rate_denom) ? [": ", el("a", { href: `#guild/bank/${o.rate_denom.split(".")[1]}` }, "buy some with Alpha")] : ", from that guild");
  };
  const terms = (o, q, n) => {
    const href = `#market/buy/${o.id}${q ? `/${Math.ceil(q.mw / 1000)}/${n.blocks}` : ""}`, text = q && has(o, q.pay) ? "Buy" : "See terms";
    if (o.access_policy === "openMarket") return pageLink(text, href);
    const act = el("span", {}, el("span", { class: "hint" }, "checking…"));
    accessFor(o).then((a) => act.replaceChildren(a.ok ? pageLink(text, href) : el("span", { class: "hint" }, a.ok === false ? "Needs the seller's access" : "Access unknown")));
    return act;
  };
  const row = ({ o, q }, usual, n) => {
    const times = q.alpha != null && usual > 0 ? q.alpha / usual : 0, held = [Number(pct(o.provider_cancellation_penalty)) ? `seller cancels: ${pct(o.provider_cancellation_penalty)}%` : "", Number(pct(o.consumer_cancellation_penalty)) ? `you cancel: ${pct(o.consumer_cancellation_penalty)}%` : ""].filter(Boolean);
    return el("li", {},
      el("span", { class: "offer-price" }, el("b", {}, q.alpha == null ? "Unknown" : short3(q.alpha)), q.alpha == null ? null : el("small", {}, "Alpha in all"), times >= 10 ? el("small", { class: "bad" }, `${fmt(Math.round(times))} times the usual price`) : null, o.rate_denom === "ualpha" ? null : el("small", {}, `Paid as ${amountText(q.pay, o.rate_denom)}`)),
      el("span", {}, el("strong", {}, span(mwToW(o.capacity_minimum), mwToW(o.capacity_maximum), "W")), el("small", {}, `for ${duration(Number(o.duration_minimum))}${o.duration_minimum === o.duration_maximum ? "" : ` to ${duration(Number(o.duration_maximum))}`}`)),
      el("span", {}, el("small", {}, `Offer ${o.id}, sold by `, owner(o.owner)), el("small", {}, held.length ? `Penalties: ${held.join(", ")}` : "No penalty for closing early"), purse(o, q)),
      terms(o, q, n));
  };
  function draw() {
    const n = need(); Object.assign(NEED, { w: watts.value, d: days.value });
    if (!Number.isSafeInteger(n.mw) || !Number.isSafeInteger(n.blocks) || n.mw <= 0 || n.blocks <= 0) { list.replaceChildren(el("p", { class: "warn", role: "alert" }, "Type a number of watts and a number of days above 0.")); return; }
    const all = open.map((o) => ({ o, q: quote(o, n) })), fit = all.filter((x) => !x.q.no).sort((a, b) => has(b.o, b.q.pay) - has(a.o, a.q.pay) || (a.q.alpha ?? Infinity) - (b.q.alpha ?? Infinity)), not = all.filter((x) => x.q.no);
    const prices = fit.map((x) => x.q.alpha).filter((x) => x != null).sort((x, y) => x - y), usual = prices[Math.floor((prices.length - 1) / 2)], own = Number(smallestStep(n.mw, Infinity)) / 1e6;
    list.replaceChildren(
      el("div", { class: "either" },
        el("div", {}, el("small", {}, "Rent it"), el("b", {}, prices.length ? `${short3(prices[0])} Alpha` : "No offer"), el("small", {}, prices.length ? "spent, for that time only" : "sells that much for that long")),
        el("div", { class: "is-good" }, el("small", {}, "Or make your own"), el("b", {}, `${short3(own)} Alpha`), el("small", {}, "infused, for as long as it stays in. You can take it back"), pageLink("Infuse", `#power/infuse/${Math.round(own * 1e6)}`))),
      fit.length ? el("ul", { class: "guards offers" }, el("li", { class: "offer-head", "aria-hidden": "true" }, ...["Total price", "Sells", "Seller and terms", ""].map((t) => el("span", {}, t))), fit.map((x) => row(x, usual, n))) : el("p", {}, open.length ? "Nobody sells that. Change the watts or the days." : "Nobody is selling power right now."),
      not.length ? el("details", {}, el("summary", {}, `${not.length} more that ${not.length === 1 ? "doesn't" : "don't"} fit`), el("ul", { class: "misfits" }, not.map(({ o, q }) => el("li", {}, el("span", {}, `Offer ${o.id} ${q.no}`), terms(o, null, n))))) : "",
      closed ? el("p", { class: "hint" }, `${fmt(closed)} more ${closed === 1 ? "offer is" : "offers are"} unavailable for new agreements.`) : "");
  }
  draw();
  main.append(bare(NAV(0)), board("Power for sale",
    el("form", { class: "sit-part need", onsubmit: (e) => e.preventDefault() }, el("span", {}, "I need"), watts, el("span", {}, "W for"), days, el("span", {}, "days")), part("", "", list)),
  bare(
    el("p", { class: "hint" }, `You pay the whole price up front from your vault, in the seller's token. A day is counted at the measured block time of ${bs().toFixed(1)} s. ${unknown ? "Some guild tokens have no verified bank ratio. Their Alpha value is unknown." : "A guild token's Alpha value comes from its guild's bank."} `, el("a", { href: "/knowledge/economy/energy-market" }, "How the market works")),
    disclosure("Where these numbers come from", () => [rawBlock("The storefront", "GET /api/provider/market", offers)])));
}

/** A length typed in hours, kept in whole blocks inside [lo, hi]. The chain counts blocks; people count hours. */
function hoursField({ label, blocks, lo, hi, hint = "", emptyError = "Enter how many hours.", onInput }) {
  const per = 3600 / bs(), up = (b) => Math.ceil(b / per * 10) / 10, down = (b) => Math.floor(b / per * 10) / 10;
  const min = up(lo), max = Math.max(min, down(hi)), num1 = (x) => x.toLocaleString("en-US", { maximumFractionDigits: 1 });
  const f = field({ label, value: String(Math.round(Math.max(min, Math.min(max, blocks / per)) * 10) / 10), unit: "hours", required: true, inputmode: "decimal", emptyError,
    hint: hint || `${num1(min)} to ${num1(max)} hours`, validate: (v) => (!/^\d+(\.\d+)?$/.test(v) || !Number(v) ? "Enter a number of hours above 0." : Number(v) < min ? `At least ${num1(min)} hours.` : Number(v) > max ? `At most ${num1(max)} hours.` : ""), onInput });
  return { ...f, blocks: () => { const h = Number(f.value()) || 0; return h ? Math.max(lo, Math.min(hi, Math.round(h * per))) : 0; } };
}

// ---------------------------------------------------------------- #market/buy/<offer>
async function renderBuy(main, route) {
  await fresh(); HOST.chrome();
  const id = route.rest?.[0];
  const [offers, prov, vault] = await Promise.all([readOffers(), lcdMaybe(`/structs/provider/${id}`), vaultBalances(S.account.playerId)]);
  const P = prov?.Provider;
  if (!P) { main.append(sui(NAV(0), stateBlock("error", id ? `The chain has no offer ${id}.` : "Pick an offer first."), backLink("Back to the market", "#market"))); return; }
  if (agreementBlocker(P)) { main.append(sui(NAV(0), stateBlock("info", agreementBlocker(P)), backLink("Back to the market", "#market"))); return; }
  const denom = P.rate.denom, rate = P.rate.amount, per = stepOf(P), ratio = ratioOf(offers, denom);
  const least = Math.ceil(Number(P.capacityMinimum) / per) * per;
  const [src, access] = await Promise.all([substationFacts(P.substationId), accessFor(P)]);
  const have = vault.by ? vault.by[denom] || 0n : null;
  // Start from a purchase someone would make: what you are short of, or 500 W, for a day, held inside the offer's limits.
  const fit = (v, lo, hi) => Math.max(lo, Math.min(hi, v)), pw = powerNumbers(), topMw = Math.floor(Number(P.capacityMaximum) / per) * per;
  const asked = [Number(route.rest?.[1]) * 1000, Number(route.rest?.[2])], startMw = fit(Math.ceil((asked[0] > 0 ? asked[0] : pw.margin < 0 ? -pw.margin : 500_000) / Math.max(per, 1000)) * Math.max(per, 1000), least, topMw), startLen = fit(asked[1] > 0 ? asked[1] : Math.round(86400 / bs()), Number(P.durationMinimum), Number(P.durationMaximum));
  const cap = field({ label: "Power", value: String(Math.max(1, Math.ceil(startMw / 1000))), unit: "W", required: true, inputmode: "numeric", emptyError: "Enter the power to buy.",
    hint: `${fmt(mwToW(P.capacityMinimum))}–${fmt(mwToW(P.capacityMaximum))} W${per > 1000 ? `, in steps of ${fmt(per / 1000)} W` : ""}`, validate: (v) => (/^\d+$/.test(v) ? offerFits(P, { capacityMw: Number(v) * 1000, durationBlocks: P.durationMinimum }).replace(/^Enter the length.*$/, "") : "Enter a whole number of watts."), onInput: () => redraw() });
  const len = hoursField({ label: "For", blocks: startLen, lo: Number(P.durationMinimum), hi: Number(P.durationMaximum), onInput: () => redraw() });
  const mw = () => Number.isSafeInteger(Number(cap.value()) * 1000) ? Number(cap.value()) * 1000 : 0, blocks = () => len.blocks();
  const cost = () => collateral({ durationBlocks: blocks(), capacityMw: mw(), rate, per });
  const approx = (base) => (ratio != null && denom !== "ualpha" ? ` (${Number(base) * ratio < 1000 ? "under 0.001" : `≈ ${(Number(base) * ratio / 1e6).toLocaleString("en-US", { maximumFractionDigits: 4 })}`} Alpha)` : "");
  const how = el("p", {});
  const view = () => {
    const c = cost(), after = src ? shareMw({ ...src, outgoingMw: src.outgoingMw + mw() }) : 0;
    const pen = closeEarly({ per, remainingBlocks: blocks(), rate, capacityMw: mw(), consumerPenalty: P.consumerCancellationPenalty }).penalty;
    how.textContent = `${fmt(blocks())} blocks × ${fmt(Math.floor(mw() / per))} ${per === 1 ? "mW" : `steps of ${fmt(per)} mW`} × ${rate} ${denom} each per block = ${c.toLocaleString("en-US")} ${denom}, which is ${amountText(c, denom)}.`;
    return {
      q: `Buy ${W(mw())} for ${duration(blocks())}?`,
      cells: {
        costs: `${amountText(c, denom)}${approx(c)}, held up front from your vault`,
        takes: "An agreement and an unconnected allocation; no power until you connect it",
        others: !src ? `Substation ${P.substationId}, the offer's source, could not be read` : src.players ? `Substation ${src.id}, offer ${P.id}'s source, sends ${W(mw())} more out. ${W(src.shareMw)} → ${W(after)} each` : `Substation ${src.id}, the offer's source, has no connections`,
        undo: `Closing early returns unused collateral less a ${pct(P.consumerCancellationPenalty)}% fee rounded up (${amountText(pen, denom)} on the full amount). During seller closure you also get the seller's whole-unit holdback and pay no fee.`,
      },
    };
  };
  const free = src?.closing ? 0 : src ? Number(usableMw(src.incomingMw)) - src.outgoingMw : null;
  const why = () => (access.ok === false ? access.why : cap.problem(false) || len.problem(false) || (free != null && mw() > free ? `Substation ${src.id}, its source, has ${free < 1000 ? `${fmt(Math.max(0, free))} mW` : W(free)} free to sell` : "") || (have != null && have < cost() ? `Your vault holds ${amountText(have, denom)}; this costs ${amountText(cost(), denom)}` : ""));
  const buy = { label: "Review and sign", signs: true, keepLabel: true, unavailable: why(), check: () => cap.check() || len.check() || why(),
    summary: () => `Pay ${amountText(cost(), denom)} from your vault for ${fmt(mw())} mW on offer ${P.id} for ${fmt(blocks())} blocks. Connect the allocation to start using the power.`,
    msgs: () => [buildMsg("/structs.structs.MsgAgreementOpen", { providerId: P.id, duration: String(blocks()), capacity: String(mw()), ownerId: "" }, loadAccount())],
    onLanded: async (res) => {
      const aid = createdIds(res, "agreement").pop() || "";
      forget("/agreement/"); await refresh(); HOST.chrome();
      return { text: `Bought ${W(mw())} for ${duration(blocks())} · not connected yet · read back at block ${fmt(S.height)}`, next: [aid ? { label: "Connect what you bought", href: `#market/connect/${aid}` } : { label: "Your agreements", href: "#market/yours" }, back("Back to the market", "#market")] };
    } };
  const notNow = { label: "Not now", notnow: true };
  const first = access.ok === false ? null : have != null && have === 0n && denom === "ualpha" && big(rate) > 0n ? { text: "Refine ore first: your vault holds no Alpha", href: "#hashing" } : null;
  const stop = have === 0n && /^uguild\.0-\d+$/.test(denom) && big(rate) > 0n ? [`This offer is paid in ${tokenName(denom)}, and your vault holds none. `, pageLink("Buy some with Alpha", `#guild/bank/${denom.split(".")[1]}`)] : null;
  const dec = decision({ label: "Buy power", kidsFirst: true, ...view(), stop, kind: "safe", kids: [cap.node, len.node, el("p", {}, el("strong", {}, "Your vault "), have == null ? "unknown" : amountText(have, denom)), disclosure("How the price is worked out", [how, el("p", { class: "hint" }, priceText(rate, denom, ratio, bs(), per))])], answers: [notNow, buy], first, backTo: { label: "Back to the market", href: "#market" } });
  dec.region.addEventListener("dashed", () => { cap.check(); len.check(); });
  const copy = el("div");
  function redraw() {
    dec.opts.kind = "safe"; dec.update(view()); buy.unavailable = why(); dec.answers([notNow, buy]);
    copy.replaceChildren(...(buy.unavailable || !mw() || !blocks() ? [] : [elsewhereBox("/structs.structs.MsgAgreementOpen", { providerId: P.id, duration: String(blocks()), capacity: String(mw()) })].filter(Boolean)));
  }
  redraw();
  main.append(sui(NAV(0), el("p", { class: "part-headline" }, `Buy from offer ${P.id}`),
    el("p", {}, "Offer ", idLink(P.id), " · from substation ", idLink(P.substationId), " · sold by ", owner(P.owner)),
    access.ok === false ? stateBlock("warning", access.why) : null, dec.node,
    disclosure("The same step elsewhere", [copy])));
}

// ---------------------------------------------------------------- #market/yours
async function renderYours(main) {
  await fresh(); HOST.chrome();
  const [agr, subs] = await Promise.all([myAgreements(S.account.playerId), substationsOwnedBy(S.account.playerId)]);
  const h = S.height;
  if (agr == null) { main.append(sui(NAV(2), stateBlock("error", "The Guild API did not return your agreements; try again in a minute."))); return; }
  const unconnected = agr.filter((a) => !a.allocation?.destinationId).length;
  const rows = agr.map((a) => el("li", {},
    el("span", {}, `Offer ${a.providerId} · ${W(a.capacity)} · ${a.allocation?.destinationId ? `into substation ${a.allocation.destinationId}` : "not connected"} · ${left(Number(a.endBlock) - h)} · `, idLink(a.id)),
    el("span", { class: "part-acts" }, a.allocation?.destinationId ? null : pageLink("Connect", `#market/connect/${a.id}`), pageLink("Add power", `#market/agreement/${a.id}/power`), pageLink("Add time", `#market/agreement/${a.id}/time`), dzLink("Close early", `#market/agreement/${a.id}/close`))));
  main.append(sui(NAV(2),
    el("p", { class: "part-headline" }, agr.length ? `${agr.length} agreement${agr.length === 1 ? "" : "s"}${unconnected ? `, ${unconnected} not connected` : ""}` : "You have bought no power"),
    agr.length ? el("div", {}, el("p", { class: "part-caption", id: "my-agr" }, "Agreements"), el("ul", { class: "part-list", "aria-labelledby": "my-agr" }, rows))
      : stateBlock("empty", "Buying power opens an agreement. You connect it to a substation, and then the power arrives. ", pageLink("Buy power", "#market")),
    unconnected ? el("p", { class: "hint" }, "No power arrives until an agreement is connected, and its paid time is already running.") : null,
    el("div", {}, el("p", { class: "part-caption", id: "my-subs" }, "Your substations"),
      subs.length ? el("ul", { class: "part-list", "aria-labelledby": "my-subs" }, subs.map((s) => el("li", {}, el("span", {}, "Substation ", idLink(s.id), s.id === S.player.Player.substationId ? " · you're on it" : " · you're not on it"), pageLink("Sell power from it", "#market/sell"))))
        : el("p", { class: "hint" }, "None. ", pageLink("Make a substation of your own", "#guild/own-substation"))),
    el("p", { class: "hint" }, "More time costs extra. Adding power shortens the time left to whole blocks. A buyer fee applies to the cancelled remainder. Sellers can end agreements by closing their offer."),
    disclosure("Where these numbers come from", () => [rawBlock("Guild API: your agreements", `GET /api/agreement/owner/${S.account.playerId}/market`, agr.map((a) => a.api)), rawBlock("Chain: each agreement", "GET /structs/agreement/{id}", agr.map(({ api, provider, providerGrid, allocation, ...a }) => a))])));
}

// ---------------------------------------------------------------- #market/connect/<agreement>
async function readAgreement(id) {
  await fresh();
  const a = (await lcdMaybe(`/structs/agreement/${id}`))?.Agreement;
  if (!a) return null;
  const [p, alloc] = await Promise.all([lcdOr(`/structs/provider/${a.providerId}`), allocationOf(a.allocationId)]);
  return { ...a, provider: p?.Provider || null, providerGrid: p?.gridAttributes || {}, allocation: alloc };
}

async function renderConnect(main, route) {
  const id = route.rest?.[0];
  const A = await readAgreement(id); HOST.chrome();
  if (!A || A.owner !== S.account.playerId) { main.append(sui(NAV(2), stateBlock("error", A ? `Agreement ${id} is not yours.` : id ? `The chain has no agreement ${id}.` : "Pick an agreement first."), backLink("Back to your agreements", "#market/yours"))); return; }
  const me = S.account.playerId, cur = S.player.Player.substationId;
  const [curF, owned] = await Promise.all([cur ? substationFacts(cur) : null, substationsOwnedBy(me)]);
  const capMw = Number(A.capacity), own = S.effectivePower.usablePrimaryCapacity, draw = S.effectivePower.load;
  const header = [NAV(2), el("p", { class: "part-headline" }, `Offer ${A.providerId} · ${W(capMw)} · ${A.allocation?.destinationId ? `into substation ${A.allocation.destinationId}` : "not connected"}`),
    el("p", {}, `Agreement `, idLink(A.id), ` · allocation `, idLink(A.allocationId), ` · ${left(Number(A.endBlock) - S.height)}`)];
  if (A.allocation?.destinationId) { main.append(sui(...header, stateBlock("info", `It is connected to substation ${A.allocation.destinationId}. To move it, re-point the allocation from the CLI; the Lab connects only what is not connected yet.`), backLink("Back to your agreements", "#market/yours"))); return; }
  const ownUsable = Number(usableMw(capMw));
  const items = [{ label: `A new substation of your own · you get ${W(ownUsable)}: a substation shares 90% of what comes in · two signatures`, value: "new" }];
  if (curF && !curF.closing) {
    const after = shareMw({ ...curF, incomingMw: curF.incomingMw + capMw });
    items.push({ label: `${cur}, the substation you're on, shared · you get ${W(after)} (+${W(after - curF.shareMw)})`, value: `into:${cur}` });
  }
  for (const s of owned.filter((s) => s.id !== cur)) items.push({ label: `${s.id}, yours · you're not on it`, value: `into:${s.id}` });
  let choice = null;
  const holder = el("div", {});
  const radio = radios({ legend: "Connect it to", items, value: null, onChange: (v) => { choice = v; build(); holder.querySelector(`input[value="${CSS.escape(v)}"]`)?.focus(); } });

  function build() {
    const isNew = choice === "new", into = choice?.startsWith("into:") ? choice.slice(5) : "";
    const notNow = { label: "Not now · paid time keeps running", run: (d) => d.status("result", "Nothing to sign. The agreement's paid time keeps running while it is not connected.") };
    let dec;
    if (!choice) {
      dec = decision({ label: "Connect", q: `Where should your ${W(capMw)} go?`, kind: "later", kids: [radio.node],
        cells: { costs: "Free", takes: `Your bought ${W(capMw)}, into the substation you choose`, others: "Depends on where it goes", undo: "Point it elsewhere" },
        answers: [notNow, { label: "Connect", signs: true, keepLabel: true, unavailable: "Choose where it goes first" }] });
    } else if (into) {
      const f = into === cur ? curF : null;
      const after = f ? shareMw({ ...f, incomingMw: f.incomingMw + capMw }) : 0;
      dec = decision({ label: "Connect", q: `Connect your ${W(capMw)} to substation ${into}?`, kind: "safe", kids: [radio.node],
        cells: { costs: "Free", takes: `Your bought ${W(capMw)} into substation ${into}`, others: f ? `You get ${W(after)} (+${W(after - f.shareMw)}); the other ${fmt(Math.max(0, f.players - 1))} on ${into} get +${W(after - f.shareMw)} each` : `Everyone on ${into} shares it`, undo: "Point it elsewhere" },
        answers: [notNow, { label: "Connect", signs: true, keepLabel: true, summary: () => `Connect allocation ${A.allocationId} (${W(capMw)}, bought on offer ${A.providerId}) to substation ${into}.`,
          msgs: () => [buildMsg("/structs.structs.MsgSubstationAllocationConnect", { allocationId: A.allocationId, destinationId: into }, loadAccount())],
          onLanded: async () => { forget("/player/"); await refresh(); HOST.chrome(); return { text: `Connected to substation ${into} · ${left(Number(A.endBlock) - S.height)} · read back at block ${fmt(S.height)}`, next: [back("Your agreements", "#market/yours")] }; } }] });
    } else if (isNew) {
      const shareNow = S.effectivePower.source;
      const othersAfter = curF && curF.players > 1 ? shareMw({ ...curF, players: curF.players - 1 }) : null;
      let subId = "";
      const lineFor = (o = {}) => `${PARTIAL_LINE} · substation ${subId || "made"} made from your ${W(capMw)} · you're not on it yet${o.rejected ? " · you cancelled transaction 2 of 2; it was not sent" : o.refused ? ` · transaction 2 of 2 was refused: ${o.refused}` : ""}. You stay on ${move.from || "no substation"} until you connect yourself.`;
      const offAfter = draw > own + ownUsable;
      let move = { from: cur || "", share: ownUsable, capacity: own + ownUsable, draw, offline: offAfter };
      const connectMe = () => [{ label: "Connect me", signs: true, keepLabel: true, danger: move.offline, run: (d, b) => sign2(b) }, notNow];
      dec = decision({ label: "Own substation", q: `Make a substation from your ${W(capMw)} and move yourself to it?`, kind: offAfter ? "destructive" : "safe", steps: BUY_STEPS, kids: [radio.node],
        warn: `If only the first lands, you have a new substation and stay on ${cur || "no substation"} until you connect it.${offAfter ? ` Moving onto it takes you offline: ${powerAfterText(draw, own + ownUsable)}.` : ""}`,
        cells: { costs: "Free · two signatures, the second after the first lands", takes: `You leave ${cur || "no substation"}${cur ? ` (${W(shareNow)})` : ""} for ${W(ownUsable)} of your own; ${powerAfterText(draw, own + ownUsable)}`,
          others: othersAfter != null ? `${cur}'s other ${fmt(curF.players - 1)} go to ${W(othersAfter)} each` : "Nobody else", undo: `When the agreement ends its power stops; moving back to ${cur || "a substation"} needs connection rights on it, which you may not hold` },
        answers: [notNow, { label: "Make the substation", signs: true, keepLabel: !offAfter, danger: offAfter, run: (d, b) => sign1(b) }] });
      const moveText = () => `Leave ${move.from || "no substation"} for ${subId} and receive ${W(move.share)}. ${powerAfterText(move.draw, move.capacity)}.`;
      const toSecond = () => {
        radio.node.style.display = "none";
        dec.opts.kind = move.offline ? "destructive" : "safe";
        dec.update({ q: `Connect yourself to substation ${subId}?`, warn: move.offline ? "This move takes you offline." : null,
          cells: { costs: "Free · signature 2 of 2", takes: moveText(), others: "The two stations recalculate their shares", undo: "Moving back requires connection rights." } });
      };
      const sign1 = (opener) => signAndSend({ dec: sigView(dec, 2, { landed: () => { toSecond(); dec.partial(lineFor(), connectMe()); } }), opener,
        msgs: [buildMsg("/structs.structs.MsgSubstationCreate", { owner: me, allocationId: A.allocationId }, loadAccount())],
        summary: `Make a substation owned by you from allocation ${A.allocationId} (${W(capMw)} bought on offer ${A.providerId}). Signature 1 of 2.`,
        onLanded: async (res) => { subId = createdIds(res, "substation").pop() || ""; forget("/substation/"); await refresh(); HOST.chrome(); return { text: "", next: [] }; } });
      const sign2 = async (opener) => {
        dec.checking("Verifying your current draw and the new substation…");
        let checked;
        try {
          const power = await readPlayerPower(me, null, () => Promise.all([lcdMaybe(`/structs/substation/${subId}`), allocationOf(A.allocationId)]));
          checked = moveForecast(power, subId, A.allocationId);
        } catch {
          dec.partial("The substation was created. Could not verify the move. Nothing else was signed.", connectMe());
          return;
        }
        if (Object.keys(checked).some((key) => checked[key] !== move[key])) {
          move = checked;
          toSecond();
          dec.partial("The power forecast changed. Review it before connecting.", connectMe());
          return;
        }
        return signAndSend({ dec: partialView(dec, 3, { line: lineFor, answers: connectMe }), opener,
          msgs: [buildMsg("/structs.structs.MsgSubstationPlayerConnect", { substationId: subId, playerId: me }, loadAccount())],
          summary: `${moveText()} Signature 2 of 2.`,
          onLanded: async () => {
            forget("/player/"); await refresh(); HOST.chrome();
            if (S.player.Player.substationId !== subId) throw new Error("Could not verify the connection.");
            return { text: `Connected to ${subId} · you get ${W(S.effectivePower.source)} · read back at block ${fmt(S.height)}`, next: [back("Your agreements", "#market/yours")] };
          } });
      };
    }
    holder.replaceChildren(dec.node);
  }
  build();
  main.append(sui(...header, el("p", { class: "hint" }, "No power arrives until it's connected, and the agreement's time is already running. Nothing is chosen for you."), holder));
}

// ---------------------------------------------------------------- #market/agreement/<id>/<power|time|close>
async function renderAgreementAct(main, route) {
  const [id, act] = route.rest || [];
  const A = await readAgreement(id); HOST.chrome();
  if (!A || !A.provider || A.owner !== S.account.playerId) { main.append(sui(NAV(2), stateBlock("error", A ? (A.provider ? `Agreement ${id} is not yours.` : "Its offer could not be read.") : id ? `The chain has no agreement ${id}.` : "Pick an agreement first."), backLink("Back to your agreements", "#market/yours"))); return; }
  const P = A.provider, denom = P.rate.denom, rate = P.rate.amount, per = stepOf(P);
  const [src, h] = await Promise.all([substationFacts(P.substationId), height()]);
  const remaining = Math.max(0, Number(A.endBlock) - Math.max(h, Number(A.startBlock))), past = Math.max(0, Math.min(h, Number(A.endBlock)) - Number(A.startBlock));
  const held = heldBack({ per, pastBlocks: past, rate, capacityMw: A.capacity, providerPenalty: P.providerCancellationPenalty });
  const into = A.allocation?.destinationId;
  const head = [NAV(2), el("p", { class: "part-headline" }, `Offer ${A.providerId}, ${left(remaining)}`), el("p", {}, `Agreement `, idLink(A.id), ` · ${W(A.capacity)} · ${into ? `into substation ${into}` : "not connected"}`)];
  const backTo = { label: "Back to your agreements", href: "#market/yours" };
  const done = (text) => async () => { forget("/agreement/"); forget("/player/"); await refresh(); HOST.chrome(); return { text: `${text} · read back at block ${fmt(S.height)}`, next: [back("Back to your agreements", "#market/yours")] }; };
  let dec;
  if (act !== "close" && agreementBlocker(P)) {
    main.append(sui(...head, stateBlock("info", agreementBlocker(P)), backLink(backTo.label, backTo.href)));
    return;
  }
  if (act === "close") {
    const c = closeEarly({ per, remainingBlocks: remaining, rate, capacityMw: A.capacity, consumerPenalty: P.consumerCancellationPenalty, closing: P.closing, pastBlocks: past, providerPenalty: P.providerCancellationPenalty });
    const back2 = src && src.players ? `Substation ${src.id}'s ${n_(src.players, "connection")} get their share back: ${W(src.shareMw)} → ${W(shareMw({ ...src, outgoingMw: Math.max(0, src.outgoingMw - Number(A.capacity)) }))} each` : null;
    dec = decision({ label: "Close early", q: `Close your agreement on offer ${A.providerId} early?`, kind: "destructive",
      warn: `Power stops when the transaction lands. The refund depends on the settlement block. These amounts use block ${fmt(h)}.`,
      cells: { costs: P.closing ? "The seller is closing. You pay no buyer fee." : `${pct(P.consumerCancellationPenalty)}% of unused collateral, rounded up to ${amountText(c.penalty, denom)}`,
        takes: `About ${amountText(c.back, denom)} back to your vault${P.closing ? ` including ${amountText(c.forfeited, denom)} from the seller's holdback` : ""}`,
        others: [P.closing ? "The seller forfeits the whole units held back for service so far." : P.reserveSetAside ? "The seller's share stays in reserve until settlement." : "The seller earns your fee and the holdback on service so far.", into ? `Substation ${into} loses your ${W(A.capacity)}; its connections share less` : "It was not connected, so no substation loses power", back2].filter(Boolean), undo: "None" },
      answers: [{ label: "Keep it", notnow: true, notnowText: "Nothing to sign. The agreement keeps running." }, { label: "Review and sign", signs: true, danger: true, keepLabel: true,
        summary: () => `Close agreement ${A.id} on offer ${A.providerId} early. Estimated return ${amountText(c.back, denom)} with a ${amountText(c.penalty, denom)} buyer fee.`,
        msgs: () => [buildMsg("/structs.structs.MsgAgreementClose", { agreementId: A.id }, loadAccount())], onLanded: done(`Agreement on offer ${A.providerId} closed early`) }], backTo });
  } else if (act === "time") {
    const total = Number(A.endBlock) - Number(A.startBlock), room = Math.max(0, Number(P.durationMaximum) - total);
    const vault = await vaultBalances(S.account.playerId), have = vault.by ? vault.by[denom] || 0n : null;
    const f = hoursField({ label: "Hours to add", blocks: Math.min(room, Number(P.durationMinimum)), lo: 1, hi: Math.max(1, room), hint: `up to ${duration(room)} more: the offer sells at most ${duration(Number(P.durationMaximum))} in all`, onInput: () => redraw() });
    const b = () => f.blocks();
    const view = () => { const t = addTime({ per, capacityMw: A.capacity, blocks: b(), rate, providerPenalty: P.providerCancellationPenalty }); return {
      q: `Add ${duration(b())} for ${amountText(t.cost, denom)}?`,
      cells: { costs: `${amountText(t.cost, denom)} from your vault`, takes: `Time left: ${duration(remaining)} → ${duration(remaining + b())}`,
        others: [src && src.players ? `Substation ${src.id}, this offer's source: its ${n_(src.players, "connection")} stay at ${W(src.shareMw)} a while longer` : `Substation ${P.substationId}, this offer's source, sends your ${W(A.capacity)} out a while longer`,
          `The seller's ${pct(P.providerCancellationPenalty)}% holdback accrues as service runs. If the seller closes, your refund includes whole units held back for service so far.`],
        undo: `Closing early returns unused collateral less a ${pct(P.consumerCancellationPenalty)}% buyer fee rounded up, unless the seller is closing` } }; };
    const why = () => f.problem(false) || (room ? "" : "The agreement is already at the offer's longest length") || durationFits(P, total + b()) || (have != null && have < addTime({ per, capacityMw: A.capacity, blocks: b(), rate, providerPenalty: "0" }).cost ? `Your vault holds ${amountText(have, denom)}` : "");
    const sign = { label: "Review and sign", signs: true, keepLabel: true, unavailable: why(), check: () => f.check() || why(), summary: () => `Add ${fmt(b())} blocks to agreement ${A.id}, paid from your vault.`,
      msgs: () => [buildMsg("/structs.structs.MsgAgreementDurationIncrease", { agreementId: A.id, durationIncrease: String(b()) }, loadAccount())], onLanded: done(`Offer ${A.providerId} · ${W(A.capacity)} · time added`) };
    const nn = { label: "Not now", notnow: true };
    dec = decision({ label: "Add time", ...view(), kind: "safe", kids: [f.node], answers: [nn, sign], backTo });
    function redraw() { dec.opts.kind = "safe"; dec.update(view()); sign.unavailable = why(); dec.answers([nn, sign]); }
    dec.region.addEventListener("dashed", () => f.check());
  } else if (act === "power") {
    const room = Math.floor(Math.max(0, Number(P.capacityMaximum) - Number(A.capacity)) / 1000) * 1000; // whole watts of room
    const f = field({ label: "Power to add", value: room ? String(Math.max(1, Math.floor(Math.min(room, Number(A.capacity)) / Math.max(1000, per)) * Math.max(1, per / 1000))) : "", unit: "W", required: true, inputmode: "numeric", emptyError: "Enter the power to add.",
      hint: `1 to ${fmt(mwToW(room))} W; the offer allows up to ${W(P.capacityMaximum)} per agreement`, validate: (v) => (!/^\d+$/.test(v) || Number(v) <= 0 ? "Enter a whole number of watts above 0." : Number(v) * 1000 > room ? `At most ${W(room)} more.` : Number(v) * 1000 % per ? `This offer sells power in steps of ${fmt(per / 1000)} W.` : ""), onInput: () => redraw() });
    const add = () => Number.isSafeInteger(Number(f.value()) * 1000) ? Number(f.value()) * 1000 : 0;
    const quote = () => addPower({ remainingBlocks: remaining, oldMw: A.capacity, addMw: add(), offer: P });
    const cost = (r) => r.problem || (r.cancelled
      ? `Of ${amountText(r.cancelled, denom)} cancelled, ${amountText(r.penalty, denom)} goes to the seller as a rounded-up fee and ${amountText(r.back, denom)} returns to your vault.`
      : "The remaining collateral buys whole blocks at this height, so the estimated buyer fee is zero.");
    const view = () => {
      const r = quote();
      const srcAfter = src ? shareMw({ ...src, outgoingMw: src.outgoingMw + add() }) : 0;
      return { q: `Add ${W(add())} of power, raising it to ${W(r.newMw)}?`,
        warn: `The fee can change every block. At settlement, ${pct(P.consumerCancellationPenalty)}% of any remainder is charged, rounded up. ${src ? "" : "The source substation could not be read."}`,
        cells: { costs: cost(r), takes: `At block ${fmt(h)}, ${fmt(remaining)} blocks become ${fmt(r.remainingBlocks)} whole blocks`,
          others: [into ? `Substation ${into} gets ${W(add())} more to share` : "It is not connected, so no substation gets more yet", src && src.players ? `Substation ${src.id} sends ${W(add())} more out. Its ${n_(src.players, "connection")} go from ${W(src.shareMw)} to ${W(srcAfter)} each` : null,
            `The seller earns the holdback so far (about ${amountText(held, denom)}) and a fresh holdback starts.`].filter(Boolean),
          undo: "Another resize recalculates time and fees. Paid fees are final." } };
    };
    const why = () => f.problem(false) || quote().problem || (src && (src.closing || add() > Number(usableMw(src.incomingMw)) - src.outgoingMw) ? "The source has too little free power." : "");
    const sign = { label: "Review and sign", signs: true, keepLabel: true, unavailable: why(), check: () => f.check() || why(),
      summary: () => `Add ${W(add())} to agreement ${A.id}. ${cost(quote())} The fee depends on the settlement block.`,
      msgs: () => [buildMsg("/structs.structs.MsgAgreementCapacityIncrease", { agreementId: A.id, capacityIncrease: String(add()) }, loadAccount())], onLanded: done(`Offer ${A.providerId} · power added`) };
    const nn = { label: "Not now", notnow: true };
    dec = decision({ label: "Add power", ...view(), kind: "undo-none", kids: [f.node], answers: [nn, sign], backTo });
    function redraw() { dec.opts.kind = "undo-none"; dec.update(view()); sign.unavailable = why(); dec.answers([nn, sign]); }
    dec.region.addEventListener("dashed", () => f.check());
  } else { main.append(sui(...head, stateBlock("error", "Unknown act."), backLink("Back to your agreements", "#market/yours"))); return; }
  main.append(sui(...head, dec.node));
}

// ---------------------------------------------------------------- #market/sell
function roadToSelling() {
  const own = S.effectivePower.usablePrimaryCapacity, held = Number(vaultUalpha());
  const steps = [
    ["Get Alpha into your vault", "Mine ore and refine it, or ask someone to send you some. A gram becomes about 960 W.", "#hashing", "Your jobs", held > 0 || own > 0],
    ["Infuse it in a reactor", "That makes power of your own. Your guild's share cannot be sold.", "#power/infuse", "Infuse", own > 0],
    ["Make a substation", "Set some of that power aside. It leaves your own supply, so keep enough to stay online.", "#guild/own-substation", "Make a substation", false],
    ["Put up an offer", "Set a price, a size and a length. Buyers deposit collateral up front.", "", "", false],
  ];
  const at = steps.findIndex((s) => !s[4]);
  return el("ol", { class: "road" }, steps.map(([name, why, href, label, done], i) => el("li", { class: done ? "is-done" : i === at ? "is-here" : "", "aria-current": i === at ? "step" : null },
    el("strong", {}, name, done ? el("span", { class: "road-tick" }, " ✓ done") : null), el("span", {}, why), i === at && href ? el("a", { class: "part-link is-rec", href }, label, el("span", { "aria-hidden": "true" }, "\u00a0→")) : null)));
}
async function renderSell(main) {
  await fresh(); HOST.chrome();
  const me = S.account.playerId, gid = S.player.Player.guildId;
  const [owned, mine, offers, G] = await Promise.all([substationsOwnedBy(me), providersOwnedBy(me), readOffers(), lcdOr(`/structs/guild/${gid}`)]);
  const offersPart = mine.length ? el("div", {}, el("p", { class: "part-caption", id: "my-offers" }, "Your offers"), el("ul", { class: "part-list", "aria-labelledby": "my-offers" },
    mine.map((p) => el("li", {}, el("span", {}, `Offer ${p.id} · from ${p.substationId} · ${agreementBlocker(p) || POLICY[p.accessPolicy]?.who || p.accessPolicy} · ${priceText(p.rate.amount, p.rate.denom, ratioOf(offers, p.rate.denom), bs(), stepOf(p))}`), pageLink("Earnings", `#market/offer/${p.id}`))))) : null;
  if (!owned.length) {
    main.append(sui(NAV(1), el("p", { class: "part-headline" }, "Selling power takes four steps"),
      el("p", {}, "You sell out of a substation you own. This is the road to one, and where you are on it."),
      roadToSelling(),
      offersPart));
    return;
  }
  const subs = (await Promise.all(owned.map((s) => substationFacts(s.id)))).filter(Boolean);
  let sub = subs[0];
  const guildDenom = `uguild.${gid}`;
  const dearest = Math.max(0, ...(offers || []).map((o) => o.akwh || 0));
  // The Lab offers whole steps of 1 kW, or 1 W when there is less than that to sell.
  const per = !S.daily ? 1 : Number(usableMw(sub.incomingMw)) - sub.outgoingMw >= 1_000_000 ? 1_000_000 : 1000, unit = per === 1 ? "mW" : per === 1000 ? "W" : "kW";
  const floors = { ualpha: floorOf({ denom: "ualpha", ratio: 1, dearestAlphaKwh: dearest || null, blockSeconds: bs(), per }), [guildDenom]: floorOf({ denom: guildDenom, ratio: ratioOf(offers, guildDenom), dearestAlphaKwh: dearest || null, blockSeconds: bs(), per }) };
  let denom = null, policy = "guildMarket", ownerId = me;
  const floorLine = el("p", { class: "hint", id: "sell-floor" });
  const fromR = subs.length > 1 ? radios({ legend: "From substation", value: sub.id, items: subs.map((s) => ({ label: `${s.id} · ${W(Number(usableMw(s.incomingMw)) - s.outgoingMw)} free to sell · ${n_(s.players, "connection")}`, value: s.id })), onChange: (v) => { sub = subs.find((s) => s.id === v) || sub; redraw(); } }) : null;
  const denomR = radios({ legend: "Priced in", value: null, items: [
    { label: "Alpha · ualpha", value: "ualpha", unavailable: floors.ualpha.greyed ? "no buyer would pay its smallest price" : "" },
    { label: `Your guild's token · ${guildDenom} · guild ${gid}`, value: guildDenom, unavailable: floors[guildDenom].greyed ? "no buyer would pay its smallest price" : "" }],
    onChange: (v) => { denom = v; redraw(); } });
  denomR.node.setAttribute("aria-describedby", "sell-floor");
  floorLine.textContent = [floors.ualpha.why, floors[guildDenom].why].join(" ");
  const int = (label, value, unit, hint, min, onInput) => field({ label, value, unit, hint, required: true, inputmode: "numeric", emptyError: `Enter ${label.toLowerCase()}.`, validate: (v) => (!/^\d+$/.test(v) || !Number.isSafeInteger(Number(v) * (unit === "W" ? 1000 : 1)) ? "Enter a whole number within the supported range." : Number(v) < min ? `At least ${min}.` : ""), onInput });
  const price = int("Price", "1", `base units per ${unit} per block`, "", 0, () => redraw());
  const pFrom = int("Power from", String(Math.max(1, per / 1000)), "W", per > 1000 ? "sold in steps of 1,000 W" : "at least 1 W", 1, () => redraw()), pTo = int("Power to", String(Math.max(1, mwToW(Number(usableMw(sub.incomingMw)) - sub.outgoingMw))), "W", "", 1, () => redraw());
  const lFrom = int("Length from", "14400", "blocks", `at least 1 block; 14,400 is about ${duration(14400)}`, 1, () => redraw()), lTo = int("Length to", "100800", "blocks", `about ${duration(100800)}`, 1, () => redraw());
  const pctF = (label, value) => field({ label, value, unit: "%", required: true, inputmode: "decimal", emptyError: `Enter ${label.toLowerCase()}.`, validate: (v) => (/^\d+(\.\d{1,4})?$/.test(v) && Number(v) <= 100 ? "" : "A percent from 0 to 100."), onInput: () => redraw() });
  const held = pctF("Held back from each payment", "10"), bpen = pctF("Buyer fee on cancelled service, including resize remainders", "5");
  const whoR = radios({ legend: "Who can buy", value: policy, items: [{ label: "Anyone", value: "openMarket" }, { label: "Only players given access · you grant it on the offer once it exists", value: "guildMarket" }, { label: "Paused · no one, you included", value: "closedMarket" }], onChange: (v) => { policy = v; redraw(); } });
  const guildOwner = G?.Guild?.owner === me;
  const ownerR = radios({ legend: "Owned by", value: me, items: [{ label: "You · Withdraw pays your vault by default", value: me }, { label: `The guild · Withdraw pays the guild vault by default`, value: gid, unavailable: guildOwner ? "" : "needs allocation rights on the guild too; only its owner holds them for certain" }], onChange: (v) => { ownerId = v; redraw(); } });
  const hint = () => { const r = Number(price.value()) || 0; if (!denom) return "choose what you are paid in first"; const t = tokensPerKwh(r, bs(), per), a = alphaPerKwh(r, denom, denom === "ualpha" ? 1 : ratioOf(offers, denom), bs(), per); return `≈ ${num(t)} ${tokenName(denom)} per kWh${denom !== "ualpha" ? (a == null ? ", Alpha value unknown" : `, about ${num(a, 4)} Alpha`) : ""} · a ${denom} is a millionth of ${denom === "ualpha" ? "an Alpha" : "a token"}${r === 0 ? " · a price of 0 gives the power away" : ""}`; };
  const priceHint = el("span", { class: "part-fld-hint" });
  price.node.append(priceHint);
  const free = () => sub.closing ? 0 : Number(usableMw(sub.incomingMw)) - sub.outgoingMw;
  const view = () => {
    const to = Number.isSafeInteger(Number(pTo.value()) * 1000) ? Number(pTo.value()) * 1000 : 0, after = shareMw({ ...sub, outgoingMw: sub.outgoingMw + to });
    const yours = ownerId === me;
    return {
      q: `Sell power from substation ${sub.id}${yours ? ", owned by you" : ", owned by the guild"}?`,
      warn: `A cut to ${sub.id}'s input can end these agreements early. Each buyer gets the whole units held back for their service.${denom && denom !== "ualpha" ? ` Guild ${gid} controls the token you are paid in.` : ""}`,
      cells: {
        costs: "Free",
        takes: `Each sale adds load on ${sub.id}. Withdrawals pay ${yours ? "your" : "the guild"} vault by default. Closing settles up to 32 agreements per transaction. The owner may need to recover remaining pool balances.`,
        others: [sub.players ? `Each share on ${sub.id} shrinks as you sell. ${W(to)} sold takes about ${W(sub.shareMw - after)} from ${sub.players === 1 ? "its one connection" : `each of the ${fmt(sub.players)}`}` : `Nobody is on ${sub.id}, so no share shrinks`,
          denom && denom !== "ualpha" ? `Guild ${gid} can mint more of its token and confiscate tokens from the receiving vault after withdrawal. Both provider pools are protected from guild confiscation.` : null].filter(Boolean),
        undo: "Pause new sales, or delete the offer",
      },
    };
  };
  const why = () => (!denom ? "Choose what you are paid in first" : [price, pFrom, pTo, lFrom, lTo, held, bpen].map((f) => f.problem(false)).find(Boolean) || (Number(pFrom.value()) > Number(pTo.value()) ? "Power from is more than Power to" : Number(lFrom.value()) > Number(lTo.value()) ? "Length from is more than Length to" : Math.floor(Number(pTo.value()) * 1000 / per) * per < Number(pFrom.value()) * 1000 ? `No whole ${unit} lies between Power from and Power to` : Number(pTo.value()) * 1000 > free() ? `${sub.id} has ${W(free())} free to sell` : ""));
  const sign = { label: "Review and sign", signs: true, keepLabel: true, unavailable: why(), check: () => [price, pFrom, pTo, lFrom, lTo, held, bpen].map((f) => f.check()).find(Boolean) || "",
    summary: () => `Create an offer selling power from substation ${sub.id}, priced ${price.value()} ${denom} per ${unit} per block, ${POLICY[policy].who}.`,
    msgs: () => [buildMsg("/structs.structs.MsgProviderCreate", { substationId: sub.id, rate: { denom, amount: String(Number(price.value())) }, accessPolicy: POLICY[policy].value, providerCancellationPenalty: pctToDec(held.value()), consumerCancellationPenalty: pctToDec(bpen.value()),
      capacityMinimum: String(Number(pFrom.value()) * 1000), capacityMaximum: String(Number(pTo.value()) * 1000), durationMinimum: String(Number(lFrom.value())), durationMaximum: String(Number(lTo.value())), ownerId, ...(per > 1 ? { rateCapacity: String(per) } : {}) }, loadAccount())],
    onLanded: async (res) => { const pid = createdIds(res, "provider").pop() || ""; forget("/provider/"); await refresh(); HOST.chrome(); return { text: `Offer ${pid || "created"} is up · 0 buyers · read back at block ${fmt(S.height)}`, next: [pid ? { label: "Its earnings and who can buy", href: `#market/offer/${pid}` } : back("Back to Sell", "#market/sell")] }; } };
  const nn = { label: "Not now", notnow: true };
  const dec = decision({ label: "Sell", ...view(), kind: "policy", kids: [ownerR.node], answers: [nn, sign] });
  dec.region.addEventListener("dashed", () => { for (const f of [price, pFrom, pTo, lFrom, lTo, held, bpen]) f.check(); });
  function redraw() { priceHint.textContent = hint(); dec.opts.kind = "policy"; dec.update(view()); sign.unavailable = why(); dec.answers([nn, sign]); }
  priceHint.textContent = hint();
  main.append(sui(NAV(1), el("p", { class: "part-headline" }, `From substation ${sub.id}`),
    fromR ? fromR.node : el("p", {}, el("strong", {}, "From substation "), idLink(sub.id), ` · yours · ${W(free())} free to sell · ${n_(sub.players, "connection")}`),
    denomR.node, floorLine,
    el("p", { class: "hint" }, `Buyers pay from their vault in this token. A price is a whole number of its smallest unit per ${unit} per block; ≈ figures assume about ${bs().toFixed(1)} s a block.`),
    price.node, el("div", { class: "part-row2" }, pFrom.node, pTo.node), el("div", { class: "part-row2" }, lFrom.node, lTo.node), held.node,
    disclosure("When the held-back share is paid", [el("p", {}, "It is released into the offer's earnings pool, to withdraw with the rest, when an agreement expires, when its buyer closes it, or when it changes size; it is paid to the buyers if you delete the offer, its substation is deleted, or a cut to the substation ends it.")]),
    bpen.node, whoR.node, dec.node,
    el("p", { class: "hint" }, "The form refuses 0 in a from or to field: the chain would store a 0 as 1 in its own units (1 mW or 1 block), never as no limit."),
    offersPart));
}

// ---------------------------------------------------------------- #market/offer/<id>[/<act>]
const recoverText = (id, payout) => `Offer ${id} is closed. A pool payout to ${payout.recovery.ownerId} is pending. With token transfer permission on that vault, run structsd tx structs provider-recover-balance ${id} for one batch. Check the offer again after each batch until no recovery remains.`;

// A successful signature can leave more agreements or another pool sweep to settle.
async function settlementResult(id, act, landedHeight) {
  const next = [back(`Check offer ${id}`, `#market/offer/${id}`)];
  forget("/provider/"); forget("/agreement/"); forget("/player/");
  try {
    await refresh(); HOST.chrome();
    if (S.height < Number(landedHeight)) throw new Error("Waiting for a current snapshot.");
    const { stage, record, payout } = await providerStatus(id, lcdMaybe);
    if (stage === "recovery") return { text: recoverText(id, payout), next };
    if (stage === "absent") return { text: `Offer ${id} is closed. No recovery remains.`, next: [back("Back to Sell", "#market/sell")] };
    if (act === "delete") {
      return { text: stage === "closing" ? `Offer ${id} is still closing. Review and sign another deletion batch from the offer.`
        : "The transaction landed. The offer still appears active. Check its status again before signing.", next };
    }
    const sweep = await earningsPreview(id, lcdMaybe);
    const unpaid = big(record.Provider.pendingEarnings);
    const more = sweep.coins.length ? "More coins are available. Review the next withdrawal." : sweep.incomplete ? "The sweep is incomplete. Check the pool again for remaining or locked coins." : "No spendable coins remain in the earnings pool.";
    return { text: `Withdrawal transaction landed. ${more}${unpaid ? ` ${amountText(unpaid, record.Provider.rate.denom)} remains unpaid from collateral.` : ""}`, next };
  } catch {
    return { text: "The transaction landed. Settlement could not be verified. Check the offer again before signing.", next };
  }
}

async function renderOffer(main, route) {
  await fresh(); HOST.chrome();
  const [id, act] = route.rest || [];
  if (!id) { main.append(sui(NAV(1), backLink("Pick an offer first", "#market/sell"))); return; }
  const { record: pr, payout } = await providerStatus(id, lcdMaybe);
  if (!pr) {
    main.append(sui(NAV(1), stateBlock("info", payout ? recoverText(id, payout) : `No offer or pending recovery for ${id}.`), backLink("Back to Sell", "#market/sell")));
    return;
  }
  const P = pr.Provider, me = S.account.playerId;
  const G = String(P.owner).startsWith("0-") ? (await lcdOr(`/structs/guild/${P.owner}`))?.Guild : null;
  if (P.owner !== me && G?.owner !== me) {
    main.append(sui(NAV(1), stateBlock("info", "The owner controls this offer and its earnings."), backLink("Back to the market", "#market")));
    return;
  }
  const [agr, pool, offers, src, h] = await Promise.all([
    lcdMaybe(`/structs/agreement_by_provider/${id}?pagination.limit=100`), earningsPreview(id, lcdMaybe).catch(() => null),
    readOffers(), act === "access" ? substationFacts(P.substationId) : null, height(),
  ]);
  const denom = P.rate.denom, rate = P.rate.amount, per = stepOf(P), grid = pr.gridAttributes;
  const list = agr?.Agreement || [], more = agr?.pagination?.next_key || agr?.pagination?.nextKey;
  const count = agr ? `${more ? "at least " : ""}${n_(list.length, "agreement")}` : "agreement count unknown";
  const forfeited = list.reduce((n, a) => n + heldBack({ per, pastBlocks: Math.max(0, Math.min(h, Number(a.endBlock)) - Number(a.startBlock)), rate, capacityMw: a.capacity, providerPenalty: P.providerCancellationPenalty }), 0n);
  const held = agr ? `An estimated ${amountText(forfeited, denom)} would go to buyers on seller closure ${more ? "on the first page" : "across these agreements"}.` : "Holdback unknown.";
  const pending = grid ? pendingEarnings({ collateralReserve: P.collateralReserve, pendingEarnings: P.pendingEarnings, reserveSetAside: P.reserveSetAside, per, blocks: Math.max(0, h - Number(grid.checkpointBlock || 0)), rate, loadMw: grid.load, providerPenalty: P.providerCancellationPenalty }) : null;
  const carried = big(P.pendingEarnings);
  const due = P.reserveSetAside ? `The reserve is set aside. Checkpoints release nothing until settlement. ${amountText(carried, denom)} remains unpaid. Only coins already in the earnings pool can move.`
    : pending == null ? "Checkpoint earnings could not be estimated."
    : `At block ${fmt(h)}, about ${amountText(pending, denom)} due at checkpoint, including ${amountText(carried, denom)} unpaid. Payment depends on available collateral above the reserve.`;
  const available = pool ? pool.coins.map((c) => amountText(c.amount, c.denom)).join(", ") || "No spendable coins" : "Sweep preview unavailable";
  const blocked = !pool ? "The sweep preview could not be read." : pool.coins.length || pending ? "" : "No spendable earnings in this preview.";
  const head = [NAV(1), el("p", { class: "part-headline" }, `Offer ${P.id} · ${count}`),
    el("p", {}, "Offer ", idLink(P.id), " · from substation ", idLink(P.substationId), " · owned by ", owner(P.owner), ` · ${agreementBlocker(P) || POLICY[P.accessPolicy]?.who || P.accessPolicy} · ${priceText(rate, denom, ratioOf(offers, denom), bs(), per)}`)];
  const backTo = { label: `Back to offer ${P.id}`, href: `#market/offer/${P.id}` };
  const done = async (text) => { forget("/provider/"); await refresh(); HOST.chrome(); return { text: `${text} · read back at block ${fmt(S.height)}`, next: [back(backTo.label, backTo.href)] }; };
  const onLanded = (tx) => settlementResult(P.id, act, tx.height);
  if (!act) {
    main.append(sui(...head,
      el("section", { class: "part-card", "aria-labelledby": "earn-h" }, el("p", { class: "part-caption", id: "earn-h" }, "Earnings pool"),
        el("p", {}, `${available}. ${pool?.incomplete ? "This sweep is incomplete. " : ""}${due} ${held}`),
        el("ul", { class: "part-links" }, el("li", {}, !blocked ? pageLink("Withdraw a batch", `#market/offer/${P.id}/withdraw`) : el("span", { class: "is-unavailable" }, blocked))),
        disclosure("When the held-back share is paid", [el("p", {}, "The seller normally earns the holdback at expiry, buyer cancellation or resize. On seller closure, buyers receive their unused collateral and the whole units of their holdback.")])),
      el("section", { class: "part-card", "aria-labelledby": "stop-h" }, el("p", { class: "part-caption", id: "stop-h" }, "Who can buy, and stopping"),
        el("ul", { class: "part-links" }, agreementBlocker(P) ? null : el("li", {}, pageLink(P.accessPolicy === "closedMarket" ? "Reopen sales" : "Change who can buy, or pause new sales", `#market/offer/${P.id}/access`), el("span", { class: "part-why" }, "pausing keeps every agreement running")),
          el("li", {}, dzLink(P.closing ? "Continue closing" : "Delete this offer", `#market/offer/${P.id}/delete`), el("span", { class: "part-why" }, "settles up to 32 agreements per transaction")))),
      disclosure("Where these numbers come from", () => [rawBlock("Chain: the offer", `GET /structs/provider/${P.id}`, pr), rawBlock("Chain: its agreements", `GET /structs/agreement_by_provider/${P.id}`, agr), pool ? rawBlock("Chain: its earnings sweep", `GET /structs/sweep-preview/${pool.address}`, pool) : null])));
    return;
  }
  let dec;
  if (act === "withdraw") {
    const toSelf = P.owner === me;
    dec = decision({ label: "Withdraw", q: `Withdraw one batch from offer ${P.id} to ${toSelf ? "your" : "the guild's"} vault?`, kind: toSelf ? "withdraw-own" : "others-assets",
      warn: pool?.incomplete ? "This sweep is incomplete. More withdrawals or time for locked balances may be needed." : null,
      cells: { costs: "Free", takes: [`Before checkpoint · ${available}. ${due}`, "The sweep selects spendable Alpha, the offer token and up to 100 other denominations. Check the pool after settlement."],
        others: [toSelf ? "Your vault receives the selected coins." : `Guild ${P.owner}'s vault receives the selected coins.`], undo: "None" },
      answers: [{ label: "Not now", notnow: true }, { label: "Review and sign", signs: true, keepLabel: true, unavailable: blocked,
        summary: () => `Withdraw one earnings batch from offer ${P.id} to the owner's vault.`, msgs: () => [buildMsg("/structs.structs.MsgProviderWithdrawBalance", { providerId: P.id, destinationAddress: "" }, loadAccount())], onLanded }], backTo });
  } else if (act === "access" && !agreementBlocker(P)) {
    let pick = P.accessPolicy;
    const items = [{ label: "Anyone", value: "openMarket" }, { label: "Only players given access", value: "guildMarket" }, { label: "Paused · no one, you included", value: "closedMarket" }];
    const view = () => ({ q: pick === "closedMarket" ? `Pause new sales on offer ${P.id}?` : `Set who can buy from offer ${P.id} to ${POLICY[pick].who}?`,
      cells: { costs: "Free", takes: pick === "closedMarket" ? `No new agreements on offer ${P.id}: every new buyer is refused, you included` : `New agreements open to ${POLICY[pick].who}`,
        others: ["Existing agreements continue. Buyers can add power or time within the offer terms.", src && pick !== "closedMarket" && src.players ? `Each sale shrinks the share of ${src.id}'s ${n_(src.players, "connection")}` : null].filter(Boolean),
        undo: `Set Who can buy back to ${POLICY[P.accessPolicy].who}` } });
    const sign = { label: "Review and sign", signs: true, keepLabel: true, unavailable: "It is set to that now", summary: () => `Set offer ${P.id}'s access to ${POLICY[pick].who}.`,
      msgs: () => [buildMsg("/structs.structs.MsgProviderUpdateAccessPolicy", { providerId: P.id, accessPolicy: POLICY[pick].value }, loadAccount())], onLanded: () => done(pick === "closedMarket" ? `New sales paused on offer ${P.id} · its agreements keep running` : `Offer ${P.id} open to ${POLICY[pick].who}`) };
    const nn = { label: "Not now", notnow: true };
    const r = radios({ legend: "Who can buy", value: pick, items, onChange: (v) => { pick = v; dec.opts.kind = "policy"; dec.update(view()); sign.unavailable = pick === P.accessPolicy ? "It is set to that now" : ""; dec.answers([nn, sign]); } });
    dec = decision({ label: "Who can buy", ...view(), kind: "policy", kids: [r.node], answers: [nn, sign], backTo });
  } else if (act === "delete") {
    const action = P.closing ? "Continue closing" : "Start closing";
    dec = decision({ label: "Delete this offer", q: `${action} offer ${P.id} from substation ${P.substationId}?`, kind: "destructive",
      warn: "Closure is irreversible. Each transaction ends up to 32 agreements. Check the offer after each batch and repeat while it is closing.",
      cells: { costs: `You forfeit the whole-unit holdback on each settled agreement. ${held}`,
        takes: "New sales and changes stop. After the last agreement the chain attempts a batch payout from both pools. Remaining funds need separate recovery.",
        others: "Each settled buyer loses power and receives unused collateral plus the whole units held back on their agreement.", undo: "None" },
      answers: [{ label: "Not now", notnow: true }, { label: "Review and sign", signs: true, danger: true, keepLabel: true, summary: () => `${action} offer ${P.id}. This settles up to 32 agreements and cannot be undone.`,
        msgs: () => [buildMsg("/structs.structs.MsgProviderDelete", { providerId: P.id }, loadAccount())], onLanded }], backTo });
    main.append(sui(...head, !agreementBlocker(P) && P.accessPolicy !== "closedMarket" ? el("ul", { class: "part-links" }, el("li", {}, pageLink("Pause new sales", `#market/offer/${P.id}/access`), el("span", { class: "part-why" }, "agreements keep running and can still grow"))) : null, dec.node));
    return;
  } else { main.append(sui(...head, stateBlock("error", agreementBlocker(P) || "Unknown act."), backLink(`Back to offer ${P.id}`, `#market/offer/${P.id}`))); return; }
  main.append(sui(...head, dec.node));
}

export function registerMarket() {
  page("market", "buy", "Buy power", renderBuy);
  page("market", "yours", "Your agreements", renderYours);
  page("market", "connect", "Connect what you bought", renderConnect);
  page("market", "agreement", "Your agreement", renderAgreementAct);
  page("market", "sell", "Sell power", renderSell);
  page("market", "offer", "Your offer", renderOffer);
}
