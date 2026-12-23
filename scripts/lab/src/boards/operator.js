// L5 Operator: #operator, one board for every player you look after. It reads the public chain, so it
// needs no key of theirs: give it player IDs and it says who needs help, worst first. Signing for them
// is separate, and starts with the keys (#keys). Running fifty as a walkthrough is boards/operator-demo.js.

import { el, fmt, watts, lcdOr } from "../core.js";
import { S, fresh } from "../state.js";
import { btn, idLink } from "../ui/base.js";
import { board, part, reading, readings, shortBy } from "../ui/board.js";
import { pageLink, localNav } from "../ui/nav.js";
import { HOST } from "../host.js";
import { OPERATOR_NAV } from "./demo-kit.js";
import { needOf, playerIds } from "../roster.js";

const KEY = "structs-lab-watch-v1", MOST = 60;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]").filter((x) => /^1-\d+$/.test(x)); } catch { return []; } };
const save = (ids) => { try { localStorage.setItem(KEY, JSON.stringify(ids)); return true; } catch { return false; } };

/** One player's row, from five public reads. */
async function readPlayer(id, height) {
  const p = await lcdOr(`/structs/player/${id}`);
  if (!p?.Player) return { id, missing: true, need: { rank: 9, text: "Could not be read", tone: "" } };
  const P = p.Player, g = p.gridAttributes || {};
  const [planet, fleet, sub] = await Promise.all([P.planetId ? lcdOr(`/structs/planet/${P.planetId}`) : null, P.fleetId ? lcdOr(`/structs/fleet/${P.fleetId}`) : null, P.substationId ? lcdOr(`/structs/substation/${P.substationId}`) : null]);
  const ship = fleet?.Fleet?.commandStruct ? await lcdOr(`/structs/struct/${fleet.Fleet.commandStruct}`) : null;
  // A share that could not be read must not look like a player with no power.
  const known = !P.substationId || !!sub, free = known ? Number(g.capacity || 0) + Number(sub?.gridAttributes?.connectionCapacity || 0) - Number(g.load || 0) - Number(g.structsLoad || 0) : null;
  const r = { id, name: P.name || "Unnamed", free, ore: Number(g.ore || 0), charge: height - Number(g.lastAction || 0), planet: P.planetId, raider: planet?.Planet?.locationListStart || "", away: !!fleet?.Fleet && fleet.Fleet.locationId !== P.planetId, ship: ship?.structAttributes || null, read: !P.planetId || !!(planet && fleet) };
  return { ...r, need: needOf(r) };
}

export async function renderOperator(main) {
  await fresh(); HOST.chrome();
  const me = S.account.playerId, ids = [me, ...load().filter((x) => x !== me)], out = el("p", { class: "hint", role: "status" }), slot = el("div", {}, part("", "", el("p", { class: "hint", role: "status" }, `Reading ${ids.length === 1 ? "your player" : `${ids.length} players`}…`)));
  const input = el("input", { placeholder: "1-123 1-456", spellcheck: "false", autocapitalize: "none", autocorrect: "off", "aria-label": "Player IDs to watch, with spaces between them" });
  const add = () => {
    const { good, bad } = playerIds(input.value);
    if (!good.length) { out.textContent = bad.length ? `${bad[0]} is not a player ID. Player IDs start with 1-, like 1-123.` : "Type one or more player IDs first."; out.className = "bad"; input.focus(); return; }
    const next = [...new Set([...load(), ...good])].filter((x) => x !== me);
    if (next.length > MOST) { out.textContent = `This list holds ${MOST} players at most.`; out.className = "bad"; return; }
    if (!save(next)) { out.textContent = "This browser won't keep a list: its storage is blocked."; out.className = "bad"; return; }
    HOST.redraw();
  };
  const drop = (id) => { save(load().filter((x) => x !== id)); HOST.redraw(); };
  const nav = localNav("Operator", OPERATOR_NAV, "#operator");
  main.append(el("div", { class: "sui-scope" }, nav), board("Your players", slot,
    part("Watch more players", "", el("form", { class: "row", onsubmit: (e) => { e.preventDefault(); add(); } }, input, el("button", { class: "btn", type: "submit" }, "Add")), out,
      el("p", { class: "hint" }, "Any player can be watched: this is what the chain shows everyone. The list stays in this browser. To act for a player you need a key it trusts: ", pageLink("Keys", "#keys")))));
  // Ten players at a time, so a long list does not flood the public endpoint.
  const rows = [];
  for (let i = 0; i < ids.length; i += 10) rows.push(...await Promise.all(ids.slice(i, i + 10).map((id) => readPlayer(id, S.height))));
  if (!slot.isConnected && main.isConnected) return;
  rows.sort((a, b) => a.need.rank - b.need.rank);
  const alarms = rows.filter((r) => r.need.tone === "bad").length, warns = rows.filter((r) => r.need.tone === "warn").length, ore = rows.reduce((n, r) => n + (r.ore || 0), 0);
  slot.replaceChildren(
    readings(
      reading("players", "Players", fmt(rows.length), rows.length === 1 ? "Yours. Add more below" : "Yours, and the ones you watch"),
      reading("attention", "Need help now", String(alarms), alarms ? "They come first in the list" : "Nobody is offline or raided", alarms ? "bad" : "good"),
      reading("deflector-shield", "Shields down", String(rows.filter((r) => r.need.down).length), warns ? "With nobody there yet" : "", warns ? "warn" : ""),
      reading("alpha-ore", "Ore a raid could take", fmt(ore), "Across all of them")),
    part("Worst first", "", el("ul", { class: "guards roster" }, el("li", { class: "roster-head", "aria-hidden": "true" }, ...["Player", "What it needs", "Power free", "Ore", "Charge", ""].map((t) => el("span", {}, t))),
      rows.map((r) => el("li", { class: r.need.tone ? `is-${r.need.tone}` : "" },
        el("span", {}, el("strong", {}, r.name || "Unknown"), el("small", {}, idLink(r.id), r.id === me ? " you" : "")),
        el("span", { class: r.need.tone }, r.need.text),
        el("span", { class: r.free != null && r.free < 0 ? "bad" : "", "data-label": "Power free" }, r.missing ? "" : r.free == null ? "Unknown" : r.free < 0 ? `Short ${shortBy(-r.free)}` : watts(r.free)),
        el("span", { "data-label": "Ore" }, r.missing ? "" : fmt(r.ore)),
        el("span", { "data-label": "Charge" }, r.missing ? "" : r.charge >= 5 ? "Full" : `${Math.max(0, r.charge)} of 5`),
        r.id === me ? el("a", { class: "part-link", href: "#planet" }, "Open") : btn("Remove", () => drop(r.id), "quiet"))))));
}
