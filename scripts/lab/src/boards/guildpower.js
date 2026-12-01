// L12 Guild power: #guild/power, the read-only grid (substations, allocations, players and
// capacity, read from the chain; the Guild API only lists which substations an owner holds),
// and #guild/own-substation, the "Owned by you" path: set aside your own power (signature 1,
// AllocationCreate), make a substation from it (signature 2, SubstationCreate, naming the
// allocation ID signature 1's events carry), and optionally connect yourself (a third).
// It is ▲: setting power aside raises your load at once and can take you offline, so the
// answer that signs nothing is recommended and the arithmetic is shown before signing.
// Guild set-aside, Move players and Ask Brannoc are demo flows (M6); Cap each share has no
// codec in v0.22, so it is not drawn.

import { el, fmt, lcdOr, loadAccount, buildMsg, forget, createdIds } from "../core.js";
import { S, fresh, refresh } from "../state.js";
import { idLink, rawBlock } from "../ui/base.js";
import { decision } from "../ui/decision.js";
import { field } from "../ui/form.js";
import { dataTable, disclosure } from "../ui/region.js";
import { stateBlock } from "../ui/sui.js";
import { pageLink, localNav, page } from "../ui/nav.js";
import { HOST } from "../host.js";
import { elsewhereBox } from "../send.js";
import { sigView, partialView } from "../ui/twosig.js";
import { signAndSend } from "../ui/sign.js";
import { mwToW } from "../chain/power.js";
import { usableMw } from "../chain/market.js";
import { OWN_STEPS, ownSubPlan, resumeFrom, partialText, powerAfterText } from "../chain/ownsub.js";
import { allocationsBy, substationFacts, substationsOwnedBy } from "../chain/reads.js";

const W = (mw) => `${mwToW(mw).toLocaleString("en-US")} W`;
const sui = (...kids) => el("div", { class: "sui-scope gpower" }, ...kids);
export { GUILD_NAV } from "./guildnav.js";
import { GUILD_NAV } from "./guildnav.js";
const TYPE = { static: "static", dynamic: "dynamic", automated: "automated", providerAgreement: "bought (agreement)" };
const kindOf = (id) => ({ 0: "guild", 1: "player", 3: "reactor", 4: "substation" }[String(id).split("-")[0]] || "object");
const who = (id, me, gid) => (id === me ? `you (${id})` : id === gid ? `the guild (${id})` : `${kindOf(id)} ${id}`);

// ---------------------------------------------------------------- reading
async function readGrid() {
  await fresh();
  const me = S.account.playerId, gid = S.player.Player.guildId;
  const G = (await lcdOr(`/structs/guild/${gid}`))?.Guild || {};
  const [ownedG, ownedP, guildAllocs, myAllocs] = await Promise.all([substationsOwnedBy(gid), substationsOwnedBy(me), allocationsBy("source", gid), allocationsBy("source", me)]);
  const ids = [...new Set([G.entrySubstationId, S.player.Player.substationId, ...ownedG.map((s) => s.id), ...ownedP.map((s) => s.id)].filter(Boolean))].slice(0, 12);
  const subs = (await Promise.all(ids.map(substationFacts))).filter(Boolean);
  return { me, gid, G, subs, ownedP, guildAllocs, myAllocs };
}

/** One sentence per substation, as GRID_FL: what comes in and from where, what it sends on, its share. */
function gridSentence(g) {
  const parts = g.subs.map((s) => {
    const from = (s.incoming || []).length;
    return `${s.id} gets ${W(s.incomingMw)}${from ? ` from ${from} allocation${from === 1 ? "" : "s"}` : ""}${s.outgoingMw ? ` and sends ${W(s.outgoingMw)} on` : ""} (${s.players ? `${fmt(s.players)} player${s.players === 1 ? "" : "s"}, ${W(s.shareMw)} each` : "no players yet"})`;
  });
  return parts.length ? `Guild power: ${parts.join("; ")}.` : "No substation is listed for your guild.";
}

// ---------------------------------------------------------------- #guild/power
async function renderGrid(main) {
  const g = await readGrid(); HOST.chrome();
  const mySub = S.player.Player.substationId;
  const subRows = g.subs.map((s) => [
    el("span", {}, idLink(s.id), s.id === g.G.entrySubstationId ? " · entry" : "", s.id === mySub ? " · you're on it" : "", el("span", { class: "part-why" }, ` owned by ${who(s.owner, g.me, g.gid)}`)),
    fmt(mwToW(s.incomingMw)), fmt(mwToW(Number(usableMw(s.incomingMw)))), fmt(mwToW(s.outgoingMw)), s.players ? fmt(s.players) : "no players", fmt(mwToW(s.shareMw)) + (s.maxMw ? ` (cap ${W(s.maxMw)})` : "") + (s.closing ? " · closing" : ""),
  ]);
  const allocs = [...new Map([...g.subs.flatMap((s) => [...(s.incoming || []), ...(s.outgoing || [])]), ...(g.guildAllocs || []), ...(g.myAllocs || [])].map((a) => [a.id, a])).values()];
  const allocRows = allocs.map((a) => [idLink(a.id), who(a.sourceObjectId, g.me, g.gid), a.destinationId ? `substation ${a.destinationId}` : "not connected", fmt(mwToW(a.powerMw)), TYPE[a.type] || a.type]);
  const open = (g.myAllocs || []).filter((a) => !a.destinationId && a.type === "dynamic");
  const needs = [
    ...open.map((a) => el("li", {}, pageLink(`Allocation ${a.id}: ${W(a.powerMw)} of your power set aside, not connected`, "#guild/own-substation"))),
  ];
  main.append(sui(GUILD_NAV("#guild/power"),
    el("p", { class: "part-headline" }, `Guild power · ${g.subs.length} substation${g.subs.length === 1 ? "" : "s"}${mySub ? ` · you're on ${mySub}` : " · you're on none"}`),
    el("p", {}, gridSentence(g)),
    g.subs.length ? dataTable({ caption: "Substations", cols: ["substation", "in, W", "usable, W", "sent on, W", "players", "each, W"], rows: subRows }) : stateBlock("empty", "No substation to show: your guild names no entry substation and owns none the Guild API lists."),
    el("p", { class: "hint" }, "A substation shares 90% of what comes in, after what it sends on, among its players. Who is online on each is not shown: the chain keeps no per-substation online count."),
    allocRows.length ? dataTable({ caption: "Allocations", cols: ["allocation", "from", "to", "power, W", "type"], rows: allocRows }) : el("p", { class: "hint" }, "No allocation into or out of these substations."),
    needs.length ? el("div", {}, el("p", { class: "part-caption", id: "gp-needs" }, "Needs you"), el("ul", { class: "part-links", "aria-labelledby": "gp-needs" }, needs)) : null,
    el("div", {}, el("p", { class: "part-caption", id: "gp-own" }, "Owned by you"),
      el("ul", { class: "part-links", "aria-labelledby": "gp-own" },
        el("li", {}, el("a", { href: "#guild/own-substation", class: "part-link", "aria-label": "Make a substation of your own, opens a destructive decision" }, el("span", { "aria-hidden": "true" }, "▲ "), "Make a substation of your own", el("span", { "aria-hidden": "true" }, " →")),
          el("span", { class: "part-why" }, "two signatures, from your own power; it can take you offline")),
        ...g.ownedP.map((s) => el("li", {}, el("span", {}, "Substation ", idLink(s.id), " · yours"), pageLink("Sell power from it", "#market/sell"))))),
    el("p", { class: "hint" }, "Infusing the guild's reactor powers the guild; your own infusions power you. Setting guild power aside, moving players and asking the guild's admin need officer rights: ", pageLink("See how an officer does this", "#guild/power-officer")),
    disclosure("Where these numbers come from", () => [
      rawBlock("Chain: substations", "GET /structs/substation/{id} · allocation_by_destination · allocation_by_source", g.subs.map((s) => ({ id: s.id, owner: s.owner, incomingMw: s.incomingMw, outgoingMw: s.outgoingMw, shareMw: s.shareMw, players: s.players }))),
      rawBlock("Chain: allocations", "GET /structs/allocation/{id}", allocs),
      rawBlock("Guild API: substations you own", `GET /api/substation/owner/${g.me}/page/1`, g.ownedP),
    ])));
}

// ---------------------------------------------------------------- #guild/own-substation
async function readOwn() {
  await fresh();
  const me = S.account.playerId, P = S.player.Player, ga = S.player.gridAttributes || {};
  const [mine, owned, cur] = await Promise.all([allocationsBy("source", me), substationsOwnedBy(me), P.substationId ? substationFacts(P.substationId) : null]);
  return { me, capMw: Number(ga.capacity || 0), loadMw: Number(ga.load || 0), structsLoadMw: Number(ga.structsLoad || 0), shareMw: cur?.shareMw || 0, curSub: P.substationId || "", mine: mine || [], owned };
}

async function renderOwn(main) {
  const R = await readOwn(); HOST.chrome();
  let state = resumeFrom({ playerId: R.me, allocations: R.mine, ownedSubstations: R.owned, mySubstationId: R.curSub });
  const openAlloc = R.mine.find((a) => a.id === state.allocationId);
  let xMw = openAlloc?.powerMw || 0;
  // Picked up after a partial landing: the allocation already counts in your load, so the
  // arithmetic starts from your load without it.
  if (openAlloc) R.loadMw = Math.max(0, R.loadMw - xMw);
  let block = "";
  const base = ownSubPlan({ capMw: R.capMw, shareMw: R.shareMw, loadMw: R.loadMw, structsLoadMw: R.structsLoadMw, xMw: 0 });

  const amount = field({ label: "Your power to set aside", value: "", unit: "W", required: true, inputmode: "numeric", emptyError: "Enter how many watts to set aside.",
    hint: base.chainMax > 0 ? `up to ${W(base.chainMax)}, your own power less what you already send out; ${W(base.onlineMax)} keeps you online` : "you have no power of your own to set aside",
    validate: (v) => (!/^\d+$/.test(v) || Number(v) <= 0 ? "Enter a whole number of watts above 0." : Number(v) * 1000 > base.chainMax ? `You can set aside at most ${W(base.chainMax)}: your own power less what you already send out.` : ""),
    onInput: () => redraw() });
  const x = () => (state.at === "choose" ? (Number(amount.value()) || 0) * 1000 : xMw);
  const plan = () => ownSubPlan({ capMw: R.capMw, shareMw: R.shareMw, loadMw: R.loadMw, structsLoadMw: R.structsLoadMw, xMw: x() });

  // The arithmetic, before signing: what each step leaves you with.
  const maths = el("div", { class: "power-list" });
  function drawMaths() {
    const p = plan(), xs = x() ? W(x()) : "power";
    maths.replaceChildren(el("p", { class: "part-caption" }, "Your power, step by step"), el("ul", { class: "part-list" },
      el("li", {}, el("span", {}, "Now"), el("span", { class: "sui-num" }, powerAfterText(p.now.draw, p.now.cap))),
      el("li", {}, el("span", {}, `1 · Set aside ${xs}: your load rises by it`), el("span", { class: "sui-num" }, x() ? powerAfterText(p.afterSet.draw, p.afterSet.cap) : "—")),
      el("li", {}, el("span", {}, "2 · Create the substation: no change for you"), el("span", { class: "sui-num" }, x() ? powerAfterText(p.afterSet.draw, p.afterSet.cap) : "—")),
      el("li", {}, el("span", {}, `3 · Optional, connect yourself: you leave ${R.curSub || "no substation"}${R.curSub ? ` (${W(R.shareMw)})` : ""} for ${x() ? W(p.subShare) : "90% of it"}`), el("span", { class: "sui-num" }, x() ? powerAfterText(p.afterMove.draw, p.afterMove.cap) : "—"))),
      el("p", { class: "hint" }, `Your own power ${W(R.capMw)} · your share on ${R.curSub || "no substation"} ${W(R.shareMw)} · you send out ${W(R.loadMw)} · your structs draw ${W(R.structsLoadMw)}. A substation shares 90% of what comes in${x() ? `: ${W(plan().subShare)} of ${W(x())}` : ""}.`));
  }

  const view = () => {
    const p = plan(), xs = x() ? W(x()) : "your power";
    return {
      q: x() ? `Set aside ${xs} of your power and make a substation of your own?` : "Set aside your power and make a substation of your own?",
      warn: [x() && p.offlineAfterSet ? `Setting aside ${xs} takes you offline: ${powerAfterText(p.afterSet.draw, p.afterSet.cap)}.` : "",
        "If only the first lands, the allocation holds your power and no substation exists until you sign the second."].filter(Boolean).join(" "),
      cells: {
        costs: "Free · two signatures, the second after the first lands",
        takes: x() ? [`${xs} of your own power, set aside: your load ${W(R.loadMw)} → ${W(R.loadMw + x())}`, `Then a substation owned by you, powered by ${xs}, sharing ${W(p.subShare)}`] : "Your own power, set aside, then a substation owned by you, powered by it",
        others: `Nobody else: the substation has no players until you connect yourself or others; you stay on ${R.curSub || "no substation"} until then`,
        undo: "Delete the substation, which also destroys this allocation",
      },
    };
  };

  // ---- signature 1: AllocationCreate
  const sign1 = {
    label: "Continue to my wallet", signs: true, danger: true, keepLabel: true,
    unavailable: base.chainMax <= 0 ? "You have no power of your own to set aside" : amount.problem(false) || (x() ? "" : "Enter the power first"),
    check: () => amount.check(),
    run: (dec, b) => runSign1(b),
  };
  const notNow = { label: "Not now", notnow: true, notnowText: "Nothing to sign. Your power stays yours." };
  const first = base.chainMax <= 0 ? { text: "Infuse first: you have no power of your own to set aside", href: "#power/infuse" } : null;
  const dec = decision({ label: "Own substation", ...view(), kind: "destructive", steps: OWN_STEPS, kids: [amount.node, maths], answers: [notNow, sign1], first,
    backTo: { label: "Back to guild power", href: "#guild/power" } });
  dec.region.addEventListener("dashed", () => amount.check());
  function redraw() {
    drawMaths();
    dec.opts.kind = "destructive";
    dec.update(view());
    sign1.unavailable = base.chainMax <= 0 ? "You have no power of your own to set aside" : amount.problem(false) || (x() ? "" : "Enter the power first");
    dec.answers([notNow, sign1]);
  }

  /** The partial state: the field goes, and the preview becomes the second transaction's (CONNECT_ME, 3e). */
  function enterPartial() {
    amount.node.style.display = "none";
    headline.textContent = `Allocation ${state.allocationId} · ${W(xMw)} · no substation yet`;
    dec.update({ q: `Create a substation of your own from allocation ${state.allocationId}?`, warn: null,
      cells: { costs: "Free · signature 2 of 2", takes: `The ${W(xMw)} allocation becomes the power of a substation you own, sharing ${W(Number(usableMw(xMw)))}`,
        others: `Nobody else: it has no players yet, and you stay on ${R.curSub || "no substation"}`, undo: "Delete the substation, which also destroys this allocation" } });
  }
  const lineFor = (o = {}) => partialText({ allocationId: state.allocationId, xMw, block, ...o });
  const partialAnswers = () => [
    { label: `Create the substation from ${state.allocationId}`, signs: true, keepLabel: true, run: (d, b) => runSign2(b) },
    { label: "Not now", run: (d) => d.status("result", `Nothing to sign. Allocation ${state.allocationId} stays set aside; this page picks it up when you come back.`) },
    { label: `Delete allocation ${state.allocationId}`, signs: true, danger: true, keepLabel: true, group: `Or undo: delete allocation ${state.allocationId}`,
      cells: { costs: "Free", takes: `Allocation ${state.allocationId} is deleted; your load ${W(R.loadMw + xMw)} → ${W(R.loadMw)}`, others: "Nobody else", undo: "Set it aside again" }, run: (d, b) => runUndo(b) },
  ];

  async function runSign1(opener) {
    if (amount.check()) return null;
    const p = plan(); xMw = x();
    state = { ...state, at: "wallet1" };
    const view1 = sigView(dec, 2, {
      landed: () => { state = { ...state, at: "partial" }; enterPartial(); dec.partial(lineFor(), partialAnswers()); },
    });
    return signStepRaw(view1, [buildMsg("/structs.structs.MsgAllocationCreate", { controller: "", sourceObjectId: R.me, allocationType: 1, power: String(xMw) }, loadAccount())],
      `Set aside ${W(xMw)} of your power as a dynamic allocation, not connected. Signature 1 of 2. ${p.offlineAfterSet ? "This takes you offline." : `You stay ${powerAfterText(p.afterSet.draw, p.afterSet.cap)}.`}`, opener,
      async (res) => {
        const id = createdIds(res, "allocation").pop() || (await allocationsBy("source", R.me) || []).filter((a) => !a.destinationId && a.type === "dynamic").pop()?.id || "";
        state = { ...state, allocationId: id }; forget("/player/"); await refresh(); HOST.chrome(); block = fmt(S.height);
        return { text: "", next: [] };
      }).finally(() => { if (state.at === "wallet1") state = { ...state, at: "choose" }; });
  }
  async function runSign2(opener) {
    state = { ...state, at: "wallet2" };
    const v2 = partialView(dec, 3, { line: lineFor, answers: partialAnswers });
    const v2l = { ...v2, landed: (text, next) => dec.landed(text, next) };
    return signStepRaw(v2l, [buildMsg("/structs.structs.MsgSubstationCreate", { owner: R.me, allocationId: state.allocationId }, loadAccount())],
      `Make a substation owned by you from allocation ${state.allocationId} (${W(xMw)}). Signature 2 of 2.`, opener,
      async (res) => {
        const sid = createdIds(res, "substation").pop() || "";
        state = { ...state, at: "made", substationId: sid }; forget("/substation/"); await refresh(); HOST.chrome();
        madeSlot.replaceChildren(connectPart(sid));
        headline.textContent = `Substation ${sid || "made"} is yours`;
        return { text: `Substation ${sid || "made"} made from ${W(xMw)} of your power · no players yet · read back at block ${fmt(S.height)}`,
          next: [{ label: "Sell power from it", href: "#market/sell" }, { label: "Back to guild power", href: "#guild/power", back: true }] };
      }).finally(() => { if (state.at === "wallet2") state = { ...state, at: "partial" }; });
  }
  async function runUndo(opener) {
    const v = partialView(dec, 3, { line: (o) => lineFor({ ...o, what: `the delete of ${state.allocationId}` }), answers: partialAnswers });
    const vl = { ...v, landed: (text, next) => dec.landed(text, next) };
    return signStepRaw(vl, [buildMsg("/structs.structs.MsgAllocationDelete", { allocationId: state.allocationId }, loadAccount())],
      `Delete allocation ${state.allocationId}: your ${W(xMw)} is yours again. Nothing else changes.`, opener,
      async () => {
        const gone = state.allocationId; state = { at: "choose", allocationId: "", substationId: "", failed: "" };
        forget("/player/"); await refresh(); HOST.chrome();
        return { text: `Allocation ${gone} deleted · your ${W(xMw)} is yours again · read back at block ${fmt(S.height)}`, next: [{ label: "Back to guild power", href: "#guild/power", back: true }] };
      });
  }

  // ---- the optional third: connect yourself to the substation you made
  const madeSlot = el("div", {});
  function connectPart(sid) {
    const holder = el("div", {});
    (async () => {
      const f = await substationFacts(sid);
      const inMw = f?.incomingMw ?? xMw;
      const after = Number(usableMw(inMw)) - (f?.outgoingMw || 0);
      const share = Math.max(0, Math.floor(after / Math.max(1, (f?.players || 0) + 1)));
      const g2 = S.player.gridAttributes || {}; // re-read after the landing: the allocation counts in your load
      const drawMw = Number(g2.load || 0) + Number(g2.structsLoad || 0), capAfter = Number(g2.capacity || 0) + share;
      const off = drawMw > capAfter;
      const c = decision({ label: "Connect me", q: `Connect yourself to substation ${sid}?`, kind: off ? "destructive" : "safe",
        warn: off ? `Moving onto ${sid} takes you offline: ${powerAfterText(drawMw, capAfter)}.` : null,
        cells: { costs: "Free", takes: `You, connected to ${sid}: you leave ${R.curSub || "no substation"}${R.curSub ? ` (${W(R.shareMw)})` : ""} for ${W(share)}; ${powerAfterText(drawMw, capAfter)}`,
          others: R.curSub ? `${R.curSub}'s other players share what you leave` : "Nobody else", undo: `Connect back to ${R.curSub || "a substation"}, if its owner or your guild lets you` },
        answers: [{ label: "Not now", notnow: true, notnowText: `Nothing to sign. You stay on ${R.curSub || "no substation"}.` },
          { label: "Connect me", signs: true, danger: off, keepLabel: !off, msgs: () => [buildMsg("/structs.structs.MsgSubstationPlayerConnect", { substationId: sid, playerId: R.me }, loadAccount())],
            summary: () => `Connect yourself to substation ${sid}, leaving ${R.curSub || "no substation"}.`,
            onLanded: async () => { forget("/player/"); await refresh(); HOST.chrome(); return { text: `You're on ${sid} · read back at block ${fmt(S.height)}`, next: [{ label: "Back to guild power", href: "#guild/power", back: true }] }; } }] });
      holder.replaceChildren(c.node);
    })();
    return holder;
  }

  drawMaths();
  const headline = el("p", { class: "part-headline" }, state.at === "partial" ? `Allocation ${state.allocationId} · ${W(xMw)} · no substation yet` : state.at === "made" ? `Substation ${state.substationId} is yours` : "A substation of your own");
  main.append(sui(GUILD_NAV("#guild/power"),
    headline,
    el("p", {}, "Two signatures from your own power: the first sets it aside (an allocation from you), the second makes a substation, owned by you, from that allocation. Then you can connect yourself, and sell power from it on the market."),
    dec.node, madeSlot,
    el("p", { class: "hint" }, "Or buy power on the market and make a substation from what you bought: ", pageLink("Market", "#market")),
    disclosure("The same steps elsewhere", () => [
      elsewhereBox("/structs.structs.MsgAllocationCreate", { sourceObjectId: R.me, power: String(x() || 1000000), allocationType: 1 }),
      elsewhereBox("/structs.structs.MsgSubstationCreate", { owner: R.me, allocationId: state.allocationId || "<allocation id>" }),
      elsewhereBox("/structs.structs.MsgSubstationPlayerConnect", { substationId: state.substationId || "<substation id>", playerId: R.me }),
    ].filter(Boolean)),
  ));
  // A page opened after a partial landing picks it up from the chain.
  if (state.at === "partial") { enterPartial(); dec.quietly((d) => d.partial(lineFor(), partialAnswers())); }
  if (state.at === "made") { amount.node.style.display = "none"; maths.style.display = "none"; dec.quietly((d) => d.landed(`Substation ${state.substationId} is yours · you're not on it`, [{ label: "Sell power from it", href: "#market/sell" }, { label: "Back to guild power", href: "#guild/power", back: true }])); madeSlot.replaceChildren(connectPart(state.substationId)); }
}

/** One signature of the path, on a view of the decision that keeps its own tracker step. */
function signStepRaw(view, msgs, summary, opener, onLanded) {
  return signAndSend({ dec: view, msgs, summary, opener, onLanded });
}

export function registerGuildPower() {
  page("guild", "power", "Guild power", renderGrid);
  page("guild", "own-substation", "A substation of your own", renderOwn);
}
