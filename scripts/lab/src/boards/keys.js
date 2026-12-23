// L9 Keys on your player: #keys and its pages (/add, /edit/<address>, /revoke/<address>).
// Every key and its permissions are read from the chain: the full list by walking
// /structs/address_by_player (cached in this browser, since the walk pages over every address
// on chain), and each key this browser knows by /structs/address/<address>. A key made here
// signs its registration proof here; its recovery phrase stays in this browser, like the Lab
// key's. Labels ("Agent key 1") are this browser's names; the chain knows only addresses.

import { el, fmt, lcd, lcdOr, loadAccount, buildMsg, forget, flags, setFlag, CONFIG, grams, walletFromWords, newWallet } from "../core.js";
import { S, fresh, refresh } from "../state.js";
import { idLink, kv } from "../ui/base.js";
import { decision } from "../ui/decision.js";
import { field, checks } from "../ui/form.js";
import { disclosure } from "../ui/region.js";
import { card, stateBlock, button } from "../ui/sui.js";
import { pageLink, backLink, page } from "../ui/nav.js";
import { paged } from "../ui/board.js";
import { DZ } from "../ui/rules.js";
import { HOST } from "../host.js";
import { elsewhereBox } from "../send.js";
import { PERM, PERM_BITS, KEY_ROWS, bitWords, maskOf, bitsOf, permNames, permDiff, keyDiffWords, keyWarn, hasBit, shortWord } from "../chain/perms.js";
import { signRegisterProof, walkAddresses, addressPagePath } from "../chain/keys.js";

const sui = paged("keys");
const short = (a) => (a && a.length > 22 ? `${a.slice(0, 14)}…${a.slice(-6)}` : a || "");
const BACK = { label: "Back to keys", href: "#keys", back: true };
const LIST_KEY = "structs-lab-keylist-v1", STORE_KEY = "structs-lab-keys-v1";
const LIST_TTL = 10 * 60 * 1000;
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage off: this visit only */ } };
const me = () => loadAccount()?.playerId;
const and = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

// ---------------------------------------------------------------- this browser's keys
/** Keys this browser made for the player: [{ address, pubkey, mnemonic, label, made, proof, state }]. */
export function browserKeys() { return (read(STORE_KEY, {})[me()] || []).filter((k) => k?.address); }
function saveBrowserKey(k) {
  const all = read(STORE_KEY, {}), list = (all[me()] || []).filter((x) => x.address !== k.address);
  all[me()] = [...list, k]; write(STORE_KEY, all);
}
const browserKey = (a) => browserKeys().find((k) => k.address === a);
const nextLabel = () => `Agent key ${browserKeys().length + 1}`;
/** A key's name: Primary key, this browser's label, or its address. */
export function keyLabel(address) {
  if (address === S?.player.Player.primaryAddress) return "Primary key";
  const b = browserKey(address);
  if (b?.label) return b.label;
  return [].concat(flags().agentKeys || []).includes(address) ? `Agent key ${short(address)}` : `Key ${short(address)}`;
}
function forgetList() { write(LIST_KEY, null); }

// ---------------------------------------------------------------- reading
/** The chain's full list for the player, walked at 1,000 a page and cached for 10 minutes. */
async function walked(again = false) {
  const c = read(LIST_KEY, null);
  if (!again && c?.playerId === me() && Date.now() - c.at < LIST_TTL) return c;
  const t0 = Date.now();
  const { rows, pages } = await walkAddresses((k) => lcd(addressPagePath(me(), k)));
  const out = { playerId: me(), at: Date.now(), height: S?.height || 0, pages, ms: Date.now() - t0, rows };
  write(LIST_KEY, out);
  return out;
}
/**
 * Every key on the player, primary first: the walked list, plus each key this browser knows,
 * read one by one (so a key registered since the walk shows at once).
 */
export async function keysOnPlayer({ again = false } = {}) {
  await fresh();
  const primary = S.player.Player.primaryAddress;
  let walk = null, error = "";
  try { walk = await walked(again); } catch (e) { error = e.message || String(e); }
  const known = [...new Set([primary, ...browserKeys().map((k) => k.address), ...[].concat(flags().agentKeys || [])].filter(Boolean))];
  const one = await Promise.all(known.map((a) => lcdOr(`/structs/address/${a}`)));
  const rows = new Map((walk?.rows || []).map((r) => [r.address, r]));
  one.forEach((r, i) => { if (r?.playerId === me()) rows.set(known[i], r); else rows.delete(known[i]); });
  if (!rows.has(primary)) rows.set(primary, { address: primary, playerId: me(), permissions: String(2 ** 25 - 1) });
  const list = [...rows.values()].filter((r) => r.playerId === me()).sort((a, b) => (b.address === primary) - (a.address === primary) || keyLabel(a.address).localeCompare(keyLabel(b.address)));
  return { list, walk, error, primary };
}

// ---------------------------------------------------------------- #keys
export async function renderKeys(main) {
  const loading = sui(stateBlock("loading", "Reading your keys from the chain…"));
  main.append(loading);
  const { list, walk, error, primary } = await keysOnPlayer(); HOST.chrome();
  loading.remove();
  const mine = S.account.address;
  const row = (r) => {
    const label = keyLabel(r.address), isPrimary = r.address === primary, b = browserKey(r.address);
    const words = isPrimary ? "everything · can't be narrowed" : permNames(r.permissions);
    return el("li", {},
      el("span", { class: "keys-row-text" }, el("strong", {}, label), ` · ${words}`, r.address === mine ? el("span", { class: "hint" }, " · this browser's Lab key") : b ? el("span", { class: "hint" }, " · made in this browser") : null),
      el("span", { class: "keys-row-verbs" },
        isPrimary ? null : el("a", { class: "part-link", href: `#keys/edit/${r.address}`, "aria-label": `Edit ${label}, opens a destructive decision` }, el("span", { "aria-hidden": "true" }, `${DZ}\u00a0`), "Edit", el("span", { "aria-hidden": "true" }, " →")),
        isPrimary ? null : el("a", { class: "part-link keys-danger", href: `#keys/revoke/${r.address}`, "aria-label": `Revoke ${label}, opens a destructive decision` }, el("span", { "aria-hidden": "true" }, `${DZ}\u00a0`), "Revoke", el("span", { "aria-hidden": "true" }, " →")),
        disclosure("Record", () => [kv({ "Address": idLink(r.address), "Permissions": `${permNames(r.permissions)} (mask ${r.permissions})`, "Proof nonce": String(r.proofNonce ?? "—"), ...(b ? { "Made": new Date(b.made).toLocaleString(), "Name": "kept in this browser only; the chain knows the address" } : {}) }),
          b?.mnemonic ? el("p", { class: "hint" }, "Its recovery phrase is in this browser. ", button("Copy its recovery phrase", { onClick: () => navigator.clipboard?.writeText(b.mnemonic) })) : null])));
  };
  const mins = walk ? Math.round((Date.now() - walk.at) / 60000) : 0;
  const when = !walk ? "" : mins < 1 ? "just now" : `${mins} min ago`;
  const again = button("Check for new keys", { onClick: async () => { forgetList(); HOST.redraw(); } });
  main.append(sui(
    el("p", { class: "part-headline" }, `${list.length} key${list.length === 1 ? "" : "s"} can act on your player`),
    el("ul", { class: "part-list keys-rows", "aria-label": "Keys" }, list.map(row)),
    error ? stateBlock("warning", `The full list could not be walked (${error}). The keys above are the ones this browser knows, read one by one.`) : null,
    el("div", { class: "part-answers" }, el("a", { class: "part-link is-rec", href: "#keys/add" }, "Add a key", el("span", { "aria-hidden": "true" }, "\u00a0→")), walk ? again : null),
    el("p", {}, "A key belongs to one player. To let one agent act for several players, give its player rights on each one. The primary key always keeps every permission."),
    el("p", {}, pageLink("Let your agent's key build at any hour", "#planet/grant")),
    walk ? disclosure("Where this list comes from", () => [el("p", { class: "hint" }, `The chain keeps no list of keys by player, so the Lab read every address on it: ${fmt(walk.pages)} page${walk.pages === 1 ? "" : "s"}, ${when}, at block ${fmt(walk.height)}. Keys this browser knows are read again each time.`)]) : null,
  ));
}

// ---------------------------------------------------------------- permission checkboxes
/** The checkboxes for a key: the common six first, every other bit under a disclosure. */
function permChecks(before, initial, onChange, { legend }) {
  const was = (n) => (before == null ? null : hasBit(before, PERM[n]));
  const on = (n) => hasBit(initial, PERM[n]);
  const common = KEY_ROWS.map(([n]) => n);
  const rest = PERM_BITS.filter((n) => !common.includes(n));
  const a = checks({ legend, items: KEY_ROWS.map(([n, words]) => ({ value: n, label: words[0].toUpperCase() + words.slice(1), checked: on(n), was: was(n) })), onChange: () => onChange(values()) });
  const b = checks({ legend: "Every other permission", items: rest.map((n) => ({ value: n, label: `${bitWords(n)[0].toUpperCase()}${bitWords(n).slice(1)}`, checked: on(n), was: was(n) })), onChange: () => onChange(values()) });
  const values = () => [...a.values(), ...b.values()];
  const others = rest.filter(on).length;
  return { node: el("div", {}, a.node, disclosure(`Every other permission (${rest.length}${others ? `, ${others} on` : ""})`, [b.node], { open: others > 0 })), values };
}

// ---------------------------------------------------------------- #keys/add
async function renderAdd(main) {
  await fresh(); HOST.chrome();
  const pid = me();
  const pending = browserKeys().find((k) => k.state === "proof");
  const revoked = browserKeys().filter((k) => k.state === "revoked");
  let key = pending || null; // { address, pubkey, mnemonic, label, proof: { text, signature, pubkey, nonce }, holds }
  let mask = maskOf(["Play", "HashBuild"]);
  const proofOut = el("div", {});
  const nameField = field({ label: "Name it", value: key?.label || nextLabel(), hint: "kept in this browser only; the chain knows the address", onInput: () => { if (key) { key.label = nameField.value() || key.label; saveBrowserKey(key); } redraw(); } });
  const label = () => nameField.value() || key?.label || nextLabel();

  async function sign(from = null) {
    proofOut.replaceChildren(el("p", { role: "status" }, "Making the key and signing its proof in this browser…"));
    try {
      const wallet = from ? await walletFromWords(from.mnemonic) : await newWallet();
      const [acc] = await wallet.getAccountsWithPrivkeys();
      const rec = await lcdOr(`/structs/address/${acc.address}`);
      if (rec?.playerId) throw new Error(`That key is already registered to player ${rec.playerId}.`);
      const bal = await lcdOr(`/cosmos/bank/v1beta1/balances/${acc.address}`);
      const proof = await signRegisterProof({ chainId: CONFIG.chainId, playerId: pid, address: acc.address, nonce: rec?.proofNonce ?? 0, privkey: acc.privkey, pubkey: acc.pubkey });
      key = { ...(from || {}), address: acc.address, pubkey: proof.pubkey, mnemonic: wallet.mnemonic, label: from?.label || label(), made: from?.made || new Date().toISOString(), proof: { ...proof, nonce: String(rec?.proofNonce ?? 0) }, state: "proof", holds: (bal?.balances || []).filter((c) => Number(c.amount) > 0) };
      saveBrowserKey(key);
      drawProof(); redraw();
      dec.h2.focus();
    } catch (e) { proofOut.replaceChildren(stateBlock("error", "The proof was not signed: ", e.message || String(e), ". Nothing was sent.")); }
  }
  function drawProof() {
    if (!key) {
      proofOut.replaceChildren(
        el("p", {}, "The new key signs a message naming your player. It is made here, in this browser, and nothing is sent."),
        button("Make a key and sign the proof", { mod: "primary", cls: "is-rec", onClick: () => sign() }),
        revoked.length ? el("p", { class: "hint" }, "Or sign again with a key you revoked: ", revoked.map((k) => button(`Use ${k.label}`, { onClick: () => sign(k) }))) : "");
      return;
    }
    proofOut.replaceChildren(
      el("p", { class: "part-status is-result" }, `✓ ${key.label} signed a proof naming your player`),
      kv({ "Address": el("code", {}, key.address), "It signed": el("code", { class: "part-code" }, key.proof.text), "Signature": el("code", { class: "part-code" }, short(key.proof.signature)) }),
      el("p", { class: "hint" }, "The proof is good once: the chain burns its nonce when the key is registered."));
  }
  drawProof();
  const pc = permChecks(null, mask, (v) => { mask = v.length ? maskOf(v) : 0; redraw(); }, { legend: "What this key may do on your player" });

  const words = () => (mask ? and(bitsOf(mask).map(shortWord)) : "nothing");
  const view = () => ({ q: `Add ${label()} with ${words()}?`, cells: {
    costs: "Free · two signatures: the new key's proof, then your own",
    takes: [`${label()} signs for your player with ${permNames(mask)}`, key?.holds?.length ? `Its spendable coins (${key.holds.map((c) => (c.denom === "ualpha" ? grams(c.amount) : `${c.amount} ${c.denom}`)).join(", ")}) and its stake move into your vault` : "It holds nothing, so nothing moves into your vault"],
    others: "Nothing new", undo: "Revoke the key; what it swept into your vault stays" } });
  const signing = () => ({ label: "Add the key", signs: true,
    unavailable: !key ? "Sign the proof with the new key first" : !mask ? "Tick at least one permission" : "",
    summary: () => `Register ${label()} (${short(key.address)}) on your player with ${permNames(mask)}`,
    msgs: () => [buildMsg("/structs.structs.MsgAddressRegister", { playerId: pid, address: key.address, proofPubKey: key.proof.pubkey, proofSignature: key.proof.signature, permissions: String(mask) }, loadAccount())],
    onLanded: async (res) => {
      const back = await lcdOr(`/structs/address/${key.address}`);
      key = { ...key, state: back?.playerId === pid ? "registered" : "proof", label: label() };
      saveBrowserKey(key); forgetList();
      setFlag("agentKeys", [...new Set([key.address, ...[].concat(flags().agentKeys || [])])]);
      forget("/player/"); await refresh(); HOST.chrome();
      return { text: back?.playerId === pid ? `${key.label} is on your player · read back at block ${fmt(S.height)}: it holds ${permNames(back.permissions)} · transaction ${short(res.txhash)}` : `The registration landed, but at block ${fmt(S.height)} the chain does not list ${short(key.address)} on your player yet. Look again in a moment.`,
        next: [BACK, ...(hasBit(back?.permissions, PERM.HashBuild) ? [] : [{ label: "Let it build at any hour", href: "#planet/grant" }])] };
    } });
  const dec = decision({ label: "Add a key", kidsFirst: true, ...view(), kind: key ? "grant" : "later", steps: ["Proof", "Register", "Lands"], kids: [nameField.node, pc.node], answers: [{ label: "Not now", notnow: true }, signing()], backTo: BACK });
  
  const cli = el("div", {});
  const drawCli = () => cli.replaceChildren(elsewhereBox("/structs.structs.MsgAddressRegister", { playerId: pid, address: key?.address || "<address>", proofPubKey: key?.proof?.pubkey || "", proofSignature: key?.proof?.signature || "", permissions: String(mask) }) || "");
  function redraw() { dec.opts.kind = key ? "grant" : "later"; dec.update(view()); const list = [{ label: "Not now", notnow: true }, signing()]; dec.opts.answers = list; dec.answers(list); drawCli(); }
  drawCli();
  main.append(sui(card("1 · Sign a proof with the new key", [proofOut]), dec.node,
    el("p", { class: "hint" }, "Two signatures: the new key signs a proof, then your own key adds it."),
    disclosure("When the chain says no, and who may do this", [el("ul", {}, el("li", {}, "You can add one key in a block. Wait a block between two."), el("li", {}, "A key with stake on the move, or on its way back, cannot be added until that finishes."), el("li", {}, "An agent never adds a key by itself. It asks you first: ", el("a", { href: "/SAFETY" }, "Safety and approval"), "."))]),
    cli));
}

// ---------------------------------------------------------------- reading one key
async function oneKey(address) {
  await fresh();
  const rec = address ? await lcdOr(`/structs/address/${address}`) : null;
  return { rec, mine: rec?.playerId === me(), primary: address === S.player.Player.primaryAddress };
}
function notMine(main, address, rec) {
  main.append(sui(stateBlock("info", !address ? "No key named." : rec?.playerId ? `${short(address)} belongs to player ${rec.playerId}, not to yours.` : `${short(address)} is not registered to any player.`), backLink("Back to keys", "#keys")));
}

// ---------------------------------------------------------------- #keys/edit/<address>
async function renderEdit(main, route) {
  const address = route.rest?.[0] || "";
  const { rec, mine, primary } = await oneKey(address); HOST.chrome();
  if (!mine) return notMine(main, address, rec);
  if (primary) { main.append(sui(stateBlock("info", "The primary key always keeps every permission; the chain refuses to narrow it (primary_full_access_required)."), backLink("Back to keys", "#keys"))); return; }
  const label = keyLabel(address), before = Number(rec.permissions);
  let after = before;
  const agentBuild = [].concat(flags().agentKeys || []).includes(address) && hasBit(before, PERM.HashBuild);
  const pc = permChecks(before, before, (v) => { after = v.length ? maskOf(v) : 0; redraw(); }, { legend: `What ${label} may do on your player` });
  const view = () => {
    const { lost, gained } = permDiff(before, after);
    const q = after === before ? `Change what ${label} may do?` : !lost.length ? `Let ${label} also ${and(gained.map(shortWord))}?` : `Set ${label} to ${after ? and(bitsOf(after).map(shortWord)) : "nothing"}${after ? " only" : ""}?`;
    const warn = [keyWarn(before, after), agentBuild && lost.includes("HashBuild") ? "Your agent loses its standing leave to build." : ""].filter(Boolean).join(" ") || null;
    return { q, warn, kind: lost.length ? "destructive" : "grant", cells: {
      costs: "Free", takes: keyDiffWords(label, before, after),
      others: gained.includes("SubstationConnection") ? "With connect players, the key can move players who gave you connection rights on their player" : "Nothing new",
      undo: `Set ${label} back to ${permNames(before)}` } };
  };
  const signing = () => { const v = view(); return { label: "Set its permissions", signs: true, danger: v.kind === "destructive",
    unavailable: after === before ? "Change a permission first" : after === 0 ? "Tick at least one, or revoke the key instead" : "",
    summary: () => `Set ${label}'s permissions on your player to ${permNames(after)}`,
    msgs: () => [buildMsg("/structs.structs.MsgPermissionSetOnAddress", { address, permissions: String(after) }, loadAccount())],
    onLanded: async (res) => {
      const back = await lcdOr(`/structs/address/${address}`); forgetList();
      return { text: Number(back?.permissions) === after ? `${label} holds: ${permNames(back.permissions)} · read back at block ${fmt(S.height)} · transaction ${short(res.txhash)}` : `The change landed, but at block ${fmt(S.height)} the chain shows ${permNames(back?.permissions)} on ${label}. Look again in a moment.`, next: [BACK] };
    } }; };
  const keep = { label: "Keep its access", notnow: true, notnowText: "Nothing to sign. The key keeps what it holds.", rec: true };
  const dec = decision({ label: "Key permissions", ...view(), kids: [el("p", {}, `Opened on ${permNames(before)}`), pc.node], answers: [keep, signing()], backTo: BACK });
  function redraw() { const v = view(); dec.opts.kind = v.kind; dec.update(v); const list = [keep, signing()]; dec.opts.answers = list; dec.answers(list); }
  main.append(sui(dec.node, elsewhereBox("/structs.structs.MsgPermissionSetOnAddress", { address, permissions: "<mask>" })));
}

// ---------------------------------------------------------------- #keys/revoke/<address>
async function renderRevoke(main, route) {
  const address = route.rest?.[0] || "";
  const { rec, mine, primary } = await oneKey(address); HOST.chrome();
  if (!mine) return notMine(main, address, rec);
  if (primary) { main.append(sui(stateBlock("info", "The primary key cannot be revoked (primary_address). Make another key primary first."), backLink("Back to keys", "#keys"))); return; }
  const label = keyLabel(address), b = browserKey(address);
  const [bal, dels, unb] = await Promise.all([lcdOr(`/cosmos/bank/v1beta1/balances/${address}`), lcdOr(`/cosmos/staking/v1beta1/delegations/${address}`), lcdOr(`/cosmos/staking/v1beta1/delegators/${address}/unbonding_delegations`)]);
  const coins = (bal?.balances || []).filter((c) => Number(c.amount) > 0);
  const stakes = (dels?.delegation_responses || []).filter((d) => Number(d.balance?.amount) > 0);
  const waiting = (unb?.unbonding_responses || []).flatMap((u) => (u.entries || []).map((e) => ({ validator: u.validator_address, amount: Number(e.balance || 0), done: new Date(e.completion_time) })));
  const stuck = new Set(waiting.map((w) => w.validator));
  const moves = stakes.filter((d) => !stuck.has(d.delegation?.validator_address)), held = stakes.filter((d) => stuck.has(d.delegation?.validator_address));
  const agentBuild = [].concat(flags().agentKeys || []).includes(address) && hasBit(rec.permissions, PERM.HashBuild);
  const takes = [
    `${label} can no longer sign for your player: its ${permNames(rec.permissions)} go`,
    coins.length ? `Its spendable coins (${coins.map((c) => (c.denom === "ualpha" ? grams(c.amount) : `${c.amount} ${c.denom}`)).join(", ")}) move into your vault` : "It holds no coins, so none move",
    moves.length ? `Its stake (${grams(moves.reduce((s, d) => s + Number(d.balance.amount), 0))}) moves into your vault, still staked, with its power` : null,
    held.length ? `Its stake on ${held.length} reactor${held.length === 1 ? "" : "s"} with a defusion in flight (${grams(held.reduce((s, d) => s + Number(d.balance.amount), 0))}) stays delegated from its address and stops counting for you` : null,
  ].filter(Boolean);
  const warn = [
    held.length ? `From the block this lands, whoever holds the key can unbond or claim the stake left on it.` : "",
    waiting.length ? waiting.map((w) => `The ${grams(w.amount)} already defusing from it returns to that address on ${w.done.toLocaleDateString()}, not to your vault.`).join(" ") : "",
    agentBuild ? "Your agent loses its standing leave to build." : "",
  ].filter(Boolean).join(" ") || null;
  const dec = decision({ label: "Revoke key", q: `Revoke ${label}?`, kind: "destructive", warn, backTo: BACK,
    cells: { costs: "Free · one signature, one message", takes, others: held.length ? "The reactors lose the share those stakes paid them" : "Nothing new",
      undo: b?.mnemonic ? "Register it again from Add a key: this browser still holds it, and it signs a new proof" : "Register it again, if you still hold the key and no one has used it" },
    answers: [{ label: "Keep its access", notnow: true, notnowText: "Nothing to sign. The key keeps its access.", rec: true },
      { label: "Revoke it", signs: true, danger: true, summary: () => `Revoke ${label} (${short(address)}) from your player`,
        msgs: () => [buildMsg("/structs.structs.MsgAddressRevoke", { address }, loadAccount())],
        onLanded: async (res) => {
          const back = await lcdOr(`/structs/address/${address}`); forgetList();
          if (b) saveBrowserKey({ ...b, state: "revoked", proof: null, revokedAt: S?.height || 0 });
          setFlag("agentKeys", [].concat(flags().agentKeys || []).filter((a) => a !== address));
          forget("/player/"); await refresh(); HOST.chrome();
          return { text: !back?.playerId ? `${label} is revoked · read back at block ${fmt(S.height)}: it belongs to no player · transaction ${short(res.txhash)}` : `The revoke landed, but at block ${fmt(S.height)} the chain still lists the key on player ${back.playerId}. Look again in a moment.`, next: [BACK] };
        } }] });
  main.append(sui(el("p", { class: "part-caption" }, `${label} · a key on your player`), dec.node, elsewhereBox("/structs.structs.MsgAddressRevoke", { address })));
}

export function registerKeys() {
  page("keys", "add", "Add a key", renderAdd);
  page("keys", "edit", "Edit a key", renderEdit);
  page("keys", "revoke", "Revoke a key", renderRevoke);
}
