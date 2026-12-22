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
import { paged } from "../ui/board.js";
import { HOST } from "../host.js";
import { keysOnPlayer, keyLabel } from "./keys.js";
import { permNames } from "../chain/perms.js";
import { OPERATOR_NAV, OPERATOR_WALKS } from "./demo-kit.js";

const sui = paged("operator");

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
    el("p", { class: "part-headline" }, `One player, ${list.length} key${list.length === 1 ? "" : "s"}`),
    el("p", {}, "An operator runs many players at once, usually for a guild. Here you run one: player ", idLink(S.account.playerId), "."),
    dataTable({ caption: "Who can act on your player", cols: ["key", "may do", "address"], rows }),
    error ? stateBlock("warning", `The full key list could not be read (${error}); these are the keys this browser knows.`) : null,
    el("p", {}, pageLink("Add, edit or revoke keys", "#keys")),
    card("Example: running 50 players", [
      el("p", {}, "Each player keeps its own keys, so one agent needs rights on every player it acts for. The example uses made-up players: nothing in it signs or reaches the chain."),
      el("ul", { class: "part-links" }, OPERATOR_WALKS.map((n) => el("li", {}, pageLink(n.label, n.href)))),
    ]),
  ));
}
