// Vault (#economy): the Alpha you hold, the Alpha you put to work, and every movement of either.

import { el, fmt, grams, watts, duration, apiData, lcdOr } from "../core.js";
import { S, fresh, vaultUalpha } from "../state.js";
import { linkify, rawBlock, put } from "../ui/base.js";
import { board, part, reading, readings } from "../ui/board.js";
import { pageLink } from "../ui/nav.js";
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
      el("li", {}, pageLink("Swap for guild tokens", "#guild/bank"), el("small", {}, "Some offers are priced in a guild's own token.")))),
    part("What moved", rows?.length ? "newest first" : "", rows?.length
      ? el("ul", { class: "ledger" }, rows.map((r) => { const out = /debit|out/i.test(r.direction || ""); return el("li", { class: out ? "is-out" : "is-in" }, el("span", {}, el("strong", {}, said(r.action)), r.counterparty ? el("small", {}, "with ", ...linkify(r.counterparty)) : null), el("small", {}, `${duration(Math.max(0, S.height - Number(r.block_height)))} ago`), el("b", {}, `${out ? "−" : "+"}${r.denom === "ualpha" ? grams(r.amount_p) : `${fmt(r.amount_p)} ${r.denom}`}`)); }))
      : el("p", { class: "hint" }, rows ? "Nothing yet. Refined ore, infusions and payments are listed here." : "The guild's API did not answer, so the history is missing. The balances above come from the chain."))),
    player?.vault_address ? el("p", { class: "hint" }, "Vault address: ", el("code", {}, player.vault_address)) : null,
    rows ? rawBlock("Raw ledger", `GET /api/ledger/player/${pid}/page/1`, ledger) : null);
}
