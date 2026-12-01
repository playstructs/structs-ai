// L5 Operator: #operator. The live part is an operator of one: your Lab player, and every key
// that can act on it, read from the chain (the keys board's own reads). Running fifty players
// (what needs you, who can act, the revoke batch, renames) is a walkthrough with sample data
// (boards/operator-demo.js), since a Lab player runs one player.

import { el, fmt } from "../core.js";
import { S, fresh } from "../state.js";
import { idLink } from "../ui/base.js";
import { dataTable } from "../ui/region.js";
import { card, stateBlock } from "../ui/sui.js";
import { pageLink, localNav } from "../ui/nav.js";
import { HOST } from "../host.js";
import { keysOnPlayer, keyLabel } from "./keys.js";
import { permNames } from "../chain/perms.js";
import { OPERATOR_NAV } from "./demo-kit.js";

const sui = (...kids) => el("div", { class: "sui-scope operator" }, ...kids);

export async function renderOperator(main) {
  const loading = sui(stateBlock("loading", "Reading your player and its keys from the chain…"));
  main.append(loading);
  await fresh();
  const { list, walk, error, primary } = await keysOnPlayer(); HOST.chrome();
  loading.remove();
  const P = S.player.Player;
  const rows = list.map((r) => [el("span", {}, keyLabel(r.address), r.address === S.account.address ? el("span", { class: "hint" }, " · this browser's Lab key") : null),
    r.address === primary ? "everything · can't be narrowed" : permNames(r.permissions), idLink(r.address)]);
  main.append(sui(
    localNav("Operator", OPERATOR_NAV, "#operator"),
    el("p", { class: "part-headline" }, `You run 1 player · ${list.length} key${list.length === 1 ? "" : "s"} can act on it`),
    card("An operator of one", [
      el("p", {}, "Player ", idLink(S.account.playerId), P.guildId ? el("span", {}, " · guild ", idLink(P.guildId), ` · rank ${P.guildRank}`) : " · no guild", ` · block ${fmt(S.height)}`),
      dataTable({ caption: "Who can act on your player", cols: ["key", "may do", "address"], rows }),
      error ? stateBlock("warning", `The full key list could not be walked (${error}); these are the keys this browser knows, read one by one.`) : null,
      el("p", { class: "hint" }, walk ? `Read from the chain at block ${fmt(walk.height)}, walking every address on chain.` : "Read from the chain, one key at a time."),
      el("ul", { class: "part-links" }, el("li", {}, pageLink("Keys on your player: add, edit, revoke", "#keys"))),
    ]),
    el("p", {}, "An operator runs many players for a guild: one person, fifty players, each with its own keys. A key belongs to one player, so letting one agent act for all of them means giving its player rights on each. Revoking old keys on fifty players takes two transactions, since one holds at most 40 messages."),
    card("Running fifty players · a walkthrough with sample data", [
      el("p", {}, "Your Lab player is one player, so this part is drawn on a sample operator: fifty players, their old keys, and who can act on them. Nothing in it is on chain, and nothing signs."),
      el("ul", { class: "part-links" }, OPERATOR_NAV.slice(1).map((n) => el("li", {}, pageLink(n.label, n.href)))),
    ]),
  ));
}
