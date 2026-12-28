// The live tools of the Tokenomics section. They only read public balances; none of them signs.
//   supply   how much Alpha exists and where it sits
//   bank     the Alpha behind each guild's token, and what a conversion or redemption would pay
//   rent     what an energy agreement costs, beside making the same power yourself
//   reactors which reactors make power now, the room each has left, and what a stake would give

import { lcd, CONFIG, measureBlockSeconds } from "../core.js";
import * as P from "./plan.js";
import { snapshot, pages, uint, coinOf } from "../chain/snapshot.js";
import { unitsText, toUnits, tradeQuote } from "../chain/bank.js";
import { amountText, powerInput } from "../chain/market.js";

const fill = (n, ...kids) => n.replaceChildren(...kids.flat(9).filter((k) => k != null && k !== false));
const M = 1e6;
const num = (v, d = 0) => Number(v).toLocaleString("en-US", { maximumFractionDigits: d });
/** Three figures that matter, whatever the size: 6,101 · 12.4 · 0.0189 · 0.0000189 */
const fig = (v) => (v === 0 ? "0" : v >= 1000 ? num(v) : v >= 1 ? num(v, 2) : v.toLocaleString("en-US", { maximumSignificantDigits: 3, maximumFractionDigits: 12 }));
const silent = (body, h) => fill(body, h("p", {}, "Could not verify a complete reading at one block. Reload to try again."));

async function pots() {
  const list = await pages("/structs/guild_bank_collateral_address", "internalAddressAssociation");
  const where = new Map();
  for (const { objectId, address } of list) {
    if (!objectId || !address || where.has(objectId)) throw new Error("Invalid collateral address.");
    where.set(objectId, address);
  }
  if (new Set(where.values()).size !== where.size) throw new Error("Duplicate collateral address.");
  return where;
}

export const ECONOMY = { supply: ["Alpha, now", supply], bank: ["Guild tokens, now", bank], rent: ["What would it cost?", rent], reactors: ["Reactors, now", reactors] };

// ------------------------------------------------------------------ supply
async function supply(body, { h }) {
  fill(body, h("p", {}, "Counting every Alpha"));
  let at;
  try {
    at = await snapshot(async () => {
      const [all, { pool }, held, infusions] = await Promise.all([
        coinOf("ualpha"), lcd("/cosmos/staking/v1beta1/pool"),
        pots().then((where) => Promise.all([...where.values()].map((address) => coinOf("ualpha", address)))),
        pages("/structs/infusion", "Infusion"),
      ]);
      const staked = uint(pool.bonded_tokens), leaving = uint(pool.not_bonded_tokens);
      const backing = held.reduce((t, v) => t + v, 0n);
      const fuel = infusions.filter((i) => i.destinationType === "struct").reduce((t, i) => t + uint(i.fuel), 0n);
      return { all, staked, leaving, backing, fuel, other: all - staked - leaving - backing };
    });
  } catch { return silent(body, h); }
  const { all, staked, leaving, backing, fuel, other } = at.data;
  if (other < 0n) return silent(body, h);
  const rows = [["Other balances", other, "Includes vaults, keys, deposits and prepaid power"], ["Bonded stake", staked, "Active validators"], ["Guild collateral", backing, "Includes pools with no tokens"], ["Non-bonded stake", leaving, "Withdrawing or staked with inactive validators"]];
  const share = (v) => all ? 100 * Number(v) / Number(all) : 0;
  return fill(body,
    h("div", { class: "cx-sum is-three is-list" },
      h("div", {}, h("small", {}, "Alpha in existence"), h("b", {}, unitsText(all))),
      h("div", {}, h("small", {}, "In ualpha"), h("b", {}, all.toLocaleString("en-US"))),
      h("div", {}, h("small", {}, "At block"), h("b", {}, num(at.height)))),
    h("div", { class: "cx-guilds cx-where", role: "table", "aria-label": "Where Alpha is" },
      h("div", { class: "hd", role: "row" }, h("span", { role: "columnheader" }, "Where it is"), h("span", { role: "columnheader" }, "Share"), h("span", { role: "columnheader" }), h("span", { role: "columnheader" }, "Alpha")),
      rows.map(([name, v, why]) => h("div", { role: "row" }, h("span", { role: "cell" }, name, " ", h("small", {}, why)), h("span", { role: "cell" }, `${v && share(v) < 0.1 ? "<0.1" : num(share(v), 1)}%`), h("span", { role: "cell", class: "tr" }, h("i", { style: `width:${share(v)}%` })), h("span", { role: "cell" }, unitsText(v))))),
    h("p", { class: "cx-who" }, "Some of the other balances are locked. ", fuel ? `Generator records show ${unitsText(fuel)} Alpha already burned as fuel, outside this supply.` : ""));
}

// ------------------------------------------------------------------ bank
async function bank(body, { h, me }) {
  fill(body, h("p", {}, "Reading every guild's pot"));
  let rows, height;
  try {
    // Names are optional and come from outside the block used for the quote.
    const dir = fetch(`${CONFIG.guildApi}/guild/directory`, { credentials: "omit", signal: AbortSignal.timeout(15000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const at = await snapshot(async () => {
      const [guilds, where] = await Promise.all([pages("/structs/guild", "Guild"), pots()]);
      if (where.size !== guilds.length) throw new Error();
      return Promise.all(guilds.map(async (g) => {
        if (!where.has(g.id)) throw new Error();
        const [collateral, supply] = await Promise.all([coinOf("ualpha", where.get(g.id)), coinOf("uguild." + g.id)]);
        return { id: g.id, name: g.name, collateral, supply, inFee: g.bankConvertInFee, outFee: g.bankConvertOutFee, each: supply ? Number(collateral) / Number(supply) : null };
      }));
    });
    height = at.height;
    const names = (await dir)?.data;
    const named = new Map(Array.isArray(names) ? names.map((d) => [d.guild_id, d.name]) : []);
    rows = at.data.sort((a, b) => (b.each ?? -1) - (a.each ?? -1) || Number(a.id.slice(2)) - Number(b.id.slice(2)));
    for (const r of rows) r.name = named.get(r.id) || r.name || `Guild ${r.id}`;
  } catch { return silent(body, h); }
  if (!rows.length) return fill(body, h("p", {}, "No guilds found."));
  let pick = (rows.find((r) => r.id === me()?.guildId) || rows[0]).id, way = "in", typed = "10", all = false;
  const out = h("div", { "aria-live": "polite" });
  const answer = () => {
    const g = rows.find((r) => r.id === pick), base = toUnits(typed);
    const { output, fee, issue } = tradeQuote(way, base, g);
    if (issue) return fill(out, h("p", { class: "cx-verdict is-warn" }, issue));
    fill(out,
      h("div", { class: "cx-sum is-two is-list" },
        h("div", {}, h("small", {}, way === "in" ? "You put in" : "You hand back"), h("b", {}, unitsText(base), h("span", { class: "u" }, way === "in" ? " Alpha" : " tokens"))),
        h("div", { class: "is-good" }, h("small", {}, "You get"), h("b", {}, unitsText(output), h("span", { class: "u" }, way === "in" ? " tokens" : " Alpha")))),
      h("p", { class: "cx-who" }, fee ? `After a fee of ${unitsText(fee)} Alpha. ` : "This guild charges no fee. ", "The quote can change before you act."));
  };
  const draw = () => {
    const show = all ? rows : rows.filter((r, i) => i < 4 || i >= rows.length - 2 || r.id === pick);
    fill(body,
      h("div", { class: "cx-guilds cx-pots", role: "table", "aria-label": "Alpha behind each guild's token" },
        h("div", { class: "hd", role: "row" }, ["Guild", "Tokens", "Alpha in the pot", "Behind each token"].map((t) => h("span", { role: "columnheader" }, t))),
        show.map((r) => h("div", { role: "row", class: r.id === pick ? "is-you" : "" }, h("span", { role: "cell" }, r.name, " ", h("small", {}, r.id)), h("span", { role: "cell", "data-h": "Tokens" }, unitsText(r.supply)), h("span", { role: "cell", "data-h": "In the pot" }, unitsText(r.collateral)), h("span", { role: "cell", "data-h": "Each" }, r.each == null ? "No supply" : `≈ ${r.each.toLocaleString("en-US", { maximumSignificantDigits: 6 })} Alpha`)))),
      show.length < rows.length ? h("p", {}, h("button", { type: "button", class: "cx-link", onclick: () => { all = true; draw(); } }, `Show all ${rows.length}`)) : null,
      h("p", { class: "cx-who" }, `Balances at block ${num(height)}. Backing per token is approximate and before fees.`),
      h("h3", {}, "Try a trade"),
      h("div", { class: "cx-row" },
        h("div", { class: "cx-segs", role: "group", "aria-label": "Direction" }, [["in", "Alpha to tokens"], ["out", "Tokens to Alpha"]].map(([v, t]) => h("button", { type: "button", "aria-pressed": String(way === v), onclick: (e) => { way = v; for (const b of e.currentTarget.parentNode.children) b.setAttribute("aria-pressed", String(b === e.currentTarget)); answer(); } }, t)))),
      h("div", { class: "cx-row" },
        h("label", { class: "cx-field" }, "Guild", h("select", { onchange: (e) => { pick = e.target.value; draw(); body.querySelector("select").focus(); } }, rows.map((r) => h("option", { value: r.id, ...(r.id === pick ? { selected: "" } : {}) }, `${r.name} (${r.id})`)))),
        h("label", { class: "cx-field" }, "Amount", h("input", { type: "text", inputmode: "decimal", value: typed, oninput: (e) => { typed = e.target.value; answer(); } }))),
      out);
    answer();
  };
  return draw();
}

// ------------------------------------------------------------------ rent
async function rent(body, { h }) {
  const seconds = await measureBlockSeconds().catch(() => 1.5) || 1.5;
  const v = { power: "2", blocks: "50000", bundle: "1", price: "1" }, out = h("div", { "aria-live": "polite" });
  const answer = () => {
    const blocks = /^\d+$/.test(v.blocks) ? Number(v.blocks) : 0;
    const q = P.rent({ power: powerInput(v.power, 6), bundle: powerInput(v.bundle, 6), price: v.price, blocks });
    const warn = (text) => fill(out, h("p", { class: "cx-verdict is-warn" }, text));
    if (!q) return warn("Enter positive whole mW and blocks and a whole ualpha rate of zero or more. Keep the total within the chain's coin limit.");
    if (!q.whole) return warn(`Buy whole bundles. The next size up is ${num(q.near / M, 6)} kW.`);
    const days = blocks * seconds / 86400;
    const even = q.cost && q.stake ? Number(q.stake) * days / Number(q.cost) : 0;
    return fill(out,
      h("p", { class: "cx-say" }, `${num(powerInput(v.power, 6))} mW bought → ${num(q.usable)} mW usable alone on a new substation. Sharing, outgoing power and caps can reduce your share.`),
      h("div", { class: "cx-sum is-two is-list" },
        h("div", {}, h("small", {}, "Rent paid up front"), h("b", {}, q.cost ? amountText(q.cost, "ualpha") : "Free")),
        h("div", {}, h("small", {}, "Stake for that usable power"), h("b", {}, amountText(q.stake, "ualpha")))),
      h("p", { class: "cx-say" }, q.usable === 0n ? "This amount alone delivers no usable power." : `One reactor at 4% commission, without a diversity bonus.${even ? ` At a steady rate rent totals the stake in ${even < 1 ? "less than a day" : even > 3650 ? "more than ten years" : `about ${num(even, 1)} days`}.` : ""} Stake can be withdrawn after unbonding.`),
      h("p", { class: "cx-who" }, `${num(blocks)} blocks take about ${fig(days)} days at ${num(seconds, 2)} seconds each. Paid time starts at opening, even while disconnected.`));
  };
  const field = (key, label, step) => h("label", { class: "cx-field" }, label, h("input", { type: "number", min: key === "price" ? "0" : step, step, inputmode: step === "1" ? "numeric" : "decimal", value: v[key], oninput: (e) => { v[key] = e.target.value; answer(); } }));
  fill(body, h("div", { class: "cx-row cx-four" }, field("power", "Gross power, kW", "0.000001"), field("blocks", "Blocks", "1"), field("bundle", "Bundle size, kW", "0.000001"), field("price", "ualpha per bundle per block", "1")), out);
  answer();
}

// ------------------------------------------------------------------ reactors
async function reactorRows() {
  const [list, vals] = await Promise.all([pages("/structs/reactor", "Reactor"), pages("/cosmos/staking/v1beta1/validators", "validators")]);
  const by = new Map(vals.map((v) => [v.operator_address, v]));
  return Promise.all(list.map(async (r) => {
    const v = by.get(r.validator), on = v?.status === "BOND_STATUS_BONDED" && v.jailed === false;
    const row = { id: r.id, name: String(v?.description?.moniker || "No name").slice(0, 32), on,
      why: !v ? "Closed" : v.jailed ? "Jailed" : on ? "Active" : "Inactive", stake: v && uint(v.tokens) };
    if (!v) return row;
    // The cap persists when the active set shrinks. Headroom is per action and comes from staking.
    const s = await lcd(`/structs/reactor/${r.id}/stake-share`);
    const cap = uint(s.capBps), pending = uint(s.slashRevision) !== uint(s.reconciledSlashRevision);
    if (s.reactorId !== r.id || s.validatorAddress !== r.validator || uint(s.validatorTokens) !== row.stake ||
        typeof s.capActive !== "boolean" || !cap || cap > 10000n || s.commissionRepairPending !== pending) throw new Error("Unverified reactor");
    const limited = s.capActive && cap < 10000n, denominator = uint(s.stakeDenominator);
    const share = on && denominator ? num(Number(row.stake * 10000n / denominator) / 100, 2) : null;
    const room = (x) => !limited && x === "" ? null : uint(x);
    return { ...row, pending, share, cap: limited ? Number(cap) / 100 : null, deposit: room(s.externalDepositHeadroom), move: room(s.bondedRedelegationHeadroom) };
  }));
}

async function reactors(body, { h, me }) {
  fill(body, h("p", {}, "Asking every reactor"));
  let rows, height, mine = "";
  try {
    ({ data: rows, height } = await snapshot(reactorRows));
    rows.sort((a, b) => b.on - a.on || Number((b.stake || 0n) - (a.stake || 0n)));
    const guild = me()?.guildId; if (guild) mine = (await lcd(`/structs/guild/${guild}`).catch(() => null))?.Guild?.primaryReactorId || "";
  } catch { return silent(body, h); }
  const rooms = rows.filter((r) => r.on).map((r) => r.deposit), cap = rows.find((r) => r.cap)?.cap;
  const v = { alpha: "5", over: String(rooms.length > 1 ? 2 : 1) }, out = h("div", { "aria-live": "polite" });
  const answer = () => {
    const amount = toUnits(v.alpha), count = Number(v.over);
    const warn = (text) => fill(out, h("p", { class: "cx-verdict is-warn" }, text));
    if (!amount || count < 1 || !Number.isInteger(count)) return warn("Enter positive Alpha with at most six decimal places and a whole number of reactors.");
    const q = P.stakePower(amount, count, rooms);
    if (!q) return warn("This split needs one ualpha or more per reactor and enough room for each deposit on an active reactor at this block.");
    const watts = (mw) => h("b", {}, unitsText(mw * 1000n), h("span", { class: "u" }, " W"));
    return fill(out, h("div", { class: "cx-sum is-two is-list" },
      h("div", {}, h("small", {}, "Estimated power"), watts(q.total)),
      h("div", {}, h("small", {}, "Including diversity bonus"), watts(q.bonus))),
      h("p", { class: "cx-who" }, `${unitsText(q.each)} Alpha per reactor.${q.extra ? ' Add one ualpha to each of ' + q.extra + ' deposits.' : ''} Assumes a fresh portfolio, a 4% energy commission and active validators. Existing stakes change the bonus.`));
  };
  const field = (key, label, attrs) => h("label", { class: "cx-field" }, label, h("input", { type: "number", inputmode: "decimal", value: v[key], ...attrs, oninput: (e) => { v[key] = e.target.value; answer(); } }));
  const cell = (label, u) => h("span", { role: "cell", "data-h": label, style: "overflow-wrap:anywhere" }, u === undefined ? "—" : u === null ? "No cap" : unitsText(u));
  fill(body,
    h("p", { class: "cx-say" }, h("b", {}, `${rooms.length} of ${rows.length} reactors make power at block ${num(height)}.`), " Only bonded, unjailed validators produce power. A pending commission repair blocks new use of the reactor’s commission power. Stake admission is separate."),
    h("p", { class: "cx-who" }, cap ? `The stake cap is ${cap}%. ` : "", "Room in Alpha for new deposits and for moves from bonded stake. These are separate limits for a single action. Check again before signing."),
    h("div", { class: "cx-guilds cx-pots", role: "table", "aria-label": "Every reactor" },
      h("div", { class: "hd", role: "row" }, ["Reactor", "Alpha staked", "Deposit room", "Bonded move room"].map((t) => h("span", { role: "columnheader" }, t))),
      rows.map((r) => h("div", { role: "row", class: r.id === mine ? "is-you" : "" },
        h("span", { role: "cell", style: "white-space:normal;overflow-wrap:anywhere" }, r.name, " ", h("small", {}, r.id, r.id === mine ? " · your guild's" : "", " · ", r.why, r.share ? ` · ${r.share}% of bonded stake` : "", r.pending ? " · commission repair pending" : "")),
        cell("Staked", r.stake), cell("Deposit room", r.deposit), cell("Bonded move room", r.move)))),
    h("h3", {}, "Try a new deposit"),
    h("div", { class: "cx-row" }, field("alpha", "Alpha you stake", { min: "0.000001", step: "0.000001" }), field("over", "Split over how many reactors", { min: "1", step: "1", max: String(rooms.length) })), out);
  answer();
}
