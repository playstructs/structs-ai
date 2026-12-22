// L3 Newcomer: #start, a practice planet (frames 1–6), and #start/join, the consent before a
// player is made (frames 7–9).
//
// The practice planet runs in this browser only: no key, no chain, nothing saved. Its numbers
// are the chain's own (25 + 50 + 500 + 500 = 1,075 W, facts F.power.*), but the clocks are a
// toy, and the band says so. The rule is learned by playing, then named.
//
// #start/join is live. It serves a browser whose guest player was turned off or failed
// (chain/guest.js makes one on a first visit). A browser with no Lab key is asked first ("Make your own player…?")
// and nothing is made, signed or sent until it answers yes (chain/consent.js). A browser that
// already holds a key is never asked: it carries on as before. Only the guild that runs the
// Guild API (beta.playstructs.com) signs players up from the Lab; the directory says who else
// exists, and when that guild can't be read, the page says no guild is taking players.

import { art } from "../ui/art.js";
import { el, fmt, CONFIG, apiData, loadAccount, labName } from "../core.js";
import { card, stateBlock, button } from "../ui/sui.js";
import { field, radios, meter } from "../ui/form.js";
import { decision } from "../ui/decision.js";
import { signTextSheet } from "../ui/sign.js";
import { practiceFrame } from "../ui/demo.js";
import { page, pageLink, backLink } from "../ui/nav.js";
import { HOST } from "../host.js";
import { consentGate, nameProblem, signupGuilds } from "../chain/consent.js";
import { setAnswers } from "./demo-kit.js";
const fill = (n, ...kids) => n.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));

const sui = (...kids) => el("div", { class: "sui-scope newcomer" }, ...kids);
const clock = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.ceil(Math.max(0, s)) % 60).padStart(2, "0")}`;

// ---------------------------------------------------------------- practice (frames 1–6)
const P = { frame: "front", tries: [], from: "", timer: null, paused: false, speed: "slow", raider: 60, raid: 90, home: 0, ore: 0, relaunched: false };
function stopClock() { clearInterval(P.timer); P.timer = null; }
const OUTCOME = {
  stayed: "The raider fired at your Command Ship and left with nothing",
  stayedAtCairn: "You took 2 ore, and lost 1",
  tooLate: "Too late: the raider took your 1 stored ore",
  cameHome: "You came home in time · your 1 ore is safe",
};
const TRY_WORDS = { stayed: "Stayed home · raider left with nothing", stayedAtCairn: "Stayed at Cairn · took 2, lost 1", tooLate: "Raided · came home too late", cameHome: "Raided · came home in time" };

/** The practice band: one frame at a time; focus moves to its heading. */
export function renderStart(main) {
  const body = el("div", {});
  const frame = practiceFrame("your practice planet, in this browser only, with no chain", body);
  main.append(sui(frame));
  function heading(text) { return el("h3", { class: "part-headline", tabindex: "-1" }, text); }
  // Drawn like the situation board: what flies on top, what stands on the ground below.
  function scene(label, state, sky = [1], ground = []) {
    const row = (tile, ids) => el("div", { class: `newcomer-tile is-${tile}` }, ids.map((id) => el("img", { src: art(id), alt: "", width: "96", height: "96" })));
    return el("div", { class: "watch-scene newcomer-scene", role: "img", "aria-label": state ? `${label} · ${state}` : label },
      el("div", { class: "newcomer-tiles", "aria-hidden": "true" }, row("space", sky), row("land", ground)),
      el("p", { class: "watch-scene-state" }, label), state ? el("p", { class: "hint" }, state) : null);
  }
  function go(f, from = "") { stopClock(); P.frame = f; if (from) P.from = from; draw(true); }
  function tick(fn) { stopClock(); P.timer = setInterval(() => { if (!main.isConnected) return stopClock(); if (!P.paused) fn(); }, 1000); }
  function pause(label = "Pause") {
    const b = button(P.paused ? "Resume" : label, { onClick: () => { P.paused = !P.paused; b.querySelector("span").textContent = P.paused ? "Resume" : label; status.textContent = P.paused ? "Paused" : ""; } });
    const status = el("span", { class: "part-why", role: "status" });
    return el("span", { class: "part-btn-wrap" }, b, status);
  }
  function exits() {
    const has = !!loadAccount();
    return el("ul", { class: "part-links" },
      el("li", {}, pageLink("Watch a season", "#watch/standings")),
      el("li", {}, pageLink("I'm an agent", "/AGENTS")),
      el("li", {}, has ? pageLink("Your planet", "#planet") : pageLink("Make your own player", "#start/join")));
  }
  function draw(focus = false) {
    const f = P.frame;
    let h;
    if (f === "front") {
      fill(body, h = heading("Your practice planet"), scene("Your Command Ship over an empty planet", "Command Ship online · fleet home"),
        el("div", { class: "part-answers" }, button("Build an Extractor", { mod: "primary", cls: "is-rec", onClick: () => { P.left = 12; go("mining"); } })),
        el("p", {}, "An Extractor mines ore from your planet."), exits());
    } else if (f === "mining") {
      const line = el("p", { role: "status" }, `Calm hours run fast: ore lands in ${clock(P.left)}`);
      fill(body, h = heading("Mining your first ore"),
        card("Practice clock", [line, el("p", { class: "hint" }, "Seventeen hours pass in seconds, so nobody waits. When danger comes, you choose its speed."), pause()]),
        scene("Planet: Extractor mining", "Command Ship online · fleet home", [1], [14]));
      tick(() => { P.left--; line.textContent = `Calm hours run fast: ore lands in ${clock(P.left)}`; if (P.left <= 0) { P.ore = 1; go("refine"); } });
    } else if (f === "refine") {
      fill(body, h = heading("Refine your ore"), scene("Planet: 1 ore stored", "Command Ship online · fleet home", [1], [14]),
        card("Lesson card", [el("p", {}, "A raid can take stored ore, never Alpha Matter. Refining turns ore into Alpha."),
          el("p", {}, "Each building is a struct and draws power, counted in watts (W). The meter sets your draw against your capacity, the power you have: with a Refinery, 1,075 of 1,100 W, so one more struct won't fit.")]),
        el("div", { class: "part-answers" }, button("Build a Refinery", { mod: "primary", cls: "is-rec", onClick: () => go("choice") })),
        meter({ label: "Draw against capacity", used: 1075, cap: 1100 }),
        el("p", { class: "hint" }, "You 25 + Command Ship 50 + Ore Extractor 500 + Ore Refinery 500 = 1,075 W: the chain's own numbers."));
    } else if (f === "choice") {
      fill(body, h = heading("Cairn, next door, has its gate open"), scene("Next door: Cairn · gate open · 2 ore", "", [], [14]), scene("Your planet: ore refining", "Command Ship online · fleet home", [1], [14, 15]),
        el("p", { id: "l3cost" }, "Raid Cairn now: while your fleet is away, your own planet is open to raids."),
        el("div", { class: "part-answers" },
          button("Raid Cairn now", { describedby: "l3cost", onClick: () => { Object.assign(P, { raider: 60, raid: 90, home: 0, homing: false, paused: false }); go("raid"); } }),
          button("Stay home", { onClick: () => { P.tries.push(TRY_WORDS.stayed); go("stayed", "stayed"); } })));
    } else if (f === "stayed") {
      fill(body, h = heading(OUTCOME.stayed), scene("Raider in orbit · your gate shut", "", [1, 3], [14, 15]),
        el("p", {}, "It can't finish while your Command Ship is online and your fleet is home."),
        el("ul", { class: "part-links" }, el("li", {}, el("a", { class: "part-link", href: "#start", onclick: (e) => { e.preventDefault(); go("rule"); } }, "See the rule", el("span", { "aria-hidden": "true" }, " →")))),
        el("div", { class: "part-answers" }, button("Rewind to the choice", { onClick: () => go("choice") })));
    } else if (f === "raid") {
      const clocks = el("p", { role: "status", "aria-live": "polite" });
      const say = () => { clocks.textContent = P.homing ? `Raider on you: ${clock(P.raider)} · your fleet lands home in ${clock(P.home)}` : `Raider on you: ${clock(P.raider)} · your raid on Cairn: ${clock(P.raid)}`; };
      const speed = radios({ legend: "Speed during the raid", items: [{ label: "Slow", value: "slow" }, { label: "Normal", value: "normal" }], value: P.speed, onChange: (v) => { P.speed = v; } });
      fill(body, h = heading("A raider is at your planet"),
        el("p", { role: "alert" }, "Your planet is open to raids: your fleet is away at Cairn."),
        card("Practice clock", [speed.node, pause()]), clocks,
        el("p", { role: "status" }, "Mining and refining are paused while the raider is here"),
        el("p", {}, "The raider finishes first: staying costs your 1 stored ore."),
        el("p", {}, "Coming home is quick and free: it lands in about 6 seconds and ends your raid on Cairn."),
        el("div", { class: "part-answers part-answers-stack" },
          button("Bring your fleet home", { onClick: (e) => { if (P.homing) return; P.homing = true; P.home = 6; e.currentTarget.setAttribute("aria-disabled", "true"); say(); } }),
          button("Stay at Cairn", { onClick: () => { P.tries.push(TRY_WORDS.stayedAtCairn); go("stayedAtCairn", "stayedAtCairn"); } })));
      say();
      // Practice clocks: Slow runs the raid at 2 practice seconds a second, Normal at 5. Coming
      // home takes 6 real seconds whatever the speed; the raider on you finishes before your raid.
      tick(() => {
        P.raider -= P.speed === "slow" ? 2 : 5;
        if (P.homing) P.home -= 1; else P.raid -= P.speed === "slow" ? 2 : 5;
        if (P.raider <= 0) { P.tries.push(TRY_WORDS.tooLate); return go("tooLate", "tooLate"); }
        if (P.homing && P.home <= 0) { P.tries.push(TRY_WORDS.cameHome); return go("rule", "cameHome"); }
        return say();
      });
    } else if (f === "stayedAtCairn" || f === "tooLate") {
      fill(body, h = heading(OUTCOME[f]),
        el("p", {}, f === "tooLate" ? "Stored ore is all a raid can take." : "The raider finished first, while your fleet was away, so it took your stored ore. When your raid on Cairn finished, it flew your fleet home."),
        el("ul", { class: "part-links" }, el("li", {}, el("a", { class: "part-link", href: "#start", onclick: (e) => { e.preventDefault(); go("rule"); } }, "See the rule", el("span", { "aria-hidden": "true" }, " →")))),
        el("div", { class: "part-answers" }, button("Rewind to the choice", { onClick: () => go("choice") })));
    } else if (f === "rule") {
      const live = el("p", { class: "part-status is-late", role: "status" });
      fill(body, h = heading("The rule: your gate is shut while your Command Ship is online and your fleet is home"),
        el("p", {}, OUTCOME[P.from] || OUTCOME.cameHome),
        P.from === "stayed" ? null : el("p", {}, "Mining and refining paused while the raider was here. When a raid ends, relaunch them."),
        el("div", { class: "part-answers" },
          P.from === "stayed" ? null : button("Relaunch mining and refining", { mod: P.relaunched ? "secondary" : "primary", cls: P.relaunched ? "" : "is-rec", onClick: () => { P.relaunched = true; draw(); const l = body.querySelector(".part-status.is-late"); if (l) l.textContent = "Extractor and Refinery running again · ore in 0:12"; body.querySelector("a.is-rec")?.focus(); } }),
          el("a", { class: `part-link ${P.relaunched || P.from === "stayed" ? "is-rec" : ""}`.trim(), href: "#start/join" }, "Keep going", el("span", { "aria-hidden": "true" }, " →")),
          button("Rewind to the choice", { onClick: () => go("choice") })),
        live,
        el("p", { class: "part-caption", id: "l3tries" }, "Your tries"), el("ul", { class: "part-list", "aria-labelledby": "l3tries" }, P.tries.map((t) => el("li", {}, t))),
        el("p", { class: "hint" }, "The same rule on chain: ", el("a", { href: "#codex/raids" }, "Raids, in the Codex"), "."));
    }
    if (focus && h) h.focus();
  }
  draw();
}

// ---------------------------------------------------------------- consent (frames 7–9)
const storageWorks = () => { try { const k = "structs-lab-probe-v1"; localStorage.setItem(k, "1"); localStorage.removeItem(k); return true; } catch { return false; } };
async function hostGuild() {
  try { const r = await fetch(CONFIG.guildApi + "/guild/this", { credentials: "omit" }).then((x) => x.json()); return r?.data?.id ? r.data : null; } catch { return null; }
}

export async function renderJoin(main) {
  const box = sui();
  main.append(box);
  const a = loadAccount();
  if (a?.playerId) {
    box.append(el("h3", { class: "part-headline" }, "You have a player in the test game"),
      el("p", {}, `This browser already holds your Lab player, ${a.username || a.playerId} (${a.playerId}). Nothing to make.`), el("p", {}, pageLink("Your planet", "#planet")));
    return;
  }
  if (a) {
    box.append(el("h3", { class: "part-headline" }, "Your key is made"), el("p", {}, "Its join request was signed; the Lab is waiting for the chain to show your player. This page updates when it does."), el("p", {}, pageLink("Your planet", "#planet")));
    return;
  }
  if (!storageWorks()) return noWallet(box);
  const loading = stateBlock("loading", "Reading which guild signs players up…");
  box.append(loading);
  const [host, directory] = await Promise.all([hostGuild(), apiData("/guild/directory", { ttl: 300000 })]);
  loading.remove();
  const { offers, others } = signupGuilds(directory, host);
  if (!offers.length) return noGuild(box, main);
  drawForm(box, offers, others);
}

function noWallet(box) {
  const status = el("p", { class: "part-status is-late", role: "status" });
  const status2 = el("p", { class: "part-status is-late", role: "status" });
  box.append(el("h3", { class: "part-headline", tabindex: "-1" }, "No wallet on this device"),
    el("p", {}, "This browser won't keep a key (its storage is blocked or private), so the Lab can't make one here. Signing needs a browser wallet, or Structs Desktop, a free app for macOS, Windows and Linux: install it on a computer, then open the copied link there. No player was made. Practice is not saved; keep practising here."),
    el("p", {}, "Best done with a grown-up"),
    el("div", { class: "part-answers" }, button("Copy a link for my computer", { onClick: async () => { try { await navigator.clipboard.writeText(location.href); status.textContent = "Link copied: open it on a computer with a wallet"; } catch { status.textContent = `Copy this link: ${location.href}`; } } })), status,
    el("div", { class: "part-answers" }, button("I have a wallet now", { onClick: () => { if (storageWorks()) HOST.redraw(); else status2.textContent = "Still no wallet on this device"; } })), status2,
    el("ul", { class: "part-links" }, el("li", {}, pageLink("Keep practising", "#start"))),
    el("p", {}, el("a", { href: "/knowledge/infrastructure/structs-desktop" }, "Structs Desktop")));
}

function noGuild(box) {
  const status = el("p", { class: "part-status is-late", role: "status" });
  box.append(el("h3", { class: "part-headline", tabindex: "-1" }, "No guild is taking new players right now"),
    el("p", {}, "No player was made. Practice is not saved; keep practising here."),
    el("div", { class: "part-answers" }, button("Check again", { onClick: async () => { if (await hostGuild()) HOST.redraw(); else status.textContent = "Still no guild taking new players"; } })), status,
    el("ul", { class: "part-links" }, el("li", {}, pageLink("Keep practising", "#start"))));
}

function drawForm(box, offers, others) {
  let guild = null;
  const name = field({ label: "Player name", value: labName(), required: true, emptyError: "Required: type a player name", hint: "public; old names stay in the record", validate: (v) => (nameProblem(v) === "Required: type a player name" ? "" : nameProblem(v)) });
  const g = () => offers.find((x) => x.id === guild);
  const pick = radios({ legend: "Guild that signs you up", value: null, onChange: (v) => { guild = v; redraw(); },
    items: [...offers.map((o) => ({ label: `${o.name} · guild ${o.id}${o.members != null ? ` · ${fmt(o.members)} members` : ""}`, value: o.id })),
      ...others.slice(0, 4).map((o) => ({ label: `${o.name || o.guild_id} · guild ${o.guild_id} · ${fmt(o.members)} members`, value: o.guild_id, unavailable: "not offered here: the Lab signs players up only through the guild whose API it reads" }))] });
  const log = el("ul", { class: "log", id: "lab-log", "aria-live": "polite" });
  const have = el("div", {});
  const cap = el("h3", { class: "part-headline", tabindex: "-1" }, "Make your own player in the free test game");
  const cells = () => {
    const G = g();
    if (!G) return { costs: "Free: you sign a proof naming the guild; the guild sends it", takes: "You join the guild you choose as a new member, and your wallet key signs for this player", others: "A public player name; the people who run the guild can remove you or change your rank", undo: "You can rename. Leaving means joining or founding another guild." };
    return { costs: `Free: you sign a proof naming ${G.name}; the guild sends it`, takes: `${name.value() || "Your player"} joins ${G.name} · ${G.id} as a new member, on its shared power, and your new key in this browser signs for this player`,
      others: [`${G.name} sends the name you typed and picks your substation; you can rename later`, `A public player name; the people who run ${G.name} can remove you or change your rank`], undo: "You can rename. Leaving means joining or founding another guild." };
  };
  const q = () => (g() ? `Join ${g().name} and make your player in the test game?` : "Join a guild and make your player in the test game?");
  const unavailable = () => [nameProblem(name.value()) ? "type a player name" : "", g() ? "" : "choose a guild first"].filter(Boolean);
  const answers = () => [
    { label: "Not now", run: (d) => { cap.textContent = "Still practising · nothing was made"; d.landed("Nothing to sign. You can keep playing practice.", [{ label: "Back to the rule", href: "#start", back: true }]); d.track(1); name.node.remove(); } },
    { label: "Make my player", signs: true, keepLabel: true, unavailable: unavailable().length ? `Required: ${unavailable().join("; ")}` : "", run: (d, b) => make(d, b) },
  ];
  const dec = decision({ label: "Your own player · optional", q: q(), kind: "grant", steps: ["Choose", "Sign", "Make"], cells: cells(), kids: [pick.node], answers: answers() });
  dec.region.addEventListener("dashed", () => name.check());
  function redraw() { dec.update({ q: q(), cells: cells() }); setAnswers(dec, answers()); }
  name.input.addEventListener("input", () => redraw());

  async function make(d, b) {
    const G = g(), username = name.value();
    if (nameProblem(username)) { name.check(); return; }
    d.wait("Waiting for your wallet");
    try {
      const r = await consentGate({
        account: loadAccount(),
        ask: () => signTextSheet({ opener: b, signer: "Signer: your new key, made in this browser when you approve",
          lines: [`Join ${G.name} · ${G.id} and make your player`, `Signs: guild ${G.id}, your address and a one-time number · not a transaction`, `Unsigned · name ${username}: sent by ${G.name} with your join; your signature doesn't cover it`],
          text: `GUILD${G.id}ADDRESS<your new key's address>NONCE0` }),
        create: () => HOST.makePlayer({ username, log: (m) => log.append(el("li", {}, m)) }),
      });
      if (!r.asked) { d.late("This browser already holds a Lab key, so nothing new was made."); return; }
      if (!r.created) { d.rejected(); return; }
      const acc = r.account;
      if (!acc?.playerId) { d.late("Signed and sent. The chain doesn't show your player yet; this page keeps waiting if you reload."); return; }
      const h = await HOST.height?.();
      d.landed(`Made: your player is in the test game · read back at block ${h ? fmt(h) : "the latest"}`, [{ label: "Explore your first planet", href: "#planet" }]);
      cap.textContent = "You have a player in the test game";
      fill(have, el("p", { class: "part-caption", id: "l3have" }, "What you have now"), el("ul", { class: "part-list", "aria-labelledby": "l3have" },
        el("li", {}, `A player, ${acc.playerId}, with no planet yet`), el("li", {}, "A key in this browser that signs for it"), el("li", {}, `Membership of ${G.name} · ${G.id}, at its entry rank`)));
    } catch (e) {
      if (e.demo) { d.late(e.message); return; }
      d.refused(e.message || String(e), { step: 3 });
    }
  }

  box.append(cap,
    el("p", {}, "Your practice player is not kept. The test game is public: real moves, and Alpha with no money value."),
    el("p", {}, "Best done with a grown-up"),
    el("p", {}, "Making a player needs a browser wallet, or Structs Desktop on a computer. Here the Lab makes a test key in this browser for you, so there is nothing to install."),
    name.node,
    el("p", {}, "A guild is a team you join: the team signs you up, and the people who run it can remove you or change your rank."),
    dec.node, log, have,
    el("p", { class: "hint" }, "Only ", offers.map((o) => o.name).join(", "), ", which runs the Guild API this Lab reads, signs players up from here. To join another guild, see how it takes players in the ", el("a", { href: "/guilds/" }, "guild directory"), "."),
    el("p", {}, backLink("Back to practice", "#start")));
}

export function registerNewcomer() {
  page("start", "join", "Make your own player", renderJoin);
}
