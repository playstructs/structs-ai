// Shared plumbing for the Lab: the account, the chain, the Guild API, signing, and
// the docs' own knowledge (rules, facts, error strings, plain words).
//
// Signing, encoding and signup follow structs-webapp (vendored codecs; see
// ../vendor/PROVENANCE.md). The browser talks to the chain, the guild's API and
// GRASS directly; there is no server of ours in between.

import { DirectSecp256k1HdWallet, Registry, makeAuthInfoBytes, makeSignDoc, encodePubkey } from "@cosmjs/proto-signing";
import { encodeSecp256k1Pubkey } from "@cosmjs/amino";
import { Secp256k1, sha256 } from "@cosmjs/crypto";
import { toHex, toBase64, fromBase64 } from "@cosmjs/encoding";
import { TxRaw } from "cosmjs-types/cosmos/tx/v1beta1/tx";
import { msgTypes } from "./registry.js";
import schemas from "../vendor/structs.structs/message-schemas.json";
import { messagePayloadToWire } from "../vendor/MessagePayload.js";

export { schemas };

export const CONFIG = {
  guildApi: "https://beta.playstructs.com/api",
  lcd: "https://public.testnet.structs.network",
  grass: "wss://beta.playstructs.com:1443",
  chainId: "structstestnet-111",
  fee: { amount: [{ denom: "ualpha", amount: "0" }], gas: "20000000" }, // Structs free-gas path
  storageKey: "structs-lab-account-v1",
  seenKey: "structs-lab-seen-v1",
  flagsKey: "structs-lab-flags-v1",
  blockSeconds: 6,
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
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return n;
};
export const pretty = (v) => JSON.stringify(v, null, 2);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const fmt = (n) => Number(n).toLocaleString("en-US");
export const watts = (mw) => `${fmt(Math.round(Number(mw || 0) / 1000))} W`;
export const grams = (ualpha) => {
  const u = Number(ualpha || 0);
  return u >= 1e6 ? `${(u / 1e6).toLocaleString("en-US", { maximumFractionDigits: 3 })} g` : `${fmt(u)} µg`;
};
export function duration(blocks) {
  const s = Math.max(0, Number(blocks)) * CONFIG.blockSeconds;
  if (s < 90) return `${Math.round(s)} s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  if (s < 172800) return `${(s / 3600).toFixed(1)} h`;
  return `${(s / 86400).toFixed(1)} days`;
}
export function seconds(s) {
  if (!isFinite(s)) return "forever";
  if (s < 1) return "under a second";
  if (s < 90) return `${Math.round(s)} s`;
  if (s < 5400) return `${Math.round(s / 60)} min`;
  if (s < 172800) return `${(s / 3600).toFixed(1)} h`;
  if (s < 3.15e7) return `${(s / 86400).toFixed(1)} days`;
  return `${(s / 3.15e7).toExponential(1)} years`;
}

// ------------------------------------------------------------------ plain words
// One-line meanings, written in the docs' own words. Every dotted term in the Lab uses these.
export const GLOSSARY = {
  ore: "Raw material from mining. It sits on your planet and can be stolen in a raid until it is refined.",
  alpha: "Alpha Matter: refined ore, counted in grams (1 ore = 1 g). Kept in your vault, where raids cannot reach it.",
  vault: "Where your refined Alpha is kept. Raids cannot take it.",
  ualpha: "A millionth of a gram of Alpha (µg). The chain counts Alpha in these.",
  struct: "Anything you build: an extractor, a refinery, a ship.",
  ambit: "One of four lanes a planet is fought in: space, air, land and water.",
  slot: "A place in an ambit where one struct can stand. Each ambit has four.",
  w: "Watts: the power a struct needs to stay online.",
  load: "The power your structs draw. If load passes capacity you go offline.",
  capacity: "The power you can supply: your own plus your share of your substation.",
  charge: "Blocks since your last action. Building costs 1, activating 2, moving 3.",
  block: "One tick of the chain, about 6 seconds.",
  raid: "Another player taking all of your unrefined ore. Nothing else can be taken.",
  fleet: "Your Command Ship and the ships with it. While it is away from home, your planet can be raided.",
  "command ship": "Your one movable struct. While it is home and online, your planet cannot be raided.",
  shield: "A number that slows a raider's proof-of-work. It does not stop a raid on its own.",
  "proof-of-work": "A puzzle your browser solves to finish a build, a mine, a refine or a raid. It gets easier the longer you wait.",
  difficulty: "How many zeros the proof must start with. Each extra zero makes it 16 times harder.",
  nonce: "The number your browser changes on each try, looking for a proof.",
  quest: "One suggested step in the first-hour path. You can skip any of them.",
  guild: "A team of players that shares power through substations.",
  substation: "A shared power source. Your guild connects you to one.",
  simulate: "Ask the chain whether it would accept a message, without sending it.",
};
export function term(word, label = word) {
  const tip = GLOSSARY[word.toLowerCase()];
  if (!tip) return label;
  return el("span", { class: "term", tabindex: "0", "data-tip": tip }, label);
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
    .split(/\b[nmxy]\b|…|\[[^\]]*\]/).map((p) => p.replace(/[()]/g, " ").replace(/\s+/g, " ").trim()).filter((p) => p.length >= 8));
  const matches = (parts) => { let at = 0; for (const p of parts) { const i = t.replace(/[()]/g, " ").replace(/\s+/g, " ").indexOf(p, at); if (i < 0) return false; at = i + p.length; } return parts.length > 0; };
  let rows = KNOW.errors.filter((row) => (row.code && row.code === codeStr && row.codespace !== "sdk") || alternatives(row).some(matches));
  // The same chain message means two things: tiny equal numbers are the per-player build limit.
  const lim = t.match(/required: (\d+), available: (\d+)/);
  if (lim && Number(lim[1]) <= 100 && Number(lim[2]) <= 100) {
    rows = [{ meaning: "You already own the maximum of this struct type: the per-player build limit, not power.", fix: `Most planet structs and the Command Ship are limited to 1 per player (required: ${lim[1]}, available: ${lim[2]} counts structs, not watts). Use the one you have. [build limits](knowledge/mechanics/building.md)` }];
  }
  const rules = codeStr ? KNOW.rules.filter((r) => r.statement.includes(`(${codeStr})`) || r.statement.includes(` ${codeStr}`)) : [];
  return { rows: rows.slice(0, 3), rules: rules.slice(0, 2), codespace, code: codeStr };
}

const DOC_LINK = /\[([^\]]+)\]\(([^)]+)\)/g;
export function withLinks(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(DOC_LINK)) {
    out.push(text.slice(last, m.index).replace(/`/g, ""));
    const href = m[2].startsWith("http") ? m[2] : "/" + m[2].replace(/^(\.\.\/)+/, "").replace(/^\.\//, "play/").replace(/\.md(#|$)/, "$1");
    out.push(el("a", { href }, m[1]));
    last = m.index + m[0].length;
  }
  out.push(text.slice(last).replace(/`/g, ""));
  return out;
}

export function lessonCard(lesson) {
  const box = el("div", { class: "lesson" });
  if (!lesson.rows.length && !lesson.rules.length) {
    box.append(el("p", {}, "The docs have no stored explanation for this error yet. Try the ", el("a", { href: "/play/errors" }, "error lookup"), "."));
    return box;
  }
  box.append(el("p", { class: "label" }, "WHY IT HAPPENED"));
  for (const row of lesson.rows) box.append(el("div", { class: "why" }, el("strong", {}, row.meaning.replace(/`/g, "")), el("p", {}, ...withLinks(row.fix))));
  for (const r of lesson.rules) box.append(el("div", { class: "rule" }, el("code", {}, r.id), " ", r.statement, " ", el("a", { href: "/" + r.home.replace(/\.md$/, "").replace(/index$/, "") }, "read more")));
  return box;
}

// ------------------------------------------------------------------ storage
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
export const loadAccount = () => read(CONFIG.storageKey, null);
export const saveAccount = (a) => localStorage.setItem(CONFIG.storageKey, JSON.stringify(a));
export const loadSeen = () => read(CONFIG.seenKey, null);
export const saveSeen = (s) => localStorage.setItem(CONFIG.seenKey, JSON.stringify(s));
export const flags = () => read(CONFIG.flagsKey, {});
export const setFlag = (k, v = true) => localStorage.setItem(CONFIG.flagsKey, JSON.stringify({ ...flags(), [k]: v }));

// ------------------------------------------------------------------ chain (REST)
export async function lcd(path) {
  const r = await fetch(CONFIG.lcd + path);
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
  return r.json();
}
export const lcdOr = (path) => lcd(path).catch(() => null);
export async function height() {
  return Number((await lcd("/cosmos/base/tendermint/v1beta1/blocks/latest")).block.header.height);
}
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
  return DirectSecp256k1HdWallet.fromMnemonic(account.mnemonic, { prefix: "structs" });
}
export async function signText(wallet, text) {
  const [acc] = await wallet.getAccountsWithPrivkeys();
  const sig = await Secp256k1.createSignature(sha256(new TextEncoder().encode(text)), acc.privkey);
  return toHex(sig.toFixedLength());
}
export async function playerIdFor(address) {
  try {
    const d = await lcd(`/structs/address/${address}`);
    const id = d.playerId || d.Address?.playerId;
    return id && id !== "1-0" ? id : null;
  } catch { return null; }
}

/** The Lab player's name: LabSbjct + the UTC minute it was made. The chain allows 20 characters, so there is no separator. */
export function labName(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `LabSbjct${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
}

export async function createAccount(log) {
  const guild = (await fetch(CONFIG.guildApi + "/guild/this", { credentials: "omit" }).then((r) => r.json())).data;
  log(`Joining ${guild.name} (${guild.id}) on ${CONFIG.chainId}.`);
  const wallet = await DirectSecp256k1HdWallet.generate(24, { prefix: "structs" });
  const [acc] = await wallet.getAccountsWithPrivkeys();
  const account = {
    mnemonic: wallet.mnemonic, address: acc.address, pubkey: toHex(acc.pubkey), guildId: guild.id,
    guildName: guild.name, username: labName(), createdAt: new Date().toISOString(), playerId: null,
  };
  saveAccount(account); // save first: the key exists even if signup fails
  log(`Made a new key in this browser for ${account.username}. Signing the guild's join request (no funds needed).`);
  const signature = await signText(wallet, `GUILD${guild.id}ADDRESS${acc.address}NONCE0`);
  const res = await fetch(CONFIG.guildApi + "/auth/signup", {
    method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ primary_address: acc.address, signature, pubkey: account.pubkey, guild_id: guild.id, username: account.username, pfp: null }),
  });
  const body = await res.text();
  if (!res.ok && !/resource_already_exists/i.test(body)) throw new Error(`Signup failed (HTTP ${res.status}): ${body.slice(0, 300)}`);
  log("The guild accepted. Its backend now submits your join on chain; waiting for your player to appear…");
  return account;
}

export async function waitForPlayer(account, log) {
  for (let i = 0; i < 72 && !account.playerId; i++) {
    account.playerId = await playerIdFor(account.address);
    if (account.playerId) break;
    if (i % 3 === 0) log(`…still waiting (${i * 5} s). Each block is about 6 seconds.`);
    await sleep(5000);
  }
  if (account.playerId) { saveAccount(account); log(`You are player ${account.playerId}.`); }
  else log("Not on chain yet. The guild may be busy; this page keeps waiting if you reload.");
  return account;
}

// ------------------------------------------------------------------ Guild API
let TOKEN = null;
async function guildToken(account) {
  if (TOKEN && TOKEN.until > Date.now()) return TOKEN.value;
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
export const API_LOG = [];
export async function api(path, { ttl = 30000 } = {}) {
  const account = loadAccount();
  const hit = CACHE.get(path);
  if (hit && Date.now() - hit.at < ttl) return hit.value;
  const p = (async () => {
    const token = account?.playerId ? await guildToken(account) : null;
    const r = await fetch(CONFIG.guildApi + path, { credentials: "omit", headers: token ? { Authorization: `Bearer ${token}` } : {} });
    const d = await r.json().catch(() => ({ success: false, errors: { http: r.status } }));
    API_LOG.unshift({ path, ok: !!d.success, at: new Date() });
    if (API_LOG.length > 100) API_LOG.pop();
    return d;
  })();
  CACHE.set(path, { at: Date.now(), value: p });
  p.catch(() => CACHE.delete(path));
  return p;
}
export const apiData = async (path, opts) => { try { const d = await api(path, opts); return d?.success ? d.data : null; } catch { return null; } };
export const forget = (prefix = "") => { for (const k of [...CACHE.keys()]) if (k.startsWith(prefix)) CACHE.delete(k); };

// ------------------------------------------------------------------ signing
const registry = new Registry(msgTypes);
export const msgType = Object.fromEntries(msgTypes);

export function buildMsg(typeUrl, payload, account) {
  const type = msgType[typeUrl];
  if (!type) throw new Error(`Unknown message ${typeUrl}`);
  return { typeUrl, value: type.fromPartial({ ...messagePayloadToWire(typeUrl, payload), creator: account.address }) };
}

async function signTx(account, msg) {
  const wallet = await walletFor(account);
  const [acc] = await wallet.getAccounts();
  const info = await lcdOr(`/cosmos/auth/v1beta1/accounts/${account.address}`);
  if (!info?.account) throw new Error("This address has no account on chain yet. Wait for your player to appear, then try again.");
  const bodyBytes = registry.encodeTxBody({ messages: [msg], memo: "structs.ai lab" });
  const pubkey = encodePubkey(encodeSecp256k1Pubkey(acc.pubkey));
  const authInfoBytes = makeAuthInfoBytes([{ pubkey, sequence: Number(info.account.sequence) }], CONFIG.fee.amount, Number(CONFIG.fee.gas));
  const signDoc = makeSignDoc(bodyBytes, authInfoBytes, CONFIG.chainId, Number(info.account.account_number));
  const { signature } = await wallet.signDirect(account.address, signDoc);
  return toBase64(TxRaw.encode(TxRaw.fromPartial({ bodyBytes, authInfoBytes, signatures: [fromBase64(signature.signature)] })).finish());
}
async function lcdPost(path, body) {
  const r = await fetch(CONFIG.lcd + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json();
}
export async function simulate(account, msg) {
  const d = await lcdPost("/cosmos/tx/v1beta1/simulate", { tx_bytes: await signTx(account, msg) });
  if (d.code || d.message) { const e = new Error(d.message || "simulation failed"); e.code = d.code; throw e; }
  return Number(d.gas_info?.gas_used || 0);
}
// One transaction at a time per account: the chain tracks a sequence number.
let QUEUE = Promise.resolve();
export function broadcast(account, msg) {
  const run = async () => {
    const d = await lcdPost("/cosmos/tx/v1beta1/txs", { tx_bytes: await signTx(account, msg), mode: "BROADCAST_MODE_SYNC" });
    const resp = d.tx_response;
    if (!resp) { const e = new Error(d.message || "broadcast failed"); e.code = d.code; throw e; }
    if (resp.code !== 0) return { stage: "check", ...resp };
    for (let i = 0; i < 20; i++) {
      await sleep(3000);
      const t = await lcdOr(`/cosmos/tx/v1beta1/txs/${resp.txhash}`);
      if (t?.tx_response) return { stage: "block", ...t.tx_response };
    }
    return { stage: "pending", ...resp };
  };
  const p = QUEUE.then(run, run);
  QUEUE = p.catch(() => {});
  return p;
}

/** The error code a failure carries, wherever it was put. */
export function errorCode(e) {
  const text = e?.message || String(e);
  return e?.code && e.code !== 2 ? e.code : (text.match(/code[ :=]+(\d{3,4})/) || text.match(/\[(\d{4})\]/) || text.match(/\((\d{4})\)/) || [])[1];
}

// ------------------------------------------------------------------ the same step elsewhere
// Every action the Lab sends, as the structsd command and the Structs Desktop MCP call.
const FLAGS = "--from lab --gas auto --gas-adjustment 1.5";
const AMBIT_NAME = Object.fromEntries(Object.entries(AMBITS).map(([k, v]) => [v, k]));
export function elsewhere(typeUrl, p) {
  const t = typeUrl.replace("/structs.structs.Msg", "");
  const m = {
    PlanetExplore: [`structsd tx structs planet-explore ${FLAGS} -- ${p.playerId}`, `structs_action { action: "explore" }`],
    StructBuildInitiate: [`structsd tx structs struct-build-initiate ${FLAGS} -- ${p.playerId} ${p.structTypeId} ${AMBIT_NAME[p.operatingAmbit] || p.operatingAmbit} ${p.slot}`, `structs_action { action: "build", args: { struct_type: ${p.structTypeId}, ambit: "${AMBIT_NAME[p.operatingAmbit] || p.operatingAmbit}", slot: ${p.slot} } }`],
    StructBuildComplete: [`structsd tx structs struct-build-compute -D 3 ${FLAGS} -y -- ${p.structId}`, `structs_hash (the Desktop app hashes and submits builds itself)`],
    StructOreMinerComplete: [`structsd tx structs struct-ore-mine-compute -D 3 ${FLAGS} -y -- ${p.structId}`, `structs_action { action: "mine", args: { struct_id: "${p.structId}" } }`],
    StructOreRefineryComplete: [`structsd tx structs struct-ore-refine-compute -D 3 ${FLAGS} -y -- ${p.structId}`, `structs_action { action: "refine", args: { struct_id: "${p.structId}" } }`],
    PlanetRaidComplete: [`structsd tx structs planet-raid-compute -D 3 ${FLAGS} -y -- ${p.fleetId}`, `structs_action { action: "raid", args: { target_id: "<planet>" } }`],
    StructActivate: [`structsd tx structs struct-activate ${FLAGS} -- ${p.structId}`, `structs_action { action: "activate", args: { struct_id: "${p.structId}" } }`],
    StructDeactivate: [`structsd tx structs struct-deactivate ${FLAGS} -- ${p.structId}`, `structs_action { action: "deactivate", args: { struct_id: "${p.structId}" } }`],
    FleetMove: [`structsd tx structs fleet-move ${FLAGS} -- ${p.fleetId} ${p.destinationLocationId}`, `structs_action { action: "move_fleet", args: { destination: "${p.destinationLocationId}" } }`],
  }[t];
  return m ? { cli: m[0], mcp: m[1] } : null;
}
