// Vault (#economy): the Alpha you hold, the Alpha you put to work, and every movement of either.

import { el, fmt, grams, watts, duration, apiData, lcdOr, buildMsg, forget, loadAccount } from "../core.js";
import { S, fresh, refresh, vaultUalpha } from "../state.js";
import { linkify, rawBlock, put } from "../ui/base.js";
import { board, paged, part, reading, readings } from "../ui/board.js";
import { pageLink, page } from "../ui/nav.js";
import { decision } from "../ui/decision.js";
import { field } from "../ui/form.js";
import { alphaText, toUalpha } from "../chain/power.js";
import { HOST } from "../host.js";

const SAYS = { refined: "Refined ore", infused: "Infused a reactor", defusion_started: "Started taking Alpha out of a reactor", defusion_cancelled: "Kept Alpha in a reactor after all", defusion_completed: "Took Alpha out of a reactor", sent: "Sent", received: "Received", minted: "Minted", burned: "Burned", genesis: "Granted at the start", migrated: "Moved to your vault" };
const said = (a) => SAYS[a] || String(a || "Moved").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export async function renderVault(main) {
  await fresh(); HOST.chrome();
  const pid = S.account.playerId;
  const [player, ledger, bank] = await Promise.all([
    apiData(`/player/${pid}`), apiData(`/ledger/player/${pid}/page/1?limit=25`), lcdOr(`/cosmos/bank/v1beta1/balances/${S.account.address}`),
  ]);
  // What is staked comes from the chain, as on the Power screen, so the two can never disagree.
  const vaultAddr = (await lcdOr(`/structs/vault/${pid}`))?.address, dels = vaultAddr ? await lcdOr(`/cosmos/staking/v1beta1/delegations/${vaultAddr}`) : null;
  const own = Number(S.player.gridAttributes?.capacity || 0);
  const held = vaultUalpha(), onKey = Number((bank?.balances || []).find((b) => b.denom === "ualpha")?.amount || 0), fuel = (dels?.delegation_responses || []).reduce((n, d) => n + Number(d.balance?.amount || 0), 0);
  const rows = Array.isArray(ledger) ? ledger : null;
  put(main, board("Your Alpha",
    readings(
      reading("alpha-matter", "In your vault", grams(held), "Spend it on power, ranks and guild tokens", held ? "good" : ""),
      reading("energy", "Working in a reactor", dels ? grams(fuel) : "Unknown", fuel ? `You have ${watts(own)} of your own power` : dels ? "None yet. 1 g gives you about 960 W" : "The chain did not answer"),
      reading("inert-alpha", "On your key", grams(onKey), "Pays for nothing in the game")),
    part("What to do with it", "", el("ul", { class: "doors" },
      el("li", {}, pageLink("Infuse a reactor", "#power/infuse"), el("small", {}, "Turn Alpha into power of your own. It comes back after a cooldown.")),
      el("li", {}, pageLink("Buy power", "#market"), el("small", {}, "Rent capacity from another player, paid from this vault.")),
      el("li", {}, pageLink("Send it", "#economy/send"), el("small", {}, "To another player's or a guild's vault. It can't be taken back.")),
      el("li", {}, pageLink("Swap for guild tokens", "#guild/bank"), el("small", {}, "Some offers are priced in a guild's own token.")))),
    part("What moved", rows?.length ? "newest first" : "", rows?.length
      ? el("ul", { class: "ledger" }, rows.map((r) => { const out = /debit|out/i.test(r.direction || ""); return el("li", { class: out ? "is-out" : "is-in" }, el("span", {}, el("strong", {}, said(r.action)), r.counterparty ? el("small", {}, "with ", ...linkify(r.counterparty)) : null), el("small", {}, `${duration(Math.max(0, S.height - Number(r.block_height)))} ago`), el("b", {}, `${out ? "−" : "+"}${r.denom === "ualpha" ? grams(r.amount_p) : `${fmt(r.amount_p)} ${r.denom}`}`)); }))
      : el("p", { class: "hint" }, rows ? "Nothing yet. Refined ore, infusions and payments are listed here." : "The guild's API did not answer, so the history is missing. The balances above come from the chain."))),
    player?.vault_address ? el("p", { class: "hint" }, "Vault address: ", el("code", {}, player.vault_address)) : null,
    rows ? rawBlock("Raw ledger", `GET /api/ledger/player/${pid}/page/1`, ledger) : null);
}

/** #economy/send: Alpha from your vault to another vault. The name behind the ID is read before anything can be signed. */
async function renderSendAlpha(main) {
  await fresh(); HOST.chrome();
  const have = vaultUalpha(); let who = { id: "", name: "", ok: false };
  const amount = field({ label: "Alpha to send", unit: "Alpha", required: true, inputmode: "decimal", emptyError: "Enter how much Alpha to send.", hint: `your vault holds ${alphaText(have)}`, validate: (v) => { const u = toUalpha(v); return u == null ? "Enter an amount of Alpha above 0, at most 6 decimals." : u > have ? `Your vault holds ${alphaText(have)}.` : ""; }, onInput: () => redraw() });
  const to = field({ label: "To", required: true, emptyError: "Enter a player ID like 1-123, or a guild ID like 0-5.", hint: "a player (1-N) or a guild (0-N)", validate: (v) => (!/^[01]-\d+$/.test(v) ? "A player ID (1-N) or a guild ID (0-N)." : v === S.account.playerId ? "That is you." : ""), onInput: () => look() });
  const said = el("p", { class: "hint", role: "status" }), u = () => toUalpha(amount.value()) || 0;
  async function look() {
    const id = to.value(); who = { id, name: "", ok: false }; said.textContent = ""; redraw();
    if (to.problem(true)) return;
    said.textContent = `Reading ${id}…`;
    const r = await lcdOr(`/structs/${id.startsWith("1-") ? "player" : "guild"}/${id}`), x = r?.Player || r?.Guild;
    if (to.value() !== id) return;
    who = { id, name: x?.name || "", ok: !!x };
    said.textContent = x ? `${id} is ${x.name || "unnamed"}${r.Player?.guildId ? `, in guild ${r.Player.guildId}` : ""}.` : `The chain has no ${id}, or did not answer.`;
    redraw();
  }
  const name = () => (who.ok ? `${who.name || "unnamed"} (${who.id})` : "the vault you name");
  const why = () => (!have ? "Your vault is empty" : amount.problem(true) || to.problem(true) || (who.ok ? "" : "Waiting for the name behind that ID"));
  const view = () => ({ q: u() ? `Send ${alphaText(u())} to ${name()}?` : "Send Alpha to another vault?", cells: { costs: `${u() ? alphaText(u()) : "The Alpha you send"}, from your vault. No fee`, takes: `Your vault: ${alphaText(have)} → ${alphaText(Math.max(0, have - u()))}`, others: `${name()} receives it`, undo: "None: only they can send it back" } });
  const sign = { label: "Send it", signs: true, unavailable: why(), check: () => amount.check() || to.check(), summary: () => `Send ${alphaText(u())} from your vault to ${name()}. It cannot be taken back.`,
    msgs: () => [buildMsg("/structs.structs.MsgVaultSend", { ownerId: S.account.playerId, recipientOwnerId: who.id, amount: [{ denom: "ualpha", amount: String(u()) }] }, loadAccount())],
    onLanded: async () => { const done = `${alphaText(u())} sent to ${name()}`; forget("/player/"); forget("/ledger/"); await refresh(); HOST.chrome(); return { text: `${done} · your vault holds ${alphaText(vaultUalpha())}`, next: [{ label: "Back to your vault", href: "#economy", back: true }] }; } };
  const answers = [{ label: "Not now", notnow: true }, sign];
  const dec = decision({ label: "From your vault", kidsFirst: true, ...view(), kind: "undo-none", kids: [amount.node, to.node, said], answers, first: have ? null : { text: "Refine ore first: your vault is empty", href: "#hashing" }, backTo: { label: "Back to your vault", href: "#economy" } });
  function redraw() { dec.update(view()); sign.unavailable = why(); dec.answers(answers); }
  dec.region.addEventListener("dashed", () => { amount.check(); to.check(); });
  main.append(paged("vault")(dec.node));
}
export const registerVault = () => page("economy", "send", "Send Alpha", renderSendAlpha);
