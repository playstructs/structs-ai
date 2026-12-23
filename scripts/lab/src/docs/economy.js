// The live tools of the Tokenomics section. They only read public balances; none of them signs.
//   supply   how much Alpha exists and where it sits, or its growth when the page gives data-history
//   bank     the Alpha behind each guild's token, and what a conversion or redemption would pay
//   rent     what an energy agreement costs, beside making the same power yourself
//   reactors which reactors make power now, the room each has left, and what a stake would give

import { lcd, CONFIG, measureBlockSeconds } from "../core.js";
import * as P from "./plan.js";

const fill = (n, ...kids) => n.replaceChildren(...kids.flat(9).filter((k) => k != null && k !== false));
const M = 1e6, KEEP = 0.96; // what the infuser keeps after the reactor's 4%
const num = (v, d = 0) => Number(v).toLocaleString("en-US", { maximumFractionDigits: d });
/** Three figures that matter, whatever the size: 6,101 · 12.4 · 0.0189 · 0.0000189 */
const fig = (v) => (v === 0 ? "0" : v >= 1000 ? num(v) : v >= 1 ? num(v, 2) : v.toLocaleString("en-US", { maximumSignificantDigits: 3, maximumFractionDigits: 12 }));
const amount = (path, denom) => lcd(path).then((r) => BigInt(r.amount?.amount || r.balance?.amount || (r.balances || []).find((b) => b.denom === denom)?.amount || 0));
const supplyOf = (denom) => amount(`/cosmos/bank/v1beta1/supply/by_denom?denom=${encodeURIComponent(denom)}`);
const potOf = (address) => amount(`/cosmos/bank/v1beta1/balances/${address}/by_denom?denom=ualpha`);
const pots = async () => (await lcd("/structs/guild_bank_collateral_address?pagination.limit=200")).internalAddressAssociation || [];
const silent = (body, h) => fill(body, h("p", {}, "The network did not answer. Reload to try again."));

export const ECONOMY = { supply: ["Alpha, now", supply], bank: ["Guild tokens, now", bank], rent: ["What would it cost?", rent], reactors: ["Reactors, now", reactors] };

// ------------------------------------------------------------------ supply
async function supply(body, { h }, host) {
  fill(body, h("p", {}, "Counting every Alpha"));
  if (host.dataset.history) return growth(body, h, host.dataset.history);
  let all, staked, leaving, backing, fuel;
  try {
    const [total, pool, addresses, burned] = await Promise.all([supplyOf("ualpha"), lcd("/cosmos/staking/v1beta1/pool"), pots(), lcd("/structs/infusion?pagination.limit=1000").catch(() => null)]);
    const held = await Promise.all(addresses.map((a) => potOf(a.address)));
    all = Number(total) / M; staked = Number(pool.pool.bonded_tokens) / M; leaving = Number(pool.pool.not_bonded_tokens) / M;
    backing = Number(held.reduce((t, v) => t + v, 0n)) / M;
    fuel = burned ? (burned.Infusion || []).filter((i) => i.destinationType === "struct").reduce((t, i) => t + Number(i.fuel), 0) / M : null;
  } catch { return silent(body, h); }
  const rows = [["Vaults and keys", all - staked - leaving - backing, "Free to spend"], ["Staked in reactors", staked, "Making power"], ["Behind guild tokens", backing, "Collateral"], ["Not making power", leaving, "Being withdrawn, or staked with an inactive validator"]];
  return fill(body,
    h("div", { class: "cx-sum is-three is-list" },
      h("div", {}, h("small", {}, "Alpha in existence"), h("b", {}, num(all))),
      h("div", {}, h("small", {}, "In ualpha"), h("b", {}, short(all * M))),
      h("div", {}, h("small", {}, "Power from staking"), h("b", {}, num(staked), h("span", { class: "u" }, " kW")))),
    h("div", { class: "cx-guilds cx-where", role: "table", "aria-label": "Where Alpha is" },
      h("div", { class: "hd", role: "row" }, h("span", { role: "columnheader" }, "Where it is"), h("span", { role: "columnheader" }, "Share"), h("span", { role: "columnheader" }), h("span", { role: "columnheader" }, "Alpha")),
      rows.map(([name, v, why]) => h("div", { role: "row" }, h("span", { role: "cell" }, name, " ", h("small", {}, why)), h("span", { role: "cell" }, `${v / all < 0.001 ? "<0.1" : num((100 * v) / all, 1)}%`), h("span", { role: "cell", class: "tr" }, h("i", { style: `width:${(100 * v) / all}%` })), h("span", { role: "cell" }, num(v))))),
    h("p", { class: "cx-who" }, fuel ? `Another ${num(fuel)} Alpha no longer exists: it was burned as fuel in generators that still stand. ` : "", "Power is before commission and bonuses."));
}
const short = (v) => (v >= 1e12 ? `${(v / 1e12).toFixed(2)} trillion` : v >= 1e9 ? `${(v / 1e9).toFixed(1)} billion` : v >= 1e6 ? `${(v / 1e6).toFixed(1)} million` : num(v));

async function growth(body, h, text) {
  const points = text.split(",").map((p) => { const [d, v] = p.split(":"); return { t: Date.parse(`${d}T12:00:00Z`), v: Number(v) }; });
  const live = await supplyOf("ualpha").catch(() => null);
  if (live && Date.now() > points.at(-1).t) points.push({ t: Date.now(), v: Number(live) / M, now: true });
  const day = (t) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const svg = (tag, attrs, ...kids) => { const e = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v); e.append(...kids); return e; };
  const words = (p) => [h("b", {}, `${num(p.v)} Alpha`), ` ${p.now ? "now" : `on ${day(p.t)}`}`];
  const say = h("p", { class: "cx-say", "aria-live": "off" }, words(points.at(-1))), plot = h("div", { class: "cx-chart" });
  fill(body, say, plot, h("p", { class: "cx-who" }, "Alpha in existence. Point at the chart to read a date. The table below has the same figures."));
  let wide = 0;
  const draw = () => {
    const W = Math.round(plot.clientWidth), H = 240, L = 44, B = 24, T = 8, R = 8;
    if (!W || W === wide) return; wide = W;
    const t0 = points[0].t, t1 = points.at(-1).t, high = Math.max(...points.map((p) => p.v)), step = high > 4e5 ? 2e5 : high > 2e5 ? 1e5 : 5e4, top = Math.ceil(high / step) * step;
    const x = (t) => L + ((W - L - R) * (t - t0)) / (t1 - t0), y = (v) => H - B - ((H - B - T) * v) / top;
    const line = points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join("");
    const marks = []; for (let v = 0; v <= top; v += step) marks.push(svg("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: "grid" }), svg("text", { x: L - 8, y: y(v) + 4, class: "ax", "text-anchor": "end" }, v ? `${v / 1000}k` : "0"));
    const every = W < 500 ? 2 : 1;
    for (let m = new Date(t0), i = 0; ; ) { m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 1, 1)); if (+m > t1) break; if (i++ % every === 0) marks.push(svg("text", { x: x(+m), y: H - 6, class: "ax", "text-anchor": "middle" }, m.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }))); }
    const pin = svg("line", { y1: T, y2: H - B, class: "pin" }), dot = svg("rect", { width: 10, height: 10, class: "dot" });
    const at = (p) => { pin.setAttribute("x1", x(p.t)); pin.setAttribute("x2", x(p.t)); dot.setAttribute("x", x(p.t) - 5); dot.setAttribute("y", y(p.v) - 5); fill(say, words(p)); };
    const s = svg("svg", { width: W, height: H, role: "img", "aria-label": `Alpha in existence grew from ${num(points[0].v)} on ${day(t0)} to ${num(points.at(-1).v)} on ${day(t1)}` }, ...marks, svg("path", { d: `${line}L${x(t1)} ${y(0)}L${x(t0)} ${y(0)}Z`, class: "area" }), svg("path", { d: line, class: "line" }), pin, dot);
    const move = (e) => { const px = e.clientX - s.getBoundingClientRect().left; at(points.reduce((a, b) => (Math.abs(x(b.t) - px) < Math.abs(x(a.t) - px) ? b : a))); };
    s.addEventListener("pointermove", move); s.addEventListener("pointerdown", move); s.addEventListener("pointerleave", () => at(points.at(-1)));
    at(points.at(-1)); plot.replaceChildren(s);
  };
  new ResizeObserver(draw).observe(plot); draw();
}

// ------------------------------------------------------------------ bank
async function bank(body, { h, me }) {
  fill(body, h("p", {}, "Reading every guild's pot"));
  let rows;
  try {
    const dir = fetch(`${CONFIG.guildApi}/guild/directory`, { credentials: "omit", signal: AbortSignal.timeout(15000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const [guilds, addresses, names] = await Promise.all([lcd("/structs/guild?pagination.limit=200"), pots(), dir]);
    // Guild names are their owners' own words: always set as text, never as markup.
    const named = new Map((names?.data || []).map((d) => [d.guild_id, d.name])), where = new Map(addresses.map((a) => [a.objectId, a.address]));
    rows = (await Promise.all((guilds.Guild || []).filter((g) => where.has(g.id)).map(async (g) => {
      const [pot, tokens] = await Promise.all([potOf(where.get(g.id)), supplyOf(`uguild.${g.id}`)]);
      return { id: g.id, name: named.get(g.id) || g.name || `Guild ${g.id}`, pot, tokens, inFee: g.bankConvertInFee, outFee: g.bankConvertOutFee, each: tokens > 0n ? Number(pot) / Number(tokens) : 0 };
    }))).filter((r) => r.tokens > 0n && r.pot > 0n).sort((a, b) => b.each - a.each || Number(a.id.slice(2)) - Number(b.id.slice(2)));
  } catch { return silent(body, h); }
  if (!rows.length) return fill(body, h("p", {}, "No guild has a token with Alpha behind it."));
  let pick = (rows.find((r) => r.id === me()?.guildId) || rows[0]).id, way = "in", typed = "10", all = false;
  const out = h("div", { "aria-live": "polite" });
  const answer = () => {
    const g = rows.find((r) => r.id === pick), v = Number(typed), base = v > 0 && v < 1e12 ? BigInt(Math.round(v * M)) : 0n;
    const got = way === "in" ? P.convertIn(base, g) : P.redeemOut(base, g), many = way === "out" && base > g.tokens, fee = Number(way === "in" ? g.inFee : g.outFee) || 0;
    fill(out,
      h("div", { class: "cx-sum is-two is-list" },
        h("div", {}, h("small", {}, way === "in" ? "You put in" : "You hand back"), h("b", {}, fig(Number(base) / M), h("span", { class: "u" }, way === "in" ? " Alpha" : " tokens"))),
        h("div", { class: many ? "is-bad" : "is-good" }, h("small", {}, "You get"), h("b", {}, many ? "Nothing" : fig(Number(got) / M), many ? null : h("span", { class: "u" }, way === "in" ? " tokens" : " Alpha")))),
      h("p", { class: "cx-who" }, many ? `Only ${fig(Number(g.tokens) / M)} of these tokens exist.` : `${fee ? `After the guild's ${num(fee * 100, 2)}% fee. ` : "This guild charges no fee. "}Worked out from the pot as it is now. It can change before you act.`));
  };
  const draw = () => {
    const show = all ? rows : rows.filter((r, i) => i < 4 || i >= rows.length - 2 || r.id === pick);
    fill(body,
      h("div", { class: "cx-guilds cx-pots", role: "table", "aria-label": "Alpha behind each guild's token" },
        h("div", { class: "hd", role: "row" }, ["Guild", "Tokens", "Alpha in the pot", "Behind each token"].map((t) => h("span", { role: "columnheader" }, t))),
        show.map((r) => h("div", { role: "row", class: r.id === pick ? "is-you" : "" }, h("span", { role: "cell" }, r.name, " ", h("small", {}, r.id)), h("span", { role: "cell", "data-h": "Tokens" }, fig(Number(r.tokens) / M)), h("span", { role: "cell", "data-h": "In the pot" }, fig(Number(r.pot) / M)), h("span", { role: "cell", "data-h": "Each" }, fig(r.each), h("small", {}, " Alpha"))))),
      show.length < rows.length ? h("p", {}, h("button", { type: "button", class: "cx-link", onclick: () => { all = true; draw(); } }, `Show all ${rows.length}`)) : null,
      h("h3", {}, "Try a trade"),
      h("div", { class: "cx-row" },
        h("div", { class: "cx-segs", role: "group", "aria-label": "Direction" }, [["in", "Alpha to tokens"], ["out", "Tokens to Alpha"]].map(([v, t]) => h("button", { type: "button", "aria-pressed": String(way === v), onclick: (e) => { way = v; for (const b of e.currentTarget.parentNode.children) b.setAttribute("aria-pressed", String(b === e.currentTarget)); answer(); } }, t)))),
      h("div", { class: "cx-row" },
        h("label", { class: "cx-field" }, "Guild", h("select", { onchange: (e) => { pick = e.target.value; draw(); body.querySelector("select").focus(); } }, rows.map((r) => h("option", { value: r.id, ...(r.id === pick ? { selected: "" } : {}) }, `${r.name} (${r.id})`)))),
        h("label", { class: "cx-field" }, "Amount", h("input", { type: "number", min: "0", step: "any", inputmode: "decimal", value: typed, oninput: (e) => { typed = e.target.value; answer(); } }))),
      out);
    answer();
  };
  return draw();
}

// ------------------------------------------------------------------ rent
async function rent(body, { h }) {
  const seconds = await measureBlockSeconds().catch(() => 1.5) || 1.5;
  const v = { power: 1, days: 7, bundle: 1, price: 1 }, out = h("div", { "aria-live": "polite" });
  const answer = () => {
    const blocks = Math.round((v.days * 86400) / seconds), mw = (kw) => Math.round(kw * M), ok = Object.values(v).every((x) => x > 0) && Number.isInteger(v.price);
    if (!ok) return fill(out, h("p", { class: "cx-verdict is-warn" }, "Every number must be above zero, and a price is a whole number of ualpha."));
    const q = P.rent({ power: mw(v.power), bundle: mw(v.bundle), price: v.price, blocks });
    if (!q.whole) return fill(out, h("p", { class: "cx-verdict is-warn" }, `This seller deals in bundles of ${num(v.bundle, 3)} kW. The nearest you can buy is ${num(q.near / M, 3)} kW.`));
    const cost = q.cost / M, stake = v.power / KEEP, even = stake / (cost / v.days);
    return fill(out,
      h("div", { class: "cx-sum is-two is-list" },
        h("div", {}, h("small", {}, "Rent it: you pay"), h("b", {}, fig(cost), h("span", { class: "u" }, " Alpha"))),
        h("div", {}, h("small", {}, "Make it: you stake"), h("b", {}, fig(stake), h("span", { class: "u" }, " Alpha")))),
      h("p", { class: "cx-say" }, `Rent is spent. A stake is yours to withdraw. At this price the rent adds up to the stake after ${even < 1 ? "less than a day" : even > 3650 ? "more than ten years" : `${num(even)} days`}.`),
      h("p", { class: "cx-who" }, `${num(blocks)} blocks, at ${num(seconds, 2)} seconds each. Everything is paid when the agreement opens.`));
  };
  const field = (key, label, step) => h("label", { class: "cx-field" }, label, h("input", { type: "number", min: "0", step, inputmode: "decimal", value: v[key], oninput: (e) => { v[key] = Number(e.target.value); answer(); } }));
  fill(body, h("p", { class: "cx-who" }, "v0.24.0 prices. Change any number."), h("div", { class: "cx-row cx-four" }, field("power", "Power you want, kW", "any"), field("days", "For how many days", "any"), field("bundle", "Bundle size, kW", "any"), field("price", "ualpha a bundle, a block", "1")), out);
  answer();
}

// ------------------------------------------------------------------ reactors
async function reactors(body, { h, me }) {
  fill(body, h("p", {}, "Asking every reactor"));
  let rows, mine = "", pool, capped;
  try {
    const [list, vals] = await Promise.all([lcd("/structs/reactor?pagination.limit=200"), lcd("/cosmos/staking/v1beta1/validators?pagination.limit=200")]);
    const by = new Map(vals.validators.map((v) => [v.operator_address, v])), works = (v) => !!v && !v.jailed && v.status === "BOND_STATUS_BONDED";
    pool = vals.validators.filter(works).reduce((t, v) => t + Number(v.tokens) / M, 0); capped = vals.validators.filter(works).length >= 10;
    // Operators choose these names themselves: always set as text, never as markup.
    rows = list.Reactor.map((r) => { const v = by.get(r.validator), on = works(v), stake = Number(v?.tokens || 0) / M; return { id: r.id, address: r.validator, name: String(v?.description?.moniker || "No name").slice(0, 32), on, why: !v ? "Closed" : v.jailed ? "Jailed" : on ? "" : "Inactive", stake, room: capped ? P.stakeRoom(stake, pool) : Infinity }; })
      .sort((a, b) => b.on - a.on || b.stake - a.stake);
    const guild = me()?.guildId; if (guild) mine = (await lcd(`/structs/guild/${guild}`).catch(() => null))?.Guild?.primaryReactorId || "";
  } catch { return silent(body, h); }
  const on = rows.filter((r) => r.on), off = rows.filter((r) => !r.on);
  const v = { alpha: 5, over: 2 }, out = h("div", { "aria-live": "polite" });
  const answer = () => {
    if (!(v.alpha > 0 && v.over >= 1 && Number.isInteger(v.over))) return fill(out, h("p", { class: "cx-verdict is-warn" }, "Enter some Alpha, and a whole number of reactors."));
    const over = Math.min(v.over, on.length), q = P.stakePower(v.alpha, over);
    return fill(out, h("div", { class: "cx-sum is-two is-list" },
      h("div", {}, h("small", {}, "You get"), h("b", {}, num(q.total * 1000), h("span", { class: "u" }, " W"))),
      h("div", {}, h("small", {}, "Of that, for spreading it"), h("b", {}, num(q.bonus * 1000), h("span", { class: "u" }, " W")))),
      h("p", { class: "cx-who" }, `${over === 1 ? "All of it in one reactor." : `${fig(v.alpha / over)} Alpha in each of ${over} reactors.`} This counts only this stake, not what you have staked already.`));
  };
  const field = (key, label, attrs) => h("label", { class: "cx-field" }, label, h("input", { type: "number", inputmode: "decimal", value: v[key], ...attrs, oninput: (e) => { v[key] = Number(e.target.value); answer(); } }));
  fill(body,
    h("p", { class: "cx-say" }, h("b", {}, `${on.length} of ${rows.length} reactors make power.`), off.length ? " The chain accepts stake on the others and gives you nothing for it." : ""),
    h("div", { class: "cx-guilds cx-pots", role: "table", "aria-label": "Every reactor" },
      h("div", { class: "hd", role: "row" }, ["Reactor", "Alpha staked", "Share of all stake", capped ? "Room for more" : "State"].map((t) => h("span", { role: "columnheader" }, t))),
      [...on, ...off].map((r) => h("div", { role: "row", class: r.id === mine ? "is-you" : "" }, h("span", { role: "cell" }, r.name, " ", h("small", {}, r.id, r.id === mine ? " · your guild's" : "")), h("span", { role: "cell", "data-h": "Staked" }, num(r.stake)), h("span", { role: "cell", "data-h": "Share" }, r.on ? `${num((100 * r.stake) / pool, 1)}%` : "None"), h("span", { role: "cell", "data-h": r.on && capped ? "Room" : "State", class: r.on ? "" : "is-off" }, !r.on ? r.why : r.room === Infinity ? "Working" : num(r.room))))),
    h("h3", {}, "Try a stake"),
    h("div", { class: "cx-row" }, field("alpha", "Alpha you stake", { min: "0", step: "any" }), field("over", "Split equally over how many reactors", { min: "1", step: "1", max: String(on.length) })), out);
  answer();
}
