// The structs.ai Lab: learn Structs by playing it.
//
// 1. A disposable account: a real testnet player, created on first use, kept in
//    this browser's localStorage, exportable.
// 2. Live lookups of that player through the chain and the Guild API.
// 3. The GRASS event stream over NATS, with filters.
// 4. A message builder: sign, simulate, send, and see the result explained.
//
// Signing, encoding and signup follow structs-webapp (vendored codecs; see
// ../vendor/PROVENANCE.md). Nothing here talks to a server of ours: the browser
// speaks to the chain, the guild's API and GRASS directly.

import { DirectSecp256k1HdWallet, Registry, makeAuthInfoBytes, makeSignDoc, encodePubkey } from "@cosmjs/proto-signing";
import { encodeSecp256k1Pubkey } from "@cosmjs/amino";
import { Secp256k1, sha256 } from "@cosmjs/crypto";
import { toHex, toBase64, fromBase64 } from "@cosmjs/encoding";
import { TxRaw } from "cosmjs-types/cosmos/tx/v1beta1/tx";
import { wsconnect } from "@nats-io/nats-core";
import { msgTypes } from "./registry.js";
import schemas from "../vendor/structs.structs/message-schemas.json";
import { messagePayloadToWire } from "../vendor/MessagePayload.js";

const CONFIG = {
  guildApi: "https://beta.playstructs.com/api",
  lcd: "https://public.testnet.structs.network",
  grass: "wss://beta.playstructs.com:1443",
  chainId: "structstestnet-111",
  fee: { amount: [{ denom: "ualpha", amount: "0" }], gas: "20000000" }, // Structs free-gas path
  storageKey: "structs-lab-account-v1",
};

const $ = (sel, root = document) => root.querySelector(sel);
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) n.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return n;
};
const pretty = (v) => JSON.stringify(v, null, 2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const registry = new Registry(msgTypes);
const msgType = Object.fromEntries(msgTypes);

// ------------------------------------------------------------------ knowledge
// The docs' own data: rules, facts and error strings, explained in the lab.
let KNOW = { rules: [], facts: [], errors: [] };
async function loadKnowledge() {
  const [r, f, e] = await Promise.all(["/rules.json", "/facts.json", "/errors.json"].map((u) => fetch(u).then((x) => x.json()).catch(() => null)));
  KNOW = { rules: r?.rules || [], facts: f?.facts || [], errors: e?.errors || [] };
}

/** Turn a failure into a lesson: the error entries it matches, the rules that cite its code, and where to read. */
function explain(text, code, codespace) {
  const t = String(text || "").toLowerCase();
  const codeStr = code ? String(code) : (t.match(/\((\d{4})\)/) || [])[1] || "";
  const pieces = (row) => (String(row.match).match(/`([^`]+)`/g) || [row.match]).map((x) => x.replace(/`/g, "").toLowerCase()
    .split(/\b[nmxy]\b|…/)[0].replace(/[(\[].*$/, "").trim()).filter((x) => x.length > 5);
  const rows = KNOW.errors.filter((row) => (row.code && row.code === codeStr && row.codespace !== "sdk") || pieces(row).some((piece) => t.includes(piece)));
  const rules = codeStr ? KNOW.rules.filter((r) => r.statement.includes(`(${codeStr})`) || r.statement.includes(` ${codeStr}`)) : [];
  return { rows: rows.slice(0, 3), rules: rules.slice(0, 2), codespace };
}

const DOC_LINK = /\[([^\]]+)\]\(([^)]+)\)/g;
function withLinks(text) {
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

function lessonCard(lesson) {
  const box = el("div", { class: "lab-lesson" });
  if (!lesson.rows.length && !lesson.rules.length) {
    box.append(el("p", {}, "The docs have no stored explanation for this error yet. Try the ", el("a", { href: "/play/errors" }, "error lookup"), ", and tell us — so the docs learn it too."));
    return box;
  }
  box.append(el("p", { class: "lab-label" }, "WHY IT HAPPENED"));
  for (const row of lesson.rows) {
    box.append(el("div", { class: "lab-why" }, el("strong", {}, row.meaning.replace(/`/g, "")), el("p", {}, ...withLinks(row.fix))));
  }
  for (const r of lesson.rules) {
    box.append(el("div", { class: "lab-rule" }, el("code", {}, r.id), " ", r.statement, " ", el("a", { href: "/" + r.home.replace(/\.md$/, "").replace(/index$/, "") }, "read more")));
  }
  return box;
}

// ------------------------------------------------------------------ account
function loadAccount() {
  try { return JSON.parse(localStorage.getItem(CONFIG.storageKey) || "null"); } catch { return null; }
}
function saveAccount(a) { localStorage.setItem(CONFIG.storageKey, JSON.stringify(a)); }

async function walletFor(account) {
  return DirectSecp256k1HdWallet.fromMnemonic(account.mnemonic, { prefix: "structs" });
}

async function signText(wallet, text) {
  const [acc] = await wallet.getAccountsWithPrivkeys();
  const sig = await Secp256k1.createSignature(sha256(new TextEncoder().encode(text)), acc.privkey);
  return toHex(sig.toFixedLength());
}

async function lcd(path) {
  const r = await fetch(CONFIG.lcd + path);
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
  return r.json();
}

async function playerIdFor(address) {
  try {
    const d = await lcd(`/structs/address/${address}`);
    const id = d.playerId || d.Address?.playerId;
    return id && id !== "1-0" ? id : null;
  } catch { return null; }
}

async function createAccount(log) {
  const guild = (await fetch(CONFIG.guildApi + "/guild/this", { credentials: "omit" }).then((r) => r.json())).data;
  log(`Joining ${guild.name} (${guild.id}) on ${CONFIG.chainId}.`);
  const wallet = await DirectSecp256k1HdWallet.generate(24, { prefix: "structs" });
  const [acc] = await wallet.getAccountsWithPrivkeys();
  const account = {
    mnemonic: wallet.mnemonic, address: acc.address, pubkey: toHex(acc.pubkey), guildId: guild.id,
    guildName: guild.name, username: `lab-${acc.address.slice(-6)}`, createdAt: new Date().toISOString(), playerId: null,
  };
  saveAccount(account); // save first: the key exists even if signup fails
  log("Made a new key in this browser. Signing the guild's join request (no funds needed).");
  const signature = await signText(wallet, `GUILD${guild.id}ADDRESS${acc.address}NONCE0`);
  const res = await fetch(CONFIG.guildApi + "/auth/signup", {
    method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ primary_address: acc.address, signature, pubkey: account.pubkey, guild_id: guild.id, username: account.username, pfp: null }),
  });
  const body = await res.text();
  if (!res.ok && !/resource_already_exists/i.test(body)) throw new Error(`Signup failed (HTTP ${res.status}): ${body.slice(0, 300)}`);
  log("The guild accepted the request. Its backend now submits your join on chain; waiting for your player to appear…");
  return account;
}

async function waitForPlayer(account, log) {
  for (let i = 0; i < 60 && !account.playerId; i++) {
    account.playerId = await playerIdFor(account.address);
    if (account.playerId) break;
    if (i % 3 === 0) log(`…still waiting (${i * 5}s). Each block is about 6 seconds.`);
    await sleep(5000);
  }
  if (account.playerId) { saveAccount(account); log(`You are player ${account.playerId}.`); }
  else log("Not on chain yet. The guild may be busy; reload this page later and the lab will keep waiting.");
  return account;
}

// Guild API bearer token, signed fresh (valid for a day).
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

async function guildGet(account, path) {
  const token = await guildToken(account);
  const r = await fetch(CONFIG.guildApi + path, { credentials: "omit", headers: { Authorization: `Bearer ${token}` } });
  const d = await r.json().catch(() => ({ success: false, errors: { http: r.status } }));
  return d;
}

// ------------------------------------------------------------------ panel 1: account + lookups
const FIELD_HELP = {
  capacity: ["Your own power, in mW (1,000 mW = 1 W).", "/knowledge/mechanics/power"],
  capacitySecondary: ["Power you receive from your substation.", "/run/guild-power"],
  connectionCapacity: ["Your share of your substation's power.", "/run/guild-power"],
  load: ["Power your player draws.", "/knowledge/mechanics/power"],
  structsLoad: ["Power your structs draw.", "/knowledge/mechanics/power"],
  ore: ["Stored ore: the only thing a raid can take.", "/raid/"],
  lastAction: ["Block of your last charge action; charge = blocks since then.", "/knowledge/mechanics/building#charge-accumulation"],
  planetId: ["Your planet. Explore one if this is empty.", "/new/hour-1"],
  fleetId: ["Your fleet. It appears at your first explore.", "/knowledge/mechanics/fleet"],
  rocks: ["Spendable Alpha in your vault, in ualpha.", "/knowledge/mechanics/energy#vaults-where-game-alpha-lives"],
};

function annotate(obj) {
  const list = el("dl", { class: "lab-dl" });
  const walk = (o, prefix = "") => {
    for (const [k, v] of Object.entries(o || {})) {
      if (v && typeof v === "object" && !Array.isArray(v)) { walk(v, prefix + k + "."); continue; }
      const help = FIELD_HELP[k];
      list.append(el("dt", {}, prefix + k), el("dd", {}, el("code", {}, String(v)), help ? el("span", { class: "lab-help" }, " — ", help[0], " ", el("a", { href: help[1] }, "why")) : null));
    }
  };
  walk(obj);
  return list;
}

async function renderLookups(account) {
  const out = $("#lab-lookups");
  out.replaceChildren(el("p", {}, "Reading the chain…"));
  try {
    const p = await lcd(`/structs/player/${account.playerId}`);
    const grid = p.gridAttributes || {};
    // The Guild API computes your substation share; the player record alone does not hold it.
    const power = (await guildGet(account, `/player/${account.playerId}/power`).catch(() => null))?.data;
    const headroom = power ? Number(power.margin_p) : Number(grid.capacity || 0) - Number(grid.load || 0) - Number(grid.structsLoad || 0);
    const headroomNote = power
      ? `own ${Number(power.capacity_p) / 1000} W + substation share ${Number(power.connection_capacity_p) / 1000} W − load ${Number(power.total_load_p) / 1000} W`
      : "own capacity − load (substation share unavailable)";
    const cards = el("div", { class: "lab-cards" },
      el("div", { class: "lab-card" }, el("span", { class: "lab-label" }, "PLAYER"), el("strong", {}, account.playerId), el("span", {}, `guild ${p.Player?.guildId || account.guildId} · planet ${p.Player?.planetId || "none yet"}`)),
      el("div", { class: "lab-card" }, el("span", { class: "lab-label" }, "POWER HEADROOM"), el("strong", {}, `${(headroom / 1000).toLocaleString()} W`), el("span", {}, headroomNote)),
      el("div", { class: "lab-card" }, el("span", { class: "lab-label" }, "STORED ORE"), el("strong", {}, grid.ore || "0"), el("span", {}, "the only thing a raid can take")),
      el("div", { class: "lab-card" }, el("span", { class: "lab-label" }, "VAULT ALPHA"), el("strong", {}, `${p.playerInventory?.rocks?.amount || "0"} ualpha`), el("span", {}, "cannot be stolen")),
    );
    out.replaceChildren(cards, el("details", {}, el("summary", {}, "Everything the chain says about you, explained"), annotate({ Player: p.Player, gridAttributes: grid, playerInventory: p.playerInventory })));
    const extra = el("div", { class: "lab-extra" });
    out.append(extra);
    if (power) extra.append(el("details", {}, el("summary", {}, `Power (Guild API) · GET /api/player/${account.playerId}/power`), el("pre", {}, pretty(power))));
    for (const [label, path] of [["Structs (Guild API)", `/struct/player/${account.playerId}`], ["Fleet (Guild API)", `/fleet/player/${account.playerId}`]]) {
      const d = await guildGet(account, path).catch((e) => ({ success: false, errors: { error: e.message } }));
      extra.append(el("details", {}, el("summary", {}, `${label} · GET /api${path}`), el("pre", {}, pretty(d.data ?? d.errors))));
    }
    if (p.Player?.planetId) {
      const planet = await lcd(`/structs/planet/${p.Player.planetId}`).catch(() => null);
      if (planet) extra.append(el("details", { open: "" }, el("summary", {}, `Planet ${p.Player.planetId}`), annotate({ Planet: planet.Planet, planetAttributes: planet.planetAttributes })));
    }
  } catch (e) {
    out.replaceChildren(el("p", { class: "lab-error" }, e.message));
  }
}

function renderAccount() {
  const box = $("#lab-account");
  const account = loadAccount();
  const log = (m) => $("#lab-log").append(el("li", {}, m));
  if (!account) {
    box.replaceChildren(
      el("p", {}, "Start with a disposable testnet player: a new key made in this browser, joined to a guild, saved here so it is still yours next visit. No funds, no sign-in, nothing to install."),
      el("button", { class: "lab-btn primary", type: "button", onclick: async (ev) => {
        ev.target.disabled = true;
        try { const a = await createAccount(log); await waitForPlayer(a, log); renderAccount(); }
        catch (e) { log("✗ " + e.message); ev.target.disabled = false; }
      } }, "Start playing"),
      el("ul", { id: "lab-log", class: "lab-log" }),
    );
    return;
  }
  box.replaceChildren(
    el("div", { class: "lab-who" },
      el("span", { class: "lab-label" }, "YOUR LAB PLAYER"),
      el("strong", {}, account.playerId || "waiting for the chain…"),
      el("code", {}, account.address),
      el("span", {}, `${account.guildName || account.guildId} · made ${new Date(account.createdAt).toLocaleString()}`),
    ),
    el("div", { class: "lab-row" },
      el("button", { class: "lab-btn", type: "button", onclick: () => account.playerId ? renderLookups(account) : waitForPlayer(account, log).then(renderAccount) }, account.playerId ? "Refresh lookups" : "Check again"),
      el("button", { class: "lab-btn", type: "button", onclick: () => {
        const w = el("div", { class: "lab-secret" }, el("p", {}, "Your recovery phrase. Anyone with it controls this player. Keep it to take this player to the full game or the CLI (structsd keys add NAME --recover)."), el("code", {}, account.mnemonic));
        box.append(w);
      } }, "Export recovery phrase"),
      el("button", { class: "lab-btn danger", type: "button", onclick: () => {
        if (confirm("Forget this lab player? Without the recovery phrase you cannot get it back.")) { localStorage.removeItem(CONFIG.storageKey); location.reload(); }
      } }, "Forget"),
    ),
    el("ul", { id: "lab-log", class: "lab-log" }),
  );
  if (account.playerId) renderLookups(account);
  else waitForPlayer(account, log).then(() => account.playerId && renderAccount());
}

// ------------------------------------------------------------------ panel 2: GRASS
let NC = null, SUB = null, PAUSED = false;
function streamPresets(account) {
  const p = [["Everything", "structs.>"], ["Blocks", "consensus"], ["All planets (raids, structs, fleets)", "structs.planet.>"], ["All guilds", "structs.guild.>"]];
  if (account?.playerId) p.push(["Me", `structs.player.${account.guildId}.${account.playerId}`]);
  return p;
}

async function startStream() {
  const subject = $("#lab-subject").value.trim() || "structs.>";
  const catFilter = $("#lab-category").value.trim().toLowerCase();
  const list = $("#lab-events");
  const status = $("#lab-stream-status");
  try {
    if (!NC) { status.textContent = "Connecting to GRASS…"; NC = await wsconnect({ servers: CONFIG.grass, maxReconnectAttempts: -1, reconnectTimeWait: 2000 }); }
    if (SUB) SUB.unsubscribe();
    SUB = NC.subscribe(subject);
    status.textContent = `Subscribed to ${subject}${catFilter ? ` · category contains "${catFilter}"` : ""}`;
    (async () => {
      for await (const m of SUB) {
        if (PAUSED) continue;
        let d; try { d = m.json(); } catch { continue; }
        const cat = String(d.category || "");
        if (catFilter && !cat.toLowerCase().includes(catFilter)) continue;
        const row = el("details", { class: "lab-event" },
          el("summary", {}, el("code", {}, m.subject), " ", el("strong", {}, cat || "—"), d.stub ? el("span", { class: "lab-help" }, " · oversized: details stay in the database") : null),
          el("pre", {}, pretty(d)),
        );
        list.prepend(row);
        while (list.children.length > 200) list.lastChild.remove();
      }
    })();
  } catch (e) {
    status.textContent = "Could not connect: " + e.message;
  }
}

function renderStream() {
  const account = loadAccount();
  const presets = streamPresets(account);
  $("#lab-stream").replaceChildren(
    el("div", { class: "lab-row" },
      el("label", { for: "lab-subject" }, "Subject"),
      el("input", { id: "lab-subject", value: "structs.>", spellcheck: "false" }),
      el("label", { for: "lab-category" }, "Category contains"),
      el("input", { id: "lab-category", placeholder: "raid_status", spellcheck: "false" }),
      el("button", { class: "lab-btn primary", type: "button", onclick: startStream }, "Listen"),
      el("button", { class: "lab-btn", type: "button", onclick: (e) => { PAUSED = !PAUSED; e.target.textContent = PAUSED ? "Resume" : "Pause"; } }, "Pause"),
      el("button", { class: "lab-btn", type: "button", onclick: () => $("#lab-events").replaceChildren() }, "Clear"),
    ),
    el("div", { class: "lab-row" }, el("span", { class: "lab-label" }, "PRESETS"), ...presets.map(([name, subj]) => el("button", { class: "lab-chip", type: "button", onclick: () => { $("#lab-subject").value = subj; startStream(); } }, name))),
    el("p", { id: "lab-stream-status", class: "lab-help" }, "Not connected. NATS wildcards: * matches one token, > matches the rest. Planet subjects end with the owner's player ID, so use structs.planet.2-1.* for one planet."),
    el("div", { id: "lab-events", class: "lab-events" }),
  );
}

// ------------------------------------------------------------------ panel 3: message builder
// Sign, simulate and broadcast over the public REST endpoint: the same steps a
// SigningStargateClient takes, without carrying every Cosmos module's types.
async function signTx(account, msg, gasLimit) {
  const wallet = await walletFor(account);
  const [acc] = await wallet.getAccounts();
  const info = await lcd(`/cosmos/auth/v1beta1/accounts/${account.address}`).catch(() => null);
  if (!info?.account) throw new Error("This address has no account on chain yet. Wait for your player to appear, then try again.");
  const accountNumber = Number(info.account.account_number);
  const sequence = Number(info.account.sequence);
  const bodyBytes = registry.encodeTxBody({ messages: [msg], memo: "" });
  const pubkey = encodePubkey(encodeSecp256k1Pubkey(acc.pubkey));
  const authInfoBytes = makeAuthInfoBytes([{ pubkey, sequence }], CONFIG.fee.amount, Number(gasLimit));
  const signDoc = makeSignDoc(bodyBytes, authInfoBytes, CONFIG.chainId, accountNumber);
  const { signature } = await wallet.signDirect(account.address, signDoc);
  return toBase64(TxRaw.encode(TxRaw.fromPartial({ bodyBytes, authInfoBytes, signatures: [fromBase64(signature.signature)] })).finish());
}

async function lcdPost(path, body) {
  const r = await fetch(CONFIG.lcd + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json();
}

async function simulate(account, msg) {
  const d = await lcdPost("/cosmos/tx/v1beta1/simulate", { tx_bytes: await signTx(account, msg, CONFIG.fee.gas) });
  if (d.code || d.message) { const e = new Error(d.message || "simulation failed"); e.code = d.code; throw e; }
  return Number(d.gas_info?.gas_used || 0);
}

async function broadcast(account, msg) {
  const d = await lcdPost("/cosmos/tx/v1beta1/txs", { tx_bytes: await signTx(account, msg, CONFIG.fee.gas), mode: "BROADCAST_MODE_SYNC" });
  const resp = d.tx_response;
  if (!resp) { const e = new Error(d.message || "broadcast failed"); e.code = d.code; throw e; }
  if (resp.code !== 0) return { stage: "check", ...resp };
  for (let i = 0; i < 20; i++) {
    await sleep(3000);
    const t = await fetch(`${CONFIG.lcd}/cosmos/tx/v1beta1/txs/${resp.txhash}`).then((x) => x.json()).catch(() => null);
    if (t?.tx_response) return { stage: "block", ...t.tx_response };
  }
  return { stage: "pending", ...resp };
}

const AMBITS = { water: 1, land: 2, air: 3, space: 4 };
const PRESETS = [
  { name: "Explore a planet", type: "/structs.structs.MsgPlanetExplore", fill: (a) => ({ playerId: a.playerId }), why: "Always your first action. A new planet holds 5 ore and 4 slots per ambit." },
  { name: "Build an Ore Extractor", type: "/structs.structs.MsgStructBuildInitiate", fill: (a) => ({ playerId: a.playerId, structTypeId: "14", operatingAmbit: AMBITS.land, slot: "0" }), why: "Needs 500 W of headroom, your Command Ship online and your fleet home. Costs 1 charge." },
  { name: "Build an Ore Refinery", type: "/structs.structs.MsgStructBuildInitiate", fill: (a) => ({ playerId: a.playerId, structTypeId: "15", operatingAmbit: AMBITS.land, slot: "1" }), why: "Initiate one block after the Extractor: one charge action per block." },
  { name: "Activate a struct", type: "/structs.structs.MsgStructActivate", fill: () => ({ structId: "" }), why: "Needs 2 charge: wait two blocks after your last charge action." },
  { name: "Deactivate a struct", type: "/structs.structs.MsgStructDeactivate", fill: () => ({ structId: "" }), why: "Frees power. Costs no charge and works even while you are offline." },
];

function fieldInput(name, spec, value) {
  if (spec.type === "enum" && /ambit/i.test(name)) {
    const sel = el("select", { "data-field": name, "data-type": "enum" }, Object.entries(AMBITS).map(([k, v]) => el("option", { value: String(v), ...(Number(value) === v ? { selected: "" } : {}) }, k)));
    return sel;
  }
  return el("input", { "data-field": name, "data-type": spec.type, value: value ?? "", placeholder: spec.type, spellcheck: "false" });
}

function renderForm(typeUrl, values = {}, why = "") {
  const schema = schemas[typeUrl] || {};
  const form = $("#lab-form");
  form.replaceChildren(
    el("p", { class: "lab-help" }, el("code", {}, typeUrl), why ? " — " + why : ""),
    ...Object.entries(schema).filter(([n]) => n !== "creator").map(([n, spec]) => el("div", { class: "lab-field" }, el("label", {}, n), fieldInput(n, spec, values[n]))),
  );
  form.dataset.type = typeUrl;
}

function readForm() {
  const form = $("#lab-form");
  const payload = {};
  for (const inp of form.querySelectorAll("[data-field]")) {
    const t = inp.dataset.type, v = inp.value.trim();
    if (v === "") continue;
    payload[inp.dataset.field] = ["enum", "int32", "uint32"].includes(t) ? Number(v) : t === "bool" ? v === "true" : v;
  }
  return { typeUrl: form.dataset.type, payload };
}

async function runMessage(send) {
  const account = loadAccount();
  const out = $("#lab-result");
  if (!account?.playerId) { out.replaceChildren(el("p", {}, "Start playing first: the builder signs as your lab player.")); return; }
  const { typeUrl, payload } = readForm();
  out.replaceChildren(el("p", {}, send ? "Signing and sending…" : "Simulating (nothing is sent)…"));
  let msg;
  try {
    const type = msgType[typeUrl];
    msg = { typeUrl, value: type.fromPartial({ ...messagePayloadToWire(typeUrl, payload), creator: account.address }) };
  } catch (e) { out.replaceChildren(el("p", { class: "lab-error" }, "Could not build the message: " + e.message)); return; }
  const shown = el("details", {}, el("summary", {}, "The message you signed"), el("pre", {}, pretty({ typeUrl, value: { ...payload, creator: account.address } })));
  try {
    const gas = await simulate(account, msg);
    if (!send) { out.replaceChildren(el("p", { class: "lab-ok" }, `✓ The chain would accept this (simulated gas ${gas.toLocaleString()}). Nothing was sent.`), shown); return; }
    const res = await broadcast(account, msg);
    if (res.stage === "pending") {
      out.replaceChildren(el("p", {}, `Sent (${res.txhash.slice(0, 12)}…) but not in a block yet. Check again in a few seconds.`), shown);
    } else if (res.code === 0) {
      const events = (res.events || []).filter((e) => e.type.startsWith("structs"));
      out.replaceChildren(el("p", { class: "lab-ok" }, `✓ Included in block ${res.height}. `, el("a", { href: `${CONFIG.lcd}/cosmos/tx/v1beta1/txs/${res.txhash}` }, "transaction")), shown,
        el("details", {}, el("summary", {}, `Events the chain emitted (${events.length})`), el("pre", {}, pretty(events))));
      if (typeUrl.endsWith("MsgStructBuildInitiate")) {
        const ev = events.find((e) => e.type === "structs.structs.EventStruct");
        const id = ev && (() => { try { return JSON.parse(ev.attributes.find((a) => a.key === "structure").value).id; } catch { return null; } })();
        if (id) {
          $("#lab-pow-id").value = id;
          $(".lab-pow").open = true;
          out.append(el("p", { class: "lab-help" }, `Your new struct is ${id}. It is built but not finished: next, finish it with proof-of-work below.`));
        }
      }
      renderLookups(account);
    } else {
      out.replaceChildren(el("p", { class: "lab-error" }, `✗ ${res.stage === "check" ? "Rejected before it reached a block" : `Failed in block ${res.height}`}: ${res.codespace || ""} code ${res.code}`), el("pre", {}, res.raw_log || ""), lessonCard(explain(res.raw_log, res.code, res.codespace)), shown);
    }
  } catch (e) {
    const text = e.message || String(e);
    const code = e.code && e.code !== 2 ? e.code : (text.match(/code[ :=]+(\d{3,4})/) || text.match(/\[(\d{4})\]/) || [])[1];
    out.replaceChildren(el("p", { class: "lab-error" }, send ? "✗ The chain rejected it." : "✗ The chain would reject this."), el("pre", {}, text.slice(0, 1200)), lessonCard(explain(text, code)), shown);
  }
}

// Proof-of-work, gated the way -D is meant to work: wait until the work is old enough, then hash.
function difficulty(age, range) {
  age = BigInt(age); range = BigInt(range);
  if (age <= 1n || range <= 1n) return 64;
  const ageTo63 = age ** 63n;
  let k = 0, r = 1n;
  for (let i = 1; i <= 63; i++) { r *= range; if (r > ageTo63) break; k = i; }
  return 64 - k;
}

async function completeBuild() {
  const account = loadAccount();
  const out = $("#lab-result");
  const structId = $("#lab-pow-id").value.trim();
  const target = Number($("#lab-pow-target").value || 4);
  if (!account?.playerId || !structId) { out.replaceChildren(el("p", {}, "Start playing and enter the ID of a struct you started building.")); return; }
  try {
    const s = await lcd(`/structs/struct/${structId}`);
    const start = s.structAttributes?.blockStartBuild;
    if (!start || start === "0") throw new Error("That struct is not waiting for a build proof.");
    const type = (await lcd(`/structs/struct_type/${s.Struct.type}`)).StructType;
    const range = type.buildDifficulty;
    let d;
    for (;;) {
      const height = Number((await lcd("/cosmos/base/tendermint/v1beta1/blocks/latest")).block.header.height);
      d = difficulty(height - Number(start), range);
      out.replaceChildren(el("p", {}, `${type.type}: build difficulty range ${range}. Age ${height - Number(start)} blocks → difficulty ${d} (leading hex zeros needed). Waiting for ≤ ${target}; no CPU is spent while waiting.`));
      if (d <= target) break;
      await sleep(6000);
    }
    out.append(el("p", {}, `Hashing at difficulty ${d}…`));
    const prefix = "0".repeat(d);
    const enc = new TextEncoder();
    let nonce = 0, proof = "";
    for (;;) {
      for (let i = 0; i < 20000; i++, nonce++) {
        const h = toHex(sha256(enc.encode(`${structId}BUILD${start}NONCE${nonce}`)));
        if (h.startsWith(prefix)) { proof = h; break; }
      }
      if (proof) break;
      await sleep(0);
    }
    out.append(el("p", {}, `Found nonce ${nonce}: ${proof.slice(0, 16)}… Submitting the proof.`));
    renderForm("/structs.structs.MsgStructBuildComplete", { structId, proof, nonce: String(nonce) }, "The proof you just computed.");
    await runMessage(true);
  } catch (e) { out.replaceChildren(el("p", { class: "lab-error" }, e.message)); }
}

function renderBuilder() {
  const account = loadAccount();
  const types = Object.keys(schemas).filter((t) => t.startsWith("/structs.structs.Msg") && msgType[t]).sort();
  $("#lab-builder").replaceChildren(
    el("div", { class: "lab-row" }, el("span", { class: "lab-label" }, "START WITH"), ...PRESETS.map((p) => el("button", { class: "lab-chip", type: "button", onclick: () => renderForm(p.type, account?.playerId ? p.fill(account) : {}, p.why) }, p.name))),
    el("div", { class: "lab-row" },
      el("label", { for: "lab-type" }, "Or any message"),
      el("select", { id: "lab-type", onchange: (e) => renderForm(e.target.value) }, types.map((t) => el("option", { value: t }, t.replace("/structs.structs.Msg", "")))),
    ),
    el("div", { id: "lab-form", class: "lab-form" }),
    el("div", { class: "lab-row" },
      el("button", { class: "lab-btn", type: "button", onclick: () => runMessage(false) }, "Check it (simulate)"),
      el("button", { class: "lab-btn primary", type: "button", onclick: () => runMessage(true) }, "Send it"),
    ),
    el("details", { class: "lab-pow" }, el("summary", {}, "Finish a build with proof-of-work"),
      el("p", { class: "lab-help" }, "Builds finish with a proof whose difficulty falls as the build ages. This waits until it is cheap, then hashes in your browser — the way -D is meant to work."),
      el("div", { class: "lab-row" }, el("label", { for: "lab-pow-id" }, "Struct ID"), el("input", { id: "lab-pow-id", placeholder: "5-123" }), el("label", { for: "lab-pow-target" }, "Wait until difficulty ≤"), el("input", { id: "lab-pow-target", value: "4", size: "3" }), el("button", { class: "lab-btn", type: "button", onclick: completeBuild }, "Wait, hash, submit"))),
    el("div", { id: "lab-result", class: "lab-result" }),
  );
  renderForm(PRESETS[0].type, account?.playerId ? PRESETS[0].fill(account) : {}, PRESETS[0].why);
}

// ------------------------------------------------------------------ boot
loadKnowledge().finally(() => { renderAccount(); renderStream(); renderBuilder(); });
