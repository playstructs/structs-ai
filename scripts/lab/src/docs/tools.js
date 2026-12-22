// The live tools a page can place with <div data-tool="…">. Each replaces the fallback text inside
// the div, which is what a reader without JavaScript (or an agent reading the source) gets.
//   lookup   any ID or address, read from the chain
//   power    will one more struct fit in your power
//   planet   your planet's sixteen slots, and the first explore
//   gate     can your planet be raided right now
//   error    paste an error, get the cause and the fix

import { AMBIT_ORDER, structTypes, buildMsg, broadcast, loadAccount, loadKnowledge, explain, withLinks, errorCode, elsewhere } from "../core.js";
import * as state from "../state.js";
import { lookup, fieldsOf, fits } from "./read.js";

const NAMES = { 1: "command-ship", 2: "battleship", 3: "starfighter", 4: "frigate", 5: "pursuit-fighter", 6: "stealth-bomber", 7: "interceptor", 8: "mobile-artillery", 9: "tank", 10: "sam-launcher", 11: "cruiser", 12: "destroyer", 13: "submersible", 14: "ore-extractor", 15: "ore-refinery", 16: "orbital-shield", 17: "jamming-satellite", 18: "ore-bunker", 19: "defense-cannon", 20: "field-generator" };
const art = (id) => (NAMES[id] ? `/assets/docs/img/struct-${id}-${NAMES[id]}.png` : "");
const fill = (n, ...kids) => n.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
const spaced = (s) => String(s || "").replace(/([a-z])([A-Z])/g, "$1 $2");

export function mount(host, ctx) {
  const make = TOOLS[host.dataset.tool];
  if (!make) return;
  const { h } = ctx;
  const body = h("div", { class: "cx-screen-body" });
  const [title, run] = make;
  const label = host.dataset.title || title;
  host.classList.add("cx-tool", "cx-panel");
  host.setAttribute("role", "region");
  host.setAttribute("aria-label", label);
  host.replaceChildren(h("div", { class: "cx-screen" }, h("p", { class: "cx-screen-title" }, label), body));
  run(body, ctx, host);
}

const TOOLS = {
  lookup: ["Look up an ID", (body, { h, ready }) => {
    const input = h("input", { id: "tool-lookup", name: "id", autocomplete: "off", spellcheck: "false", size: "20", value: "1-1" });
    const out = h("div", { "aria-live": "polite" });
    const go = async () => {
      const q = lookup(input.value);
      if (!q) { fill(out, h("p", { class: "cx-verdict is-warn" }, "Not an ID or an address"), h("p", {}, "IDs look like 1-23. The first number says what it is: 1 player, 2 planet, 3 reactor, 4 substation, 5 struct, 9 fleet, 0 guild.")); return; }
      fill(out, h("p", {}, "Reading"));
      try {
        const res = await fetch(q.url, { signal: AbortSignal.timeout(15000) });
        const d = await res.json();
        if (!res.ok) throw new Error(/not found/.test(d.message) ? `${q.label} ${q.id} does not exist` : d.message || `HTTP ${res.status}`);
        const rows = fieldsOf(d).filter(([, v]) => v !== "0").slice(0, 18);
        fill(out, h("p", { class: "cx-verdict" }, `${q.label} ${q.id}`),
          h("dl", { class: "cx-kv" }, rows.map(([k, v]) => [h("dt", {}, k), h("dd", {}, lookup(v) && k !== "id" ? h("a", { href: "#", onclick: (e) => { e.preventDefault(); input.value = v; go(); } }, v) : v)])),
          h("p", { class: "cx-device-note" }, "Zero values are left out. ", h("a", { href: q.url }, "The full reply")));
      } catch (e) { fill(out, h("p", { class: "cx-verdict is-bad" }, e.message)); }
    };
    body.append(h("form", { onsubmit: (e) => { e.preventDefault(); go(); } }, h("label", { class: "cx-field" }, "ID or address", input), h("button", { class: "cx-btn is-primary", type: "submit" }, "Look up")), out);
    ready.then((me) => { if (me && input.value === "1-1") input.value = me.playerId; });
  }],

  power: ["Will it fit?", async (body, { h, onChange, snap, watts, state: st }) => {
    body.append(h("p", {}, "Reading struct types"));
    let types;
    try { types = await structTypes(); } catch { fill(body, h("p", {}, "The chain did not answer. Reload to try again.")); return; }
    const pick = h("select", { onchange: () => draw() }, Object.values(types).sort((a, b) => a.id - b.id).map((t) => h("option", { value: t.id, selected: t.id === "14" }, spaced(t.type))));
    const out = h("div", { "aria-live": "polite" });
    function draw() {
      const t = types[pick.value], build = Number(t.buildDraw), run = Number(t.passiveDraw);
      const need = h("dl", { class: "cx-kv" }, h("dt", {}, "While building"), h("dd", {}, watts(build)), h("dt", {}, "While online"), h("dd", {}, watts(run)));
      const S = snap();
      if (!S) { fill(out, h("p", { class: "cx-verdict" }, `Needs ${watts(Math.max(build, run))} free`), need, h("p", { class: "cx-device-note" }, st() === "making" ? "Your own numbers appear when your player is ready." : "With a player, this compares it with your own power.")); return; }
      const p = state.powerNumbers(), f = fits({ capacity: p.capacity, load: p.load, draw: Math.max(build, run) });
      need.append(h("dt", {}, "You have free"), h("dd", {}, `${watts(Math.max(0, f.left))} of ${watts(p.capacity)}`), h("dt", {}, "After building it"), h("dd", {}, f.after >= 0 ? `${watts(f.after)} free` : `${watts(-f.after)} short`));
      const limit = Number(t.buildLimit), have = S.structs.filter((s) => s.Struct.type === t.id && s.Struct.owner === S.player.Player.id).length;
      const full = limit > 0 && have >= limit;
      fill(out, h("p", { class: `cx-verdict${full ? " is-warn" : f.ok ? "" : " is-bad"}` }, full ? `You already have ${have}, the most one player may own` : f.ok ? "It fits" : "It does not fit"), need,
        f.ok || full ? null : h("p", {}, "Turn something off, join a guild with more power per player, or infuse Alpha. See ", h("a", { href: "/knowledge/mechanics/energy.html" }, "energy"), "."));
    }
    fill(body, h("form", { onsubmit: (e) => e.preventDefault() }, h("label", { class: "cx-field" }, "Struct to build", pick)), out);
    draw();
    onChange(draw);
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
          status.textContent = "Explored. Reading your planet.";
          await refresh(); draw();
        } catch (e) {
          button.disabled = false;
          await loadKnowledge();
          const why = explain(e.message, errorCode(e)).rows[0];
          fill(status, why ? `${why.meaning.replace(/`/g, "")}. ` : `The chain refused: ${String(e.message).replace(/\.$/, "")}. `, ...(why ? withLinks(why.fix) : []));
        }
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
    body.append(h("form", { onsubmit: async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      await loadKnowledge();
      const { rows, rules } = explain(text, /^\d{4}$/.test(text) ? text : "");
      fill(out, ...(rows.length || rules.length ? [...rows.map((r) => h("div", {}, h("p", { class: "cx-verdict is-warn" }, r.meaning.replace(/`/g, "")), h("p", {}, withLinks(r.fix)))), ...rules.map((r) => h("p", { class: "cx-device-note" }, h("code", {}, r.id), " ", r.statement))] : [h("p", { class: "cx-verdict" }, "No match"), h("p", {}, "Try the shortest fixed part of the message, such as \"while away\", or press / to search every page.")]));
    } }, h("label", { class: "cx-field" }, "Error text or code", input), h("button", { class: "cx-btn is-primary", type: "submit" }, "Explain")), out);
  }],
};
