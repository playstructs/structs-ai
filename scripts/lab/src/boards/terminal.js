// The Lab's terminal: short commands and pasted structsd lines. Loaded when it is first opened.
import { $, el, AMBITS, elsewhere, explain } from "../core.js";
import { S } from "../state.js";
import { idLink, btn } from "../ui/base.js";

const ATTACK = "/structs.structs.MsgStructAttack";

export function buildTerminal(t, { inspect, openSend, go, focusHash, toggleTerminal }) {
  const HISTORY = [];
  const lines = el("div", { class: "term-lines", "aria-live": "polite" });
  const input = el("input", { class: "term-input", autocapitalize: "none", autocorrect: "off", spellcheck: "false", "aria-label": "Lab terminal", placeholder: "help" });
  const print = (...kids) => { lines.append(el("div", {}, ...kids)); lines.scrollTop = lines.scrollHeight; };
  const say = (typeUrl, payload, why) => { const e = elsewhere(typeUrl, payload); print(why); if (e) print(el("code", { class: "cli" }, e.cli)); if (e?.mcp) print(el("code", { class: "mcp" }, e.mcp)); };
  const cmds = {
    help: () => [["who 1-23", "look up an ID, transaction or address"], ["why 1200", "explain an error code or message"], ["go power", "open a Lab screen"], ["explore", "claim a planet"], ["build 14 land 0", "build struct type 14 in land, slot 0"], ["activate 5-12", "switch a struct on"], ["defend 5-12", "guard your Command Ship with it"], ["attack 5-12 5-34", "fire at a struct; add secondary for the second weapon"], ["move 2-45", "send your fleet to a planet"], ["mine, refine, hash", "open that proof in Hashing"], ["watch", "listen to your planet live"], ["structsd tx structs …", "paste a command to run it here"], ["clear", "empty this window"]]
      .forEach(([c, t]) => print(el("span", { class: "term-cmd" }, c), t)),
    who: (id) => { inspect(id); print("Opened ", idLink(id), " in the Inspector."); },
    why: (...w) => { const text = w.join(" "); if (text === "1453" && S?.fleet) { const e = elsewhere("/structs.structs.MsgFleetMove", { fleetId: S.fleet.Fleet.id, destinationLocationId: S.player.Player.planetId }); setTimeout(() => print(el("code", { class: "cli" }, e.cli)), 0); } const l = explain(/^\d{4}$/.test(text) ? `(${text})` : text, /^\d{4}$/.test(text) ? text : undefined); print(l.rows[0] ? `${l.rows[0].meaning.replace(/`/g, "")} — ${l.rows[0].fix.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/`/g, "").replace("[fleet-id]", S?.fleet?.Fleet.id || "[fleet-id]").replace("[your-planet-id]", S?.player?.Player.planetId || "[your-planet-id]").replace("Wait N − M more blocks (about 1.5 s each)", "It refills by one each block, about 1.5 s")}` : "No stored explanation; see /play/errors."); },
    go: (area) => { go(area); print(`Opened ${area}.`); },
    explore: () => { const p = { playerId: S?.account.playerId }; say("/structs.structs.MsgPlanetExplore", p, "Opened in Messages, simulated first:"); openSend("/structs.structs.MsgPlanetExplore", p, ""); },
    build: (type, ambit, slot) => { if (!type || !AMBITS[String(ambit).toLowerCase()]) { print("Usage: build <type id> <space|air|land|water> <slot 0-3>. Type ids are in each build sheet."); return; } const p = { playerId: S?.account.playerId, structTypeId: String(type), operatingAmbit: AMBITS[String(ambit).toLowerCase()], slot: String(slot ?? 0) }; say("/structs.structs.MsgStructBuildInitiate", p, "Opened in Messages, simulated first:"); openSend("/structs.structs.MsgStructBuildInitiate", p, ""); },
    activate: (id) => { const p = { structId: id }; say("/structs.structs.MsgStructActivate", p, "Opened in Messages, simulated first:"); openSend("/structs.structs.MsgStructActivate", p, ""); },
    move: (dest) => { const p = { fleetId: S?.fleet?.Fleet.id, destinationLocationId: dest }; say("/structs.structs.MsgFleetMove", p, "Opened in Messages, simulated first:"); openSend("/structs.structs.MsgFleetMove", p, ""); },
    hash: () => { go("hashing"); print("Opened Hashing."); },
    attack: (attacker, target, wpn = "primary") => { if (!attacker || !target) { print("Usage: attack <your ship> <target struct> [primary|secondary]. War lists targets where your fleet is."); return; } const p = { operatingStructId: attacker, targetStructId: [target], weaponSystem: /^s/i.test(wpn) ? "secondaryWeapon" : "primaryWeapon" }; say(ATTACK, p, "Opened in Messages, simulated first:"); openSend(ATTACK, p, "An attack. War → Attack shows each target's defenses and reads the result back."); },
    mine: () => { const ex = S?.structs.find((x) => x.Struct.type === "14"); focusHash(ex?.Struct.id); go("hashing"); say("/structs.structs.MsgStructOreMinerComplete", { structId: ex?.Struct.id || "<extractor>" }, "Mining is a proof: opened it in Hashing."); },
    refine: () => { const rf = S?.structs.find((x) => x.Struct.type === "15"); focusHash(rf?.Struct.id); go("hashing"); say("/structs.structs.MsgStructOreRefineryComplete", { structId: rf?.Struct.id || "<refinery>" }, "Refining is a proof: opened it in Hashing."); },
    defend: (defender, protectedId) => { const p = { defenderStructId: defender, protectedStructId: protectedId || S?.fleet?.Fleet.commandStruct }; say("/structs.structs.MsgStructDefenseSet", p, "Opened in Messages, simulated first:"); openSend("/structs.structs.MsgStructDefenseSet", p, "Costs 1 charge. Only fleet ships can defend."); },
    structsd: (...w) => {
      // A pasted structsd line: map it to the same message and open it in Messages.
      const separator = w.indexOf("--");
      const args = separator < 0 ? [] : w.slice(separator + 1);
      const cmd = w[2];
      const owners = w.slice(3, separator).flatMap((arg, i) => arg === "--owner-id" ? [w[i + 4]] : arg.startsWith("--owner-id=") ? [arg.slice(11)] : []);
      if (owners.length && (cmd !== "agreement-open" || owners.length !== 1 || !/^[01]-\d+$/.test(owners[0]))) {
        print("Use one player or guild ID with --owner-id on agreement-open."); return;
      }
      const map = {
        "planet-explore": () => ["/structs.structs.MsgPlanetExplore", { playerId: args[0], name: args[1] || "" }],
        "struct-build-initiate": () => ["/structs.structs.MsgStructBuildInitiate", { playerId: args[0], structTypeId: args[1], operatingAmbit: AMBITS[args[2]] || Number(args[2]), slot: args[3] }],
        "struct-activate": () => ["/structs.structs.MsgStructActivate", { structId: args[0] }],
        "struct-deactivate": () => ["/structs.structs.MsgStructDeactivate", { structId: args[0] }],
        "fleet-move": () => ["/structs.structs.MsgFleetMove", { fleetId: args[0], destinationLocationId: args[1] }],
        "struct-defense-set": () => ["/structs.structs.MsgStructDefenseSet", { defenderStructId: args[0], protectedStructId: args[1] }],
        "agreement-open": () => ["/structs.structs.MsgAgreementOpen", { providerId: args[0], duration: args[1], capacity: args[2], ownerId: owners[0] || "" }],
      };
      if (w[0] !== "tx" || w[1] !== "structs" || !map[cmd]) { print(`The Lab can run these structsd commands: ${Object.keys(map).join(", ")}. Compute commands (…-compute) run in Hashing.`); return; }
      if (!args.length) { print("Put -- before the IDs, as in the lines the Lab shows."); return; }
      if (cmd === "planet-explore" && (args.length > 2 || /['"\\]/.test(args[1] || ""))) { print("Enter the planet name in Messages to preserve spaces and punctuation."); return; }
      const [typeUrl, payload] = map[cmd]();
      print("Same message, opened in Messages and simulated first. Flags like --from and --node are not needed here: the Lab signs as your Lab player.");
      openSend(typeUrl, payload, "From your pasted structsd line.");
    },
    watch: (subject) => { go("stream"); setTimeout(() => { const s = $("#lab-subject"); if (s && subject) { s.value = subject; s.closest("section").querySelector(".btn.primary").click(); } }, 50); print(`Listening to ${subject || "the default subject"}.`); },
    clear: () => lines.replaceChildren(),
  };
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const line = input.value.trim(); input.value = "";
    if (!line) return;
    HISTORY.push(line);
    print(el("span", { class: "prompt" }, "> "), line);
    const [c0, ...args] = line.split(/\s+/);
    const c = c0.toLowerCase();
    try { (cmds[c] || (() => print(`Unknown command "${c}". Type help.`)))(...args); } catch (err) { print(el("span", { class: "bad" }, err.message)); }
  });
  t.append(el("div", { class: "term-head" }, el("span", { class: "label" }, "Terminal"), el("span", { class: "hint" }, "Every action also prints its structsd command and Desktop MCP call."), btn("Close", toggleTerminal)), lines, input);
  const land = S?.planet ? (S.planet.Planet.land || []).findIndex((x) => !x) : -1;
  print(`Type help. Try: why 1200${S?.account.playerId ? `, who ${S.account.playerId}` : ""}${land >= 0 ? `, build 14 land ${land}` : ""}`);
}
