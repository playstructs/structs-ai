// L8 and L9 officer acts, as walkthroughs with sample data: #guild/officer (members and
// requests: remove, invite, approve or deny, as the owner or as an officer at rank 3),
// #guild/officer-settings (join rules, who approves requests, the entry rank, handing over),
// #guild/removed (the member view, as Saltglass) and #guild/officer-ranks (rank edits, rank
// permissions, direct grants, name moderation and rank sales).
// The Lab's player is a member, so these acts can't be signed from the Lab: everything here is
// sample data from src/demo/guild.js, drawn inside one demoFrame, and every signing answer
// opens the walkthrough wallet, which signs nothing.

import { el } from "../core.js";
import { demoFrame } from "../ui/demo.js";
import { decision, firstLink } from "../ui/decision.js";
import { field, picker, radios, checks } from "../ui/form.js";
import { dataTable, disclosure, tabs } from "../ui/region.js";
import { card, stateBlock, button } from "../ui/sui.js";
import { pageLink, page } from "../ui/nav.js";
import { demoAnswer } from "../ui/demosign.js";
import { backLink } from "../ui/nav.js";
import { walkNav, viewerSwitch, resultSlot, walkDialog, dialogButton, setAnswers } from "./demo-kit.js";
import { rankPrice } from "../chain/bank.js";
import * as D from "../demo/guild.js";
const fill = (n, ...kids) => n.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));

const sui = (...kids) => el("div", { class: "sui-scope guild-demo" }, ...kids);
const VIEWER_ITEMS = [{ label: D.VIEWERS.owner.label, value: "owner" }, { label: D.VIEWERS.officer.label, value: "officer" }];
const wallet = (...lines) => lines;
const notNow = (close, label = "Not now") => ({ label, run: () => close() });

// ================================================================ #guild/officer
function renderOfficer(main) {
  const st = { viewer: "owner", members: D.MEMBERS.map((m) => ({ ...m })), requests: D.REQUESTS.map((r) => ({ ...r })), invites: [], all: false, review: null };
  const result = resultSlot();
  const body = el("div", {});
  const actor = () => D.VIEWERS[st.viewer].name;
  const myRank = () => D.VIEWERS[st.viewer].rank;

  function removeWhy(m) {
    if (m.owner) return "the owner can't be removed";
    if (m.name === actor()) return "you can't remove yourself";
    if (m.rank <= myRank()) return `${m.name}'s rank ${m.rank} is above your rank ${myRank()}; you can remove only higher rank numbers`;
    return "";
  }

  function draw() {
    const owner = st.viewer === "owner";
    const shown = st.all ? st.members : st.members.filter((m) => ["Brannoc", "Saltglass"].includes(m.name) || (!owner && m.owner));
    const memberRows = shown.map((m) => {
      const why = removeWhy(m);
      const remove = why ? button("Remove", { reason: why, name: `Remove ${m.name}, unavailable` }) : dialogButton("Remove", (b) => openRemove(m, b), { danger: true, name: `Remove ${m.name}, opens a destructive decision` });
      return [`${m.name}${m.owner ? " (owner)" : ""}${m.name === actor() ? " (you)" : ""}`, String(m.rank), m.sub,
        el("span", { class: "part-row-verbs" }, owner ? el("a", { class: "part-link", href: "#guild/officer-ranks", "aria-label": `Change rank of ${m.name}` }, "Change rank", el("span", { "aria-hidden": "true" }, "\u00a0→")) : null, " ", remove)];
    });
    const waiting = st.requests.length;
    fill(body, 
      el("p", { class: "part-headline" }, owner ? `${D.G.name} · ${waiting} request${waiting === 1 ? "" : "s"} waiting` : `Members · you can remove anyone ranked ${myRank() + 1} to 101`),
      result.node,
      owner ? el("div", {}, el("p", { class: "part-caption", id: "go-in" }, "How players get in"), el("ul", { class: "part-list", "aria-labelledby": "go-in" }, D.GET_IN.map((t) => el("li", {}, t)))) : null,
      waiting ? el("div", {}, el("p", { class: "part-caption", id: "go-needs" }, "Needs you"), el("ul", { class: "part-links", "aria-labelledby": "go-needs" }, el("li", {}, el("a", { class: "part-link", href: "#go-requests", onclick: (e) => { e.preventDefault(); document.getElementById("go-requests-h")?.focus(); } }, `${waiting} request${waiting === 1 ? "" : "s"} waiting`, el("span", { "aria-hidden": "true" }, "\u00a0→"))))) : null,
      dataTable({ caption: `Members · ${shown.length} of ${D.G.members} shown · sample guild`, cols: ["name", "rank", "substation", "act"], rows: memberRows }),
      st.all ? el("p", { class: "part-chip-count", role: "status" }, `Showing the ${st.members.length} sample members of ${D.G.members}`) : button(`Show all ${D.G.members}`, { onClick: () => { st.all = true; draw(); } }),
      el("div", { class: "part-answers" }, dialogButton("Invite a player", (b) => openInvite(b))),
      st.invites.length ? el("div", {}, el("p", { class: "part-caption" }, "Invites waiting"), el("ul", { class: "part-list" }, st.invites.map((n) => el("li", {}, el("span", {}, `${n} · sent just now`), button("Cancel invite", { onClick: () => { st.invites = st.invites.filter((x) => x !== n); draw(); result.say(`Invite to ${n} cancelled · read back at block N · nothing else changed`); } }))))) : null,
      requestsPart(),
      el("p", { class: "hint" }, owner ? "You are Marrow, the owner. Direct grants survive removal; the chain refuses to remove an owner (1501 cannot_kick_owner)." : "You are Wenlock, rank 3. You can only remove members with a higher rank number than yours, predicted from ranks, so nothing is signed to find out. An officer can't revoke a direct grant: that needs admin, which no rank gives."),
    );
  }

  // ---- requests (L8 2, 2a, 2b, 2d; 10b, 10c, 10d as the officer)
  function requestsPart() {
    const holder = el("section", { class: "part-card", "aria-labelledby": "go-requests-h" },
      el("h3", { id: "go-requests-h", class: "part-card-head", tabindex: "-1" }, `Requests · ${st.requests.length}`),
      st.requests.length ? el("ul", { class: "part-list" }, st.requests.map((r) => el("li", {}, el("span", {}, `${r.name} · ${r.now}`), button("Review", { name: `Review ${r.name}`, onClick: () => { st.review = r.name; draw(); document.getElementById("go-review")?.querySelector("h2")?.focus(); } }))))
        : stateBlock("empty", "No request is waiting."));
    if (st.review) holder.append(el("div", { id: "go-review" }, answerDecision(st.requests.find((r) => r.name === st.review)).node));
    return holder;
  }
  function answerDecision(r) {
    const orch = r.name === "Orchardine";
    let choice = null;
    const cellsFor = () => choice === "approve" ? (orch ? D.approveCells(actor()) : { costs: "Free", takes: `${r.name} joins at rank 101 on North Ring`, others: [`North Ring's shares fall a little with ${r.name} on it`, `Guild log: ${actor()} approved ${r.name}`], undo: "Only by removing them" })
      : choice === "deny" ? (orch ? D.DENY_CELLS : { costs: "Free", takes: "The request row is deleted", others: [`${r.name}, and anyone reading chain events, sees the denial`], undo: "They can request again, or join directly while the minimum is 0" })
      : (orch ? D.answerCells(actor()) : { costs: "Free", takes: [`Approve: ${r.name} joins at rank 101 on North Ring`, "Deny: the request row is deleted"], others: ["Approve: North Ring's shares fall a little", "Deny: anyone reading chain events sees the denial"], undo: ["Approve: only by removing them", "Deny: they can request again"] });
    const first = el("div", {});
    const ans = radios({ legend: "Answer", items: D.ANSWER_ITEMS.map((x) => ({ ...x, label: x.label.replace("joins", "joins") })), value: null, onChange: (v) => { choice = v; redraw(); } });
    const dec = decision({ label: `${r.name} wants to join`, q: `Approve or deny ${r.name}'s request to join ${D.G.name}?`, kind: "later", cells: cellsFor(), kids: [ans.node], answers: [] });
    const answers = () => [
      { label: "Not now", notnow: true },
      choice ? demoAnswer(choice === "approve" ? "Approve" : "Deny", { keepLabel: true, walk: () => ({
        lines: wallet(`${choice === "approve" ? "Approve" : "Deny"} ${r.name}'s request to join ${D.G.name}`, `Message: guild membership request ${choice}`, `Signer: ${actor()}'s key`),
        onApprove: () => {
          st.requests = st.requests.filter((x) => x !== r); st.review = null; draw();
          if (choice === "approve") result.say(orch ? D.joinLands(st.viewer === "officer" ? actor() : "") : `${r.name} joined at rank 101 on North Ring · read back at block N`, [el("ul", { class: "part-links" }, el("li", {}, pageLink("Guild power", "#guild/power-officer")))]);
          else result.say(orch ? D.DENY_LANDS : `${r.name}'s request denied · the row is gone, and the denial is public · read back at block N`);
        } }) })
        : { label: "Approve or deny", signs: true, keepLabel: true, unavailable: "choose Approve or Deny first" },
    ];
    function redraw() {
      dec.opts.kind = choice ? "safe" : "later";
      dec.update({ cells: cellsFor() });
      fill(first, choice === "deny" ? firstLink("Raise the join minimum first", "#guild/officer-settings") : "");
      setAnswers(dec, answers());
    }
    setAnswers(dec, answers());
    dec.node.prepend(first);
    return dec;
  }

  // ---- remove (L8 4, 4a, 4b, 4c; 10a and 11a as other signers)
  function openRemove(m, opener) {
    const salt = m.name === "Saltglass", owner = st.viewer === "owner";
    let grants = null;
    walkDialog({ title: `Remove ${m.name}?`, opener, build: (close) => {
      const reason = field({ label: "Reason", value: salt ? D.REASON : "", required: true, emptyError: "Required: write a reason", hint: D.REASON_HINT.replace("Saltglass", m.name), onInput: () => redraw() });
      const grantKid = owner
        ? radios({ legend: "Their direct grants", items: [{ label: "Leave their grants", value: "leave" }, { label: "Revoke their grants too · in the same signature", value: "revoke" }], value: null, onChange: (v) => { grants = v; redraw(); } }).node
        : el("div", { class: "part-row" }, el("span", { class: "part-row-label" }, "Their direct grants "), el("span", {}, D.OFFICER_NO_REVOKE));
      if (!owner) grants = "leave";
      const cells = () => salt ? (grants === "revoke" ? D.REVOKE_CELLS : D.leaveCells(actor()))
        : { costs: "Free", takes: `${m.name} becomes guildless at rank 101 and is disconnected from ${m.sub}`, others: [`${m.sub}'s other players' shares rise a little; nobody offline`, `Guild log: ${actor()} removed ${m.name}; ${m.name} gets your reason as a message`], undo: "Invite them back; they return at rank 101" };
      const missing = () => [!reason.value() ? "Required: write a reason" : "", !grants ? "choose what happens to their grants first" : ""].filter(Boolean).join(" and ");
      const dec = decision({ label: "Remove", q: `Remove ${m.name} from ${D.G.name}?`, kind: "destructive", warn: D.REMOVE_WARN, cells: cells(), kids: [grantKid], answers: [] });
      const answers = () => [notNow(close, `Keep ${m.name}`),
        demoAnswer("Review and sign", { danger: true, keepLabel: true, unavailable: missing(), walk: () => {
          if (reason.check()) return null;
          return { lines: wallet(`Remove ${m.name} from ${D.G.name}`, `Message: guild membership kick${grants === "revoke" ? "; permission revoke on object" : ""}`, `Signer: ${actor()}'s key`),
            onApprove: () => {
              close(() => result.node);
              st.members = st.members.filter((x) => x !== m); draw();
              result.say(salt ? D.removeLands(owner ? "" : actor(), grants === "revoke") : `${m.name} removed from ${D.G.name} · read back at block N`, [el("p", { class: "hint" }, `${m.name} gets your reason as a separate in-game message: the remove transaction carries none. `, pageLink(`See what ${m.name} sees`, "#guild/removed"))]);
            } };
        } })];
      function redraw() { dec.update({ cells: cells() }); setAnswers(dec, answers()); }
      dec.region.addEventListener("dashed", () => reason.check());
      setAnswers(dec, answers());
      return [reason.node, firstLink("Raise the join minimum first", "#guild/officer-settings"), dec.node];
    } });
  }

  // ---- invite (L8 3, 3a, 3c)
  function openInvite(opener) {
    walkDialog({ title: "Invite a player", opener, build: (close) => {
      const slot = el("div", {});
      const pick = picker({ label: "Name or player ID", items: D.INVITE_PICK, noun: "player", onChoose: (x) => drawFor(x) });
      function drawFor(x) {
        const who = D.INVITE_PICK.find((p) => p.value === x.value);
        const dec = decision({ label: "Invite", q: `Invite ${who.value} (${who.id}) to ${D.G.name}?`, cells: { costs: "Free", takes: `An invite, waiting for ${who.value} to accept`, others: `${who.value} sees your guild and who invited them`, undo: "Cancel the invite" },
          answers: [notNow(close), who.member ? { label: "Invite", signs: true, unavailable: `${who.value} · ${who.id} is already a member` }
            : demoAnswer("Invite", { walk: () => ({ lines: wallet(`Invite ${who.value} (${who.id}) to ${D.G.name}`, "Message: guild membership invite", `Signer: ${actor()}'s key`),
              onApprove: () => { close(() => result.node); st.invites.push(who.value); draw(); result.say(`Invite sent to ${who.value} · ${who.id} · read back at block N · waiting for ${who.value}`); } }) })] });
        fill(slot, dec.node);
      }
      return [el("p", { class: "hint" }, "Type to find a player: Fenw, or Saltglass."), pick.node, slot, el("p", { class: "hint" }, "On accepting they join at rank 101 on North Ring; the join minimum is not checked.")];
    } });
  }

  draw();
  main.append(sui(backLink("Back to your guild", "#guild/members"), demoFrame(`${D.G.name}: members and requests, as an officer sees them`,
    walkNav("#guild/officer"),
    el("p", {}, "Your Lab player is a member, so it can't approve, remove or invite. This walkthrough shows how an owner or an officer does, on a sample guild; every answer opens the walkthrough wallet, which signs nothing."),
    viewerSwitch({ value: st.viewer, items: VIEWER_ITEMS, onChange: (v) => { st.viewer = v; st.review = null; result.clear(); draw(); } }),
    body)));
}

// ================================================================ #guild/officer-settings
function renderOfficerSettings(main) {
  const st = { requests: "with permission", entry: 101, owner: "Marrow" };
  const result = resultSlot();
  const body = el("div", {});
  function draw() {
    const rows = D.JOIN_ROWS.map((r) => {
      const now = r.edit === "requests" ? st.requests : r.edit === "entry" ? String(st.entry) : r.now;
      const edit = r.edit === "requests" ? dialogButton("Edit", (b) => openRequests(b), { danger: true, name: "Edit requests, opens a destructive decision" })
        : r.edit === "entry" ? dialogButton("Edit", (b) => openEntry(b), { name: "Edit entry rank, opens a decision" }) : "";
      return [r.name, now, r.exc || "none", edit];
    });
    fill(body, 
      el("p", { class: "part-headline" }, st.owner === "Marrow" ? "Guild settings" : `Guild settings · ${st.owner} is the owner`),
      result.node,
      el("section", { class: "part-card", "aria-labelledby": "gos-join" }, el("h3", { id: "gos-join", class: "part-card-head" }, "Join rules"), el("p", {}, D.JOIN_COMMON, " Two of them can be tried here."),
        dataTable({ caption: "Join rules", cols: ["setting", "now", "exception", "change"], rows })),
      el("p", { class: "hint" }, "The minimum only gates direct joins. Requests and invites never check it. Name rules are guild text that structs.ai keeps; the chain checks only a name's form."),
      el("section", { class: "part-card", "aria-labelledby": "gos-own" }, el("h3", { id: "gos-own", class: "part-card-head" }, "Ownership"),
        st.owner === "Marrow"
          ? [el("p", {}, `You own ${D.G.name}. Brannoc's direct admin means Brannoc could take it without you.`), el("ul", { class: "part-links" }, el("li", {}, pageLink("Review Brannoc's admin grant", "#guild/officer-ranks"))),
            el("div", { class: "part-answers" }, dialogButton(`Hand over ${D.G.name}`, (b) => openHandover(b), { danger: true }))]
          : el("p", {}, `${st.owner} owns ${D.G.name}. You stay a member at rank 1, and it still reaches invite, approve, remove, spend the guild vault, mint, allocate guild power, names and connect players on North Ring.`)),
    );
  }
  function openRequests(opener) {
    walkDialog({ title: "Who can approve requests", opener, build: (close) => {
      let v = st.requests === "any member" ? "member" : st.requests === "closed" ? "closed" : "permissioned";
      const start = v;
      const r = radios({ legend: "Who approves", items: D.WHO_APPROVES, value: v, onChange: (x) => { v = x; redraw(); } });
      const dec = decision({ label: "Requests", q: "Change who approves requests?", kind: "grant", kids: [r.node], answers: [] });
      const view = () => v === "member" ? { q: "Let any member approve requests?", cells: D.ANY_MEMBER_CELLS, kind: "destructive" } : v === "closed" ? { q: "Close requests?", cells: D.CLOSED_CELLS, kind: "destructive" } : { q: "Change who approves requests?", cells: null, kind: "grant" };
      const answers = () => [notNow(close, "Keep who approves"),
        v === start ? { label: "Review and sign", signs: true, danger: true, keepLabel: true, unavailable: "choose another rule first" }
          : demoAnswer("Review and sign", { danger: true, keepLabel: true, walk: () => ({ lines: wallet(v === "member" ? "Let any member approve requests" : "Close requests", "Message: guild update join infusion minimum bypass by request", "Signer: Marrow's key"),
            onApprove: () => { st.requests = v === "member" ? "any member" : "closed"; close(() => result.node); draw(); result.say(v === "member" ? "Any member can approve requests now · read back at block N" : "Requests are closed now · read back at block N"); } }) })];
      function redraw() { const w = view(); dec.opts.kind = w.kind; dec.update({ q: w.q, cells: w.cells || undefined }); setAnswers(dec, answers()); }
      setAnswers(dec, answers());
      return [el("p", {}, D.DIRECT_OPEN), dec.node];
    } });
  }
  function openEntry(opener) {
    walkDialog({ title: "Change the entry rank", opener, build: (close) => {
      const f = field({ label: "New entry rank", value: String(st.entry + 1), required: true, inputmode: "numeric", hint: "a whole number; not better than your own rank, 1", validate: (x) => (!/^\d+$/.test(x) || Number(x) < 2 ? "A whole number from 2 up: not better than your own rank, 1." : Number(x) === st.entry ? `The entry rank is already ${st.entry}.` : ""), onInput: () => redraw() });
      const to = () => Number(f.value()) || st.entry + 1;
      const dec = decision({ label: "Entry rank", q: `Make newcomers join at rank ${to()}?`, kind: "policy", cells: D.entryCells(to()), kids: [], answers: [] });
      const answers = () => [notNow(close), demoAnswer("Review and sign", { keepLabel: true, unavailable: f.problem(false), walk: () => {
        if (f.check()) return null;
        const n = to();
        return { lines: wallet(`Make newcomers join at rank ${n}`, "Message: guild update entry rank", "Signer: Marrow's key"),
          onApprove: () => { st.entry = n; close(() => result.node); draw(); result.say(`Entry rank ${n} · newcomers join at ${n}; your ${D.G.members} members keep their ranks · read back at block N`); } };
      } })];
      function redraw() { dec.update({ q: `Make newcomers join at rank ${to()}?`, cells: D.entryCells(to()) }); setAnswers(dec, answers()); }
      setAnswers(dec, answers());
      return [el("div", { class: "part-row" }, el("span", { class: "part-row-label" }, "Entry rank now "), el("span", {}, String(st.entry))), f.node, dec.node, el("p", { class: "hint" }, "Needs ownership or a direct admin grant. A policy, so Not now is recommended.")];
    } });
  }
  function openHandover(opener) {
    walkDialog({ title: `Hand over ${D.G.name}`, opener, build: (close) => {
      const slot = el("div", {});
      const pick = picker({ label: "New owner", items: D.OWNER_PICK, noun: "player", hint: "any existing player", onChoose: (x) => drawFor(x.value) });
      slot.append(el("div", { class: "part-answers" }, button("Not now", { onClick: () => close() }), button("Hand over", { reason: "choose the new owner first", name: "Hand over, unavailable" })));
      function drawFor(who) {
        const bran = who === "Brannoc";
        const dec = decision({ label: "Transfer ownership", q: `Make ${who} (${bran ? "1-12" : "1-640"}) the owner of ${D.G.name}?`, kind: "destructive",
          warn: bran ? `${D.BRANNOC_ADMIN} As owner, Brannoc can set your rank to 3 or worse and then remove you; nothing you set before handing over prevents that.` : `${who} is in no guild: as owner they decide ranks and settings, and can set your rank and then remove you.`,
          cells: bran ? D.HANDOVER_CELLS : { ...D.HANDOVER_CELLS, takes: [`${who} gets every permission on the guild`, D.HANDOVER_CELLS.takes[1]], undo: `Only ${who}, or another direct admin, can hand it back` },
          answers: [notNow(close, "Keep it"), demoAnswer("Review and sign", { danger: true, keepLabel: true, walk: () => ({ lines: wallet(`Make ${who} the owner of ${D.G.name}`, "Message: guild update owner id", "Signer: Marrow's key"),
            onApprove: () => { st.owner = who; close(() => result.node); draw(); result.say(`${who} owns ${D.G.name} · you are rank 1 · read back at block N`, [el("ul", { class: "part-links" }, el("li", {}, pageLink("See members", "#guild/officer")))]); } }) })] });
        fill(slot, bran ? el("p", {}, D.BRANNOC_ADMIN) : null, bran ? el("ul", { class: "part-links" }, el("li", {}, pageLink("Review Brannoc's admin grant", "#guild/officer-ranks"))) : null, dec.node);
      }
      return [pick.node, slot];
    } });
  }
  draw();
  main.append(sui(backLink("Back to your guild", "#guild/settings"), demoFrame(`${D.G.name}: settings, as its owner changes them`,
    walkNav("#guild/officer-settings"),
    el("p", {}, "You are Marrow, the owner. Changing join rules needs ownership, a direct grant, or a rank given that right; the entry rank and handing over need ownership or direct admin. Every answer opens the walkthrough wallet, which signs nothing."),
    body)));
}

// ================================================================ #guild/removed (L8 12)
function renderRemoved(main) {
  const R = D.REMOVED;
  const status = resultSlot();
  const askBtn = dialogButton(`Ask ${R.reviewer} for a review`, (b) => walkDialog({ title: `Ask ${R.reviewer} for a review`, opener: b, build: (close) => {
    const msg = field({ label: "Message", value: R.ask, hint: "sending signs nothing" });
    return [el("div", { class: "part-row" }, el("span", { class: "part-row-label" }, "To "), el("span", {}, `${R.reviewer} · rank 2 · can invite you back`)), msg.node,
      el("div", { class: "part-answers" }, button("Not now", { mod: "primary", onClick: () => close() }), button(`Send to ${R.reviewer}`, { onClick: () => { close(() => askBtn); status.polite(`Sent to ${R.reviewer} · signs nothing`); } }))];
  } }));
  const rejoin = dialogButton("Rejoin now", (b) => walkDialog({ title: `Rejoin ${D.G.name}?`, opener: b, build: (close) => {
    const dec = decision({ label: "Join", q: `Join ${D.G.name} at rank 101?`, cells: R.rejoinCells,
      answers: [notNow(close), demoAnswer("Join", { walk: () => ({ lines: wallet(`Join ${D.G.name}`, "Message: guild membership join", "Signer: Saltglass's key"),
        onApprove: () => { close(() => status.node); status.say(`You joined ${D.G.name} at rank 101 on North Ring · read back at block N`); } }) })] });
    return [el("p", {}, "Anyone may join directly while the minimum is 0."), dec.node];
  } }));
  main.append(sui(backLink("Back to your guild", "#guild/members"), demoFrame("as Saltglass, removed from the guild",
    walkNav("#guild/removed"),
    el("p", { class: "part-headline" }, `You were removed from ${D.G.name}`),
    status.node,
    card(`Message from ${R.by}`, [el("p", {}, el("strong", {}, `Removed by ${R.by}`), ` · ${R.role}`), el("p", {}, `Reason: ${R.reason}.`), el("div", { class: "part-answers" }, askBtn), el("p", {}, `${R.reviewer} can invite you back.`)]),
    el("div", { class: "part-answers" }, rejoin),
    el("p", {}, "Direct join is open at 0 Alpha."),
    el("p", { class: "hint" }, `The reason arrived as a message: the remove transaction carries none. ${R.reviewer} is the best-ranked member with membership rights who did not act (rank 2; ranks 1–5 hold it), and invites are With permission. Asking signs nothing.`))));
}

// ================================================================ #guild/officer-ranks (L9)
function renderOfficerRanks(main) {
  const st = { viewer: "owner", grants: D.DIRECT_GRANTS.map((g) => ({ ...g })), slots: Object.fromEntries(D.RANK_TABS.flatMap((t) => t.rows.map((r) => [r[3], r[2]]))), sales: null };
  const result = resultSlot();
  const body = el("div", {});
  const owner = () => st.viewer === "owner";
  const slotText = (n) => (n ? (n === 1 ? "1" : `1–${n}`) : "none");

  function draw() {
    const can = owner();
    fill(body, 
      el("p", { class: "part-headline" }, `Ranks · rank sales ${st.sales ? "on" : "off"}`),
      result.node,
      el("p", {}, "Lower number = more trust: 1 is the top, 101 the entry rank."),
      dataTable({ caption: `Ranks in use · ${D.G.members} members`, cols: ["rank", "members", "can"], rows: D.LADDER.map((r) => [r[0], String(r[1]), r[2]]) }),
      can ? stateBlock("info", "You own the guild: every permission, by ownership, whatever your rank.")
        : stateBlock("info", "You can see these; changing them needs ownership or a direct admin grant, and no rank gives that."),
      card(`Rank sales · ${st.sales ? "on" : "off"}`, [el("p", {}, st.sales || "Setup prices each rank, lists what it can do, and warns before power or vault rights go on sale."), can ? el("div", { class: "part-answers" }, dialogButton("Set up rank sales", (b) => openSales(b))) : null]),
      el("div", { class: "part-answers" }, dialogButton("Change a rank", (b) => openChangeRank(b)), dialogButton("Moderate a name", (b) => openModerate(b))),
      el("h3", { class: "part-card-head" }, "What each rank can do"),
      tabs(D.RANK_TABS.map((t) => ({ label: t.label, render: () => [
        dataTable({ caption: `On ${t.on}`, cols: can ? ["permission", "ranks", "act"] : ["permission", "ranks"],
          rows: t.rows.map((r) => [r[0], slotText(st.slots[r[3]]), ...(can ? [dialogButton("Edit", (b) => openSlot(t, r, b), { name: `Edit who can ${r[0].replace(/ \(.*\)$/, "").toLowerCase()}, opens a decision` })] : [])]) }),
        can ? null : el("p", {}, "You can see these; changing them needs ownership or a direct admin grant")] })), { label: "Objects with a rank register" }),
      el("p", { class: "hint" }, "Admin · never by rank. One slot per permission: every member whose rank number is at or below it holds it, so a range always starts at rank 1."),
      el("h3", { class: "part-card-head", id: "gor-direct", tabindex: "-1" }, "Direct grants on the guild"),
      dataTable({ caption: "Direct grants · bits read from the chain · granted by, from Guild Stack 2 min ago", cols: can ? ["player", "grant", "granted by", "act"] : ["player", "grant", "granted by"],
        rows: st.grants.map((g) => [`${g.who} ${g.id}`, g.grant, g.by, ...(can ? [dialogButton("Revoke", (b) => openRevokeGrant(g, b), { danger: true, name: `Revoke ${g.who}'s grant, opens a destructive decision` })] : [])]) }),
      st.grants.some((g) => g.who === "Brannoc") ? el("p", {}, D.BRANNOC_CAN) : null,
      can ? el("div", { class: "part-answers" }, dialogButton("Grant to a player", (b) => openGrant(b))) : el("p", {}, "You can see these; changing them needs ownership or a direct admin grant"),
    );
  }
  function landed(close, text) { close(() => result.node); draw(); result.say(text); }

  function openChangeRank(opener) {
    walkDialog({ title: "Change a member's rank", opener, build: (close) => {
      if (!owner()) return [el("p", {}, "Change Saltglass's rank"), el("div", { class: "part-answers" }, button("Not now", { mod: "primary", onClick: () => close() }), button("Review and sign", { reason: D.CHANGE_RANK.officerWhy, name: "Review and sign, unavailable" })),
        el("ul", { class: "part-links" }, el("li", {}, el("a", { class: "part-link", href: "#gor-direct", onclick: (e) => { e.preventDefault(); close(() => document.getElementById("gor-direct")); } }, "See who holds admin", el("span", { "aria-hidden": "true" }, "\u00a0→"))))];
      const pick = picker({ label: "Member", items: D.CHANGE_RANK.pick, noun: "member", hint: `any of the ${D.G.members} members` });
      const f = field({ label: "New rank", value: "5", required: true, inputmode: "numeric", hint: "a whole number from 1 to 101; lower numbers rank higher", validate: (v) => (!/^\d+$/.test(v) || Number(v) < 1 || Number(v) > 101 ? "A whole number from 1 to 101." : Number(v) === 12 ? "Saltglass is already rank 12." : ""), onInput: () => redraw() });
      const dec = decision({ label: "Rank", q: "Move Saltglass from rank 12 to rank 5?", kind: "grant", cells: D.CHANGE_RANK.cells, answers: [] });
      const answers = () => [notNow(close, "Keep 12"), demoAnswer("Review and sign", { keepLabel: true, unavailable: f.problem(false), walk: () => {
        if (f.check()) return null;
        return { lines: wallet(`Move Saltglass to rank ${f.value()}`, "Message: player update guild rank", "Signer: Marrow's key"), onApprove: () => landed(close, `Saltglass is rank ${f.value()} · read back at block N`) };
      } })];
      function redraw() { const n = Number(f.value()) || 5; dec.update({ q: `Move Saltglass from rank 12 to rank ${n}?`, cells: n === 5 ? D.CHANGE_RANK.cells : { ...D.CHANGE_RANK.cells, takes: `Saltglass moves to rank ${n} and holds what rank ${n} reaches`, others: [`Guild log: Marrow moved Saltglass to rank ${n}; Saltglass is told`] } }); setAnswers(dec, answers()); }
      setAnswers(dec, answers());
      return [pick.node, f.node, dec.node, el("p", { class: "hint" }, "Needs ownership or a direct admin grant; a rank never counts. No ceiling: an admin can set any rank, their own included.")];
    } });
  }
  function openSlot(t, r, opener) {
    const key = r[3], from = st.slots[key], data = D.RANK_EDITS[key];
    walkDialog({ title: `${r[0].replace(/ \(.*\)$/, "")} · a rank permission`, opener, build: (close) => {
      let mode = "up";
      const what = data?.what || r[0].replace(/ \(.*\)$/, "").toLowerCase();
      const f = field({ label: "Up to rank", value: String(data?.to || Math.max(1, from || 1)), inputmode: "numeric", hint: "a whole number from 1 to 101; lower numbers rank higher", validate: (v) => (!/^\d+$/.test(v) || Number(v) < 1 || Number(v) > 101 ? "A whole number from 1 to 101." : Number(v) === from ? `Ranks ${slotText(from)} already hold it.` : ""), onInput: () => redraw() });
      const who = radios({ legend: "Who holds it", items: [{ label: "Ranks up to the rank below", value: "up" }, { label: "No rank · revokes it from every rank", value: "none" }], value: "up", onChange: (v) => { mode = v; f.node.hidden = v === "none"; redraw(); } });
      const view = () => {
        if (mode === "none") return { q: `Take ${what} away from every rank?`, cells: { costs: "Free", takes: `Up to rank: ${slotText(from)} → none`, others: [`Members who held it by rank lose it; direct grants keep it`, `Guild log: Marrow took ${what} away from every rank`], undo: `Set Up to rank back to ranks ${slotText(from)}` }, warn: null, danger: true };
        const n = Number(f.value()) || from || 1;
        const more = data && n === data.to ? data.more : `Ranks ${slotText(n)} can ${what}`;
        return { q: `Let ranks ${slotText(n)} ${what}?`, cells: { costs: "Free", takes: `Up to rank: ${slotText(from)} → ${slotText(n)}`, others: [more, `Guild log: Marrow let ranks ${slotText(n)} ${what}`], undo: `Set Up to rank back to ${from ? `ranks ${slotText(from)}` : "none"}` }, warn: data && n === data.to ? data.warn || null : null, danger: false };
      };
      const dec = decision({ label: "Rank permission", q: view().q, kind: "grant", warn: view().warn, cells: view().cells, kids: [who.node, f.node], answers: [] });
      const answers = () => [notNow(close), demoAnswer("Review and sign", { danger: view().danger, keepLabel: true, unavailable: mode === "up" ? f.problem(false) : (from ? "" : "no rank holds it now"), walk: () => {
        if (mode === "up" && f.check()) return null;
        const n = mode === "none" ? 0 : Number(f.value());
        return { lines: wallet(mode === "none" ? `Take ${what} away from every rank on ${t.on}` : `Let ranks ${slotText(n)} ${what} on ${t.on}`, `Message: permission guild rank ${mode === "none" ? "revoke" : "set"}`, "Signer: Marrow's key"),
          onApprove: () => { st.slots[key] = n; landed(close, n ? `Ranks ${slotText(n)} can ${what} · read back at block N` : `No rank can ${what} now · read back at block N`); } };
      } })];
      function redraw() { const w = view(); dec.opts.kind = w.danger ? "destructive" : "grant"; dec.update({ q: w.q, cells: w.cells, warn: w.warn }); setAnswers(dec, answers()); }
      setAnswers(dec, answers());
      return [el("div", { class: "part-row" }, el("span", { class: "part-row-label" }, "Permission "), el("span", {}, r[0])), el("p", {}, "Needs ownership or a direct admin grant; you can only give what you hold."), dec.node];
    } });
  }
  function openRevokeGrant(g, opener) {
    walkDialog({ title: `Revoke ${g.who}'s direct ${g.who === "Brannoc" ? "admin" : "grant"}`, opener, build: (close) => {
      const cells = g.who === "Brannoc" ? D.REVOKE_ADMIN_CELLS : { costs: "Free", takes: `${g.who}'s direct grant on the guild: ${g.grant}`, others: [`Until this lands, ${g.who} keeps it`, `Guild log: Marrow took away ${g.who}'s direct grant; ${g.who} is told`], undo: "Grant it again" };
      const dec = decision({ label: "Revoke grant", q: g.who === "Brannoc" ? `Take away Brannoc's direct admin grant on ${D.G.name}?` : `Take away ${g.who}'s direct grant on ${D.G.name}?`, kind: "destructive", cells,
        answers: [notNow(close, "Keep it"), demoAnswer("Review and sign", { danger: true, keepLabel: true, walk: () => ({ lines: wallet(`Revoke ${g.who}'s direct grant on ${D.G.name}`, "Message: permission revoke on object", "Signer: Marrow's key"),
          onApprove: () => { st.grants = st.grants.filter((x) => x !== g); landed(close, `${g.who}'s direct grant is gone · read back at block N`); } }) })] });
      return [dec.node];
    } });
  }
  function openGrant(opener) {
    walkDialog({ title: "Grant a permission to a player", opener, build: (close) => {
      const pick = picker({ label: "Player", items: [{ label: "Corrow · 1-230 · rank 8 · Tidewright Union", value: "Corrow" }], noun: "player" });
      let picked = ["membership"];
      const c = checks({ legend: "Permissions to grant on the guild", items: [{ label: "Invite, approve, remove", value: "membership", checked: true }, { label: "Spend the guild vault", value: "vault" }, { label: "Mint tokens", value: "mint", unavailable: "tick Spend the guild vault first: minting also spends it" }], onChange: (v) => { picked = v; redraw(); } });
      const dec = decision({ label: "Grant", q: "Let Corrow (1-230) invite, approve and remove members of Tidewright Union?", kind: "grant", cells: D.GRANT_CELLS, answers: [] });
      const words = () => picked.map((p) => ({ membership: "invite, approve and remove", vault: "spend the guild vault" }[p])).join(", and ");
      const answers = () => [notNow(close), demoAnswer("Review and sign", { keepLabel: true, unavailable: picked.length ? "" : "tick a permission first", walk: () => ({ lines: wallet(`Let Corrow ${words()}`, "Message: permission grant on object", "Signer: Marrow's key"),
        onApprove: () => { st.grants.push({ who: "Corrow", id: "1-230", grant: picked.join(" + "), by: `${picked[0]}: Marrow, block N` }); landed(close, `Corrow can ${words()} · read back at block N`); } }) })];
      function redraw() { dec.update({ q: picked.length ? `Let Corrow (1-230) ${words()}?` : "Grant Corrow (1-230) a permission?", cells: picked.includes("vault") ? { ...D.GRANT_CELLS, others: ["Corrow can send the guild vault's 150 Alpha and 3,000 tokens to any vault; only the receiver can send it back", ...D.GRANT_CELLS.others.slice(1)] } : D.GRANT_CELLS }); setAnswers(dec, answers()); }
      setAnswers(dec, answers());
      return [pick.node, c.node, dec.node, el("p", { class: "hint" }, "Needs ownership or a direct admin grant, and you can only grant bits you hold.")];
    } });
  }
  function openModerate(opener) {
    walkDialog({ title: "Moderate a member's name", opener, build: (close) => {
      let rule = null, shownName = false;
      const name = field({ label: "New name", required: true, emptyError: "Required: type a new name", onInput: () => redraw() });
      const reason = field({ label: "Reason", required: true, emptyError: "Required: write a reason", hint: `sent to ${D.MODERATE.subject} as a message; the guild log shows who acted, on whom, what changed and the block, never the reason`, onInput: () => redraw() });
      const r = radios({ legend: "Rule it breaks", items: D.RULES, value: null, onChange: (v) => { rule = v; if (!reason.value()) reason.input.value = `Your name breaks the guild name rule: ${v.toLowerCase()}`; redraw(); } });
      const hidden = disclosure("The hidden name", [el("p", {}, D.MODERATE.hidden)], { onToggle: (o) => { if (o) shownName = true; redraw(); } });
      const dec = decision({ label: "Name", q: `Change ${D.MODERATE.subject}'s name?`, kind: "later", cells: { costs: "Free", takes: `Player 1-344's name becomes the new name, until they rename`, others: ["The chain records that you changed it (ugc_moderated)", "Guild log: Marrow changed player 1-344's name; player 1-344 gets your reason as a message"], undo: "They can rename themself" }, kids: [r.node], answers: [] });
      const missing = () => [!name.value() ? "type a new name" : "", !reason.value() ? "write a reason" : "", !shownName ? "show the name" : "", !rule ? "choose the rule it breaks" : ""].filter(Boolean);
      const answers = () => [notNow(close), demoAnswer("Change the name", { keepLabel: true, unavailable: missing().length ? `Required: ${missing().join(", ")}` : "", walk: () => ({ lines: wallet(`Change player 1-344's name to ${name.value()}`, "Message: player update name", "Signer: Marrow's key"),
        onApprove: () => landed(close, `Player 1-344 is now ${name.value()} · read back at block N`) }) })];
      function redraw() { const n = name.value(); dec.update({ q: n ? `Change ${D.MODERATE.subject}'s name to ${n}?` : `Change ${D.MODERATE.subject}'s name?` }); setAnswers(dec, answers()); }
      dec.region.addEventListener("dashed", () => { name.check(); reason.check(); });
      setAnswers(dec, answers());
      return [el("div", { class: "part-row" }, el("span", { class: "part-row-label" }, "Member "), el("span", {}, D.MODERATE.who)), hidden, name.node, reason.node, dec.node,
        el("p", { class: "hint" }, "Needs Edit names and pictures, which ranks 1–10 hold. Nothing is recommended: judge the name first.")];
    } });
  }
  function openSales(opener) {
    walkDialog({ title: "Set up rank sales", opener, build: (close) => {
      let join = "members";
      const best = field({ label: "Best rank on sale", value: "5", inputmode: "numeric", hint: "any rank from 1 to 100; lower is more trusted", validate: (v) => (!/^\d+$/.test(v) || Number(v) < 1 || Number(v) > 100 ? "A whole number from 1 to 100." : ""), onInput: () => redraw() });
      const base = field({ label: "Base price", value: "1", unit: "Tidewright tokens", required: true, emptyError: "enter a base price", hint: "the first rank up from 101", validate: (v) => (!/^\d+(\.\d+)?$/.test(v) ? "A number of tokens, 0 or more." : ""), onInput: () => redraw() });
      const step = field({ label: "Step", value: "0.1", unit: "Tidewright tokens", hint: "added to each rank after that", validate: (v) => (!/^\d+(\.\d+)?$/.test(v) ? "A number of tokens, 0 or more." : ""), onInput: () => redraw() });
      const who = radios({ legend: "Who can buy", items: [{ label: "Members only", value: "members" }, { label: "Members, and non-members joining by buying a rank", value: "join" }], value: "members", onChange: (v) => { join = v; redraw(); } });
      const priceList = el("ul", { class: "part-list" });
      const nums = () => ({ b: Number(best.value()) || 5, base: Number(base.value() || 0), step: Number(step.value() || 0) });
      const price = (rank) => rankPrice({ entry: 101, rank, base: nums().base, step: nums().step });
      const t = (x) => x.toLocaleString("en-US", { maximumFractionDigits: 2 });
      const view = () => {
        const { b } = nums(), top = price(b);
        return { q: join === "join" ? `Sell ranks ${b}–100, and let non-members join by buying a rank?` : `Sell ranks ${b}–100 to members, rank ${b} for ${t(top)} tokens?`,
          warn: join === "join" ? `Any player who owns no guild can join at rank 101 for nothing, skipping requests, invites and the join minimum, or buy straight in at rank ${b} for ${t(top)} tokens.` : top === 0 ? `Every rank on sale is free: rank ${b} costs 0 tokens. The chain accepts this.` : `Rank ${b} on sale reaches ${D.SALE_BANDS.find((x) => b >= x[0] && b <= x[1])?.[2] || "what its rank reaches"}.`,
          cells: { costs: "Free", takes: `Ranks ${b}–100 go on sale: rank 100 costs ${t(price(100))} token${price(100) === 1 ? "" : "s"} from 101, rank ${b} costs ${t(top)} tokens; payments go to the guild vault`,
            others: [b <= 5 ? `Every buyer at rank ${b} can remove members at ranks ${b + 1}–101 and resize or delete the guild's allocations, including the 10,000 W to North Ring that powers 24 players${join === "join" ? "" : "; non-members can't buy their way in"}` : `Buyers reach what ranks ${b}–100 hold`, `Guild log: Marrow put ranks ${b}–100 on sale${join === "join" ? ", open to non-members" : ""}; every member is told ranks are on sale`],
            undo: join === "join" ? "Set Who can buy to Members only and the best rank to 0, in one message; players who joined stay members until removed; payments are not refunded" : "Set the best rank on sale to 0 to stop; payments are not refunded" } };
      };
      const dec = decision({ label: "Rank sales", ...view(), kind: "policy", kids: [who.node], answers: [] });
      const answers = () => [notNow(close), demoAnswer("Review and sign", { keepLabel: true, unavailable: best.problem(false) || base.problem(true) || step.problem(false), walk: () => {
        if (best.check() || base.check() || step.check()) return null;
        const { b } = nums();
        return { lines: wallet(`Sell ranks ${b}–100${join === "join" ? ", open to non-members" : " to members"}`, "Message: guild update rank purchase", "Signer: Marrow's key"),
          onApprove: () => { st.sales = `Ranks ${b} to 100 are on sale to ${join === "join" ? "members and non-members" : "members"}: rank ${b} for ${t(price(b))} tokens from 101.`; landed(close, `Ranks ${b}–100 are on sale · read back at block N`); } };
      } })];
      function drawPrices() {
        const { b } = nums();
        fill(priceList, ...D.SALE_BANDS.filter((x) => x[1] >= b).map(([lo, hi, can]) => { const l = Math.max(lo, b); return el("li", {}, `${l === hi ? `Rank ${l}` : `Ranks ${l}–${hi}`} · ${l === hi ? t(price(l)) : `${t(price(hi))}–${t(price(l))}`} tokens · ${can}`); }));
      }
      function redraw() { drawPrices(); dec.update(view()); setAnswers(dec, answers()); }
      drawPrices(); setAnswers(dec, answers());
      return [best.node, base.node, step.node, el("p", { class: "part-caption" }, "What each rank on sale can do · price from rank 101"), priceList, dec.node,
        el("p", { class: "hint" }, "Needs ownership or a direct admin grant. Prices come from the chain's curve: the nth rank up from 101 costs the base plus (n − 1) steps. Members can't buy 101, which they already hold.")];
    } });
  }
  draw();
  main.append(sui(backLink("Back to your guild", "#guild/ranks"), demoFrame(`${D.G.name}: ranks, as its owner or an officer sees them`,
    walkNav("#guild/officer-ranks"),
    el("p", {}, "Changing a rank, a rank permission, a direct grant or rank sales needs ownership or a direct admin grant. This walkthrough draws those acts on a sample guild; every answer opens the walkthrough wallet, which signs nothing."),
    viewerSwitch({ value: st.viewer, items: VIEWER_ITEMS, onChange: (v) => { st.viewer = v; result.clear(); draw(); } }),
    body)));
}

export function registerGuildDemo() {
  page("guild", "officer", "Members and requests · walkthrough", renderOfficer);
  page("guild", "officer-settings", "Settings · walkthrough", renderOfficerSettings);
  page("guild", "removed", "As a removed member · walkthrough", renderRemoved);
  page("guild", "officer-ranks", "Ranks · walkthrough", renderOfficerRanks);
}
export { GUILD_DEMO_PAGES } from "./demo-pages.js";
