// L4 Watch: #watch (raids to watch) and #watch/raid/<planet>/<fleet> (a battle report), read
// only and real. Raids come from the Guild API (/api/planet-raid/all, which needs the Lab's
// sign-in, and the public Sector Blitz battle list, which does not); a raid's events come from
// /api/planet-activity/planet/<id>, and from GRASS while the raid still runs. The replay steps
// through those recorded events only (chain/replay.js).
//
// Proving you flew the raid is real: the Lab key signs a short text in this browser (a
// signature, not a transaction), the signature is checked here, and the chain says whose fleet
// flew it. What comes after (the players' own words, Tell your side, Posted) has no backend in
// the Lab, so it is drawn as a walkthrough inside a sample frame and never posts anything.

import { el, fmt, CONFIG, lcdOr, apiData, loadAccount, walletFor, signText } from "../core.js";
import { Secp256k1, Secp256k1Signature, sha256 } from "@cosmjs/crypto";
import { fromHex } from "@cosmjs/encoding";
import { idLink, linkify, rawBlock } from "../ui/base.js";
import { dataTable, disclosure } from "../ui/region.js";
import { card, stateBlock, button } from "../ui/sui.js";
import { field, radios } from "../ui/form.js";
import { decision } from "../ui/decision.js";
import { signTextSheet } from "../ui/sign.js";
import { demoFrame, assertLive } from "../ui/demo.js";
import { demoAnswer } from "../ui/demosign.js";
import { page, pageLink, localNav, backLink } from "../ui/nav.js";
import { HOST } from "../host.js";
import { raidWindow, replaySteps, replayAt, summaryOf, proofText, detailOf, isStub, TERMINAL } from "../chain/replay.js";
import { setAnswers } from "./demo-kit.js";
const fill = (n, ...kids) => n.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));

const sui = (...kids) => el("div", { class: "sui-scope watch" }, ...kids);
export const WATCH_NAV = (cur) => localNav("Watch", [{ label: "Raids", href: "#watch" }, { label: "Standings", href: "#watch/standings" }], cur);
const RAID_WORDS = { initiated: "raider arrived", shieldsVulnerable: "shields down", ongoing: "shields restored", raidSuccessful: "raid succeeded", attackerDefeated: "raider defeated", attackerRetreated: "raider withdrew", demilitarized: "planet completed" };
const when = (t) => { if (!t) return ""; const d = new Date(String(t).replace(" ", "T").replace(/\+00$/, "Z")); return Number.isNaN(+d) ? String(t) : d.toLocaleString(); };
const signedIn = () => !!loadAccount()?.playerId;
const raidHref = (planet, fleet) => `#watch/raid/${planet}${fleet ? `/${fleet}` : ""}`;

// ---------------------------------------------------------------- #watch
export async function renderWatch(main) {
  const loading = stateBlock("loading", "Reading raids from Guild Stack…");
  main.append(sui(WATCH_NAV("#watch"), loading));
  const [raids, battles] = await Promise.all([
    signedIn() ? apiData("/planet-raid/all/page/1?limit=20", { ttl: 20000 }) : Promise.resolve(undefined),
    apiData("/public/sector-blitz/battles", { ttl: 15000 }),
  ]);
  loading.remove();
  const box = main.firstChild;
  const live = Array.isArray(battles?.data) ? battles.data : [];
  box.append(
    el("p", { class: "part-headline" }, "Watch a raid"),
    el("p", {}, "A battle report replays a raid's recorded events, step by step: who shot whom, what was countered, and what was taken. Pick a raid. Every row here is read from Guild Stack, which records the chain's events; none is made up."),
    card("Raids in contest sectors now", [
      live.length ? dataTable({ caption: `Running raids in sectors 44, 127 and 999 · ${fmt(live.length)} on the first page · public, read from Guild Stack`, cols: ["planet", "sector", "defender (side A)", "raider (side B)", ""],
        rows: live.map((b) => [idLink(b.planet_id), String(b.sector), el("span", {}, b.defender?.username || "no name", " ", b.defender?.player_id ? idLink(b.defender.player_id) : "", b.defender?.tag ? ` · ${b.defender.tag}` : ""),
          el("span", {}, b.attacker?.username || "no name", " ", b.attacker?.player_id ? idLink(b.attacker.player_id) : "", b.attacker?.tag ? ` · ${b.attacker.tag}` : ""), pageLink("Watch", raidHref(b.planet_id))]) })
        : stateBlock("empty", battles ? "No raid is running in the contest sectors right now." : "Guild Stack did not answer; running raids are unknown right now."),
    ]),
    card("Recent raids", [
      raids === undefined ? [stateBlock("info", "The full raid list comes from the Guild API, which reads only with a player's sign-in. You have no Lab player in this browser, so only the public list above shows."), el("p", {}, pageLink("Make your own player", "#start/join"))]
        : raids == null ? stateBlock("warning", "Guild Stack did not answer; recent raids are unknown right now.")
          : !raids.length ? stateBlock("empty", "Guild Stack lists no raids.")
            : dataTable({ caption: `Newest first · ${fmt(raids.length)} read from Guild Stack`, cols: ["planet", "raiding fleet", "outcome", "ore taken", "when", ""],
              rows: raids.map((r) => [idLink(r.planet_id), idLink(r.fleet_id), RAID_WORDS[r.status] || r.status, String(r.seized_ore ?? ""), when(r.updated_at), pageLink("Replay", raidHref(r.planet_id, r.fleet_id))]) }),
    ]),
    el("ul", { class: "part-links" }, el("li", {}, pageLink("Contest standings", "#watch/standings")), el("li", {}, pageLink("Raids in the Codex", "#codex/raids"))),
  );
}

// ---------------------------------------------------------------- the raid's recorded events
async function readEvents(planet, fleet) {
  const rows = [];
  let win = null;
  for (let p = 1; p <= 3; p++) {
    const page = await apiData(`/planet-activity/planet/${planet}/page/${p}`, { ttl: 20000 });
    if (!Array.isArray(page)) { if (p === 1) return null; break; }
    rows.push(...page);
    win = raidWindow(rows, { fleetId: fleet });
    if (win.complete || page.length < 100) break;
  }
  // A large event reaches the REST feed whole; a GRASS stub is fetched by its exact key.
  await Promise.all(win.rows.filter((r) => r.category === "struct_attack" && (isStub(r) || !detailOf(r))).map(async (r) => {
    const full = await apiData(`/planet-activity/planet/${planet}/event/${r.seq}?time=${encodeURIComponent(r.time)}`, { ttl: 600000 });
    if (full?.detail) { r.detail = full.detail; delete r.stub; }
  }));
  return { all: rows, win };
}

/** The fleet that raided a planet, when the link names only the planet: the newest raid_status row says. */
const fleetFrom = (rows) => { const r = [...(rows || [])].filter((x) => x.category === "raid_status").sort((a, b) => Number(b.seq) - Number(a.seq))[0]; const d = detailOf(r); return String(d?.fleet_id ?? d?.fleetId ?? ""); };

// ---------------------------------------------------------------- #watch/raid/<planet>/<fleet>
async function renderRaid(main, route) {
  const [planet, fleetArg = ""] = route.rest || [];
  const box = sui(WATCH_NAV("#watch"));
  main.append(box);
  if (!/^2-\d+$/.test(planet || "")) { box.append(stateBlock("warning", "That link names no planet. Pick a raid from the list."), el("p", {}, backLink("Back to raids", "#watch"))); return; }
  const title = el("h3", { class: "part-headline", id: "w-title", tabindex: "-1" }, `Raid on ${planet} · a replay of recorded events, not live`);
  box.append(title);
  if (!signedIn()) {
    box.append(stateBlock("info", "A raid's events come from the Guild API's planet activity, which reads only with a player's sign-in. You have no Lab player in this browser, so this replay can't be read here."),
      el("ul", { class: "part-links" }, el("li", {}, pageLink("Make your own player", "#start/join")), el("li", {}, backLink("Back to raids", "#watch"))));
    return;
  }
  const loading = stateBlock("loading", `Reading ${planet}'s recorded events from Guild Stack…`);
  box.append(loading);
  const ev = await readEvents(planet, fleetArg);
  loading.remove();
  if (!ev) { box.append(stateBlock("warning", "Guild Stack did not answer; this raid's events are unknown right now."), backLink("Back to raids", "#watch")); return; }
  const fleet = fleetArg || fleetFrom(ev.all);
  const win = fleetArg ? ev.win : raidWindow(ev.all, { fleetId: fleet });
  const [fleetRec, planetRec, raidList] = await Promise.all([fleet ? lcdOr(`/structs/fleet/${fleet}`) : null, lcdOr(`/structs/planet/${planet}`), apiData("/planet-raid/all/page/1?limit=50", { ttl: 20000 })]);
  const raider = fleetRec?.Fleet?.owner || "", defender = planetRec?.Planet?.owner || "";
  const raid = Array.isArray(raidList) ? raidList.find((r) => r.planet_id === planet && (!fleet || r.fleet_id === fleet)) : null;
  const state = { rows: win.rows, running: win.running, status: win.status || raid?.status || "", k: 0, timer: null };
  const steps = () => replaySteps(state.rows, { raider, fleetId: fleet, seized: raid?.seized_ore });
  if (state.running) title.textContent = `Raid on ${planet} · a replay of recorded events; the raid is still running`;

  box.append(el("p", { class: "hint" }, "Sides, not players: ", el("strong", {}, "A is the defender"), " (planet ", idLink(planet), defender ? el("span", {}, ", owned by ", idLink(defender)) : "", "), ", el("strong", {}, "B is the raider"), fleet ? el("span", {}, " (fleet ", idLink(fleet), raider ? el("span", {}, " of ", idLink(raider)) : "", ")") : "", ". Nothing is spoiled before you press Play."),
    ...(win.complete ? [] : [stateBlock("info", "The raid's start is older than the events read (300 at most), so the replay begins at the oldest one read.")]));

  // The scene, the replay controls and the feed.
  const scene = el("div", { class: "watch-scene", role: "img" });
  const range = el("input", { type: "range", min: "0", step: "1", class: "watch-range", "aria-label": "Replay" });
  const bBack = el("button", { type: "button", class: "sui-screen-btn sui-mod-secondary part-btn" }, "Back");
  const bPlay = el("button", { type: "button", class: "sui-screen-btn sui-mod-secondary part-btn" }, "Play");
  const bNext = el("button", { type: "button", class: "sui-screen-btn sui-mod-primary part-btn is-rec" }, "Next");
  const why = el("p", { class: "part-why watch-why", id: "w-why" });
  const where = el("p", { class: "part-status is-meta" });
  const feed = el("ol", { class: "part-list watch-feed", role: "log", "aria-live": "polite", "aria-label": "Kill feed" });
  const feedHead = el("p", { class: "part-caption" }, "Kill feed");
  const summarySlot = el("div", {});
  function stop() { clearInterval(state.timer); state.timer = null; bPlay.textContent = "Play"; }
  function draw(k, { announce = false } = {}) {
    const list = steps(), r = replayAt(list, k);
    state.k = r.k;
    range.max = String(r.n); range.value = String(r.k); range.setAttribute("aria-valuetext", `step ${r.k} of ${r.n}`);
    fill(scene, el("p", { class: "watch-scene-state" }, r.scene), el("p", { class: "watch-scene-sides" }, el("span", {}, "Side A · defender", r.lost.A ? ` · lost ${r.lost.A} HP` : ""), el("span", {}, "Side B · raider", r.lost.B ? ` · lost ${r.lost.B} HP` : "")));
    scene.setAttribute("aria-label", `Scene: ${r.scene}${r.lostWords ? `; ${r.lostWords}` : ""}`);
    const dash = (b, reason) => { if (reason) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled"); b.classList.toggle("is-unavailable", !!reason); b.setAttribute("aria-describedby", reason ? "w-why" : ""); };
    dash(bBack, r.back.reason); dash(bPlay, state.timer ? "" : r.play.reason);
    bNext.textContent = r.next.label;
    fill(why, [r.back.reason ? `Back: ${r.back.reason}` : "", !state.timer && r.play.reason ? `Play: ${r.play.reason}` : ""].filter(Boolean).join(" · "));
    const cur = r.feed[r.feed.length - 1];
    fill(where, `step ${r.k} of ${r.n}`, cur ? (cur.block ? ` · block ${fmt(cur.block)}` : cur.time ? ` · ${when(cur.time)}` : "") : "");
    feedHead.textContent = r.k === r.n && r.n ? "Kill feed" : r.k ? "Kill feed so far" : "Kill feed";
    // The feed is a log: stepping on adds one line; jumping redraws it.
    const li = (st) => el("li", {}, el("span", {}, st.line), st.structs.length ? el("span", { class: "hint" }, st.structs.map((id, i) => [i ? " · " : "", idLink(id)])) : null);
    if (r.k > 1 && state.shown === r.k - 1 && feed.dataset.n === String(r.k - 1)) feed.append(li(r.feed[r.k - 1]));
    else fill(feed, r.feed.length ? r.feed.map(li) : [el("li", {}, r.n ? "No shots yet · press Play" : "No recorded events for this raid in what was read")]);
    if (r.k === 0) feed.dataset.n = "0"; else feed.dataset.n = String(r.k);
    state.shown = r.k;
    if (state.sumN !== `${list.length}${state.running}`) state.sumN = `${list.length}${state.running}`; else return;
    fill(summarySlot, disclosure("Generated summary", [el("p", { class: "hint" }, "Written by the Lab from the recorded events, not by a player."), el("p", {}, summaryOf(list, { status: state.status, running: state.running }))]));
  }
  range.addEventListener("input", () => { stop(); draw(Number(range.value)); });
  bBack.addEventListener("click", () => { if (bBack.getAttribute("aria-disabled") === "true") return; stop(); draw(state.k - 1); });
  bNext.addEventListener("click", () => { stop(); const r = replayAt(steps(), state.k); draw(r.next.to); });
  bPlay.addEventListener("click", () => {
    if (state.timer) { stop(); draw(state.k); return; }
    if (bPlay.getAttribute("aria-disabled") === "true") return;
    bPlay.textContent = "Pause";
    state.timer = setInterval(() => { if (!main.isConnected) return stop(); const r = replayAt(steps(), state.k); if (r.atEnd) { stop(); draw(state.k); } else draw(state.k + 1); }, 1200);
    draw(state.k);
  });
  box.append(scene,
    el("div", { class: "part-card watch-replay", role: "group", "aria-labelledby": "w-replay" }, el("p", { class: "part-caption", id: "w-replay" }, "Replay"), range, el("div", { class: "watch-btns" }, bBack, bPlay, bNext), why, where),
    feedHead, feed);
  draw(0);

  // While the raid still runs, GRASS adds each new event to the end.
  if (state.running && HOST.listen) {
    const note = el("p", { class: "part-status is-late", role: "status" }, "Listening to GRASS for new events on this planet…");
    box.append(note);
    HOST.listen(`structs.planet.${planet}.*`, (d) => {
      if (!main.isConnected) return false;
      if (!d?.category || d.category === "block") return true;
      state.rows = [...state.rows, d];
      if (d.category === "raid_status" && TERMINAL.has(detailOf(d)?.status)) { state.running = false; state.status = detailOf(d).status; note.textContent = "The raid ended; GRASS reported it."; }
      draw(state.k);
      return state.running;
    }).catch((e) => { note.textContent = `GRASS did not connect (${e.message}); reload for newer events.`; });
  }

  // Words first: the players' own accounts. The Lab has no backend for them.
  box.append(card("Accounts", [
    stateBlock("empty", "No one has told their side yet. Player accounts have no backend in the Lab, so none can be read or posted here."),
    el("p", {}, pageLink("Flew this raid? Tell your side", `${raidHref(planet, fleet)}/prove`)),
    disclosure("How telling your side would work · a walkthrough", () => tellYourSide(loadAccount() || {})),
  ]), summarySlot);
  box.append(shareCard(planet), rawBlock("The recorded events", `GET /api/planet-activity/planet/${planet}/page/1`, { read: ev.all.length, seqs: ev.all.map((r) => Number(r.seq)), raid: state.rows }));
}

function shareCard(planet) {
  const status = el("p", { class: "part-status is-late", role: "status" });
  const alt = field({ label: "Alt text", value: `Raid on ${planet}: a replay of its recorded events`, hint: "prefilled from the report; edit it" });
  return card("Share the report", [
    alt.node,
    el("p", {}, pageLink("Standings · provisional until the final block", "#watch/standings")),
    el("div", { class: "part-answers" }, button("Copy link", { mod: "primary", cls: "is-rec", onClick: async () => { try { await navigator.clipboard.writeText(location.href); status.textContent = "Link copied"; } catch { status.textContent = `Copy this link: ${location.href}`; } } })),
    status,
  ]);
}

// ---------------------------------------------------------------- #watch/raid/<planet>/<fleet>/prove
async function renderProve(main, route) {
  const [planet, fleet] = route.rest || [];
  const back = raidHref(planet, fleet);
  const box = sui(WATCH_NAV("#watch"));
  main.append(box);
  const a = loadAccount();
  if (!a?.mnemonic) {
    box.append(el("h3", { class: "part-headline" }, "You can't post here as a guest"),
      el("p", {}, "Only the player who flew the raid can post. If that's you, make or open your player to tell your side."),
      el("ul", { class: "part-links" }, el("li", {}, backLink("Back to the report", back)), el("li", {}, pageLink("Make your own player", "#start/join"))));
    return;
  }
  const h = await lcdOr("/cosmos/base/tendermint/v1beta1/blocks/latest");
  const height = h?.block?.header?.height || "";
  const text = proofText({ chainId: CONFIG.chainId, planetId: planet, fleetId: fleet || "", address: a.address, height });
  const composer = el("div", {});
  box.append(el("h3", { class: "part-headline" }, "Prove you flew the raid"),
    el("p", {}, "Sign a short message with the key that flew it. A signature, not a transaction: nothing goes on chain."));
  const dec = decision({
    label: "Proof", q: "Sign to prove this key flew the raid?", kind: "signature", steps: ["Choose", "Sign", "Check"],
    cells: { costs: "Free: a signature, not a transaction", takes: "Nothing moves", others: "Readers see that this key flew the raid", undo: "Nothing to undo" },
    backTo: { label: "Back to the report", href: back, back: true },
    answers: [
      { label: "Not now", notnow: true, notnowText: "Nothing signed. You can read the report." },
      { label: "Sign the proof", signs: true, run: async (d, b) => { try {
        assertLive(d.region);
        d.wait("Waiting for your wallet");
        const ok = await signTextSheet({ summary: `Prove this key flew the raid on ${planet}`, opener: b, text,
          lines: [`Proves this key flew fleet ${fleet || "?"}'s raid on ${planet}`, "Signs: the chain, planet, fleet, your address and the block · not a transaction"] });
        if (!ok) return d.rejected();
        const sig = await signText(await walletFor(a), text);
        const [acc] = await (await walletFor(a)).getAccounts();
        const verified = await Secp256k1.verifySignature(Secp256k1Signature.fromFixedLength(fromHex(sig).slice(0, 64)), sha256(new TextEncoder().encode(text)), acc.pubkey);
        d.track(3);
        const f = fleet ? await lcdOr(`/structs/fleet/${fleet}`) : null;
        const owner = f?.Fleet?.owner || "";
        if (!verified) return d.refused("The signature did not check out in this browser. Nothing was posted.", { step: 3, recovery: [{ label: "Back to the report", href: back, back: true }] });
        if (!owner) return d.refused("The chain did not say whose fleet flew this raid, so the proof can't be checked. Nothing was posted.", { step: 3, recovery: [{ label: "Back to the report", href: back, back: true }] });
        if (owner !== a.playerId) return d.refused(`This key didn't fly the raid. You can read, not post. Fleet ${fleet} belongs to ${owner}; this key's player is ${a.playerId || "not made yet"}.`, { step: 3, recovery: [{ label: "Back to the report", href: back, back: true }] });
        d.landed(`Proved: this key's player, ${a.playerId}, owns fleet ${fleet} · signature checked in this browser · nothing went on chain`, [{ label: "Back to the report", href: back, back: true }]);
        fill(composer, tellYourSide(a));
        return null;
      } catch (e) { if (e.demo) return d.late(e.message); return d.refused(e.message || String(e)); } } },
    ],
  });
  box.append(dec.node, composer, el("p", { class: "hint" }, "The exact words signed: ", el("code", { class: "part-code" }, text)));
}

/** Tell your side and Posted: a walkthrough, since the Lab has nowhere to post. Nothing signs or posts. */
function tellYourSide(a) {
  let byline = "Player name";
  const words = field({ label: "Your words", required: true, emptyError: "Required: write your words", hint: "plain text; the wallet shows the exact words" });
  const pen = field({ label: "Pen name", value: "" });
  const penSlot = el("div", {});
  const by = radios({ legend: "Byline", items: ["Unnamed", "Pen name", "Player name"].map((x) => ({ label: x, value: x })), value: byline, onChange: (v) => { byline = v; fill(penSlot, v === "Pen name" ? pen.node : null); } });
  const posted = el("div", {});
  const answers = () => [
    { label: "Not now", notnow: true, notnowText: "Nothing signed or posted." },
    demoAnswer("Sign and post", {
      unavailable: words.value() ? "" : "Required: write your words",
      walk: () => {
        if (words.check()) return null;
        return { summary: "Sign and post your account", lines: ["Your account under the report", `Byline: ${byline}`, `Words: ${words.value()}`, "A signature, not a transaction"],
          onApprove: (dec) => { dec.landed(`Posted just now under your ${byline.toLowerCase()} · walkthrough: nothing was signed or posted`, []); fill(posted, card("Raider's account · walkthrough", [el("p", { class: "hint" }, `By ${byline === "Player name" ? a.username || "your player" : byline === "Pen name" ? pen.value() || "your pen name" : "an unnamed raider"} · not posted anywhere`), el("p", {}, words.value())])); } };
      },
    }),
  ];
  const dec = decision({ label: "Account", q: "Sign and post your account?", kind: "signature", steps: ["Choose", "Sign", "Post"],
    cells: { costs: "Free: a signature, not a transaction", takes: "Posts under the report", others: "Your words, public, under this byline", undo: "Edit or delete it from the post" }, answers: answers() });
  words.input.addEventListener("input", () => { const had = !!dec.region.querySelector(".is-unavailable"); if (had === !words.value()) return; setAnswers(dec, answers()); });
  dec.region.addEventListener("dashed", () => words.check());
  return demoFrame("Tell your side · posting has no backend in the Lab yet",
    el("h3", { class: "part-headline" }, "Tell your side of the raid"),
    by.node, el("p", { class: "hint" }, "Anyone can see which player's key signed this, whatever byline you choose"), penSlot, words.node, dec.node, posted);
}

export function registerWatch() {
  page("watch", "raid", "Battle report", (main, route) => ((route.rest || [])[2] === "prove" ? renderProve(main, { rest: [route.rest[0], route.rest[1]] }) : (route.rest || [])[1] === "prove" ? renderProve(main, { rest: [route.rest[0], ""] }) : renderRaid(main, route)));
}
