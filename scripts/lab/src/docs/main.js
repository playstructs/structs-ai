// The docs pages' script: search, code blocks you can copy and run, the table of contents, and
// the visitor's own player. The page reads the same without it.
//
// This entry stays small. The chain, the signer and the tools load only after the page is drawn.

import { ACCOUNT_KEY, OFF_KEY, RETRY_KEY } from "../chain/guest.js";
import { ALWAYS_MINE, LCD, PLACEHOLDERS, readsIn } from "./read.js";

export function h(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return n;
}
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const article = $(".cx-article");

// ------------------------------------------------------------------ headings: links, and the rail's list
const heads = article ? $$("h2[id], h3[id]", article) : [];
for (const hd of article ? $$("h2[id], h3[id], h4[id]", article) : []) hd.append(h("a", { class: "cx-anchor", href: `#${hd.id}`, "aria-label": `Link to ${hd.textContent}` }, "#"));
const toc = $("[data-toc]");
if (toc && heads.length > 2) {
  const label = (hd) => hd.textContent.replace(/#$/, "");
  const shown = heads, long = heads.length > 16; // a long page lists the parts of the section you are in, and only those
  const items = shown.map((hd) => h("li", { class: hd.tagName === "H3" ? "is-sub" : "" }, h("a", { href: `#${hd.id}` }, label(hd))));
  toc.append(h("p", { class: "cx-toc-title" }, "On this page"), h("ol", {}, items));
  toc.hidden = false; toc.classList.toggle("is-long", long);
  // Narrow screens have no rail, so the same list opens under the breadcrumb: main headings only.
  const jump = $(".cx-jump");
  if (jump) { $("summary", jump).after(h("ol", {}, shown.filter((hd) => hd.tagName === "H2").map((hd) => h("li", {}, h("a", { href: `#${hd.id}` }, label(hd)))))); jump.addEventListener("click", (e) => { if (e.target.closest("a")) jump.open = false; }); }
  const links = new Map(items.map((li, i) => [shown[i], li.firstChild]));
  const spy = () => {
    let now = shown[0];
    for (const hd of shown) if (hd.getBoundingClientRect().top < 120) now = hd;
    for (const [hd, a] of links) { if (hd === now) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); }
    if (long) { let part = null, at = null; for (const hd of shown) { if (hd.tagName === "H2") part = hd; if (hd === now) at = part; } part = null; for (const [hd, a] of links) { if (hd.tagName === "H2") part = hd; a.parentNode.classList.toggle("is-near", part === at); } }
  };
  let due = false;
  addEventListener("scroll", () => { if (!due) { due = true; requestAnimationFrame(() => { due = false; spy(); }); } }, { passive: true });
  spy();
}
// Each topic in the front page's directory is a heading and a line of links: one grid cell.
for (const t of article ? $$(".cx-dir > h3", article) : []) { const c = h("section"); t.before(c); c.append(t); if (c.nextElementSibling?.tagName === "P") c.append(c.nextElementSibling); }
// A spec list pairs a label with a value; the value needs one box to line up in the grid.
for (const li of article ? $$(".cx-spec > li", article) : []) { const v = h("span"); while (li.childNodes.length > 1) v.append(li.childNodes[1]); if (v.firstChild?.nodeType === 3) v.firstChild.data = v.firstChild.data.replace(/^:\s*/, ""); li.append(v); }
for (const t of article ? $$("table", article) : []) { const w = h("div", { class: "cx-tablewrap", tabindex: "0", role: "region", "aria-label": "Table" }); t.replaceWith(w); w.append(t); const n = t.rows[0]?.cells.length || 0, cells = [...t.querySelectorAll("tbody td")];
  if (n > 7 && !t.classList.contains("by-row")) t.classList.add("is-wide");
  // Three to five columns of sentences cannot fit a phone side by side: there each row stacks, and names its cells.
  // A page can ask for it with {: .by-row } when the last column is the one that matters.
  else if (t.classList.contains("by-row") || n >= 3 && n <= 5 && cells.reduce((s, c) => s + c.textContent.length, 0) / (cells.length || 1) > 24) {
    const heads = [...t.rows[0].cells].map((c) => c.textContent.trim());
    t.classList.add("is-stack");
    // Name, type, meaning: the type sits beside the name, and the meaning needs no label.
    if (n === 3 && heads[1] === "Type") t.classList.add("is-typed");
    // More than three short fields read better side by side under the row's name than one to a line.
    if (n > 3 && t.classList.contains("by-row")) { t.classList.add("is-pairs"); const long = new Set(cells.filter((c) => c.textContent.length > 24).map((c) => c.cellIndex)); for (const c of cells) if (long.has(c.cellIndex)) c.classList.add("is-long"); }
    for (const c of cells) if (c.cellIndex) c.dataset.label = heads[c.cellIndex];
  }
  const more = () => w.classList.toggle("has-more", w.scrollWidth - w.clientWidth - w.scrollLeft > 8);
  w.addEventListener("scroll", more, { passive: true });
  new ResizeObserver(more).observe(w);
}
// IDs, flags and addresses never break in the middle: a flag cut at its dash reads as two. A long web
// address may break, after a slash. The break sits between the spans: Firefox ignores one inside them.
const nb = (x) => (x.length > 34 ? x : h("span", { class: x.length > 22 ? "nb is-long" : "nb" }, x));
const whole = (w) => {
  if (/^\s/.test(w)) return w;
  // A long name such as MsgStructDeactivateBatch breaks between its words.
  if (w.length > 18 && /^[a-z]+[A-Z]|^[A-Z][a-z]+[A-Z]/.test(w) && /^\w+$/.test(w)) return w.split(/(?<=[a-z])(?=[A-Z])/).flatMap((x, i) => [i ? document.createElement("wbr") : "", x]);
  if (w.includes("/")) return w.split(/(?<=\/)/).flatMap((x, i) => [i ? document.createElement("wbr") : "", nb(x)]);
  return nb(w);
};
for (const c of article ? $$("code", article) : []) {
  if (!c.closest("pre, .cx-tool") && !c.children.length && c.textContent.length > 4) c.replaceChildren(...c.textContent.split(/(\s+)/).filter(Boolean).flatMap(whole));
}
// Bring the current page into view inside the navigation only. scrollIntoView would move the whole
// page, and below 1240px the navigation sits under other things: a phone would open at the bottom.
const nav = $(".cx-nav"), hereLink = nav && $('a[aria-current="page"]', nav);
if (hereLink && nav.scrollHeight > nav.clientHeight) nav.scrollTop += hereLink.getBoundingClientRect().bottom - nav.getBoundingClientRect().bottom + nav.clientHeight / 2;

// ------------------------------------------------------------------ search
const opener = $("[data-search-open]");
let SEARCH = null;
const loadSearch = () => import("./search.js").then((m) => (SEARCH = m));
// If its script cannot load, the page that lists every page is the next best thing.
const search = (q) => (SEARCH ? SEARCH.openSearch(h, q) : loadSearch().then((m) => m.openSearch(h, q)).catch(() => { location.href = "/SITEMAP"; }));
if (opener) setTimeout(() => loadSearch().catch(() => {}), 300); // ready before the first "/", so no typing is lost
if (opener) { opener.hidden = false; opener.addEventListener("click", () => search()); }
addEventListener("keydown", (e) => {
  const typing = e.target.closest?.("input, textarea, select, [contenteditable]");
  if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) { e.preventDefault(); search(); }
});

// ------------------------------------------------------------------ copy
async function copy(button, text) {
  const was = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = "Copied"; } catch { button.textContent = "Press Ctrl or Cmd C"; }
  setTimeout(() => { button.textContent = was; }, 1600);
}
const md = $("[data-md]");
// Two sets of page tools: beside the breadcrumb on a wide screen, under the article on a phone.
for (const button of md ? $$("[data-copy-page]") : []) {
  button.hidden = false;
  button.addEventListener("click", async () => {
    // The resolved Markdown when the site has it (same origin); otherwise the page's own text.
    let text = "";
    if (md.getAttribute("href").startsWith("/")) text = await fetch(md.href).then((r) => (r.ok ? r.text() : "")).catch(() => "");
    copy(button, text || `${article.innerText}\n\nSource: ${location.href}`);
  });
}
// On a phone the sections scroll sideways: start with this one in view.
const door = $(".cx-doors [aria-current]"), doors = door?.parentElement;
if (doors && doors.scrollWidth > doors.clientWidth) doors.scrollLeft = door.offsetLeft - doors.offsetLeft - 24;

// ------------------------------------------------------------------ code blocks
const LANGS = { bash: "Shell", sh: "Shell", shell: "Shell", json: "JSON", javascript: "JavaScript", js: "JavaScript", typescript: "TypeScript", ts: "TypeScript", python: "Python", py: "Python", go: "Go", sql: "SQL", yaml: "YAML", toml: "TOML", html: "HTML", css: "CSS", http: "HTTP", rust: "Rust" };
const TIGHT = new Map(); // shell blocks whose comments may need a line of their own
const BLOCKS = [];
for (const pre of article ? $$("pre", article) : []) {
  if (pre.closest(".cx-code, .cx-tool")) continue;
  const outer = pre.closest(".highlighter-rouge") || pre;
  const lang = (outer.className.match(/language-(\w+)/) || [])[1];
  const code = $("code", pre) || pre;
  const bar = h("div", { class: "cx-code-bar" }, h("span", {}, (code.closest(".cx-ways") ? "Prompt" : LANGS[lang]) || (/^\s*(structsd|curl|scripts\/|git |npm )/m.test(code.textContent) ? "Shell" : "Text")));
  const box = h("div", { class: "cx-code" }, bar);
  outer.replaceWith(box);
  box.append(outer);
  const run = readsIn(code.textContent, {}).length ? h("button", { class: "is-run", type: "button", onclick: () => runBlock(box, code, run) }, "Run") : null;
  if (run) bar.append(run);
  bar.append(h("button", { type: "button", onclick: (e) => copy(e.currentTarget, code.textContent.replace(/\n$/, "")) }, "Copy"));
  BLOCKS.push(code);
  // Commands wrap instead of running out of sight, since what they act on comes last. Whole words
  // only: a flag must not break at its dash.
  if (/^\s*(#.*\n\s*)*(structsd|scripts\/|nohup|curl)/.test(code.textContent)) {
    box.classList.add("is-shell");
    const walk = document.createTreeWalker(code, NodeFilter.SHOW_TEXT), texts = [];
    while (walk.nextNode()) texts.push(walk.currentNode);
    for (const t of texts) if (/-\S/.test(t.data) && !/^\s*#/.test(t.data)) t.replaceWith(...t.data.split(/(\s+)/).filter(Boolean).map((w) => (/-/.test(w) && w.length < 40 ? h("span", { class: "nb" }, w) : w)));
    // Comments lined up to the right of their commands: where the lines do not fit, each goes under its own command.
    let tails = 0;
    for (const c of $$(".c1, .c", code)) {
      const at = document.createRange(); at.setStart(code, 0); at.setEndBefore(c);
      if (!at.toString().split("\n").pop().trim()) continue; // a comment that already has a line of its own
      c.classList.add("is-tail"); tails++;
      const next = c.nextSibling;
      if (next?.nodeType === 3 && next.data[0] === "\n") { next.splitText(1); next.replaceWith(h("span", { class: "is-nl" }, "\n")); }
    }
    if (tails) {
      const long = Math.max(...code.textContent.split("\n").map((l) => l.length));
      TIGHT.set(pre, () => box.classList.toggle("is-tight", long * parseFloat(getComputedStyle(code).fontSize) * 0.602 > pre.clientWidth - 28));
    }
  }
}
if (TIGHT.size) {
  const ro = new ResizeObserver((all) => { for (const e of all) TIGHT.get(e.target)?.(); });
  for (const p of TIGHT.keys()) ro.observe(p);
}
// TX_FLAGS is short for the usual flags: one press says which.
for (const code of BLOCKS) {
  const t = [...code.childNodes].find((n) => n.nodeType === 3 && n.data.includes(" TX_FLAGS "));
  if (t) { const rest = t.splitText(t.data.indexOf("TX_FLAGS")); rest.splitText(8); rest.replaceWith(h("a", { href: "/reference/commands/#how-to-read-a-command", title: "--from [key-name] --gas auto --gas-adjustment 1.5" }, "TX_FLAGS")); }
}
// A block that scrolls sideways can be reached and scrolled with the keyboard.
for (const code of BLOCKS) { const pre = code.closest("pre"); if (pre && pre.scrollWidth > pre.clientWidth) pre.tabIndex = 0; }
async function runBlock(box, code, button) {
  button.disabled = true;
  if (STATE === "making") { button.textContent = "Waiting for your player"; await READY; }
  button.textContent = "Reading";
  const reads = readsIn(code.textContent, ME || {}).slice(0, 4);
  const out = $(".cx-out", box) || box.appendChild(h("div", { class: "cx-out", role: "region", "aria-label": "Live result", "aria-live": "polite" }));
  out.replaceChildren();
  for (const r of reads) {
    if (r.missing.length) { out.append(h("p", {}, `${r.shown} needs a value for ${r.missing.map((m) => `[${m}]`).join(" and ")}. ${ME ? "Your player has none yet." : "It fills itself in once you have a player."}`)); continue; }
    try {
      const res = await fetch(r.url, { signal: AbortSignal.timeout(20000) });
      const body = await res.json().catch(() => null);
      if (/object not found/.test(body?.message || "")) { out.append(h("p", {}, r.shown, h("br"), "Nothing on the live network has this ID. IDs in examples are often made up. ", h("a", { href: "/help/" }, "Look up a real one"), ".")); continue; }
      const why = body?.message ? `: ${body.message}` : "";
      out.append(h("p", {}, r.shown, h("br"), "Read live from ", h("a", { href: r.url }, new URL(r.url, location.href).pathname)));
      out.append(h("pre", {}, h("code", {}, res.ok ? JSON.stringify((r.pick || []).reduce((v, k) => v?.[k], body) ?? body, null, 2) : `HTTP ${res.status}${why}`)));
    } catch (e) { out.append(h("p", {}, `${r.shown} did not answer (${e.message}). Try again in a moment.`)); }
  }
  button.disabled = false; button.textContent = "Run again";
}

/** Put the visitor's own values where the page says [player-id] and the like. */
function personalise(me) {
  const re = new RegExp(`\\[(${ALWAYS_MINE.join("|")})\\]`);
  // Not in signing commands: those use the reader's own key in a terminal, which is another player.
  const codes = [...BLOCKS.filter((c) => !/ TX_FLAGS |structsd tx |--from /.test(c.textContent)), ...$$("code", article).filter((c) => !c.closest("pre, .cx-tool"))];
  for (const code of codes) {
    for (let guard = 0, m; guard < 40 && (m = nextPlaceholder(code, re, me)); guard++) {
      const range = document.createRange();
      const [a, ao] = at(code, m.index), [b, bo] = at(code, m.index + m[0].length, true);
      range.setStart(a, ao); range.setEnd(b, bo);
      range.deleteContents();
      range.insertNode(h("span", { class: "cx-mine", title: `${m[0]}: yours`, "data-was": m[0] }, me[PLACEHOLDERS[m[1]]]));
    }
  }
}
function nextPlaceholder(code, re, me) {
  const text = code.textContent;
  for (const m of text.matchAll(new RegExp(re, "g"))) if (me[PLACEHOLDERS[m[1]]]) return m;
  return null;
}
/** The text node and offset at a character position (end positions stay in the node they close). */
function at(root, pos, end = false) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n, left = pos;
  while ((n = walk.nextNode())) { if (left < n.length || (end && left === n.length)) return [n, left]; left -= n.length; }
  return [root, root.childNodes.length];
}

// ------------------------------------------------------------------ your player
let STATE = "off", ME = null, SNAP = null;
let settle; const READY = new Promise((r) => { settle = r; });
const you = $("[data-you]"), words = $("[data-you-words]"), device = $("[data-device-body]"), gauges = $("[data-gauges]");
document.addEventListener("click", (e) => { if (you?.open && !you.contains(e.target)) you.open = false; });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && you?.open) { you.open = false; $("summary", you).focus(); } });
const ICON = (n) => h("img", { src: `/assets/sui/img/sui/icon/icon-${n}.png`, alt: "", width: "24", height: "24" });
const grams = (u) => `${(Number(u || 0) / 1e6).toLocaleString("en-US", { maximumFractionDigits: 2 })} g`;
const watts = (mw) => `${Math.floor(Number(mw || 0) / 1000).toLocaleString("en-US")} W`;

/** "550 / 1,100 W", in kW once the numbers are long. */
const powerOf = (load, cap) => (Math.max(load, cap) < 1e7 ? `${watts(load).replace(" W", "")} / ${watts(cap)}` : `${(load / 1e6).toLocaleString("en-US", { maximumFractionDigits: 1 })} / ${(cap / 1e6).toLocaleString("en-US", { maximumFractionDigits: 1 })} kW`);

function say(state, line, ...body) {
  STATE = state;
  document.documentElement.dataset.playerState = state;
  you.dataset.state = state;
  words.replaceChildren(...[].concat(line));
  if (state !== "ready") drawGauges(null);
  if (body.length) device.replaceChildren(...body.flat().filter(Boolean));
  API.state = state;
  document.dispatchEvent(new CustomEvent("structs:player", { detail: { state, player: ME?.playerId || null } }));
}
const note = (...t) => h("p", { class: "cx-device-note" }, ...t);
const act = (label, onclick, mod = "") => h("button", { class: `cx-btn ${mod}`, type: "button", onclick }, label);

function report(state, info = {}) {
  if (state === "making") {
    say("making", info.slow ? "Still making your player" : "Making your player", h("b", { class: "cx-device-name" }, info.slow ? "Still making your player" : "Making your player"),
      note(info.slow ? "The guild is busy. Your key is saved, so this finishes on a later page." : "A free guest player for these docs. A key is made in this browser and a guild signs it up. There is nothing for you to do."));
  } else if (state === "off") {
    say("off", "No player: turned off", h("b", { class: "cx-device-name" }, "No player"), note("You turned guest players off in this browser. Every page still reads the same."), act("Make one", again));
    settle(null);
  } else if (state === "failed" || info.why === "retry") {
    say("failed", "Your player could not be made yet", h("b", { class: "cx-device-name" }, "No player yet"), note("The guild that signs players up did not answer. These docs try again in ten minutes."), act("Try now", again));
    settle(null);
  } else if (info.why === "storage") {
    say("off", "Read-only: this browser keeps no storage", h("b", { class: "cx-device-name" }, "Read-only"), note("This browser won't keep a key, so no player was made. You can ", h("a", { href: "/join" }, "join from a terminal"), "."));
    settle(null);
  } else {
    say("off", "Read-only", h("b", { class: "cx-device-name" }, "Read-only"), note("No player was made here. Every page still reads the same."));
    settle(null);
  }
}
async function again() {
  localStorage.removeItem(OFF_KEY); localStorage.removeItem(RETRY_KEY);
  location.reload();
}

/** Read the player's whole position and draw it. */
async function refresh() {
  const state = await import("../state.js");
  state.chainOnly();
  const S = await state.refresh();
  if (!S) return null;
  SNAP = S;
  const P = S.player.Player;
  ME = { playerId: P.id, address: S.account.address, name: S.account.username || P.name || "", guildId: P.guildId, planetId: P.planetId || "", fleetId: P.fleetId || "", substationId: P.substationId || "", structId: S.fleet?.Fleet.commandStruct || "" };
  Object.assign(API, { player: ME.playerId, me: { ...ME } });
  document.documentElement.dataset.player = ME.playerId;
  const pw = state.powerNumbers();
  say("ready", [h("b", {}, ME.name || "Player"), " ", h("small", {}, ME.playerId)],
    h("b", { class: "cx-device-name" }, ME.name || `Player ${ME.playerId}`),
    note(`Player ${ME.playerId}${S.account.guildName ? `, ${S.account.guildName}` : ""}. ${ME.planetId ? `Planet ${ME.planetId}.` : "No planet yet."}`),
    ME.planetId ? h("a", { class: "cx-btn is-primary", href: "/lab/#planet" }, "Open Lab") : h("a", { class: "cx-btn is-primary", href: location.pathname.startsWith("/new/hour-1") ? "#your-planet" : "/new/hour-1#your-planet" }, "Explore"),
    whoMade());
  drawGauges({ load: pw.load, capacity: pw.capacity, ore: state.storedOre(), alpha: state.vaultUalpha() });
  return S;
}
/** What the network runs, asked once an hour. These pages describe the pinned release, and
 *  the network upgrades on its own day: until then, say so wherever it matters. */
const DOCS_V = $("[data-docs-version]")?.dataset.docsVersion || "";
const older = (a, b) => { const [x, y] = [a, b].map((v) => v.split(".").map(Number)); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };
const NETWORK = (async () => {
  try {
    const kept = JSON.parse(localStorage.getItem("structs-network-v1") || "null");
    if (kept && Date.now() - kept.at < 36e5) return kept.v;
    const v = (await (await fetch(`${LCD}/cosmos/base/tendermint/v1beta1/node_info`, { signal: AbortSignal.timeout(15000) })).json()).application_version.version.replace(/^v/, "");
    localStorage.setItem("structs-network-v1", JSON.stringify({ v, at: Date.now() }));
    return v;
  } catch { return ""; }
})();
let BEHIND = "";
NETWORK.then((v) => {
  if (!v || !DOCS_V) return;
  // Once the network has caught up, the notes for the old release are only in the way.
  if (!older(v, DOCS_V)) { for (const q of document.querySelectorAll(".cx-main blockquote")) if (/^\s*Is the network on v/.test(q.textContent)) q.hidden = true; return; }
  BEHIND = v; document.documentElement.dataset.network = "behind"; API.network = v;
  const c = $("[data-docs-version]"); c.replaceChildren(h("span", { class: "cx-wide" }, `Docs v${DOCS_V}, network `), h("span", { class: "cx-slim" }, "Net "), `v${v}`); c.classList.add("is-behind"); c.title = "The network has not upgraded yet. See what differs";
  if (gauges && !gauges.hidden) $("[data-window]", gauges)?.remove();
});
/** The HUD's readings. The day clock is the production window: it closes at midnight UTC for everyone. */
function drawGauges(g) {
  if (!gauges) return;
  const items = [];
  if (g) {
    const on = g.capacity >= g.load, full = g.capacity ? Math.min(1, g.load / g.capacity) : 1;
    items.push(h("li", { title: on ? "Power drawn, of the power you have" : "Your draw is over your capacity, so you are offline" }, ICON(on ? "energy" : "no-power"), pips(full, on ? (full > 0.9 ? "is-warn" : "") : "is-bad"), h("b", {}, powerOf(g.load, g.capacity))));
    // Ore and Alpha mean nothing before the first planet, so the bar says what to do instead.
    if (!ME?.planetId) items.unshift(h("li", {}, h("a", { class: "cx-step", href: location.pathname.startsWith("/new/hour-1") ? "#your-planet" : "/new/hour-1#your-planet" }, "Explore ", h("span", {}, "your first "), "planet")));
    else items.push(h("li", { class: "is-extra", title: "Stored ore: the one thing a raid can take" }, ICON("alpha-ore"), h("b", {}, String(g.ore)), " ore"),
      h("li", { class: "is-extra", title: "Alpha in your vault. A raid cannot take it" }, ICON("alpha-matter"), h("b", {}, grams(g.alpha))));
  }
  if (BEHIND) { gauges.replaceChildren(...items); gauges.hidden = !items.length; return; } // no daily windows there yet
  const clock = h("b", {});
  const tick = () => { const s = 86400 - Math.floor(Date.now() / 1000) % 86400; clock.textContent = `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}`; };
  tick(); clearInterval(drawGauges.timer); drawGauges.timer = setInterval(tick, 5000);
  items.push(h("li", { class: "is-extra", "data-window": "", title: "Time left in today's mining and refining window. It closes at midnight UTC" }, "Window closes in ", clock));
  gauges.replaceChildren(...items); gauges.hidden = false;
}
/** A level in ten whole blocks, as the game draws charge. */
export const pips = (share, mod = "", n = 10) => h("span", { class: `cx-pips ${mod}`, "aria-hidden": "true" }, Array.from({ length: n }, (_, i) => h("i", { class: i < Math.ceil(share * n - 0.001) ? "on" : "" })));
function whoMade() {
  const box = h("p", { class: "cx-device-note", style: "margin-top:12px" });
  const plain = () => box.replaceChildren("A free guest, made for you. Its key stays in this browser. ", h("a", { href: "/join#the-guest-player" }, "What is this?"), " ", h("a", { href: "#", role: "button", onclick: (e) => { e.preventDefault(); ask(); } }, "Forget it"));
  const ask = () => box.replaceChildren("Without its recovery phrase (Lab, System) it is gone for good, and no other is made here. ", h("a", { href: "#", role: "button", onclick: async (e) => { e.preventDefault(); (await import("../core.js")).forgetAccount(); location.reload(); } }, "Forget this player"), " ", h("a", { href: "#", role: "button", onclick: (e) => { e.preventDefault(); plain(); } }, "Keep it"));
  plain();
  return box;
}

/** For agents driving a browser: `await structsDocs.ready`, then `structsDocs.me` and `structsDocs.run("structsd query …")`. */
const API = window.structsDocs = {
  state: "off", player: null, me: null, ready: READY,
  refresh: () => refresh().then(() => API.me),
  search: async (q) => { const m = await import("./search.js"); return m.rank(await m.loadIndex(), q); },
  run: async (command) => {
    const r = readsIn(command, ME || {})[0];
    if (!r) throw new Error("Only structsd queries with a public REST route, and curl reads of the public API, run here. See /develop/docs-design-system.");
    if (r.missing.length) throw new Error(`No value for ${r.missing.join(", ")}`);
    const res = await fetch(r.url);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return res.json();
  },
};

// ------------------------------------------------------------------ live tools in the page
const TOOLS = article ? $$("[data-tool]", article) : [];
if (TOOLS.length) import("./tools.js").then((m) => { for (const t of TOOLS) m.mount(t, { h, LCD, me: () => ME, snap: () => SNAP, ready: READY, onChange: (fn) => document.addEventListener("structs:player", fn), refresh, watts, grams, state: () => STATE, behind: NETWORK.then(() => BEHIND), docs: DOCS_V }); });

// ------------------------------------------------------------------ start
async function start() {
  if (!you || !device) return settle(null);
  let known = null;
  try { known = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "null"); } catch { /* no storage */ }
  if (known?.playerId) say("making", `Reading player ${known.playerId}`, h("b", { class: "cx-device-name" }, known.username || `Player ${known.playerId}`), note("Reading your player from the chain."));
  const { startGuest } = await import("../guest-run.js");
  const account = await startGuest({ prefix: "Doc", report: (s, info) => { if (s !== "ready") report(s, info); } });
  if (!account) return undefined;
  try {
    await refresh();
    personalise(ME);
  } catch (e) {
    // A player exists; only the read failed. Say so, and keep the ID usable.
    ME = { playerId: account.playerId, address: account.address, guildId: account.guildId };
    Object.assign(API, { player: ME.playerId, me: { ...ME } });
    say("ready", `You are player ${account.playerId}`, h("b", { class: "cx-device-name" }, account.username || account.playerId), note(`The chain did not answer (${e.message}). Reload to read your player again.`));
    personalise(ME);
  }
  return settle(ME);
}
start().catch((e) => { report("failed", { error: e }); });
