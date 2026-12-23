// The live tools a page can place with <div data-tool="…">. Each replaces the fallback text inside
// the div, which is what a reader without JavaScript (or an agent reading the source) gets.
//   lookup   any ID or address, read from the chain
//   planet   your planet's sixteen slots, and the first explore
//   gate     can your planet be raided right now
//   error    paste an error, get the cause and the fix
//   upgrade  whether the v0.24.0 upgrade is live, and when it is due
//   ask      either of those two, from one box
// The larger ones (power, work, production, reach) are in instruments.js, and the ones about money
// (supply, bank, rent) in economy.js. Both load only where used.

import { AMBIT_ORDER, buildMsg, broadcast, loadAccount, loadKnowledge, explain, unmark, withLinks, errorCode, elsewhere } from "../core.js";
import * as state from "../state.js";
import { lookup, fieldsOf } from "./read.js";
import { art, TYPE_NAMES } from "../ui/art.js";

const fill = (n, ...kids) => n.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
const spaced = (s) => String(s || "").replace(/([a-z])([A-Z])/g, "$1 $2");

export async function mount(host, ctx) {
  const big = !TOOLS[host.dataset.tool];
  const money = ["supply", "bank", "rent", "reactors"].includes(host.dataset.tool);
  const make = money ? (await import("./economy.js")).ECONOMY[host.dataset.tool] : big ? (await import("./instruments.js")).INSTRUMENTS[host.dataset.tool] : TOOLS[host.dataset.tool];
  if (!make) return;
  const { h } = ctx;
  const body = h("div", { class: "cx-screen-body" });
  const [title, run] = make;
  const label = host.dataset.title || title;
  host.classList.add("cx-tool", "cx-panel", ...(big ? ["is-big"] : []));
  host.setAttribute("role", "region");
  host.setAttribute("aria-label", label);
  host.replaceChildren(h("div", { class: "cx-screen" }, h("p", { class: "cx-screen-title" }, label), body));
  run(body, { ...ctx, art }, host);
}

const n = (v) => Number(v || 0), W = (mw) => `${Math.floor(n(mw) / 1000).toLocaleString("en-US")} W`;
/** What a person asks about each kind of thing, in words. [] when there is nothing better than the fields. */
export function summary(d) {
  const g = d.gridAttributes || {}, some = (rows) => rows.filter(([, v]) => v !== undefined && v !== null && v !== "");
  if (d.Player) return some([["Name", d.Player.name], ["Guild", d.Player.guildId], ["Planet", d.Player.planetId], ["Fleet", d.Player.fleetId], ["Substation", d.Player.substationId], ["Its own power", W(g.capacity)], ["Power it uses", W(n(g.load) + n(g.structsLoad))], ["Stored ore", n(g.ore) ? `${g.ore}, which a raid could take` : "None"]]);
  if (d.Planet) return some([["Name", d.Planet.name], ["Owner", d.Planet.owner], ["Ore in the ground", `${n(g.ore)} of ${d.Planet.maxOre}`], ["Shield", d.planetAttributes?.planetaryShield], ["State", d.Planet.status], ["Fleet here first", d.Planet.locationListStart]]);
  if (d.Substation) return some([["Name", d.Substation.name], ["Owner", d.Substation.owner], ["Power coming in", W(g.capacity)], ["Players connected", n(g.connectionCount).toLocaleString("en-US")], ["Each one gets", W(g.connectionCapacity)]]);
  if (d.Guild) return some([["Name", d.Guild.name], ["Owner", d.Guild.owner], ["Reactor", d.Guild.primaryReactorId], ["New members join", d.Guild.entrySubstationId], ["Website", d.Guild.endpoint]]);
  if (d.Fleet) return some([["Owner", d.Fleet.owner], ["Where", d.Fleet.locationId], ["Status", d.Fleet.status === "onStation" ? "Home, on station" : d.Fleet.status], ["Command Ship", d.Fleet.commandStruct || "None"]]);
  if (d.Struct) { const a = d.structAttributes || {}, yes = (v) => v === true || v === "true"; return some([["Type", TYPE_NAMES[d.Struct.type] || `Type ${d.Struct.type}`], ["Owner", d.Struct.owner], ["Stands on", d.Struct.locationId], ["Ambit", d.Struct.operatingAmbit], ["Health", a.health], ["State", yes(a.isDestroyed) ? "Destroyed" : !yes(a.isBuilt) ? "Being built" : yes(a.isOnline) ? "Online" : "Offline"]]); }
  return [];
}

const NOT_ID = "IDs look like 1-23. The first number says what it is: 1 player, 2 planet, 3 reactor, 4 substation, 5 struct, 9 fleet, 0 guild.";
/** Read one ID or address from the chain into `out`. `open` follows an ID inside the answer. */
async function showId(h, out, q, open) {
  fill(out, h("p", {}, "Reading"));
  try {
    const res = await fetch(q.url, { signal: AbortSignal.timeout(15000) });
    const d = await res.json();
    if (!res.ok) throw new Error(/not found/.test(d.message) ? `${q.label} ${q.id} does not exist` : d.message || `HTTP ${res.status}`);
    const list = (rows) => h("dl", { class: "cx-kv" }, rows.map(([k, v]) => [h("dt", {}, k), h("dd", {}, lookup(v) && k !== "id" ? h("a", { href: "#", onclick: (e) => { e.preventDefault(); open(v); } }, v) : v)]));
    const said = summary(d), rows = fieldsOf(d).filter(([, v]) => v !== "0");
    fill(out, h("p", { class: "cx-verdict" }, `${q.label} ${q.id}`), said.length ? list(said) : list(rows.slice(0, 8)),
      said.length || rows.length > 8 ? h("details", { class: "cx-raw" }, h("summary", {}, `Every field that is not zero (${rows.length})`), list(rows)) : null,
      h("p", { class: "cx-device-note" }, h("a", { href: q.url }, "The full reply from the chain")));
  } catch (e) { fill(out, h("p", { class: "cx-verdict is-bad" }, e.message)); }
}
/** Explain one error message or code into `out`. */
async function showError(h, out, text) {
  await loadKnowledge();
  const { rows, rules } = explain(text, /^\d{4}$/.test(text) ? text : "");
  fill(out, ...(rows.length || rules.length ? [rows.length > 1 ? h("p", { class: "cx-verdict" }, `${rows.length} things give this error`) : null, ...rows.map((r, i) => h("div", { class: "cx-cause" }, rows.length > 1 ? h("h4", {}, `Cause ${i + 1}`) : null, h("p", {}, h("strong", {}, unmark(r.meaning))), h("p", {}, withLinks(r.fix)))), ...rules.map((r) => h("p", { class: "cx-device-note" }, h("code", {}, r.id), " ", r.statement))] : [h("p", { class: "cx-verdict" }, "No match"), h("p", {}, "Try the shortest fixed part of the message, such as \"while away\", or press / to search every page.")]));
}

const UPGRADE = { version: "0.24.0", height: 4796000, proposal: 10 };
const TOOLS = {
  upgrade: ["Is it live?", async (body, { h, LCD }) => {
    fill(body, h("p", {}, "Asking the network"));
    const get = (path) => fetch(LCD + path, { signal: AbortSignal.timeout(15000) }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))));
    try {
      const [node, head, vote] = await Promise.all([get("/cosmos/base/tendermint/v1beta1/node_info"), get("/cosmos/base/tendermint/v1beta1/blocks/latest"), get(`/cosmos/gov/v1/proposals/${UPGRADE.proposal}`).catch(() => null)]);
      const v = node.application_version.version.replace(/^v/, ""), at = Number(head.block.header.height);
      const [a, b] = v.split(".").map(Number), live = a > 0 || b >= 24;
      const old = live ? null : await get(`/cosmos/base/tendermint/v1beta1/blocks/${Math.max(1, at - 2000)}`).catch(() => null);
      const pace = old ? (Date.parse(head.block.header.time) - Date.parse(old.block.header.time)) / 2000000 : 1.5;
      const left = UPGRADE.height - at, when = new Date(Date.parse(head.block.header.time) + left * pace * 1000);
      const status = { PROPOSAL_STATUS_VOTING_PERIOD: `Open until ${new Date(vote?.proposal.voting_end_time).toUTCString().slice(5, 22)} UTC`, PROPOSAL_STATUS_PASSED: "Passed", PROPOSAL_STATUS_REJECTED: "Rejected: the upgrade will not happen on this date", PROPOSAL_STATUS_FAILED: "Failed: the upgrade will not happen on this date" }[vote?.proposal.status] || "Unknown";
      const off = /^(Rejected|Failed)/.test(status);
      fill(body, h("p", { class: `cx-verdict${live ? "" : " is-warn"}` }, live ? "Yes. The network runs the new rules" : off ? "No, and it is not scheduled" : left > 0 ? `Not yet. ${left.toLocaleString("en-US")} blocks to go` : "The upgrade block is here. The chain waits for its validators"),
        h("p", {}, live ? "Switch your Extractor and Refinery back on, once, if you have not since the upgrade." : off ? "" : left > 0 ? `At the pace of the last 2,000 blocks that is about ${when.toUTCString().slice(5, 22)} UTC, if the vote passes.` : ""),
        h("dl", { class: "cx-kv" }, h("dt", {}, "Network runs"), h("dd", {}, `v${v}`), ...(live ? [] : [h("dt", {}, "Vote"), h("dd", {}, status)]), h("dt", {}, "Block now"), h("dd", {}, at.toLocaleString("en-US"))));
    } catch (e) { fill(body, h("p", { class: "cx-verdict is-warn" }, "The network did not answer"), h("p", {}, "It pauses during the upgrade itself. Try again in a few minutes.")); }
  }],
  lookup: ["Look up an ID", (body, { h, ready }) => {
    const input = h("input", { id: "tool-lookup", name: "id", autocomplete: "off", spellcheck: "false", size: "20", value: "1-1" });
    const out = h("div", { "aria-live": "polite" });
    const go = () => {
      const q = lookup(input.value);
      if (!q) return fill(out, h("p", { class: "cx-verdict is-warn" }, "Not an ID or an address"), h("p", {}, NOT_ID));
      return showId(h, out, q, (v) => { input.value = v; go(); });
    };
    body.append(h("form", { onsubmit: (e) => { e.preventDefault(); go(); } }, h("label", { class: "cx-field" }, "ID or address", input), h("button", { class: "cx-btn is-primary", type: "submit" }, "Look up")), out);
    ready.then((me) => { if (me && input.value === "1-1") input.value = me.playerId; });
  }],

  gate: ["Can your planet be raided now?", (body, { h, onChange, snap, state: st }) => {
    const draw = () => {
      const S = snap();
      if (!S) { fill(body, h("p", { class: "cx-verdict" }, st() === "making" ? "Making your player" : "No player to check"), h("p", {}, "A planet can be raided while its owner's fleet is away, or while their Command Ship is offline or missing.")); return; }
      const r = state.raidable(), ore = state.storedOre();
      const none = !S.planet;
      fill(body, h("p", { class: `cx-verdict${r.yes ? " is-bad" : ""}` }, none ? "You have no planet yet" : r.yes ? "Yes" : "No"), h("p", {}, none ? "There is nothing to raid. " : `${r.why} `, none ? h("a", { href: "/new/hour-1#your-planet" }, "Get a planet") : ""),
        none ? null : h("dl", { class: "cx-kv" }, h("dt", {}, "A raid would take"), h("dd", {}, ore ? `${ore} stored ore` : "Nothing: you hold no ore"), h("dt", {}, "Read at block"), h("dd", {}, S.height.toLocaleString("en-US"))));
    };
    draw(); onChange(draw);
  }],

  planet: ["Your planet", (body, ctx, host) => {
    const { h, onChange, snap, refresh, state: st } = ctx;
    host.id ||= "your-planet";
    const draw = () => {
      const S = snap();
      if (!S) { fill(body, h("p", { class: "cx-verdict" }, st() === "making" ? "Making your player" : "No player in this browser"), h("p", {}, st() === "making" ? "Your planet starts here when it is ready." : "With a player, your planet shows here.")); return; }
      if (!S.planet) { fill(body, ...explore(S)); return; }
      const on = new Map(S.structs.map((s) => [s.Struct.id, s]));
      fill(body, 
        h("p", { class: "cx-verdict" }, `${S.planet.Planet.name || "Planet"} ${S.planet.Planet.id}`),
        h("div", { class: "cx-planet" }, AMBIT_ORDER.map((a) => h("div", { class: `cx-ambit ${a}`, role: "group", "aria-label": `${a} slots` }, h("span", {}, a), (S.planet.Planet[a] || []).map((id) => {
          const s = on.get(id);
          if (!s) return h("span", { class: "cx-slot", title: `Empty ${a} slot` });
          const name = spaced(S.types[s.Struct.type]?.type), built = s.structAttributes?.isBuilt !== false && s.structAttributes?.isBuilt !== "false";
          return h("span", { class: `cx-slot${built ? "" : " is-building"}`, title: `${name} ${id}${built ? "" : ", building"}` }, art(s.Struct.type) ? h("img", { src: art(s.Struct.type), alt: `${name}${built ? "" : ", building"}` }) : name);
        })))),
        h("dl", { class: "cx-kv" }, h("dt", {}, "Ore in the ground"), h("dd", {}, `${S.planet.gridAttributes?.ore || 0} of ${S.planet.Planet.maxOre}`), h("dt", {}, "Fleet"), h("dd", {}, state.fleetHome() ? "Home" : "Away: your planet can be raided")),
        h("p", { style: "margin-top:12px" }, h("a", { class: "cx-btn is-primary", href: "/lab/#planet" }, "Build in the Lab")));
    };
    function explore(S) {
      const msg = "/structs.structs.MsgPlanetExplore", payload = { playerId: S.player.Player.id };
      const status = h("p", { class: "cx-device-note", role: "status" }, "Free. Signed with your guest key when you press it. A planet comes with your fleet and Command Ship.");
      const button = h("button", { class: "cx-btn is-primary", type: "button", onclick: async () => {
        button.disabled = true; status.textContent = "Signed. Waiting for the next block.";
        try {
          const account = loadAccount();
          const r = await broadcast(account, buildMsg(msg, payload, account));
          if (r.stage === "pending") { status.textContent = "Sent, but not in a block yet. Reload in a minute."; return; }
          if (r.code) { const e = new Error(r.raw_log || `code ${r.code}`); e.code = r.code; throw e; }
        } catch (e) {
          button.disabled = false;
          await loadKnowledge();
          const why = explain(e.message, errorCode(e)).rows[0];
          fill(status, why ? `${unmark(why.meaning)}. ` : `The chain refused: ${String(e.message).replace(/\.$/, "")}. `, ...(why ? withLinks(why.fix) : []));
          return;
        }
        status.textContent = "Explored. Reading your planet.";
        try { await refresh(); draw(); } catch { status.textContent = "Explored, but your planet could not be read just now. Reload in a moment to see it."; }
      } }, "Explore your first planet");
      return [h("p", { class: "cx-verdict" }, "You have no planet yet"), h("p", {}, "Exploring claims one. It is always the first move."), h("p", {}, button), status,
        h("p", { class: "cx-device-note" }, "The same step in a terminal: ", h("code", {}, elsewhere(msg, payload).cli))];
    }
    draw(); onChange(draw);
    if (location.hash === "#your-planet") host.scrollIntoView();
  }],

  error: ["What does this error mean?", (body, { h }) => {
    const input = h("input", { name: "error", autocomplete: "off", spellcheck: "false", size: "44", placeholder: "Paste the error or its code" });
    const out = h("div", { "aria-live": "polite" });
    body.append(h("form", { onsubmit: (e) => { e.preventDefault(); if (input.value.trim()) showError(h, out, input.value.trim()); } },
      h("label", { class: "cx-field" }, "Error text or code", input), h("button", { class: "cx-btn is-primary", type: "submit" }, "Explain")), out);
  }],
  // One box for someone who is stuck: whatever they paste, an ID is read and anything else is explained.
  ask: ["Paste an error or an ID", (body, { h }) => {
    const input = h("input", { name: "ask", autocomplete: "off", spellcheck: "false", size: "44", placeholder: "insufficient charge, 1613, or 5-1042" });
    const out = h("div", { "aria-live": "polite" });
    const go = () => { const text = input.value.trim(), q = lookup(text); if (text) return q ? showId(h, out, q, (v) => { input.value = v; go(); }) : showError(h, out, text); };
    body.append(h("form", { onsubmit: (e) => { e.preventDefault(); go(); } },
      h("label", { class: "cx-field" }, "Error text, code, ID or address", input), h("button", { class: "cx-btn is-primary", type: "submit" }, "Look it up")), out);
  }],
};
