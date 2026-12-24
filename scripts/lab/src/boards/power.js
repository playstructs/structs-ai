// L11 Your power: #power and its pages. Capacity against draw, where it comes from, and the
// moves that change it: infuse, defuse, cancel a defusion, fuel a generator, switch a struct
// off, and the Fixes list when you are offline. Every number is read from the chain (the
// player, its vault's delegations and unbonding entries, staking params) or the Guild API
// (power, infusion, defusions); nothing here is sample data. Screens show whole watts,
// rounded down; the chain counts milliwatts.

import { el, fmt, lcdOr, lcdMaybe, apiData, loadAccount, buildMsg, forget } from "../core.js";
import { S, fresh, refresh, powerNumbers, vaultUalpha, storedOre, flipSays } from "../state.js";
import { btn, idLink, rawBlock } from "../ui/base.js";
import { art } from "../ui/art.js";
import { decision } from "../ui/decision.js";
import { field, radios, meter } from "../ui/form.js";
import { disclosure } from "../ui/region.js";
import { card, stateBlock } from "../ui/sui.js";
import { pageLink, backLink, page } from "../ui/nav.js";
import { HOST } from "../host.js";
import { draws as drawList } from "./draws.js";
import { paged, board, part, reading, readings, gauge } from "../ui/board.js";
import { elsewhereBox, send } from "../send.js";
import { mwToW, wattsDown, wattsUp, switchOffSet, stakeProjection, generatorOutput, shareOf, reactorShareOf, defuseLimit, smallestStep, powerAfter, powerFixes, toUalpha, alphaText, UALPHA, COMMISSION } from "../chain/power.js";

const W = (mw) => mwToW(mw).toLocaleString("en-US");
const short = (a) => (a && a.length > 22 ? `${a.slice(0, 14)}…${a.slice(-6)}` : a || "");
const when = (d) => d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
const sui = paged("power");
const bare = (...kids) => el("div", { class: "sui-scope power" }, ...kids);
const backToPower = () => ({ label: "Back to your power", href: "#power", back: true });

// ---------------------------------------------------------------- reading
/** Everything L11 reads, at once. The vault is the delegator: infusions are staked from it. */
async function readPower() {
  await fresh();
  const pid = S.account.playerId, gid = S.player.Player.guildId;
  const [vault, params, guild, infusion] = await Promise.all([
    lcdMaybe(`/structs/vault/${pid}`), lcdMaybe("/cosmos/staking/v1beta1/params"), gid ? lcdMaybe(`/structs/guild/${gid}`) : null, apiData(`/infusion/player/${pid}`),
  ]);
  const vaultAddr = vault?.address || "";
  const rid = guild?.Guild?.primaryReactorId;
  const [dels, unb, reactor, defusions] = await Promise.all([
    vaultAddr ? lcdMaybe(`/cosmos/staking/v1beta1/delegations/${vaultAddr}`) : null,
    vaultAddr ? lcdMaybe(`/cosmos/staking/v1beta1/delegators/${vaultAddr}/unbonding_delegations`) : null,
    rid ? lcdMaybe(`/structs/reactor/${rid}`) : null,
    vaultAddr ? apiData(`/defusion/delegator/${vaultAddr}/page/1`) : null,
  ]);
  const R = reactor?.Reactor;
  const reactorOf = (val) => (R?.validator === val ? R.id : "");
  const commission = Number(R?.defaultCommission ?? COMMISSION) || COMMISSION;
  const stakes = (dels?.delegation_responses || []).map((d) => ({ validator: d.delegation?.validator_address, ualpha: Number(d.balance?.amount || 0), reactorId: reactorOf(d.delegation?.validator_address) })).filter((s) => s.ualpha > 0);
  const waiting = (unb?.unbonding_responses || []).flatMap((u) => (u.entries || []).map((e) => ({ validator: u.validator_address, reactorId: reactorOf(u.validator_address), height: String(e.creation_height), balance: Number(e.balance || 0), done: new Date(e.completion_time) })));
  const unbondSeconds = Number(String(params?.params?.unbonding_time || "0").replace(/s$/, "")) || 0;
  // The chain takes stake on a jailed validator without a word, and that stake makes no power.
  const vals = [...new Set([R?.validator, ...stakes.map((s) => s.validator), ...waiting.map((w) => w.validator)].filter(Boolean))];
  const dark = new Map(await Promise.all(vals.map(async (v) => {
    const x = (await lcdOr(`/cosmos/staking/v1beta1/validators/${v}`))?.validator;
    return [v, x?.status ? !!x.jailed || x.status !== "BOND_STATUS_BONDED" : null];
  })));
  for (const s of stakes) s.dark = dark.get(s.validator);
  const complete = Array.isArray(dels?.delegation_responses) && !dels.pagination?.next_key && !dels.pagination?.nextKey &&
    Number.isSafeInteger(S.effectivePower.capacity) && Number.isSafeInteger(S.effectivePower.load);
  const project = complete ? stakeProjection(stakes, S.effectivePower.diversity, commission) : null;
  const gain = (v) => project && dark.get(v) === false ? (amount) => project(v, amount) : null;
  for (const w of waiting) w.gain = gain(w.validator);
  return { vaultAddr, stakes, waiting, unbondSeconds, reactor: R ? { dark: dark.get(R.validator), id: R.id, validator: R.validator, commission } : null,
    project, gain: gain(R?.validator), commission, infusion, defusions, raw: { dels, unb } };
}

/** The structs drawing power now, with the player's own share of each generator's output. */
async function drawing() {
  const me = S.account.playerId, csId = S.fleet?.Fleet.commandStruct, guards = new Set((S.structs.find((x) => x.Struct.id === csId)?.structDefenders || []).map((d) => d.defendingStructId || d.structId || d));
  const active = S.structs.filter((x) => x.Struct.owner === me && !x.structAttributes?.isDestroyed && (x.structAttributes?.isOnline || !x.structAttributes?.isBuilt));
  return Promise.all(active.map(async (x) => {
    const t = S.types[x.Struct.type] || {}, on = !!x.structAttributes?.isOnline;
    const kind = x.Struct.id === csId ? "command" : Number(t.generatingRate || 0) > 0 ? "generator" : t.planetaryMining && t.planetaryMining !== "noPlanetaryMining" ? "extractor" : t.planetaryRefinery && t.planetaryRefinery !== "noPlanetaryRefinery" ? "refinery" : Number(t.planetaryShieldContribution) > 0 ? "shield" : guards.has(x.Struct.id) ? "guard" : "other";
    const makesMw = kind === "generator" && on ? generatorOutput(await lcdOr(`/structs/infusion_by_destination/${x.Struct.id}?pagination.limit=100`), x.Struct.id, me) : 0;
    return { id: x.Struct.id, name: t.type || `struct ${x.Struct.id}`, drawMw: Number(on ? t.passiveDraw : t.buildDraw) || 0, makesMw, on, kind, type: t };
  }));
}

const projected = (pw, change) => change == null || !Number.isSafeInteger(pw.capacity + change) || !Number.isSafeInteger(pw.load) ? "Power after this action is unknown"
  : `${change < 0 ? "−" : "+"}${wattsDown(Math.abs(change))} including any diversity change · ${powerAfter(pw.load, pw.capacity + change)}`;

/** The headline: what you have against what you draw, in one line. */
function powerLine(pw) {
  return pw.margin >= 0 ? `Online · ${W(pw.load)} of ${W(pw.capacity)} W` : `You can't act: ${W(pw.load)} W needed, ${W(pw.capacity)} W available`;
}

// ---------------------------------------------------------------- #power
export async function renderPower(main) {
  const P = await readPower();
  HOST.chrome();
  const pw = powerNumbers(), offline = pw.margin < 0;
  const own = S.effectivePower.usablePrimaryCapacity;
  const share = S.effectivePower.source;
  const staked = P.stakes.filter((s) => s.dark === false).reduce((n, s) => n + shareOf(s.ualpha, P.commission), 0);
  const other = P.project ? Math.max(0, own - staked) : 0;
  const draws = offline ? await drawing() : [];
  const from = [
    ...P.stakes.map((s) => [`Reactor ${s.reactorId || short(s.validator)}`, `${alphaText(s.ualpha)} staked from your vault · ${s.dark ? "no power now: its validator is jailed or inactive" : !P.project ? "power share unknown" : wattsDown(shareOf(s.ualpha, P.commission))}`]),
    other > 0 ? ["Generators and bonuses", wattsDown(other)] : null,
  ].filter(Boolean);
  const list = (label, rows) => el("div", { class: "power-list" }, el("p", { class: "part-caption" }, label), el("ul", { class: "part-list" }, rows.map(([a, b]) => el("li", {}, el("span", {}, a), el("span", { class: "sui-num" }, b)))));
  const waitRows = P.waiting.map((w) => el("li", {}, el("span", {}, `${alphaText(w.balance)} from your vault · back on ${when(w.done)}`), pageLink("Cancel your vault's defusion", `#power/cancel/${w.validator}/${w.height}`)));

  const acts = [["Infuse a reactor", "#power/infuse", `Alpha from your vault becomes power of your own: about ${wattsDown(shareOf(UALPHA, P.commission))} a gram. It can come back.`],
    ["Fuel a generator", "#power/fuel", "2 kW a gram or more, but the Alpha is burned."],
    ["Defuse", "#power/defuse", "Take infused Alpha back to your vault, after a wait."],
    ["If you go offline", "#power/offline", "The fixes, fastest first."]];
  const ownAll = P.stakes.length || own > 0;
  main.append(board("Power",
    readings(
      reading(offline ? "energy-insufficient" : "energy", offline ? "Short by" : "Power free", offline ? wattsUp(-pw.margin) : wattsDown(pw.margin), offline ? "Offline: the chain refuses most actions" : "Online. Spend it on structs", offline ? "bad" : "good"),
      reading("deployed-structs", "You use", wattsDown(pw.load), `of ${wattsDown(pw.capacity)}`, "", gauge(pw.capacity ? pw.load / pw.capacity : 1, offline ? "is-bad" : "")),
      reading("players", "From your guild", wattsDown(share), S.player.Player.substationId ? el("span", {}, "Your share of substation ", idLink(S.player.Player.substationId)) : "You are not connected to a substation"),
      reading("alpha-matter", "Of your own", wattsDown(own), ownAll ? "From Alpha you infused" : "Nothing infused yet")),
    offline ? el("div", { class: "sit-part sui-scope" }, fixesPart(P, pw, draws), el("p", { class: "hint" }, "Your structs keep running and you stay connected. Guild, bank and permission actions, and these fixes, still work.")) : null,
    offline ? null : part("What draws your power", "heaviest first. Switching off costs no charge", drawList()),
    from.length || waitRows.length ? el("div", { class: "sit-part sui-scope" }, from.length ? list("Your own power comes from", from) : null, waitRows.length ? el("div", {}, el("p", { class: "part-caption" }, "On its way back"), el("ul", { class: "part-list" }, waitRows)) : null) : null,
    part("Change it", "", el("ul", { class: "doors" }, acts.filter((a) => a[1] !== "#power/offline" || !offline && pw.margin < Math.max(500_000, pw.capacity / 10)).map(([t, h, w]) => el("li", {}, pageLink(t, h), el("small", {}, w)))))),
  bare(
    el("p", { class: "hint" }, "Using exactly what you have still counts as online. Infusing your guild's reactor powers you, not the guild. ", el("a", { href: "/knowledge/mechanics/energy" }, "How energy works")),
    disclosure("Where these numbers come from", () => [
      rawBlock("Guild API: your power", `GET /api/player/${S.account.playerId}/power`, S.power),
      rawBlock("Chain: your vault's delegations", `GET /cosmos/staking/v1beta1/delegations/${P.vaultAddr}`, P.raw.dels),
      rawBlock("Chain: defusions waiting", `GET /cosmos/staking/v1beta1/delegators/${P.vaultAddr}/unbonding_delegations`, P.raw.unb),
      rawBlock("Guild API: defusions", `GET /api/defusion/delegator/${P.vaultAddr}/page/1`, P.defusions),
      rawBlock("Guild API: your infusion", `GET /api/infusion/player/${S.account.playerId}`, P.infusion),
    ]),
  ));
}

/** The Fixes list (FIX_RULE order), each row a link to the page that does it. */
function fixesPart(P, pw, draws) {
  const shortMw = Math.max(0, -pw.margin);
  const fixes = powerFixes({ shortMw, vault: vaultUalpha(), waiting: P.waiting, online: draws.filter((d) => d.on), commission: P.commission, gain: P.gain, daily: S.daily });
  const off = switchOffSet(shortMw, draws.filter((d) => d.on), { ore: storedOre() });
  // The fewest structs that bring you back are ticked already. Change the ticks and the total follows. An unfinished build holds power too, and gives it back when you cancel it.
  const can = draws.filter((d) => d.makesMw != null && d.drawMw > d.makesMw).sort((a, b) => a.on - b.on || b.drawMw - a.drawMw), ticked = new Set((off || []).map((d) => d.id)), sent = el("div", { class: "result" });
  const LOSES = { extractor: S.daily ? "Today's mining puzzle is cancelled" : "Its mining clock starts again from nothing", refinery: S.daily ? "Today's refining puzzle is cancelled" : "Its refining clock starts again from nothing", command: "Your shields go down and nothing can be built", shield: "Your planet's shield is weaker while it is off", guard: "It stops taking hits for your Command Ship", generator: "It makes no power while off" };
  const total = el("p", { role: "status" }), flip = btn("Switch these off", () => { const pick = can.filter((d) => ticked.has(d.id)); if (!pick.length) return;
    send("/structs.structs.MsgStructDeactivateBatch", { structId: pick.map((d) => d.id) }, sent, { title: `Switch off ${pick.length === 1 ? `the ${pick[0].name}` : `${pick.length} structs`}?`, summary: `${pick.map((d) => d.name).join(", ")}. Costs no charge, and 2 charge each to switch back on.`, says: "Switched off.", after: () => HOST.redraw() }); }, "primary");
  const count = () => { const g = can.filter((d) => ticked.has(d.id)).reduce((n, d) => n + d.drawMw - (d.makesMw || 0), 0); flip.disabled = !g;
    total.textContent = !g ? `You need to free ${wattsUp(shortMw)}. Tick what you can do without.` : g >= shortMw ? `Frees ${wattsDown(g)}. You need ${wattsUp(shortMw)}, so you are back online. It costs no charge.` : `Frees only ${wattsDown(g)}. You need ${wattsUp(shortMw)}.`; total.className = g >= shortMw ? "ok" : ""; };
  const rows = el("ul", { class: "draws is-pick" }, can.map((d) => { const gain = wattsDown(d.drawMw - (d.makesMw || 0)), tick = d.on ? el("input", { type: "checkbox", checked: ticked.has(d.id), "aria-label": `Switch off ${d.name} ${d.id}, frees ${gain}`, onchange: (e) => { e.target.checked ? ticked.add(d.id) : ticked.delete(d.id); count(); } }) : null;
    return el("li", {}, el(d.on ? "label" : "span", { class: "draw-tick" }, tick, art(d.type.id) ? el("img", { src: art(d.type.id), alt: "", width: "64", height: "64" }) : null),
      el("span", {}, el("strong", {}, d.on ? d.name : `Unfinished ${d.name}`), el("small", {}, d.on ? LOSES[d.kind] || (d.type.category === "fleet" ? "It can't fight or guard while it is off" : "It does nothing while it is off") : "It holds this power while it is built. Cancel it and its progress is lost")),
      gauge(d.drawMw / Math.max(...can.map((x) => x.drawMw))), el("b", {}, gain),
      d.on ? el("span") : btn("Cancel it", () => send("/structs.structs.MsgStructBuildCancel", { structId: d.id }, sent, { title: `Cancel the unfinished ${d.name}?`, summary: `Destroys the unfinished ${d.name} and frees ${gain}. Its progress is lost.`, says: `${d.name} cancelled. ${gain} freed.`, after: () => HOST.redraw() }), "quiet danger")); }));
  count();
  const href = (f) => f.kind === "cancel" ? `#power/cancel/${f.entry.validator}/${f.entry.height}/${f.ualpha}` : f.kind === "switch" ? `#power/switch-off/${f.struct.id}` : f.kind === "infuse" ? `#power/infuse/${f.ualpha}` : "#economy";
  const more = fixes.filter((f) => f.kind !== "switch");
  return el("div", { class: "power-fixes" },
    can.length ? [el("div", { class: "power-quick" }, el("p", {}, el("strong", {}, off?.length ? "Switch off what is ticked and you are back online." : "Switching everything off would not be enough. You need more power as well.")), el("div", { class: "row" }, flip, total)), sent, rows] : null,
    el("p", { class: "part-caption", id: "fixes-cap" }, "Or get more power"),
    el("ul", { class: "part-links", "aria-labelledby": "fixes-cap" }, more.map((f) => el("li", {},
      f.unavailable ? el("span", { class: "is-unavailable" }, f.label, el("span", { class: "part-why" }, f.unavailable)) : pageLink(f.label, href(f)),
      f.says.length ? el("span", { class: "part-why" }, f.says.join(" · ")) : null))));
}

// ---------------------------------------------------------------- #power/offline
async function renderOffline(main) {
  const P = await readPower();
  HOST.chrome();
  const pw = powerNumbers();
  if (pw.margin >= 0) {
    const quiet = (await drawing()).filter((d) => d.on && d.makesMw != null && d.drawMw > d.makesMw).sort((a, b) => (b.drawMw - b.makesMw) - (a.drawMw - a.makesMw)), gram = wattsDown(shareOf(UALPHA, P.commission));
    main.append(sui(el("p", { class: "part-headline" }, `You are online, with ${wattsDown(pw.margin)} to spare`), meter({ used: mwToW(pw.load), cap: mwToW(pw.capacity) }),
      el("p", {}, "You go offline when you use more than you have: usually after switching on one struct too many, or when your guild's share shrinks. Then you can't build, move, attack or mine until you fix it."),
      el("p", { class: "part-caption", id: "off-cap" }, "Ways back, fastest first"),
      el("ul", { class: "part-links", "aria-labelledby": "off-cap" },
        P.waiting.length ? el("li", {}, pageLink("Cancel a defusion", `#power/cancel/${P.waiting[0].validator}/${P.waiting[0].height}`), el("span", { class: "part-why" }, projected(pw, P.waiting[0].gain?.(P.waiting[0].balance)))) : null,
        quiet.map((d) => el("li", {}, pageLink(`Switch off the ${d.name}`, `#power/switch-off/${d.id}`), el("span", { class: "part-why" }, `frees ${wattsDown(d.drawMw - d.makesMw)}${d.kind === "command" ? ", but brings your shields down" : S.daily ? "" : d.kind === "extractor" || d.kind === "refinery" ? ", but restarts its proof clock" : ""}`))),
        el("li", {}, pageLink("Infuse Alpha", "#power/infuse"), el("span", { class: "part-why" }, `${gram} a gram; your vault holds ${alphaText(vaultUalpha())}`))),
      backLink("Back to your power", "#power")));
    return;
  }
  location.replace("#power"); // the Power board leads with the fixes while you are offline
}

// ---------------------------------------------------------------- #power/infuse
async function renderInfuse(main, route) {
  const P = await readPower();
  HOST.chrome();
  const R = P.reactor;
  if (!R) { main.append(sui(stateBlock("empty", "Your guild has no primary reactor the Lab can find, so there is nothing to infuse into here."), backLink("Back to your power", "#power"))); return; }
  const have = vaultUalpha(), empty = have === 0;
  const preset = Number(route.rest?.[0]) || 0;
  const start = preset && preset <= have ? preset : have >= UALPHA ? UALPHA : have;
  const pw = powerNumbers();
  let whose = "me";
  const amount = field({
    label: "Alpha from your vault", value: start ? String(start / UALPHA) : "", unit: "Alpha", required: true, inputmode: "decimal",
    emptyError: "Enter how much Alpha to infuse.", hint: `your vault holds ${alphaText(have)}`,
    validate: (v) => { const u = toUalpha(v); return u == null ? "Enter an amount of Alpha above 0, at most 6 decimals." : whose === "me" && u > have ? `Your vault holds ${alphaText(have)}; infuse that much or less.` : ""; },
    onInput: () => redraw(),
  });
  const owner = field({ label: "Whose vault pays, and whose power it is", value: "", required: true, emptyError: "Enter a player ID like 1-123, or your guild's 0-N.",
    hint: "a player or guild that has given your key token infuse; the chain checks it", validate: (v) => (/^[01]-\d+$/.test(v) ? (v === S.account.playerId ? "That is you: choose Yours above." : "") : "A player ID (1-N) or a guild ID (0-N).") , onInput: () => redraw() });
  owner.node.hidden = true;
  const who = radios({ legend: "Whose power", value: "me", items: [{ label: "Yours, from your vault", value: "me" }, { label: "Another player's or your guild's, from their vault", value: "other" }],
    onChange: (v) => { whose = v; owner.node.hidden = v !== "other"; amount.invalid(amount.problem(false)); redraw(); } });
  const u = () => toUalpha(amount.value()) || 0;
  const target = () => (whose === "me" ? "you" : owner.value() || "the owner you name");
  const view = () => {
    const a = u();
    return {
      q: a ? `Infuse ${alphaText(a)} into reactor ${R.id}${whose === "me" ? "" : ` for ${target()}`}?` : `Infuse Alpha into reactor ${R.id}?`,
      cells: {
        costs: whose === "me" ? "Free; the Alpha stays yours, staked on the reactor" : `Free; the Alpha comes from ${target()}'s vault and stays theirs`,
        takes: R.dark ? "Nothing now: this reactor makes no power" : a ? (whose === "me" ? projected(pw, P.gain?.(a)) : `About ${wattsDown(shareOf(a, P.commission))} of base power for ${target()}. Their diversity change is unknown.`) : `about ${wattsDown(shareOf(UALPHA, P.commission))} a gram for ${target()}`,
        others: R.dark ? "Nobody gains power" : `Reactor ${R.id} gains ${wattsDown(reactorShareOf(a || UALPHA, P.commission))}${a ? "" : " a gram"}, the fixed ${Math.round(P.commission * 100)}% its operator takes`,
        undo: "Defuse, then wait for the unbonding time",
      },
    };
  };
  const payload = () => ({ delegatorAddress: "", validatorAddress: R.validator, amount: { denom: "ualpha", amount: String(u()) }, ownerId: whose === "me" ? "" : owner.value() });
  const msg = () => buildMsg("/structs.structs.MsgReactorInfuse", payload(), loadAccount());
  const copy = el("div");
  const updateCopy = () => copy.replaceChildren(...(u() && !problem() ? [elsewhereBox("/structs.structs.MsgReactorInfuse", payload())].filter(Boolean) : []));
  const problem = () => (R.dark == null ? "Could not verify the reactor validator" : R.dark ? `Reactor ${R.id} makes no power now` : empty && whose === "me" ? "Your vault is empty" : amount.problem(true) || (whose === "other" ? owner.problem(true) : ""));
  const infuse = {
    label: "Infuse", signs: true, unavailable: problem(),
    check: () => amount.check() || (whose === "other" ? owner.check() : ""),
    summary: () => `Infuse ${alphaText(u())} into reactor ${R.id}${whose === "me" ? " from your vault" : ` from ${target()}'s vault, for ${target()}`}`,
    msgs: () => [msg()],
    onLanded: async (res) => {
      forget("/player/"); forget("/infusion/"); await refresh(); HOST.chrome();
      const p2 = powerNumbers();
      return { text: `Reactor ${R.id} infused · ${alphaText(u())}${whose === "me" ? " from your vault" : ` for ${target()}`} · read back at block ${fmt(S.height)}: ${powerLine(p2)}`, next: [backToPower(), { label: "Infuse more", run: () => dec.reset() }] };
    },
  };
  const answers = [{ label: "Not now", notnow: true }, infuse];
  const dec = decision({ label: "Infuse", kidsFirst: true, ...view(), kind: whose === "me" ? "safe" : "others-assets", kids: [who.node, amount.node, owner.node], answers,
    first: !R.dark && empty ? { text: "Refine ore first: your vault is empty", href: "#hashing" } : null, backTo: { label: "Back to your power", href: "#power" } });
  dec.region.addEventListener("dashed", () => { amount.check(); if (whose === "other") owner.check(); });
  function redraw() {
    dec.opts.kind = whose === "me" ? "safe" : "others-assets"; // moving someone else's Alpha: Not now is recommended
    dec.update(view()); infuse.unavailable = problem(); dec.answers(answers); updateCopy();
  }
  updateCopy();
  main.append(sui(el("p", {}, "Reactor ", idLink(R.id), ` · your guild's primary reactor · validator ${short(R.validator)}`),
    R.dark ? stateBlock("warning", `Reactor ${R.id} makes no power now, because its validator is jailed or inactive. The chain would still take your Alpha and give you nothing for it, so the Lab does not offer it. Power returns when its operator brings the validator back.`) : null, dec.node,
    el("p", { class: "hint" }, `Every reactor takes the same ${Math.round(P.commission * 100)}%. A reactor holding more than 30% of all stake refuses more (code 1613, codespace structs). Spreading stake over several reactors earns a diversity bonus of up to 50%.`),
    disclosure("The same step elsewhere", [copy])));
}

// ---------------------------------------------------------------- #power/defuse
async function renderDefuse(main) {
  const P = await readPower();
  HOST.chrome();
  const pw = powerNumbers();
  const stakes = P.stakes;
  if (!stakes.length) {
    const dec = decision({ label: "Defuse", q: "Defuse Alpha from a reactor?", first: { text: "Infuse first: nothing of yours is staked", href: "#power/infuse" },
      answers: [{ label: "Not now", notnow: true }, { label: "Defuse", signs: true, unavailable: "Nothing of yours is staked in a reactor" }], backTo: { label: "Back to your power", href: "#power" } });
    main.append(sui(dec.node)); return;
  }
  let pick = stakes.slice().sort((a, b) => b.ualpha - a.ualpha)[0];
  const room = pw.margin;
  const change = (delta) => P.project?.(pick.validator, delta);
  const lim = () => P.project && defuseLimit({ room, staked: pick.ualpha, change });
  const back = () => new Date(Date.now() + P.unbondSeconds * 1000);
  const hint = () => {
    const l = lim();
    if (!l) return "Could not verify your reactor portfolio. The power change is unknown.";
    return l.stepMax ? `Defusing ${alphaText(l.stepMax)} leaves you online · ${alphaText(pick.ualpha)} staked` : "No verified 0.05 Alpha step keeps you online.";
  };
  const amount = field({ label: "Alpha to defuse", value: "", unit: "Alpha", required: true, inputmode: "decimal", emptyError: "Enter how much Alpha to defuse.", hint: hint(),
    validate: (v) => { const u = toUalpha(v); return u == null ? "Enter an amount of Alpha above 0, at most 6 decimals." : u > pick.ualpha ? `Only ${alphaText(pick.ualpha)} of yours is staked there.` : ""; },
    onInput: () => redraw() });
  const u = () => toUalpha(amount.value()) || 0;
  const offlineAfter = () => { const delta = change(-u()); return delta == null || room + delta < 0; };
  const shortcutAmt = () => { const l = lim(); return l?.safe || l?.stepMax || 0; };
  const shortcut = el("div", { class: "part-answers" });
  const drawShortcut = () => shortcut.replaceChildren(...(offlineAfter() && shortcutAmt() ? [el("button", { type: "button", class: "sui-screen-btn sui-mod-secondary part-btn",
    onclick: () => { amount.input.value = String(shortcutAmt() / UALPHA); amount.invalid(""); redraw(); amount.input.focus(); } }, `Defuse ${shortcutAmt() / UALPHA} instead`)] : []));
  const pickRadio = stakes.length > 1 ? radios({ legend: "From which reactor", value: pick.validator, items: stakes.map((s) => ({ label: `${s.reactorId ? `Reactor ${s.reactorId}` : short(s.validator)} · ${alphaText(s.ualpha)} staked`, value: s.validator })),
    onChange: (v) => { pick = stakes.find((s) => s.validator === v) || pick; amount.node.querySelector(".part-fld-hint").textContent = hint(); amount.invalid(amount.problem(false)); redraw(); } }) : null;
  const rname = () => (pick.reactorId ? `reactor ${pick.reactorId}` : short(pick.validator));
  const view = () => {
    const a = u(), delta = change(-a);
    return {
      q: a ? `Defuse ${alphaText(a)} from ${rname()}?` : `Defuse Alpha from ${rname()}?`,
      warn: a && delta == null ? "Could not verify your reactor portfolio. Defusing may take you offline." : a && offlineAfter() ? `You will be offline after defusing ${alphaText(a)}.` : null,
      cells: {
        costs: "Free",
        takes: a ? `${projected(pw, delta)} · the ${alphaText(a)} comes back to your vault on ${when(back())}` : `The change includes any diversity bonus. The Alpha comes back to your vault after ${Math.round(P.unbondSeconds / 86400 * 10) / 10} days`,
        others: `${rname()[0].toUpperCase()}${rname().slice(1)} loses ${wattsDown(reactorShareOf(a || UALPHA, P.commission))}${a ? "" : " a gram"}, the fixed ${Math.round(P.commission * 100)}% its operator took`,
        undo: "Cancel the defusion while it waits",
      },
    };
  };
  const msg = () => buildMsg("/structs.structs.MsgReactorDefuse", { delegatorAddress: "", validatorAddress: pick.validator, amount: { denom: "ualpha", amount: String(u()) }, ownerId: "" }, loadAccount());
  const signing = () => {
    const a = u(), danger = !!a && offlineAfter();
    return { label: a ? `Defuse ${alphaText(a)}` : "Defuse", signs: true, keepLabel: !danger, danger, unavailable: amount.problem(false) || (a ? "" : "Enter an amount first"),
      check: () => amount.check(), summary: () => `Defuse ${alphaText(u())} from ${rname()}. ${projected(pw, change(-u()))}. It returns to your vault on ${when(back())}`, msgs: () => [msg()],
      onLanded: async () => {
        forget("/player/"); forget("/infusion/"); forget("/defusion/"); await refresh(); HOST.chrome();
        return { text: `Defusing ${alphaText(u())} · back in your vault on ${when(back())} · read back at block ${fmt(S.height)}: ${powerLine(powerNumbers())}`, next: [backToPower()] };
      } };
  };
  let answers = [{ label: "Not now", notnow: true }, signing()];
  const dec = decision({ label: "Defuse", kidsFirst: true, ...view(), kind: "safe", kids: [pickRadio?.node, amount.node, shortcut], answers, backTo: { label: "Back to your power", href: "#power" } });
  dec.region.addEventListener("dashed", () => amount.check());
  function redraw() {
    const v = view();
    dec.opts.kind = offlineAfter() && u() ? "destructive" : "safe";
    dec.update(v);
    drawShortcut();
    answers = [{ label: "Not now", notnow: true }, signing()];
    dec.opts.answers = answers;
    dec.answers(answers);
  }
  drawShortcut();
  main.append(sui(el("p", { class: "part-headline" }, `Defuse Alpha from ${rname()}`), dec.node,
    el("p", { class: "hint" }, `Power is recalculated the moment it lands. The Alpha returns to your vault after the chain's unbonding time (${Math.round(P.unbondSeconds / 3600)} hours, read from staking params). The chain takes any amount; the 0.05 steps are the Lab's.`)));
}

// ---------------------------------------------------------------- #power/cancel/<validator>/<height>[/<ualpha>]
async function renderCancel(main, route) {
  const P = await readPower();
  HOST.chrome();
  const [val, height, pre] = route.rest || [];
  const entry = P.waiting.find((w) => w.validator === val && w.height === String(height)) || (P.waiting.length === 1 ? P.waiting[0] : null);
  const waitList = el("div", {}, el("p", { class: "part-caption" }, "Waiting to return to your vault"),
    P.waiting.length ? el("ul", { class: "part-list" }, P.waiting.map((w) => el("li", {}, el("span", {}, `${alphaText(w.balance)} · ${w.reactorId ? `reactor ${w.reactorId}` : short(w.validator)} · returns on ${when(w.done)}`), w === entry ? el("span", { class: "part-why" }, "this one") : pageLink("Cancel this one", `#power/cancel/${w.validator}/${w.height}`)))) : el("p", { class: "hint" }, "Nothing is waiting."));
  if (!entry) {
    main.append(sui(el("p", { class: "part-headline" }, "No defusion is waiting"), waitList, stateBlock("empty", P.waiting.length ? "Choose the defusion to cancel above." : "A defusion can be cancelled only while it waits to return. You have none."), backLink("Back to your power", "#power")));
    return;
  }
  const pw = powerNumbers(), shortMw = Math.max(0, -pw.margin);
  const restore = shortMw > 0 && entry.gain ? smallestStep(shortMw, entry.balance, { gain: entry.gain }) : null;
  const start = Number(pre) > 0 && Number(pre) <= entry.balance ? Number(pre) : restore ?? entry.balance;
  const amount = field({ label: "Alpha to cancel", value: String(start / UALPHA), unit: "Alpha", required: true, inputmode: "decimal", emptyError: "Enter how much of the defusion to cancel.",
    hint: restore ? `Cancelling ${alphaText(restore)} brings you online` : `up to ${alphaText(entry.balance)}; the rest keeps waiting`,
    validate: (v) => { const u = toUalpha(v); return u == null ? "Enter an amount of Alpha above 0, at most 6 decimals." : u > entry.balance ? `Only ${alphaText(entry.balance)} is waiting in this defusion.` : ""; },
    onInput: () => redraw() });
  const u = () => toUalpha(amount.value()) || 0;
  const rn = entry.reactorId ? `reactor ${entry.reactorId}` : short(entry.validator);
  const view = () => {
    const a = u(), g = entry.gain?.(a), rest = entry.balance - a;
    return { q: a ? `Cancel ${alphaText(a)} of your defusion?` : "Cancel part of your defusion?",
      cells: { costs: "Free", takes: a ? `${alphaText(a)} stays on ${rn}. ${projected(pw, g)}${rest > 0 ? `; ${alphaText(rest)} still returns on ${when(entry.done)}` : ""}` : "the amount stays staked, and its power comes back at once",
        others: `${rn[0].toUpperCase()}${rn.slice(1)} regains ${wattsDown(reactorShareOf(a || entry.balance, P.commission))}, the fixed ${Math.round(P.commission * 100)}% its operator takes`,
        undo: `Defuse it again: a new defusion, back later than ${when(entry.done)}` } };
  };
  const signing = () => { const a = u(); return { label: a ? `Cancel ${alphaText(a)}` : "Cancel", signs: true, keepLabel: true, unavailable: amount.problem(false),
    check: () => amount.check(), summary: () => `Cancel ${alphaText(u())} of the defusion from ${rn} that started at block ${fmt(entry.height)}`,
    msgs: () => [buildMsg("/structs.structs.MsgReactorCancelDefusion", { delegatorAddress: "", validatorAddress: entry.validator, amount: { denom: "ualpha", amount: String(u()) }, creationHeight: entry.height, ownerId: "" }, loadAccount())],
    onLanded: async () => { forget("/player/"); forget("/infusion/"); await refresh(); HOST.chrome(); const rest = entry.balance - u();
      return { text: `${alphaText(u())} back on ${rn}${rest > 0 ? ` · ${alphaText(rest)} still returns on ${when(entry.done)}` : ""} · read back at block ${fmt(S.height)}: ${powerLine(powerNumbers())}`, next: [backToPower()] }; } }; };
  let answers = [{ label: "Keep waiting", notnow: true, notnowText: "Nothing to sign. The defusion keeps waiting." }, signing()];
  const dec = decision({ label: "Cancel", kidsFirst: true, ...view(), kind: "safe", kids: [amount.node], answers, backTo: { label: "Back to your power", href: "#power" } });
  dec.region.addEventListener("dashed", () => amount.check());
  function redraw() { dec.update(view()); answers = [answers[0], signing()]; dec.opts.answers = answers; dec.answers(answers); }
  main.append(sui(el("p", { class: "part-headline" }, `Defusion waiting · ${alphaText(entry.balance)} from your vault`), waitList, dec.node,
    el("p", { class: "hint" }, "Only while it is still waiting, and only if the reactor is not jailed when the cancel lands. A cancel takes any amount up to the waiting entry; the rest keeps waiting.")));
}

// ---------------------------------------------------------------- #power/switch-off[/<struct>]
async function renderSwitchOff(main, route) {
  await fresh(); HOST.chrome();
  if (powerNumbers().margin < 0 && !route.rest?.[0]) { location.replace("#power"); return; } // offline, the Power board picks the structs for you
  const on = (await drawing()).filter((d) => d.on);
  if (!on.length) { main.append(sui(stateBlock("empty", "None of your structs is online, so there is nothing to switch off."), backLink("Back to your power", "#power"))); return; }
  const pw = powerNumbers();
  let pick = on.find((d) => d.id === route.rest?.[0]) || on[0];
  const BACK = { generator: "it makes no power while off", extractor: "mining stops", refinery: "refining stops", command: "your shields are down while it is off", shield: "your planet's shield is weaker", guard: "it stops guarding your Command Ship", other: "it stops until you switch it back on" };
  const charge = (d) => Number(d.type.activateCharge ?? 0);
  const undo = (d) => `Switch it back on: ${charge(d) ? `needs ${charge(d)} charge and ` : ""}${wattsDown(d.drawMw)} of room${["extractor", "refinery"].includes(d.kind) ? (S.daily ? ". Today's puzzle is lost, and it gets a new one" : `; if it is the planet's only one, the ${d.kind === "extractor" ? "mine" : "refine"} clock restarts`) : ""}`;
  const frees = (d) => (d.makesMw == null ? "power change unknown" : d.makesMw > d.drawMw ? `loses you ${wattsDown(d.makesMw - d.drawMw)}` : `frees ${wattsDown(d.drawMw - d.makesMw)}`);
  const pickR = radios({ legend: "Which struct", value: pick.id, items: on.map((d) => ({ label: `${d.name} ${d.id} · ${frees(d)} · ${BACK[d.kind]}`, value: d.id })),
    onChange: (v) => { pick = on.find((d) => d.id === v) || pick; dec.update(view()); answers = [answers[0], signing()]; dec.opts.answers = answers; dec.answers(answers); } });
  const view = () => ({ q: `Switch off the ${pick.name} (${pick.id})?`, warn: pick.makesMw == null ? "Could not verify your generator output. You may go offline." : pick.kind === "command" ? "With your Command Ship off your shields are down, and your fleet can't move or build."
    : pw.capacity - pick.makesMw < pw.load - pick.drawMw && pick.makesMw > 0 ? `This generator makes ${wattsDown(pick.makesMw)}. Without it you need more power than you have, so you go offline, and while you are offline the chain won't let you switch it back on.` : null,
    cells: { costs: "No charge", takes: `${pick.name} off; ${pick.makesMw == null ? "power change unknown" : powerAfter(pw.load - pick.drawMw, pw.capacity - pick.makesMw)}. ${BACK[pick.kind]}`, others: pick.kind === "generator" ? "Other infusion owners also lose their output" : "Nothing new", undo: undo(pick) } });
  const signing = () => ({ label: "Switch off", signs: true, summary: () => `Switch off ${pick.name} ${pick.id}. ${view().cells.takes}`,
    msgs: () => [buildMsg("/structs.structs.MsgStructDeactivate", { structId: pick.id }, loadAccount())],
    onLanded: async () => { forget("/player/"); forget("/struct/"); await refresh(); HOST.chrome(); return { text: `${pick.name} ${pick.id} off · read back at block ${fmt(S.height)}: ${powerLine(powerNumbers())}`, next: [backToPower()] }; } });
  let answers = [{ label: "Not now", notnow: true }, signing()];
  const dec = decision({ label: "Switch off", kidsFirst: true, ...view(), kind: "safe", kids: [pickR.node], answers, backTo: { label: "Back to your power", href: "#power" } });
  main.append(sui(dec.node));
}

// ---------------------------------------------------------------- #power/fuel
async function renderFuel(main) {
  await fresh(); HOST.chrome();
  const me = S.account.playerId;
  const gens = S.structs.filter((x) => x.Struct.owner === me && Number(S.types[x.Struct.type]?.generatingRate || 0) > 0 && !x.structAttributes?.isDestroyed);
  const have = vaultUalpha(), pw = powerNumbers();
  const g = gens.find((x) => x.structAttributes?.isOnline) || gens[0];
  const t = g ? S.types[g.Struct.type] : null, rate = Number(t?.generatingRate || 2);
  const amount = field({ label: "Alpha to burn", value: g && have >= UALPHA ? "1" : "", unit: "Alpha", required: true, inputmode: "decimal", emptyError: "Enter how much Alpha to burn.", hint: `your vault holds ${alphaText(have)}`,
    validate: (v) => { const u = toUalpha(v); return u == null ? "Enter an amount of Alpha above 0, at most 6 decimals." : u > have ? `Your vault holds ${alphaText(have)}.` : ""; }, onInput: () => redraw() });
  const u = () => toUalpha(amount.value()) || 0;
  const view = () => { const a = u(), gain = a * rate; return { q: a ? `Burn ${alphaText(a)} in your ${t?.type || "generator"}?` : `Burn Alpha in your ${t?.type || "generator"}?`,
    cells: { costs: a ? `${alphaText(a)}, burned from your vault` : "Alpha, burned from your vault", takes: a && g ? `Capacity +${wattsDown(gain)}: ${W(pw.capacity)} → ${W(pw.capacity + gain)} W` : `${g ? rate : "2 or more"} kW a gram, all of it yours`, others: "Nothing new", undo: "None; the fuel is lost if the generator is destroyed" } }; };
  const why = () => (!g ? "You have no generator" : !g.structAttributes?.isOnline ? "Your generator is offline; it must be online to take fuel" : have === 0 ? "Your vault is empty" : amount.problem(false));
  const signing = () => ({ label: "Burn it", signs: true, unavailable: why(), check: () => amount.check(), summary: () => `Burn ${alphaText(u())} in ${t?.type} ${g?.Struct.id}. It cannot be taken back.`,
    msgs: () => [buildMsg("/structs.structs.MsgStructGeneratorInfuse", { structId: g.Struct.id, infuseAmount: `${u()}ualpha` }, loadAccount())],
    onLanded: async () => { forget("/player/"); await refresh(); HOST.chrome(); return { text: `${t.type} fuelled · ${alphaText(u())} burned · read back at block ${fmt(S.height)}: ${powerLine(powerNumbers())}`, next: [backToPower()] }; } });
  let answers = [{ label: "Not now", notnow: true }, signing()];
  const first = !g ? { text: "Build a Field Generator first", href: () => HOST.buildOne("20") } : have === 0 ? { text: "Refine ore first: your vault is empty", href: "#hashing" } : null;
  const dec = decision({ label: "Fuel", kidsFirst: true, ...view(), kind: "undo-none", kids: [amount.node], answers, first, backTo: { label: "Back to your power", href: "#power" } });
  dec.region.addEventListener("dashed", () => amount.check());
  function redraw() { dec.update(view()); answers = [answers[0], signing()]; dec.opts.answers = answers; dec.answers(answers); }
  main.append(sui(el("p", { class: "part-headline" }, g ? `Fuel the ${t.type}` : "Fuel a generator"),
    g ? el("p", {}, `${t.type} `, idLink(g.Struct.id), ` · ${g.structAttributes?.isOnline ? "online" : "offline"} · draws ${wattsDown(t.passiveDraw)}`) : null, dec.node,
    first ? null : el("p", { class: "hint" }, "Can't be taken back, so Not now is recommended. Power stops while the generator is offline; if you leave the planet, it stays behind.")));
}

export function registerPower() {
  page("power", "offline", "If you go offline", renderOffline);
  page("power", "infuse", "Infuse", renderInfuse);
  page("power", "defuse", "Defuse", renderDefuse);
  page("power", "cancel", "Cancel a defusion", renderCancel);
  page("power", "switch-off", "Switch off a struct", renderSwitchOff);
  page("power", "fuel", "Fuel a generator", renderFuel);
}
