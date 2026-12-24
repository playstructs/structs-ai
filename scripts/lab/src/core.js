// Shared plumbing for the Lab: the account, the chain, the Guild API, signing, and
// the docs' own knowledge (rules, facts, error strings, plain words).
//
// Signing, encoding and signup follow structs-webapp (vendored codecs; see
// ../vendor/PROVENANCE.md). The browser talks to the chain, the guild's API and
// GRASS directly; there is no server of ours in between.

import schemas from "../vendor/structs.structs/message-schemas.json";
import { messagePayloadToWire } from "../vendor/MessagePayload.js";
import { MSG_CAP_TX, codespaceOf } from "./chain/tx.js";
import { wattsDown } from "./chain/power.js";
import { ACCOUNT_KEY, OFF_KEY } from "./chain/guest.js";

export * from "./chain/tx.js";

export { schemas };

// The signing stack (cosmjs, the curve, bip39, the generated codecs) is a chunk of its own,
// loaded the first time something signs or makes a key.
let SIGNER = null;
export const signer = () => (SIGNER ||= import("./signer.js"));

export const CONFIG = {
  guildApi: "https://beta.playstructs.com/api",
  lcd: "https://public.testnet.structs.network",
  grass: "wss://beta.playstructs.com:1443",
  chainId: "structstestnet-111",
  fee: { amount: [{ denom: "ualpha", amount: "0" }], gas: "20000000" }, // Structs free-gas path
  storageKey: ACCOUNT_KEY,
  seenKey: "structs-lab-seen-v1",
  flagsKey: "structs-lab-flags-v1",
  blockSeconds: 1.5, // December 2026; measured again on each visit (measureBlockSeconds)
};

// ------------------------------------------------------------------ DOM
export const $ = (sel, root = document) => root.querySelector(sel);
export const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k === "href" && tag === "a" && !String(v).startsWith("#")) { n.setAttribute("href", v); n.setAttribute("target", "_blank"); n.setAttribute("rel", "noopener"); } // docs open in a new tab, so autopilot keeps running
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return n;
};
export const pretty = (v) => JSON.stringify(v, null, 2);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const fmt = (n) => Number(n).toLocaleString("en-US");
/** mW as whole watts, rounded down (the chain counts milliwatts; screens never round up). Tested in test/power.test.mjs. */
export const watts = wattsDown;
/** Alpha in grams, exact to the micrograms the chain stores; tiny amounts stay in µg. */
export const grams = (ualpha) => {
  const n = Number(ualpha || 0);
  return n !== 0 && Math.abs(n) < 1000 ? `${fmt(n)} µg` : `${(n / 1e6).toLocaleString("en-US", { maximumFractionDigits: 6 })} g`;
};
export function duration(blocks) {
  const s = Math.max(0, Number(blocks)) * CONFIG.blockSeconds;
  if (s < 90) return `${Math.round(s)} s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  const one = (x) => String(Math.round(x * 10) / 10);
  if (s < 172800) return `${one(s / 3600)} h`;
  return `${one(s / 86400)} days`;
}
export function seconds(s) {
  if (!isFinite(s)) return "forever";
  if (s < 1) return "under a second";
  if (s < 90) return `${Math.round(s)} s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  if (s < 172800) return `${Math.round(s / 360) / 10} h`;
  if (s < 3.15e7) return `${Math.round(s / 8640) / 10} days`;
  return `${(s / 3.15e7).toExponential(1)} years`;
}

// ------------------------------------------------------------------ plain words
// One-line meanings, written in the docs' own words. Every dotted term in the Lab uses these.
export const GLOSSARY = {
  ore: "Raw material from mining. It sits on your planet and can be stolen in a raid until it is refined.",
  alpha: "Alpha Matter: refined ore, counted in grams (1 ore = 1 g). Kept in your vault, where raids cannot reach it.",
  vault: "Where your refined Alpha is kept. Raids cannot take it.",
  ualpha: "A millionth of a gram of Alpha (µg). The chain counts Alpha in these.",
  struct: "Anything you build: an extractor, a refinery, a ship. In the story, the Structs are machines, and you command them.",
  ambit: "One of four lanes a planet is fought in: space, air, land and water.",
  slot: "A place in an ambit where one struct can stand. Each ambit has four.",
  w: "Watts: the power a struct needs to stay online.",
  load: "The power your structs draw. If load passes capacity you go offline.",
  capacity: "The power you can supply: your own plus your share of your substation.",
  charge: "Shown as \"full\" once it is far above any action's cost. Blocks since your last action. A build needs at least 1, activating 2, moving a struct 3; any of these resets it to 0, and only one can happen per block. Moving a fleet needs none.",
  block: "One tick of the chain: a few seconds (the Lab measures it; see System).",
  raid: "Another player taking all of your unrefined ore. Nothing else can be taken.",
  fleet: "Your Command Ship and the ships with it. While it is away from home, your planet can be raided.",
  "command ship": "The lead ship of your fleet, 1 per player, and the only struct that can change ambit. While it is home and online, your planet cannot be raided.",
  shield: "A number that slows a raider's proof-of-work. It does not stop a raid on its own.",
  "proof-of-work": "A puzzle your browser solves to finish a build, a mine, a refine or a raid. A build or a raid gets easier the longer you wait.",
  difficulty: "How many tries a proof takes. For builds and raids it falls as the job ages.",
  nonce: "The number your browser changes on each try, looking for a proof.",
  range: "How slowly a proof's difficulty falls. Each kind of work has its own; it is not the difficulty itself.",
  age: "How many blocks have passed since a proof's clock started. Older means cheaper.",
  quest: "One suggested step in the first-hour path. You can skip any of them.",
  guild: "A team of players that shares power through substations.",
  rank: "Your standing in your guild, as a number. Lower is more senior; the guild sets what each rank may do.",
  substation: "A shared power source. Your guild connects you to one.",
  headroom: "Capacity minus load: the power you have left for new structs.",
  autopilot: "The Lab finishing your proofs by itself while this page is open.",
  grass: "The live feed of game changes, published by a guild's server.",
  nats: "The messaging system GRASS uses to deliver events.",
  subject: "The address of a feed: parts separated by dots, like structs.planet.2-1.1-11.",
  chain: "The Structs blockchain: the shared record of every player and every action.",
  "guild api": "A service run by a guild that reads the chain and answers questions about it quickly.",
  raidable: "A raid could succeed right now, because the defender's fleet is away or its Command Ship is offline.",
  reactor: "A validator's power plant. Infusing Alpha into it gives you capacity.",
  infusion: "Alpha you stake in a reactor. It becomes your own capacity: 1 g gives about 1 kW.",
  commission: "The reactor's cut of an infusion's power, usually 4%.",
  provider: "A player who sells power from a substation to others.",
  agreement: "A paid contract for power from a provider, for a number of blocks.",
  mw: "Milliwatts: the chain counts power in these (1,000 mW = 1 W).",
  uguild: "A guild's own token. Some providers are paid in it instead of Alpha.",
  simulate: "Ask the chain whether it would accept a message, without sending it.",
};
export function term(word, label = word) {
  const tip = GLOSSARY[word.toLowerCase()];
  if (!tip) return label;
  // Hover or focus shows the meaning; a tap toggles it (phones have no hover).
  return el("span", { class: "term", tabindex: "0", role: "button", "aria-label": `${typeof label === "string" ? label : word}: ${tip}`, "data-tip": tip, onclick: (e) => { e.stopPropagation(); e.currentTarget.classList.toggle("open"); },
    onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.classList.toggle("open"); } else if (e.key === "Escape") e.currentTarget.classList.remove("open"); } }, label);
}

// ------------------------------------------------------------------ knowledge
export let KNOW = { rules: [], facts: [], errors: [] };
export async function loadKnowledge() {
  const [r, f, e] = await Promise.all(["/rules.json", "/facts.json", "/errors.json"].map((u) => fetch(u).then((x) => x.json()).catch(() => null)));
  KNOW = { rules: r?.rules || [], facts: f?.facts || [], errors: e?.errors || [] };
}

/** Turn a failure into a lesson: the error rows it matches, the rules that cite its code. */
export function explain(text, code, codespace) {
  const t = String(text || "").toLowerCase();
  const codeStr = code ? String(code) : (t.match(/\((\d{4})\)/) || t.match(/\b(1[0-9]{3}|20[0-5][0-9])\b/) || [])[1] || "";
  // Each backticked pattern is one alternative; it matches when every fixed part of it
  // (split at placeholders like X, N or …) appears in the text, in order.
  const alternatives = (row) => (String(row.match).match(/`([^`]+)`/g) || [row.match]).map((x) => x.replace(/`/g, "").toLowerCase()
    .split(/\b[nmxy]\b|…|\[[^\]]*\]/).map((p) => p.replace(/[()]/g, " ").replace(/\s+/g, " ").trim()).filter((p) => p.length >= 9 && !/^structs1/.test(p)));
  const matches = (parts) => { let at = 0; for (const p of parts) { const i = t.replace(/[()]/g, " ").replace(/\s+/g, " ").indexOf(p, at); if (i < 0) return false; at = i + p.length; } return parts.length > 0; };
  let rows = KNOW.errors.filter((row) => (row.code && row.code === codeStr && row.codespace !== "sdk") || (codeStr && String(row.match).includes(`(${codeStr})`)) || alternatives(row).some(matches));
  // Rows from the plain-language error table win over bare code rows (sentinel names like ErrPermission).
  if (rows.some((r) => r.source === "play/errors.md")) rows = rows.filter((r) => r.source === "play/errors.md");
  rows = rows.map((r) => (/^Err[A-Z]/.test(r.meaning) && r.fix ? { ...r, meaning: r.fix } : r));
  // A refused raid proof also reports 1453; its real cause is where the raiding fleet is.
  if (t.includes("raid_complete") || t.includes("raid complete")) {
    if (t.includes("on_station") || t.includes("onstation")) rows = [{ meaning: "Your fleet is home, not at the target planet.", fix: "Move the fleet to the planet you want to raid, then finish the proof." }];
    else if (t.includes("not_first_in_queue") || t.includes("queue")) rows = [{ meaning: "Another fleet is ahead of yours in that planet's queue.", fix: "Wait until the visitor ahead of you leaves, or pick another target." }];
  }
  // An attack the chain can't route: wrong planet, wrong ambit, or a hidden target.
  if (t.includes("is unreachable from attacker")) {
    rows = [{ meaning: "Your ship can't reach that target.", fix: "A ship attacks only structs at the planet where its fleet is, in an ambit its weapon reaches; a hidden target can only be hit from its own ambit. War → Attack lists what each of your ships can reach. [combat](knowledge/mechanics/combat.md)" }];
  }
  // Reactor infusion short of Alpha: the vault is short; it is not a fee problem.
  if (t.includes("failed to delegate") && t.includes("insufficient funds")) rows = rows.filter((r) => !/free path/i.test(r.meaning));
  // The same chain message means two things: tiny equal numbers are the per-player build limit.
  const lim = t.match(/required: (\d+), available: (\d+)/);
  if (lim && Number(lim[1]) <= 100 && Number(lim[2]) <= 100) {
    rows = [{ meaning: "You already own the maximum of this struct type: the per-player build limit, not power.", fix: `Most planet structs and the Command Ship are limited to 1 per player (required: ${lim[1]}, available: ${lim[2]} counts structs, not watts). Use the one you have. [build limits](knowledge/mechanics/building.md)` }];
  }
  const rules = codeStr ? KNOW.rules.filter((r) => r.statement.includes(`(${codeStr})`) || r.statement.includes(` ${codeStr}`)) : [];
  return { rows: rows.slice(0, 3), rules: rules.slice(0, 2), codespace, code: codeStr };
}

const DOC_LINK = /\[([^\]]+)\]\(([^)]+)\)/g;
/** The errors table is Markdown; its code and bold marks mean nothing in a plain text node. */
export const unmark = (s) => String(s || "").replace(/`|\*\*/g, "");
export function withLinks(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(DOC_LINK)) {
    out.push(unmark(text.slice(last, m.index)));
    const href = m[2].startsWith("http") ? m[2] : m[2].startsWith("/") ? m[2].replace(/\.md(#|$)/, "$1") : "/" + m[2].replace(/^(\.\.\/)+/, "").replace(/^\.\//, "play/").replace(/\.md(#|$)/, "$1");
    out.push(el("a", { href }, m[1]));
    last = m.index + m[0].length;
  }
  out.push(unmark(text.slice(last)));
  return out;
}

export function lessonCard(lesson) {
  const box = el("div", { class: "lesson" });
  if (!lesson.rows.length && !lesson.rules.length) {
    box.append(el("p", {}, "The docs have no stored explanation for this error yet. Try the ", el("a", { href: "/play/errors" }, "error lookup"), "."));
    return box;
  }
  box.append(el("p", { class: "label" }, "WHY IT HAPPENED"));
  for (const row of lesson.rows) box.append(el("div", { class: "why" }, el("strong", {}, unmark(row.meaning)), el("p", {}, ...withLinks(row.fix)), /\b[NM]\b/.test(row.fix) ? el("p", { class: "hint" }, "N and M are the two numbers in your error message.") : null));
  for (const r of lesson.rules) box.append(el("div", { class: "rule" }, el("code", {}, r.id), " ", r.statement, " ", el("a", { href: "/" + r.home.replace(/\.md$/, "").replace(/index$/, "") }, "read more")));
  return box;
}

// ------------------------------------------------------------------ storage
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
export const loadAccount = () => read(CONFIG.storageKey, null);
export const saveAccount = (a) => localStorage.setItem(CONFIG.storageKey, JSON.stringify(a));
/** Forget the player in this browser and make no other until asked (chain/guest.js reads the mark). */
export function forgetAccount() {
  localStorage.setItem(OFF_KEY, "1");
  for (const k of [CONFIG.storageKey, CONFIG.seenKey, CONFIG.flagsKey]) localStorage.removeItem(k);
}
export const loadSeen = () => read(CONFIG.seenKey, null);
export const saveSeen = (s) => localStorage.setItem(CONFIG.seenKey, JSON.stringify(s));
export const flags = () => read(CONFIG.flagsKey, {});
export const setFlag = (k, v = true) => localStorage.setItem(CONFIG.flagsKey, JSON.stringify({ ...flags(), [k]: v }));

// Every read the Lab makes, newest first, so the System area can show exactly what it asked for.
export const API_LOG = [];

// ------------------------------------------------------------------ chain (REST)
/**
 * One read. "There is no such thing" and "I could not read it" are different answers, and a screen
 * that mixes them up tells you a struct is gone when the network hiccuped: an error with `missing`
 * set is the chain saying it does not exist. Anything the chain did not answer is tried once more.
 */
export async function lcd(path) {
  for (let again = false; ; again = true) {
    let r = null, d = null;
    try { r = await fetch(CONFIG.lcd + path, { cache: "no-store" }); d = await r.json(); } catch { /* no answer, or not JSON: judged below */ }
    API_LOG.unshift({ path, ok: !!(r?.ok && d), at: new Date(), host: "chain" }); if (API_LOG.length > 200) API_LOG.pop();
    if (r?.ok && d) return d;
    const e = new Error(r ? `${path}: HTTP ${r.status}` : `${path}: the chain's REST endpoint did not answer`);
    e.missing = !!d && (d.code === 5 || /code 1050\b/.test(d.message || ""));
    if (d?.code != null || again) throw e;
    await sleep(400);
  }
}
/** The record, or null when it could not be read or does not exist. For extras a page can do without. */
export const lcdOr = (path) => lcd(path).catch(() => null);
/** The record, or null only when the chain says it does not exist; a failed read throws. */
export const lcdMaybe = (path) => lcd(path).catch((e) => { if (e.missing) return null; throw e; });
/** The structsd version the network runs, as [major, minor, patch], or null when it cannot be verified. */
let NET = { at: 0, v: null };
export async function netVersion(fresh = false) {
  if (!fresh && Date.now() - NET.at < 60000) return NET.v;
  const info = await lcdOr("/cosmos/base/tendermint/v1beta1/node_info");
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(info?.application_version?.version || "");
  const ok = match && info.default_node_info?.network === CONFIG.chainId;
  NET = { at: ok ? Date.now() : 0, v: ok ? match.slice(1).map(Number) : null };
  return NET.v;
}
export const supportedVersion = (v) => v?.[0] === 0 && v[1] === 24 && v[2] === 0;
export const atLeast = (v, major, minor) => !!v && (v[0] > major || (v[0] === major && v[1] >= minor));
/**
 * Measure the chain's real block time and use it for every time shown. Cached for a day.
 * The middle of three stretches of 400 blocks, so a pause (an upgrade stops the chain) in one of them doesn't count.
 */
export async function measureBlockSeconds() {
  try {
    const c = JSON.parse(localStorage.getItem("structs-lab-blocktime-v2") || "null");
    if (c && Date.now() - c.at < 86400000) { CONFIG.blockSeconds = c.s; return c.s; }
    const top = (await lcd("/cosmos/base/tendermint/v1beta1/blocks/latest")).block.header;
    const older = await Promise.all([400, 800, 1200].map((n) => lcd(`/cosmos/base/tendermint/v1beta1/blocks/${Number(top.height) - n}`)));
    const at = [top, ...older.map((x) => x.block.header)].map((x) => Date.parse(x.time));
    const s = [0, 1, 2].map((i) => (at[i] - at[i + 1]) / 400000).sort((a, b) => a - b)[1];
    if (s > 1 && s < 30) { CONFIG.blockSeconds = Math.round(s * 100) / 100; localStorage.setItem("structs-lab-blocktime-v2", JSON.stringify({ s: CONFIG.blockSeconds, at: Date.now() })); }
  } catch { /* keep the default */ }
  return CONFIG.blockSeconds;
}
/**
 * The public LCD doesn't allow browsers to set x-cosmos-block-height. Bracket
 * these reads with chain heights instead. Retry the whole set if a block
 * lands in between. A caller with a specific opening height gets no retries.
 * An optional companion read (e.g. the rig's job) shares the same bracket.
 */
export async function readPlayerPower(playerId, h = null, companion = null) {
  let start = h ?? await height();
  for (let tries = 0; ; tries++) {
    const [player, diversity, related] = await Promise.all([
      lcd(`/structs/player/${playerId}`),
      lcd(`/structs/owner/${playerId}/reactor-diversity`),
      companion?.(),
    ]);
    const station = player.Player?.substationId;
    const substation = station ? await lcd(`/structs/substation/${station}`) : null;
    const { window } = await lcd("/structs/production/window");
    const end = Number(window?.height);
    if (!Number.isSafeInteger(end) || end <= 0 || window.chainId !== CONFIG.chainId) throw new Error("Could not verify the power snapshot.");
    if (end !== start) {
      if (tries >= 2 || h != null) throw new Error("Power readings crossed a block. Read them again.");
      start = end;
      continue;
    }
    const grid = player.gridAttributes;
    const values = [diversity.usablePrimaryCapacity, station ? substation?.gridAttributes?.connectionCapacity : "0", grid?.load, grid?.structsLoad, grid?.lastAction];
    if (player.Player?.id !== playerId || diversity.stored?.ownerId !== playerId || diversity.infusionInventoryComplete !== true ||
        diversity.storedCapacity == null || grid?.capacity !== diversity.storedCapacity || (station && substation?.Substation?.id !== station) ||
        !values.every((n) => /^\d+$/.test(n))) throw new Error("Power readings are incomplete. Check the player's infusions and substation.");
    // The two totals may each need 65 bits. Determine the margin before
    // converting display units so a small deficit can never round to zero.
    const [primary, share, load, structsLoad, lastAction] = values.map(BigInt);
    const capacity = primary + share, demand = load + structsLoad;
    return { height: end, player, substation, related, usablePrimaryCapacity: Number(primary), source: Number(share),
      capacity: Number(capacity), load: Number(demand), margin: Number(capacity - demand), charge: Math.max(0, end - Number(lastAction)) };
  }
}
const HEAD = { height: 0, since: 0, read: 0, age: 0 };
export async function height() {
  const head = (await lcd("/cosmos/base/tendermint/v1beta1/blocks/latest").catch((e) => { HEAD.silent ||= Date.now(); throw e; })).block.header, h = Number(head.height), now = Date.now();
  if (h !== HEAD.height) Object.assign(HEAD, { height: h, since: now });
  Object.assign(HEAD, { read: now, age: now - Date.parse(head.time), silent: 0 });
  return h;
}
/** Is the chain standing still? No new block between two reads 45 seconds apart, a last block 5 minutes old, or no answer for 45 seconds. */
/** When this browser last saw a new block, as a clock time. */
export const lastBlockAt = () => HEAD.since || Date.now();
export const paused = () => (HEAD.silent ? Date.now() - HEAD.silent > 45000 : HEAD.read - HEAD.since > 45000 || HEAD.age > 300000);
let TYPES = null;
export async function structTypes() {
  if (!TYPES) TYPES = Object.fromEntries(((await lcd("/structs/struct_type?pagination.limit=100")).StructType || []).map((t) => [t.id, t]));
  return TYPES;
}
export const AMBITS = { water: 1, land: 2, air: 3, space: 4 }; // operatingAmbit enum
export const AMBIT_BIT = { water: 2, land: 4, air: 8, space: 16 }; // possibleAmbit bitmask
export const AMBIT_ORDER = ["space", "air", "land", "water"];

/** Transactions sent by an address, newest first. Used to find what created a thing. */
export async function txsBy(address, limit = 50) {
  const q = encodeURIComponent(`message.sender='${address}'`);
  const d = await lcdOr(`/cosmos/tx/v1beta1/txs?query=${q}&pagination.limit=${limit}&order_by=ORDER_BY_DESC`);
  return d?.tx_responses || [];
}

// ------------------------------------------------------------------ account
export async function walletFor(account) {
  return walletFromWords(account.mnemonic);
}
/** A wallet from a recovery phrase (structs prefix). */
export async function walletFromWords(words) {
  const { DirectSecp256k1HdWallet } = await signer();
  return DirectSecp256k1HdWallet.fromMnemonic(words, { prefix: "structs" });
}
/** A new 24-word wallet in this browser. */
export async function newWallet() {
  const { DirectSecp256k1HdWallet } = await signer();
  return DirectSecp256k1HdWallet.generate(24, { prefix: "structs" });
}
export async function signText(wallet, text) {
  const { Secp256k1, sha256, toHex } = await signer();
  const [acc] = await wallet.getAccountsWithPrivkeys();
  const sig = await Secp256k1.createSignature(sha256(new TextEncoder().encode(text)), acc.privkey);
  return toHex(sig.toFixedLength());
}
/** The player this address acts for, or null when it has none. Throws when the chain could not be asked. */
export async function playerIdFor(address) {
  const d = await lcdMaybe(`/structs/address/${address}`);
  const id = d?.playerId || d?.Address?.playerId;
  return id && id !== "1-0" ? id : null;
}

/** The Lab player's name: LabSbjct + the UTC minute it was made. The chain allows 20 characters, so there is no separator. */
export function labName(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `LabSbjct${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
}

/** Make a key in this browser for the host guild and save it. Nothing is signed or sent. */
export async function makeKey(log, { username = "" } = {}) {
  const guild = (await fetch(CONFIG.guildApi + "/guild/this", { credentials: "omit", signal: AbortSignal.timeout(20000) }).then((r) => r.json())).data;
  if (!guild?.id) throw new Error("No guild is taking new players right now.");
  const wallet = await newWallet();
  const { toHex } = await signer();
  const [acc] = await wallet.getAccountsWithPrivkeys();
  const account = {
    mnemonic: wallet.mnemonic, address: acc.address, pubkey: toHex(acc.pubkey), guildId: guild.id,
    guildName: guild.name, username: username || labName(), createdAt: new Date().toISOString(), playerId: null, joinedAt: null,
  };
  if (loadAccount()) throw new Error("This browser got a player while this one was being made, so this one was dropped.");
  saveAccount(account); // before anything is sent: a join that is cut off is finished later with the same key
  log(`Made a new key in this browser for ${account.username}.`);
  return account;
}

/** Save news about this account, unless the browser has moved on to another key (or none) since it was loaded. */
const updateAccount = (a) => { if (loadAccount()?.address === a.address) saveAccount(a); };

/** Sign the guild's join request with that key and send it. Safe to send twice: the guild answers "already exists". */
export async function joinGuild(account, log) {
  log(`Joining ${account.guildName} (${account.guildId}) on ${CONFIG.chainId}. No funds needed.`);
  const signature = await signText(await walletFor(account), `GUILD${account.guildId}ADDRESS${account.address}NONCE0`);
  const res = await fetch(CONFIG.guildApi + "/auth/signup", {
    method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ primary_address: account.address, signature, pubkey: account.pubkey, guild_id: account.guildId, username: account.username, pfp: null }),
  });
  const body = await res.text();
  if (!res.ok && !/resource_already_exists/i.test(body)) throw new Error(`Signup failed (HTTP ${res.status}): ${body.slice(0, 300)}`);
  account.joinedAt = new Date().toISOString();
  updateAccount(account);
  log("The guild accepted. Its backend now submits your join on chain; waiting for your player to appear…");
  return account;
}

/** Both steps: a new key, joined. */
export async function createAccount(log, opts = {}) {
  return joinGuild(await makeKey(log, opts), log);
}

export async function waitForPlayer(account, log) {
  for (let i = 0; i < 72 && !account.playerId; i++) {
    account.playerId = await playerIdFor(account.address).catch(() => null); // no answer: ask again
    if (account.playerId) break;
    if (i % 3 === 0) log(`…still waiting. A block takes a few seconds.`);
    await sleep(Math.min(20000, 5000 * 2 ** Math.floor(i / 6))); // 5 s, then 10 s, then 20 s
  }
  if (account.playerId) { updateAccount(account); log(`You are player ${account.playerId}.`); }
  else log("Not on chain yet. The guild may be busy; this page keeps waiting if you reload.");
  return account;
}

// ------------------------------------------------------------------ Guild API
let TOKEN = null, SIGNING_IN = null;
/** The guild's session token. Reads that start together share one sign-in. */
async function guildToken(account) {
  if (TOKEN && TOKEN.until > Date.now()) return TOKEN.value;
  SIGNING_IN ||= signIn(account).finally(() => { SIGNING_IN = null; });
  return SIGNING_IN;
}
async function signIn(account) {
  const wallet = await walletFor(account);
  const ts = (await fetch(CONFIG.guildApi + "/timestamp", { credentials: "omit" }).then((r) => r.json())).data.unix_timestamp;
  const signature = await signText(wallet, `LOGIN_GUILD${account.guildId}ADDRESS${account.address}DATETIME${ts}`);
  const r = await fetch(CONFIG.guildApi + "/auth/token", {
    method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ address: account.address, signature, pubkey: account.pubkey, guild_id: account.guildId, unix_timestamp: String(ts) }),
  });
  const d = await r.json();
  if (!d.success) throw new Error("Guild API login failed: " + pretty(d.errors));
  TOKEN = { value: d.data.access_token, until: Date.now() + (d.data.expires_in - 60) * 1000 };
  return TOKEN.value;
}

// Every Guild API read goes through here: one sign-in, a 30-second cache, and a log
// of what was asked, so the System area can show exactly what the Lab used.
const CACHE = new Map();
export async function api(path, { ttl = 30000 } = {}) {
  const account = loadAccount();
  const hit = CACHE.get(path);
  if (hit && Date.now() - hit.at < ttl) return hit.value;
  const p = (async () => {
    const token = account?.playerId ? await guildToken(account) : null;
    const r = await fetch(CONFIG.guildApi + path, { credentials: "omit", headers: token ? { Authorization: `Bearer ${token}` } : {} });
    const d = await r.json().catch(() => ({ success: false, errors: { http: r.status } }));
    API_LOG.unshift({ path, ok: !!d.success, at: new Date(), host: "guild" });
    if (API_LOG.length > 200) API_LOG.pop();
    return d;
  })();
  CACHE.set(path, { at: Date.now(), value: p });
  p.catch(() => CACHE.delete(path));
  return p;
}
export const apiData = async (path, opts) => { try { const d = await api(path, opts); return d?.success ? d.data : null; } catch { return null; } };
export const forget = (prefix = "") => { for (const k of [...CACHE.keys()]) if (k.startsWith(prefix)) CACHE.delete(k); };

// ------------------------------------------------------------------ signing
/** The messages the Lab can build: every structs Msg with a payload schema (each has a codec; test/bundle.test.mjs checks). */
export const msgUrls = Object.keys(schemas).filter((t) => t.startsWith("/structs.structs.Msg")).sort();
const MSG_URLS = new Set(msgUrls);

/**
 * A message as { typeUrl, value }, value in wire form with the creator set. The codec's
 * fromPartial runs when it is signed (Registry.encode), in the signing chunk.
 */
export function buildMsg(typeUrl, payload, account) {
  if (!MSG_URLS.has(typeUrl)) throw new Error(`Unknown message ${typeUrl}`);
  return { typeUrl, value: { ...messagePayloadToWire(typeUrl, payload), creator: account.address } };
}

const asList = (msgs) => {
  const list = [].concat(msgs);
  if (!list.length) throw new Error("Nothing to sign: no messages.");
  if (list.length > MSG_CAP_TX) throw new Error(`One transaction holds at most ${MSG_CAP_TX} messages; this has ${list.length}. Split it with chunk().`);
  return list;
};

async function signTx(account, msgs) {
  const messages = asList(msgs);
  const { registry, encodePubkey, encodeSecp256k1Pubkey, makeAuthInfoBytes, makeSignDoc, toBase64, fromBase64, TxRaw } = await signer();
  const wallet = await walletFor(account);
  const [acc] = await wallet.getAccounts();
  const info = await lcdMaybe(`/cosmos/auth/v1beta1/accounts/${account.address}`);
  if (!info?.account) throw new Error("This address has no account on chain yet. Wait for your player to appear, then try again.");
  const bodyBytes = registry.encodeTxBody({ messages, memo: "structs.ai lab" });
  const pubkey = encodePubkey(encodeSecp256k1Pubkey(acc.pubkey));
  const authInfoBytes = makeAuthInfoBytes([{ pubkey, sequence: Number(info.account.sequence) }], CONFIG.fee.amount, Number(CONFIG.fee.gas));
  const signDoc = makeSignDoc(bodyBytes, authInfoBytes, CONFIG.chainId, Number(info.account.account_number));
  const { signature } = await wallet.signDirect(account.address, signDoc);
  return toBase64(TxRaw.encode(TxRaw.fromPartial({ bodyBytes, authInfoBytes, signatures: [fromBase64(signature.signature)] })).finish());
}
async function lcdPost(path, body) {
  let r;
  try { r = await fetch(CONFIG.lcd + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); }
  catch { const e = new Error("Could not reach the chain's REST endpoint. Check your connection and try again; nothing was sent."); e.network = true; throw e; }
  const d = await r.json().catch(() => null);
  if (!d) { const e = new Error(`The chain's REST endpoint answered HTTP ${r.status} with no details. Nothing was sent.`); e.network = true; throw e; }
  return d;
}
/** Ask the chain whether it would accept these messages (one or many, one transaction). Nothing is sent. */
export async function simulate(account, msgs) {
  return (await simulateFull(account, msgs)).gas;
}
/** The same check, with what the chain said: { gas, events, log }. The events are the ones the transaction would emit. */
export async function simulateFull(account, msgs) {
  const d = await lcdPost("/cosmos/tx/v1beta1/simulate", { tx_bytes: await signTx(account, msgs) });
  if (d.code || d.message) { const e = new Error(d.message || "simulation failed"); e.code = d.code; e.codespace = codespaceOf(d.message, d.code); throw e; }
  return { gas: Number(d.gas_info?.gas_used || 0), events: d.result?.events || [], log: d.result?.log || "" };
}

// One transaction at a time per account: the chain tracks a sequence number. Everything
// that signs (autopilot, the sign sheet, send) goes through this one queue.
let QUEUE = Promise.resolve();
let HELD = 0;
const HOLD_LISTENERS = new Set();
/** Run fn when every transaction queued before it has finished. */
export function enqueue(fn) {
  const p = QUEUE.then(fn, fn);
  QUEUE = p.catch(() => {});
  return p;
}
/**
 * Hold the queue: resolves, once every earlier transaction has finished, with a release
 * function. Until it is called, nothing else signs (the sign sheet holds it while open, so
 * the autopilot's submissions wait their turn). `held()` says whether a hold is open.
 */
export function hold() {
  return new Promise((ready) => {
    enqueue(() => new Promise((done) => {
      HELD++; HOLD_LISTENERS.forEach((f) => f(true));
      let open = true;
      ready(() => { if (!open) return; open = false; HELD--; HOLD_LISTENERS.forEach((f) => f(HELD > 0)); done(); });
    }));
  });
}
export const held = () => HELD > 0;
export function onHold(fn) { HOLD_LISTENERS.add(fn); return () => HOLD_LISTENERS.delete(fn); }

/** One transaction at a time across every tab of this browser too: they share the account's sequence number. */
const oneTab = (fn) => (globalThis.navigator?.locks ? navigator.locks.request("structs-lab-sign", fn) : fn());

/**
 * Sign and broadcast now, without the queue (the caller holds it). The result says how far it got:
 * stage "check" (refused, never in a block), "block" (in a block; `code` says whether it worked) or
 * "pending" (it may be on its way; nobody can say yet). Only a throw means nothing was sent.
 */
export function broadcastNow(account, msgs) {
  return oneTab(async () => {
    const tx = await signTx(account, msgs);
    const { sha256, toHex, fromBase64 } = await signer();
    const txhash = toHex(sha256(fromBase64(tx))).toUpperCase(); // known before it is sent, so a lost answer can still be looked up
    let resp = { txhash, code: 0, lost: true };
    try {
      const d = await lcdPost("/cosmos/tx/v1beta1/txs", { tx_bytes: tx, mode: "BROADCAST_MODE_SYNC" });
      if (!d.tx_response) { const e = new Error(d.message || "broadcast failed"); e.code = d.code; throw e; }
      resp = d.tx_response;
    } catch (e) { if (!e.network) throw e; }
    if (resp.code !== 0) return { stage: "check", ...resp, codespace: resp.codespace || codespaceOf(resp.raw_log, resp.code) };
    for (let i = 0; i < 20; i++) {
      await sleep(3000);
      const t = await lcdOr(`/cosmos/tx/v1beta1/txs/${resp.txhash}`);
      if (t?.tx_response) return { stage: "block", ...t.tx_response, codespace: t.tx_response.codespace || codespaceOf(t.tx_response.raw_log, t.tx_response.code) };
    }
    return { stage: "pending", ...resp };
  });
}
/** Did it land and work? A transaction still on its way has not, yet. */
export const landed = (res) => res?.stage === "block" && res.code === 0;
/** Sign and broadcast one transaction of one or many messages, in the shared queue. */
export function broadcast(account, msgs) {
  return enqueue(() => broadcastNow(account, msgs));
}

/** The error code a failure carries, wherever it was put. */
export function errorCode(e) {
  const text = e?.message || String(e);
  return e?.code && e.code !== 2 ? e.code : (text.match(/code[ :=]+(\d{3,4})/) || text.match(/\[(\d{4})\]/) || text.match(/\((\d{4})\)/) || [])[1];
}

// ------------------------------------------------------------------ the same step elsewhere
// Every action the Lab sends, as the structsd command and the Structs Desktop MCP call.
// The key is named "lab" (see System → Use this player from the CLI); --node and --chain-id point at the public testnet.
export const CLI_NET = `--node ${"https://public.testnet.structs.network:26657"} --chain-id ${"structstestnet-111"}`;
const FLAGS = `--from lab ${CLI_NET} --gas auto --gas-adjustment 1.5`;
const AMBIT_NAME = Object.fromEntries(Object.entries(AMBITS).map(([k, v]) => [v, k]));
const mcp = (tool, args) => `${tool} ${JSON.stringify(args)}`;
const CLI_ONLY = "no Desktop MCP action for this: use the CLI line";
export function elsewhere(typeUrl, p, extra = {}) {
  const t = typeUrl.replace("/structs.structs.Msg", "");
  const amb = AMBIT_NAME[p.operatingAmbit ?? p.ambit] || p.operatingAmbit || p.ambit;
  const m = {
    PlanetExplore: [`structsd tx structs planet-explore ${FLAGS} -- ${p.playerId}`, mcp("structs_action", { action: "explore" })],
    StructBuildInitiate: [`structsd tx structs struct-build-initiate ${FLAGS} -- ${p.playerId} ${p.structTypeId} ${amb} ${p.slot}`, mcp("structs_action", { action: "build", args: { struct_type: Number(p.structTypeId), ambit: amb, slot: Number(p.slot) } })],
    StructBuildComplete: [`structsd tx structs struct-build-compute -D 3 ${FLAGS} -y -- ${p.structId}`, mcp("structs_hash", { command: "start", task_id: p.structId, task_type: "BUILD", ...(extra.blockStart ? { block_start: extra.blockStart, difficulty_target: extra.range } : {}) })],
    StructOreMinerComplete: [`structsd tx structs struct-ore-mine-compute -D 3 ${FLAGS} -y -- ${p.structId}`, mcp("structs_action", { action: "mine", args: { struct_id: p.structId } })],
    StructOreRefineryComplete: [`structsd tx structs struct-ore-refine-compute -D 3 ${FLAGS} -y -- ${p.structId}`, mcp("structs_action", { action: "refine", args: { struct_id: p.structId } })],
    PlanetRaidComplete: [`structsd tx structs planet-raid-compute -D 3 ${FLAGS} -y -- ${p.fleetId}`, mcp("structs_action", { action: "raid", args: { target_id: extra.target || "<planet id>" } })],
    StructActivate: [`structsd tx structs struct-activate ${FLAGS} -- ${p.structId}`, mcp("structs_action", { action: "activate", args: { struct_id: p.structId } })],
    StructDeactivate: [`structsd tx structs struct-deactivate ${FLAGS} -- ${p.structId}`, mcp("structs_action", { action: "deactivate", args: { struct_id: p.structId } })],
    FleetMove: [`structsd tx structs fleet-move ${FLAGS} -- ${p.fleetId} ${p.destinationLocationId}`, mcp("structs_action", { action: "move_fleet", args: { destination: p.destinationLocationId } })],
    StructDefenseSet: [`structsd tx structs struct-defense-set ${FLAGS} -- ${p.defenderStructId} ${p.protectedStructId}`, mcp("structs_action", { action: "defend", args: { defender_id: p.defenderStructId, protected_id: p.protectedStructId } })],
    StructAttack: [`structsd tx structs struct-attack ${FLAGS} -- ${p.operatingStructId} ${(p.targetStructId || []).join?.(",") || p.targetStructId} ${p.weaponSystem}`, mcp("structs_action", { action: "attack", args: { attacker_id: p.operatingStructId, target_id: [].concat(p.targetStructId || [])[0], weapon: p.weaponSystem } })],
    AgreementOpen: [`structsd tx structs agreement-open ${FLAGS} -- ${p.providerId} ${p.duration} ${p.capacity}`, CLI_ONLY],
    AgreementClose: [`structsd tx structs agreement-close ${FLAGS} -- ${p.agreementId}`, CLI_ONLY],
    AgreementCapacityIncrease: [`structsd tx structs agreement-capacity-increase ${FLAGS} -- ${p.agreementId} ${p.capacityIncrease}`, CLI_ONLY],
    AgreementDurationIncrease: [`structsd tx structs agreement-duration-increase ${FLAGS} -- ${p.agreementId} ${p.durationIncrease}`, CLI_ONLY],
    AllocationCreate: [`structsd tx structs allocation-create --allocation-type ${["static", "dynamic", "automated"][p.allocationType ?? 1] || "dynamic"} ${FLAGS} -- ${p.sourceObjectId} ${p.power}`, CLI_ONLY],
    AllocationDelete: [`structsd tx structs allocation-delete ${FLAGS} -- ${p.allocationId}`, CLI_ONLY],
    SubstationCreate: [`structsd tx structs substation-create ${FLAGS} -- ${p.owner} ${p.allocationId}`, CLI_ONLY],
    SubstationAllocationConnect: [`structsd tx structs substation-allocation-connect ${FLAGS} -- ${p.allocationId} ${p.destinationId}`, CLI_ONLY],
    SubstationPlayerConnect: [`structsd tx structs substation-player-connect ${FLAGS} -- ${p.substationId} ${p.playerId}`, CLI_ONLY],
    ProviderCreate: [`structsd tx structs provider-create ${FLAGS} -- ${p.substationId} ${p.rate?.amount}${p.rate?.denom} ${["openMarket", "guildMarket", "closedMarket"][p.accessPolicy] ?? p.accessPolicy} ${p.providerCancellationPenalty} ${p.consumerCancellationPenalty} ${p.capacityMinimum} ${p.capacityMaximum} ${p.durationMinimum} ${p.durationMaximum}`, CLI_ONLY],
    ProviderUpdateAccessPolicy: [`structsd tx structs provider-update-access-policy ${FLAGS} -- ${p.providerId} ${["openMarket", "guildMarket", "closedMarket"][p.accessPolicy] ?? p.accessPolicy}`, CLI_ONLY],
    ProviderDelete: [`structsd tx structs provider-delete ${FLAGS} -- ${p.providerId}`, CLI_ONLY],
    ProviderWithdrawBalance: [`structsd tx structs provider-withdraw-balance ${FLAGS} -- ${p.providerId} ${p.destinationAddress || ""}`.trim(), CLI_ONLY],
    ReactorInfuse: [`structsd tx structs reactor-infuse ${FLAGS} -- ${p.validatorAddress} ${p.amount?.amount || p.amount || "<amount>"}${p.amount?.denom || "ualpha"}`, CLI_ONLY],
    StructMove: [`structsd tx structs struct-move ${FLAGS} -- ${p.structId} ${({ 2: "planet", 9: "fleet" })[p.locationType] || p.locationType} ${amb} ${p.slot}`, CLI_ONLY],
    StructGeneratorInfuse: [`structsd tx structs struct-generator-infuse ${FLAGS} -- ${p.structId} ${p.infuseAmount}`, CLI_ONLY],
    AddressRegister: [`structsd tx structs address-register ${FLAGS} -- ${p.playerId} ${p.address} ${p.proofPubKey || "<proof pubkey>"} ${p.proofSignature || "<proof signature>"} ${p.permissions}`, CLI_ONLY],
    AddressRevoke: [`structsd tx structs address-revoke ${FLAGS} -- ${p.address}`, CLI_ONLY],
    PermissionSetOnAddress: [`structsd tx structs permission-set-on-address ${FLAGS} -- ${p.address} ${p.permissions}`, CLI_ONLY],
    PermissionGrantOnAddress: [`structsd tx structs permission-grant-on-address ${FLAGS} -- ${p.address} ${p.permissions}`, CLI_ONLY],
  }[t];
  return m ? { cli: m[0], mcp: m[1] } : null;
}
