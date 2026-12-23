// L12 Guild power, the officer flows, as a walkthrough with sample data: #guild/power-officer.
// Setting guild power aside and connecting it (two signatures on one four-step tracker: Set
// aside, then Connect, since the connect names the allocation the first creates), the same
// as an officer (who can set aside but not connect, so asks Marrow, or gives it back), Ask
// Brannoc (a message: it signs nothing, and can be withdrawn), and Move players after a cut.
// Everything is sample data from src/demo/power.js inside one demoFrame; every signing answer
// opens the walkthrough wallet, which signs nothing.

import { el } from "../core.js";
import { demoFrame } from "../ui/demo.js";
import { decision } from "../ui/decision.js";
import { field, radios, checks } from "../ui/form.js";
import { dataTable, tabs } from "../ui/region.js";
import { stateBlock, button } from "../ui/sui.js";
import { page } from "../ui/nav.js";
import { demoAnswer } from "../ui/demosign.js";
import { backLink } from "../ui/nav.js";
import { walkNav, viewerSwitch, resultSlot, walkDialog, dialogButton, setAnswers } from "./demo-kit.js";
import * as D from "../demo/power.js";
const fill = (n, ...kids) => n.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));

const sui = (...kids) => el("div", { class: "sui-scope gpower-demo" }, ...kids);
const VIEWERS = [{ label: "Marrow, the owner (rank 1)", value: "owner" }, { label: "Wenlock, an officer (rank 3)", value: "officer" }];
const notNow = (close, label = "Not now") => ({ label, run: () => close() });

function renderPowerOfficer(main) {
  const st = { viewer: "owner", set: false, connected: false, asked: null, moved: [] };
  const result = resultSlot();
  const body = el("div", {});
  const owner = () => st.viewer === "owner";
  const actor = () => (owner() ? "Marrow" : "Wenlock");

  function grid() {
    const subs = D.GRID.subs.map((r) => (st.connected && r[0] === "Dockside" ? ["Dockside", "4,000", "3,600", "0", "6 of 6", "600"] : r));
    const allocs = [...D.GRID.allocs, ...(st.set ? [["6-N", "Guild", st.connected ? "Dockside" : "not connected", "2,000", "dynamic"]] : [])];
    return [
      el("p", {}, st.connected ? "Guild power 12,000 W: North Ring gets 10,000 W and sends 2,000 W on (18 players, 388 W each); Dockside gets 4,000 W, 2,000 from North Ring and 2,000 from the guild (6 players, 600 W each); 0 W free." : D.GRID.sentence),
      dataTable({ caption: "Substations", cols: ["name", "in, W", "usable, W", "sent on, W", "online", "each, W"], rows: subs }),
      dataTable({ caption: "Allocations", cols: ["allocation", "from", "to", "power, W", "type"], rows: allocs }),
    ];
  }

  function offlinePart() {
    if (st.connected) return stateBlock("info", "Nobody is offline: Dockside's 6 get 600 W each.");
    const fixes = owner()
      ? [st.set ? dialogButton("Connect allocation 6-N to Dockside", (b) => openConnect(b)) : dialogButton("Set aside and connect 2,000 W for Dockside · two signatures · both online", (b) => openSetAside(b))]
      : st.asked
        ? [stateBlock("info", st.asked === "Brannoc" ? "Dockside keeps 300 W each until Brannoc connects it; Tamsin and Oriel come online when it lands." : "Waiting for Marrow to connect 2,000 W to Dockside: the ask signs nothing; Tamsin and Oriel stay offline until Marrow connects it."),
          st.asked === "Brannoc" ? button("Set aside 2,000 W and ask Marrow to connect it", { reason: "your ask to Brannoc is still open · withdraw it first" }) : null,
          button("Withdraw the ask", { onClick: () => { const was = st.asked; st.asked = null; draw(); result.polite(`Ask to ${was} withdrawn · nothing was signed`); [...body.querySelectorAll("button")].find((b) => b.textContent.startsWith(was === "Brannoc" ? "Ask Brannoc" : "Ask Marrow"))?.focus(); } }),
          st.set ? dialogButton("Give the 2,000 W back", (b) => openGiveBack(b), { danger: true }) : null]
        : st.set
          ? [el("p", {}, "2,000 W set aside as 6-N · not connected"), button("Ask Marrow to connect it", { onClick: () => { st.asked = "Marrow"; draw(); result.say("Asked Marrow · the ask signs nothing · Tamsin and Oriel stay offline until Marrow connects it"); } }),
            button("Connect", { reason: "the guild controls it: only Marrow, the owner, or someone Marrow gives rights on that allocation, can connect it" }), dialogButton("Give the 2,000 W back", (b) => openGiveBack(b), { danger: true })]
          : [dialogButton("Set aside 2,000 W and ask Marrow to connect it · two signatures, yours then Marrow's", (b) => openSetAside(b)),
            dialogButton("Ask Brannoc to power Dockside · you sign nothing; Brannoc alone signs twice", (b) => openAskBrannoc(b))];
    return el("section", { class: "part-card", "aria-labelledby": "gpd-off" },
      el("h3", { id: "gpd-off", class: "part-card-head" }, "Dockside: Tamsin and Oriel are offline"),
      dataTable({ caption: "Offline on Dockside", cols: ["player", "draws, W", "own, W", "share, W", "short, W"], rows: D.OFFLINE }),
      el("p", { class: "hint" }, D.OFFLINE_NOTE),
      el("p", { class: "part-caption" }, owner() ? "Fixes · most players online first" : st.asked || st.set ? "Fix in hand" : "Fixes · the one you start yourself first · either one, not both"),
      el("div", { class: "part-answers part-answers-stack" }, fixes.filter(Boolean)),
      el("p", { class: "part-caption" }, "Or, without the guild's power"),
      el("p", {}, D.EXTRACTORS));
  }

  function draw() {
    fill(body, 
      el("p", { class: "part-headline" }, st.connected ? "Guild power · nobody offline" : "Guild power · Dockside: 2 players offline"),
      result.node,
      tabs([
        { label: "The grid", render: () => [...grid(), offlinePart()] },
        { label: "After a cut", render: () => cutPart() },
      ], { label: "Guild power walkthroughs" }));
  }

  // ---- Set aside (L12 4, 4b), then Connect (5, 5a): one tracker across both
  function openSetAside(opener) {
    walkDialog({ title: "Set aside 2,000 W for Dockside", opener, build: (close) => {
      let type = "dynamic";
      const t = radios({ legend: "Type", items: D.TYPES, value: type, onChange: (v) => { type = v; } });
      const p = field({ label: "Power", value: "2,000", unit: "W", hint: "the guild has 2,000 W free", validate: (v) => (Number(v.replace(/,/g, "")) > 2000 ? "At most 2,000 W: that is all the guild has free." : !(Number(v.replace(/,/g, "")) > 0) ? "Enter watts above 0." : "") });
      const dec = decision({ label: "Allocation", q: "Set aside 2,000 W of guild power?", steps: D.SET_STEPS, cells: D.setAsideCells(actor(), !owner()), kids: [t.node, p.node],
        warn: owner() ? null : D.OFFICER_SET_WARN, answers: [] });
      dec.track(1);
      setAnswers(dec, [notNow(close), demoAnswer("Set it aside", { keepLabel: true, walk: () => {
        if (p.check()) return null;
        return { step: 2, lines: ["Set aside 2,000 W of guild power, not connected", "Message: allocation create", `Signer: ${actor()}'s key`],
          onApprove: () => {
            st.set = true;
            if (owner()) { close(); draw(); openConnect(opener, true); }
            else { close(() => result.node); draw(); result.say("2,000 W set aside as 6-N · not connected · read back at block N"); }
          } };
      } })]);
      if (!owner()) dec.status("meta", "Meant for Dockside: only Marrow can connect it, so you ask Marrow once it lands");
      else dec.status("meta", "Meant for Dockside: connecting it is your next step, one more signature");
      return [el("div", { class: "part-row" }, el("span", { class: "part-row-label" }, "From "), el("span", {}, "the guild · 2,000 W free")), dec.node,
        el("p", { class: "hint" }, "Static can't be edited; only the owner or a direct admin (Brannoc) can delete a guild one: no rank can.")];
    } });
  }
  function openConnect(opener, afterFirst = false) {
    walkDialog({ title: "Allocation ready · 2,000 W · not connected", opener, build: (close) => {
      let to = "Dockside";
      const r = radios({ legend: "Connect it to", items: D.SEND_TO, value: to, onChange: (v) => { to = v; dec.update({ q: `Connect this 2,000 W to ${v}?`, cells: v === "Dockside" ? D.CONNECT_CELLS : D.CONNECT_NR_CELLS }); } });
      const dec = decision({ label: "Connect allocation", q: "Connect this 2,000 W to Dockside?", steps: D.SET_STEPS, cells: D.CONNECT_CELLS, kids: [r.node], answers: [] });
      dec.track(3);
      if (afterFirst) dec.status("result", "2,000 W set aside · not connected yet · read back at block N");
      setAnswers(dec, [{ label: "Not now", run: () => { close(() => result.node); draw(); result.say("Nothing signed: the 2,000 W stays set aside as 6-N, not connected; Connect it from Who is offline."); } },
        demoAnswer("Connect", { walk: () => ({ step: 3, lines: [`Connect allocation 6-N to ${to}`, "Message: substation allocation connect", "Signer: Marrow's key"],
          onApprove: () => { if (to === "Dockside") st.connected = true; close(() => result.node); draw(); result.say(to === "Dockside" ? D.CONNECT_LANDS : "North Ring gets 12,000 W · Tamsin and Oriel stay offline on Dockside · read back at block N"); } }) })]);
      return [dec.node, el("p", { class: "hint" }, "Connecting needs rights on the allocation only; Dockside's owner is not asked.")];
    } });
  }
  function openGiveBack(opener) {
    walkDialog({ title: "Give the 2,000 W back", opener, build: (close) => {
      const dec = decision({ label: "Give it back", q: "Give back the 2,000 W set aside, deleting its allocation?", kind: "destructive", cells: D.GIVE_BACK_CELLS,
        answers: [{ ...notNow(close, "Keep the 2,000 W set aside"), rec: true }, demoAnswer("Review and sign", { danger: true, keepLabel: true, walk: () => ({ lines: ["Delete allocation 6-N: the 2,000 W goes back to the guild", "Message: allocation delete", "Signer: Wenlock's key"],
          onApprove: () => { st.set = false; st.asked = null; close(() => result.node); draw(); result.say("2,000 W given back · the guild has 2,000 W free · Tamsin and Oriel stay offline · read back at block N"); } }) })] });
      return [dec.node, el("p", { class: "hint" }, "Your rank can delete it: allocate rights on its source, the guild. It removes the pending fix for Tamsin and Oriel, so keeping it is recommended.")];
    } });
  }
  function openAskBrannoc(opener) {
    walkDialog({ title: "Ask Brannoc to power Dockside", opener, build: (close) => {
      const msg = field({ label: "Message", value: D.BRANNOC_ASK, hint: "filled in from Who is offline; you can edit it · sending signs nothing" });
      return [el("div", { class: "part-row" }, el("span", { class: "part-row-label" }, "To "), el("span", {}, "Brannoc · rank 2 · direct admin on the guild")), msg.node,
        el("div", { class: "part-answers" }, button("Not now", { mod: "primary", onClick: () => close() }),
          button("Send to Brannoc", { onClick: () => { st.asked = "Brannoc"; close(() => body.querySelector(".part-answers-stack button:last-of-type")); draw(); result.polite("Sent to Brannoc"); setTimeout(() => [...body.querySelectorAll("button")].find((b) => b.textContent === "Withdraw the ask")?.focus(), 0); } }))];
    } });
  }

  // ---- After a cut (L12 1a, 1b): Move players
  function cutPart() {
    let picked = D.MOVE_PICKS.filter((x) => x.checked).map((x) => x.value);
    const moving = () => picked.filter((n) => !st.moved.includes(n));
    const c = checks({ legend: "Pick players", items: D.MOVE_PICKS.filter((x) => !st.moved.includes(x.value)).map((x) => ({ ...x, checked: picked.includes(x.value) })), onChange: (v) => { picked = v; redraw(); } });
    const dec = decision({ label: "Move", q: `Move ${moving().length} players from Dockside to North Ring?`, kind: "safe", cells: D.moveCells(moving()), kids: [c.node],
      answers: [] });
    const answers = () => [{ label: "Not now", notnow: true, rec: true, notnowText: "Nothing to sign. Setting aside and connecting 4,000 W for Dockside brings all five online, so a move is not the first fix." },
      demoAnswer("Move them", { unavailable: moving().length ? "" : "tick a player first", walk: () => ({ lines: [`Move ${moving().join(" and ")} from Dockside to North Ring`, `Message ×${moving().length} · substation player migrate`, "Signer: Marrow's key"],
        onApprove: (d) => { const m = moving(); st.moved.push(...m); d.landed(`${m.join(" and ")} moved to North Ring · ${100 - 5 * m.length} W each · ${["Tamsin", "Oriel", "Halloway"].filter((x) => !m.includes(x)).join(", ")} still offline on Dockside · read back at block N`, [{ label: "Back to the grid", run: () => draw() }]); } }) })];
    function redraw() { dec.update({ q: `Move ${moving().length} player${moving().length === 1 ? "" : "s"} from Dockside to North Ring?`, cells: D.moveCells(moving().length ? moving() : ["nobody"]) }); setAnswers(dec, answers()); }
    setAnswers(dec, answers());
    return [
      el("p", { class: "part-headline" }, D.CUT.head),
      stateBlock("warning", "North Ring is short of power: its 18 drop to 100 W each and stay online"),
      el("p", {}, D.CUT.why),
      el("p", { class: "part-caption" }, "Cut, in order"), el("ul", { class: "part-list" }, el("li", {}, "Allocation North Ring → Dockside · 2,000 W · destroyed")),
      el("p", { class: "part-caption" }, "Who lost power"), el("ul", { class: "part-list" }, D.CUT.lost.map((t) => el("li", {}, t))),
      el("p", { class: "part-caption" }, "Fixes · most players online first"), el("ol", { class: "part-list" }, D.CUT.fixes.map((t) => el("li", {}, t))),
      el("h4", { class: "part-card-head" }, "Move players from Dockside to North Ring"),
      dec.node,
      el("p", { class: "hint" }, "Ticked: players a move brings back online. A move needs each player's connection rights; deleting their substation doesn't. It leaves three offline while the guild fix brings all five online, so Not now is recommended."),
    ];
  }

  draw();
  main.append(sui(backLink("Back to your guild", "#guild/power"), demoFrame("Tidewright Union: guild power, as its owner or an officer runs it",
    walkNav("#guild/power-officer"),
    el("p", {}, "Setting guild power aside, connecting it, moving players and asking the guild's admin need officer rights. This walkthrough draws them on a sample grid; every signing answer opens the walkthrough wallet, which signs nothing, and an ask is a message that signs nothing at all."),
    viewerSwitch({ value: st.viewer, items: VIEWERS, onChange: (v) => { Object.assign(st, { viewer: v, set: false, connected: false, asked: null, moved: [] }); result.clear(); draw(); } }),
    body)));
}

export function registerPowerDemo() {
  page("guild", "power-officer", "Guild power · walkthrough", renderPowerOfficer);
}
export { POWER_DEMO_PAGES } from "./demo-pages.js";
