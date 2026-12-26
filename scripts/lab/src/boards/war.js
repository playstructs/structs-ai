// War: what a raider would find at your planet, who guards your Command Ship, a shot at whoever stands
// where your fleet is, and where to raid. The galaxy's own fights come last.
// Guided weapons are "smart", unguided are "ballistic": Signal Jamming evades guided ones, Defensive
// Maneuver evades unguided ones, and armour reduces a volley once (knowledge/mechanics/combat.md).

import { el, fmt, pretty, watts, duration, apiData, readPlayerPower, lcd, lcdOr, lcdMaybe, AMBIT_BIT, AMBIT_ORDER } from "../core.js";
import { S, fresh, commandShip, powerNumbers, charge, storedOre, fleetHome, raidable, typeName, structById } from "../state.js";
import { raidAge, raidIn, structsOf } from "../engine.js";
import { idLink, linkify, table, rawBlock, set, put, btn } from "../ui/base.js";
import { art } from "../ui/art.js";
import { board, clock, part, reading, readings, ticking } from "../ui/board.js";
import { send } from "../send.js";
import { guardReady } from "../chain/readiness.js";
import { raidsOnPlayer } from "../chain/history.js";
import { HOST } from "../host.js";
import { commandMoveRow } from "./move.js";
import { LIKELY, raidCandidates, shipDown } from "../raids.js";
import { aimOf, attackDamage, bestShot, evadedBy, cannotHit, forecast, shotRank, wallOf, weaponsOf } from "../shots.js";

const words = (s) => String(s || "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
const pic = (type) => (art(type) ? el("img", { src: art(type), alt: "", width: "64", height: "64" }) : null);
const chargeSays = () => (charge() >= 5 ? "full" : `${Math.max(0, charge())} of 5`);

// ------------------------------------------------------------------ your planet: the readings and the guards
const RAID_SAYS = {
  initiated: ["Raider arrived", "Mining and refining proofs can only be submitted once it leaves."],
  shieldsVulnerable: ["Shields down", "The raider's proof clock is running."],
  ongoing: ["Shields restored", "The defender came back, so the raid cannot finish."],
  raidSuccessful: ["Raid succeeded", "The raider took all the stored ore."],
  attackerDefeated: ["Raider defeated", "Its Command Ship was destroyed and its fleet went home."],
  attackerRetreated: ["Raider withdrew", ""],
  demilitarized: ["Planet finished", "The owner moved on, so the raider was sent home."],
};
const raidSays = (st, ore) => { const [a, b] = RAID_SAYS[st] || [words(st) || "Unknown", ""]; return el("span", {}, el("strong", {}, a), st === "raidSuccessful" && ore === 0 ? el("small", {}, "The planet held no ore, so it took nothing.") : b ? el("small", {}, b) : null); };

const ownPowerOnline = () => (powerNumbers().margin ?? -1) >= 0;

/** Each ship in your fleet and what it does for the Command Ship: takes hits for it, shoots back, or nothing. */
function guards(cs, defending, out) {
  const ships = S.structs.filter((s) => s.Struct.locationType === "fleet" && s.Struct.id !== cs.Struct.id && !s.structAttributes?.isDestroyed);
  if (!ships.length) return el("p", {}, "You have no other ships, so nothing can guard it. ", el("a", { href: "#planet" }, "Build one in your fleet"), ". One in ", el("strong", {}, cs.Struct.operatingAmbit), " can take hits for it.");
  const redraw = () => HOST.redraw();
  return el("ul", { class: "guards" }, ships.sort((a, b) => defending.includes(b.Struct.id) - defending.includes(a.Struct.id)).map((s) => {
    const on = defending.includes(s.Struct.id), same = s.Struct.operatingAmbit === cs.Struct.operatingAmbit;
    const ready = guardReady(s, cs, S);
    return el("li", { class: on ? "is-on" : "" }, el("span", { class: "draw-pic" }, pic(s.Struct.type)),
      el("span", {}, el("strong", {}, typeName(s)), el("small", {}, idLink(s.Struct.id), ` in ${s.Struct.operatingAmbit}${s.structAttributes?.isOnline ? "" : s.structAttributes?.isBuilt ? ", off" : ", building"}`)),
      el("span", {}, on ? el("strong", { class: ready ? "ok" : "warn" }, !ready ? "Assigned, unable to defend" : same ? "Takes hits for it" : "Can counter in range") : el("span", { class: "hint" }, !ready ? "Unavailable" : same ? "Could take hits for it" : "Could shoot back")),
      on ? btn("Stand down", () => send("/structs.structs.MsgStructDefenseClear", { defenderStructId: s.Struct.id }, out, { title: `Stop guarding with ${typeName(s)}?`, summary: `${typeName(s)} ${s.Struct.id} stops guarding your Command Ship.`, says: `${typeName(s)} stands down.`, after: redraw }), "quiet")
        : ready ? btn("Guard it", () => send("/structs.structs.MsgStructDefenseSet", { defenderStructId: s.Struct.id, protectedStructId: cs.Struct.id }, out, { title: `Guard your Command Ship with ${typeName(s)}?`, summary: `${same ? "It can take hits for your Command Ship and counter in range" : "It can counter in range but cannot take hits from another ambit"}. Costs 1 charge.`, says: `${typeName(s)} guards your Command Ship.`, after: redraw }), "quiet") : el("span"));
  }));
}

// ------------------------------------------------------------------ attack
const ATTACK = "/structs.structs.MsgStructAttack";
const CONTROL = { guided: "guided (smart)", unguided: "unguided (ballistic)" };
const pct = (n, d) => (Number(d) > 0 ? Math.round((100 * Number(n)) / Number(d)) : 0);
const reach = (mask) => { const m = Number(mask) || 0, a = AMBIT_ORDER.filter((x) => m & AMBIT_BIT[x]); if (m & 32) a.push("its own ambit"); return a.join(", ") || "nothing"; };
/** What this target's defense does to this weapon: { text, bad }. */
function defenseAgainst(w, t) {
  const g = pct(t?.guidedDefensiveSuccessRateNumerator, t?.guidedDefensiveSuccessRateDenominator), u = pct(t?.unguidedDefensiveSuccessRateNumerator, t?.unguidedDefensiveSuccessRateDenominator);
  switch (t?.unitDefenses) {
    case "signalJamming": return w.control === "guided" ? { text: `Signal Jamming evades this weapon ${g}% of the time`, bad: true } : { text: "Its Signal Jamming does not stop this weapon" };
    case "defensiveManeuver": return w.control === "unguided" ? { text: `Defensive Maneuver evades this weapon ${u}% of the time`, bad: true } : { text: "Its Defensive Maneuver does not stop this weapon" };
    case "armour": return w.piercing ? { text: "This weapon goes through its armour" } : { text: `Armour takes ${t.attackReduction || 1} off the volley`, bad: true };
    case "stealthMode": return { text: "Can hide from other ambits" };
    case "indirectCombatModule": return { text: "Its own attacks cannot be countered" };
    default: return { text: "No defense of its own" };
  }
}
/** The battle at this planet. Read power once per opposing owner, even for a full fleet. */
async function targetsAt(loc) {
  const me = S.account.playerId;
  const planet = loc === S.player.Player.planetId ? S.planet : await lcd(`/structs/planet/${loc}`);
  const P = planet?.Planet;
  if (P?.id !== loc || !P.owner) throw new Error("Could not verify the planet and its owner.");
  const online = new Map([[me, ownPowerOnline()]]);
  const power = async (id) => {
    try {
      const state = await readPlayerPower(id);
      online.set(id, state.margin >= 0);
      return state.player.Player;
    } catch {
      online.set(id, null); // The fleet may still be visible. Warn about uncertain defenses.
      return null;
    }
  };
  const fleetIds = new Set([P.locationListStart, P.locationListLast].filter(Boolean));
  if (P.owner !== me) {
    const owner = await power(P.owner) || (await lcd(`/structs/player/${P.owner}`)).Player;
    if (owner.fleetId) fleetIds.add(owner.fleetId);
  }
  fleetIds.delete(S.fleet?.Fleet.id);
  const fleets = (await Promise.all([...fleetIds].map((f) => lcd(`/structs/fleet/${f}`)))).filter((f) => f.Fleet.locationId === loc);
  const ids = new Set();
  for (const a of AMBIT_ORDER) for (const id of P[a] || []) if (id) ids.add(id);
  for (const f of fleets) { if (f.Fleet.commandStruct) ids.add(f.Fleet.commandStruct); for (const a of AMBIT_ORDER) for (const id of f.Fleet[a] || []) if (id) ids.add(id); }
  const structs = await structsOf([...ids]);
  if (structs.length !== ids.size) throw new Error("The battle has changed. Refresh to see who is here.");
  const targets = structs.filter((s) => s.Struct.owner !== me && !s.structAttributes?.isDestroyed);
  const owners = new Set(targets.map((s) => s.Struct.owner).filter((id) => id && !online.has(id)));
  await Promise.all([...owners].map(power));
  return { targets, ctx: { planet, online, types: S.types } };
}
/** The chain's EventAttack, read back as sentences: hit, evaded (and by what), blocked, countered. */
function attackOutcome(res) {
  const ev = (res?.events || []).find((e) => e.type === "structs.structs.EventAttack");
  const raw = ev?.attributes?.find((a) => a.key === "eventAttackDetail")?.value;
  let d = null;
  try { d = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { d = null; }
  if (!d) return el("p", { class: "hint" }, "The chain did not report the attack's details here; open the transaction to see its events.");
  const counters = [];
  const lines = (d.eventAttackShotDetail || []).map((s, i) => {
    const who = el("span", {}, `Shot ${i + 1} at `, idLink(s.targetStructId), " — ");
    const guards = s.eventAttackDefenderCounterDetail || [];
    for (const c of guards) counters.push(el("li", {}, "Defender ", idLink(c.counterByStructId), ` countered for ${c.counterDamage} damage.${c.counterDestroyedAttacker ? " It destroyed your ship." : ""}`));
    if (s.targetCountered) counters.push(el("li", {}, "Target ", idLink(s.targetStructId), ` countered for ${s.targetCounteredDamage} damage.${s.targetCounterDestroyedAttacker ? " It destroyed your ship." : ""}`));
    const cause = evadedBy(s);
    if (cause) return el("li", {}, who, el("strong", { class: "bad" }, "evaded"), ` by ${cause}.`, s.evadedByPlanetaryDefenses || s.evadedCause === "signalJamming" ? " Try an unguided weapon, like a Tank's." : s.evadedCause === "defensiveManeuver" ? " Try a guided weapon." : "");
    if (guards.some((c) => c.counterDestroyedAttacker)) return el("li", {}, who, "stopped before impact by a defender's counter.");
    if (s.blocked) return el("li", {}, who, el("strong", {}, "blocked"), " by ", idLink(s.blockedByStructId), Number(s.damage) > 0 ? `, which took ${s.damage} damage${s.blockerDestroyed ? " and was destroyed" : ""}.` : ".");
    return el("li", {}, who, Number(s.damageDealt) > 0 ? el("strong", { class: "ok" }, "hit") : "missed",
      Number(s.damage) > 0 ? `. The volley dealt ${s.damage} damage, health ${s.targetHealthBefore} to ${s.targetHealthAfter}` : "",
      s.targetDestroyed ? el("strong", {}, ", destroyed") : "", ".");
  });
  return el("div", { class: "card" }, el("h4", { class: "label" }, "What happened"),
    el("ul", {}, lines, counters, attackDamage(d).map((text) => el("li", {}, text))),
    el("p", {}, "Your ship ", idLink(d.attackerStructId), ` went from ${d.attackerHealthBefore} health to ${d.attackerHealthAfter}.`),
    el("details", { class: "raw" }, el("summary", {}, "The attack event"), el("pre", {}, ...linkify(pretty(d)))));
}
/** The ship and weapon last used, so a second shot does not start over. */
const LAST = { ship: "", weapon: "" };
async function attack() {
  const F = S.fleet?.Fleet, me = S.account.playerId;
  if (powerNumbers().margin == null) return el("p", { class: "warn" }, "Refresh War to check your power before attacking.");
  if (!ownPowerOnline()) return el("p", { class: "warn" }, "You are offline. Restore power before attacking.");
  const armedNow = () => S.structs.filter((s) => s.Struct.locationType === "fleet" && s.Struct.owner === me && s.structAttributes?.isOnline && !s.structAttributes.isDestroyed && weaponsOf(S.types[s.Struct.type]).length);
  let armed = armedNow();
  if (!armed.length) return el("p", {}, "You have no armed ship switched on. ", el("a", { href: "#planet" }, "Build one in your fleet"), ": a Tank fights on land, a Starfighter in space.");
  let { targets, ctx } = await targetsAt(F.locationId);
  if (!targets.length) return el("p", {}, fleetHome() ? "Nobody is at your planet, so there is nothing to shoot. Your ships fire only at what stands where your fleet is: raid someone to reach theirs." : "Nobody else's structs are here.");
  // At home, the ship that ends the raid is the raider's Command Ship: it, or the guard in front of it, comes first.
  const keyNow = () => (fleetHome() && ctx.planet.Planet.locationListStart ? targets.find((x) => String(x.Struct.type) === "1" && x.Struct.locationId === ctx.planet.Planet.locationListStart) || targets.find((x) => String(x.Struct.type) === "1") : null);
  const asked = HOST.target; HOST.target = null;
  const first = (list) => (asked && bestShot(list, targets, S.types, asked, ctx, asked)) || bestShot(list, targets, S.types, aimOf(keyNow(), targets, ctx), ctx);
  const choices = () => armed.map((s) => el("option", { value: s.Struct.id }, `${typeName(s)} ${s.Struct.id}, in ${s.Struct.operatingAmbit}`));
  const pickA = el("select", { "aria-label": "Attacking ship" }, choices());
  const mine = (id) => armed.some((x) => x.Struct.id === id), opening = first(armed);
  pickA.value = mine(HOST.ship) ? HOST.ship : !asked && mine(LAST.ship) ? LAST.ship : opening?.ship || armed[0].Struct.id;
  if (opening && pickA.value === opening.ship && LAST.ship !== opening.ship) Object.assign(LAST, { ship: opening.ship, weapon: opening.sys });
  HOST.ship = null;
  const pickW = el("select", { "aria-label": "Weapon" }), info = el("p", { class: "hint" }), rows = el("div"), shot = el("div"), out = el("div", { class: "result" });
  const draw = (keep) => {
    const a = armed.find((s) => s.Struct.id === pickA.value) || armed[0], ws = weaponsOf(S.types[a.Struct.type]), prev = keep ? pickW.value : LAST.ship === a.Struct.id ? LAST.weapon : first([a])?.sys;
    pickW.replaceChildren(...ws.map((w) => el("option", { value: w.sys, selected: w.sys === prev }, `${w.sys === "primaryWeapon" ? "Primary" : "Secondary"}, reaches ${reach(w.ambits)}`)));
    const w = ws.find((x) => x.sys === pickW.value) || ws[0], key = keyNow(), aim = aimOf(key, targets, ctx), guard = key && aim !== key.Struct.id;
    LAST.ship = a.Struct.id; LAST.weapon = w.sys;
    set(info, `${w.shots} shot${w.shots === 1 ? "" : "s"} of ${w.damage} damage, ${CONTROL[w.control] || w.control}${w.piercing ? ", armour-piercing" : ""}. Costs ${w.charge} charge; yours is ${chargeSays()}.`);
    const row = (s) => {
      const id = s.Struct.id, tt = S.types[s.Struct.type], why = cannotHit(w, a, s), isKey = key?.Struct.id === id, isAim = id === aim, near = isKey && String(a.Struct.type) === "1" && /reach/.test(why || ""), d = defenseAgainst(w, tt), f = why ? null : forecast(w, a, s, targets, S.types, ctx), what = `${tt?.type || "Struct"} ${id}`;
      const p = { operatingStructId: a.Struct.id, targetStructId: [id], weaponSystem: w.sys }, poor = f?.deadly || f?.wall || f?.incomplete;
      const role = isAim && guard ? (wallOf(key, targets, ctx)?.Struct.id === id ? "It can take hits for their Command Ship" : "It guards the ship assigned to protect their Command Ship") : isKey ? (guard ? "Destroying it ends the raid. A guard can take the hit" : "Destroy this and the raid ends") : "";
      return el("li", { class: [why ? "is-no" : "", isAim ? "is-key" : ""].join(" ").trim() }, el("span", { class: "draw-pic" }, pic(s.Struct.type)),
        el("span", {}, el("strong", {}, tt?.type || "Struct"), role ? el("small", { class: isAim ? "bad" : "warn" }, role) : null, el("small", {}, idLink(id), " of ", idLink(s.Struct.owner), ` in ${s.Struct.operatingAmbit}, ${s.structAttributes?.health ?? "?"} of ${tt?.maxHealth ?? "?"} health`)),
        el("span", {}, why ? el("span", { class: "hint" }, near ? `${why} from ${a.Struct.operatingAmbit}. Move there first, then fire` : why) : el("span", { class: "forecast" }, el("b", { class: f.wall ? "warn" : f.kills ? "ok" : "" }, f.effect), f.evade ? el("small", { class: "warn" }, f.evade) : d.bad ? null : el("small", {}, d.text), el("small", { class: f.deadly ? "bad" : f.incomplete ? "warn" : "" }, f.answer))),
        why ? (near ? btn(`Move to ${s.Struct.operatingAmbit}`, () => HOST.moveShip(s.Struct.operatingAmbit)) : el("span")) : el("span", { class: "row" }, btn("Test", () => send(ATTACK, p, out, { really: false }), "quiet"), btn(f.deadly || f.incomplete ? "Attack anyway" : "Attack", () => send(ATTACK, p, out, { title: `Attack ${what}?`, summary: `${typeName(a)} ${a.Struct.id} fires its ${w.sys === "primaryWeapon" ? "primary" : "secondary"} weapon. ${f.says} Costs ${w.charge} charge, and a shot can't be taken back.`, says: `Shot fired at ${what}.`, after: (res) => fired(res) }), poor ? "quiet" : "danger")));
    };
    // What this weapon can hit, best shot first; the rest is one line, so the list is a list of choices.
    const by = new Map(targets.map((t) => [t, shotRank(w, a, t, targets, S.types, aim, ctx)]));
    const sorted = [...targets].sort((x, y) => by.get(x) - by.get(y)), can = sorted.filter((t) => by.get(t) < 90), stuck = key && !can.includes(key) ? [key] : [], far = sorted.filter((t) => !can.includes(t) && !stuck.includes(t));
    set(rows, can.length ? null : el("p", { class: "warn" }, "This weapon can't reach anyone here. Choose another ship or weapon."),
      el("ul", { class: "guards targets" }, [...can, ...stuck].map(row)),
      far.length ? el("details", {}, el("summary", {}, `${far.length} more it can't reach`), el("ul", { class: "guards targets" }, far.map(row))) : null);
  };
  // The shot has landed: say what it did above the list, read the targets again, keep the same ship and weapon.
  const fired = async (res) => {
    const said = attackOutcome(res); said.tabIndex = -1;
    set(shot, said); said.scrollIntoView({ block: "nearest" }); said.focus({ preventScroll: true });
    set(rows, el("p", { class: "hint" }, "Reading the battle again…"));
    pickA.disabled = pickW.disabled = true;
    armed = armedNow();
    const now = armed.length && S.fleet?.Fleet.locationId === F.locationId && ownPowerOnline() && await targetsAt(F.locationId).catch(() => null);
    if (!now || !now.targets.length) {
      set(info, "");
      set(rows, el("p", { class: "hint" }, now ? "No targets remain here." : "Refresh War for the current fleet and targets."));
      return;
    }
    ({ targets, ctx } = now);
    const previous = pickA.value;
    pickA.replaceChildren(...choices());
    if (mine(previous)) pickA.value = previous;
    pickA.disabled = pickW.disabled = false;
    draw(mine(previous));
  };
  pickA.onchange = () => draw(false); pickW.onchange = () => draw(true); draw(false);
  return [el("div", { class: "row" }, el("label", { class: "field" }, "Ship", pickA), el("label", { class: "field" }, "Weapon", pickW)), info, shot, out, rows, el("p", { class: "hint" }, "The forecast uses current defenses and owner power. They can change before your shot lands. Test simulates the attack without sending it.")];
}

// ------------------------------------------------------------------ raid: who is open right now
let RAID_SCAN = null, SCANNING = "", SCAN_ERROR = ""; // kept here, because the board redraws itself while a search runs
const scanSays = (text) => { SCANNING = text; const line = document.getElementById("raid-scan"); if (line) set(line, text); };
/** Time from a fresh raid clock to its first legal block. */
const raidWait = (shield) => duration(raidAge(shield, S.daily));
/** Every record of one list whose ID starts with `prefix`, page by page. The chain keeps them in order, so stop at the first that does not. */
async function listFrom(path, key, prefix, onPage) {
  const rows = [];
  for (let at = prefix ? btoa(prefix) : "", page = 0; page < 60; page++) {
    const r = await lcd(`${path}?pagination.limit=1000${at ? `&pagination.key=${encodeURIComponent(at)}` : ""}`), got = r[key] || [];
    rows.push(...(prefix ? got.filter((x) => x.attributeId.startsWith(prefix)) : got));
    onPage(rows.length);
    at = r.pagination?.next_key;
    if (!at || (prefix && !got.at(-1)?.attributeId.startsWith(prefix))) break;
  }
  return rows;
}
/** Each player's value of one grid number, by player ID: 0 is stored ore, 4 is the power their structs use. */
const gridOf = async (kind, onPage) => new Map((await listFrom("/structs/grid", "gridRecords", `${kind}-1-`, onPage)).map((r) => [r.attributeId.slice(kind.length + 1), Number(r.value)]));
async function scanRaidTargets(likely = LIKELY) {
  let read = 0; const page = () => scanSays(`Reading everyone's fleet, ore and power… ${fmt(++read)} pages`);
  const [fleets, ore, draw] = await Promise.all([listFrom("/structs/fleet", "Fleet", "", page), gridOf("0", page), gridOf("4", page)]);
  const c = raidCandidates(fleets, ore, draw, S.account.playerId, likely), found = [...c.open];
  for (let i = 0; i < c.check.length; i += 10) {
    scanSays(`Checking ${fmt(Math.min(i + 10, c.check.length))} of ${fmt(c.check.length)} Command Ships…`);
    await Promise.all(c.check.slice(i, i + 10).map(async (f) => { const why = shipDown(await lcdMaybe(`/structs/struct/${f.commandStruct}`)); if (why) found.push({ f, why }); }));
  }
  const rows = (await Promise.all(found.map(async (r) => ({ ...r, p: await lcdOr(`/structs/player/${r.f.owner}`) })))).map((r) => ({ ...r, ore: Number(r.p?.gridAttributes?.ore || 0) })).filter((r) => r.p?.Player?.planetId && r.ore > 0);
  // A planet takes one visiting fleet at a time: say when one is already there.
  await Promise.all(rows.map(async (r) => { const pl = await lcdOr(`/structs/planet/${r.p.Player.planetId}`); r.visitor = pl?.Planet?.locationListStart || ""; r.shield = Number(pl?.planetAttributes?.planetaryShield || 0); }));
  RAID_SCAN = { at: Date.now(), rows: rows.sort((a, b) => !!a.visitor - !!b.visitor || b.ore - a.ore || a.shield - b.shield), holders: c.holders, unchecked: c.unchecked };
}
function raidFinder() {
  const F = S.fleet.Fleet, status = el("p", { class: "hint", id: "raid-scan", role: "status" }, SCANNING || SCAN_ERROR), out = el("div"), sent = el("div", { class: "result" });
  const move = (planetId, says) => send("/structs.structs.MsgFleetMove", { fleetId: F.id, destinationLocationId: planetId }, sent, { title: planetId === S.player.Player.planetId ? "Bring your fleet home?" : `Send your fleet to ${planetId}?`, summary: says, says: planetId === S.player.Player.planetId ? "Your fleet is coming home." : `Your fleet is at ${planetId}.`, after: () => HOST.redraw() });
  const go = (planetId) => move(planetId, `Send your fleet to ${planetId}. It costs no charge. Until your fleet is home again your own shields are down${storedOre() > 0 ? `, and a raid would take your ${fmt(storedOre())} ore` : ""}. After arrival, check Hashing for your fleet’s place in the queue and proof eligibility.`);
  const to = el("input", { placeholder: "2-123", size: "12", spellcheck: "false", autocapitalize: "none", autocorrect: "off", "aria-label": "Planet to send your fleet to" });
  const goTyped = () => { const v = to.value.trim(); if (!/^2-\d+$/.test(v)) { set(sent, el("p", { class: "bad", role: "alert" }, "Enter a planet ID. Planets start with 2-, like 2-123.")); to.focus(); return; } go(v); };
  const draw = () => {
    if (!RAID_SCAN) return;
    set(out, RAID_SCAN.rows.length ? el("ul", { class: "guards raids" }, RAID_SCAN.rows.slice(0, 20).map((r) => {
      const planetId = r.p.Player.planetId;
      return el("li", { class: r.visitor ? "is-no" : "" }, el("b", { class: "raid-ore" }, fmt(r.ore), el("small", {}, "ore")),
        el("span", {}, el("strong", {}, r.p.Player.name || "Unnamed"), el("small", {}, idLink(r.p.Player.id), " on ", idLink(planetId), r.p.Player.guildId ? [r.p.Player.guildId === S.player.Player.guildId ? el("b", { class: "warn" }, ", in your guild ") : ", guild ", idLink(r.p.Player.guildId)] : null)),
        el("span", { class: "hint" }, r.visitor ? el("span", {}, "Another fleet is there: ", idLink(r.visitor)) : r.why, el("small", {}, r.shield ? `Shield ${fmt(r.shield)} · ${raidWait(r.shield)} from a fresh raid clock` : "")),
        !r.visitor && F.locationId !== planetId ? btn("Send your fleet", () => go(planetId), "quiet") : el("span"));
    })) : el("p", {}, "No open planet holds ore right now. Try again later."),
    el("p", { class: "hint" }, storedOre() ? `While your fleet is out, your own ${fmt(storedOre())} ore can be taken. ` : "You hold no ore, so an empty planet is all you leave behind. ", `${RAID_SCAN.rows.length > 20 ? `The richest 20 of ${fmt(RAID_SCAN.rows.length)}. ` : ""}${fmt(RAID_SCAN.holders)} players hold ore. ${RAID_SCAN.unchecked ? `This checked the ${fmt(LIKELY)} who use the least power, the likeliest to be open. ` : "This checked all of them. "}Read at ${new Date(RAID_SCAN.at).toLocaleTimeString()}. Anything can change before you arrive.`),
    RAID_SCAN.unchecked ? el("div", { class: "row" }, btn(`Check the other ${fmt(RAID_SCAN.unchecked)}`, (e) => look(e.target, Infinity), "quiet"), el("span", { class: "hint" }, "This can take a minute")) : null);
  };
  const look = async (b, likely) => {
    if (SCANNING) return;
    b.disabled = true; SCAN_ERROR = "";
    try { scanSays("Starting…"); await scanRaidTargets(likely); } catch (err) { SCAN_ERROR = `The search failed: ${err.message}`; }
    scanSays(""); b.disabled = false;
    if (out.isConnected) { set(status, SCAN_ERROR); draw(); } else if (location.hash === "#war") HOST.redraw();
  };
  draw();
  return [el("p", {}, "A raid takes a player's stored ore, and works only while their shields are down: their Command Ship is away, off or gone. Yours are down while your fleet is out."),
    el("div", { class: "row" }, btn(RAID_SCAN ? "Look again" : "Find open planets", (e) => look(e.target), "primary"), fleetHome() ? null : btn("Bring your fleet home", () => move(S.player.Player.planetId, "Bring your fleet home. Moving a fleet costs no charge."))), status, out,
    el("form", { class: "row", onsubmit: (e) => { e.preventDefault(); goTyped(); } }, el("label", { class: "row" }, "Or send your fleet to planet ", to), el("button", { class: "btn", type: "submit" }, "Send")), sent,
    el("details", {}, el("summary", {}, "How a raid works"), el("ol", {},
      el("li", {}, "Send your fleet. Moving costs no charge. Only the front visitor can submit a raid proof."),
      el("li", {}, "If their Command Ship is home and on, destroy it: that brings the shields down."),
      el("li", {}, "When the shields are down and a visitor is first in line, the raid clock runs. A promoted fleet can inherit the clock. Check Hashing for your opening. Autopilot never raids."),
      el("li", {}, "When the chain accepts it you take all their stored ore, and nothing else. ", el("a", { href: "/raid/" }, "The full guide"))))];
}

// ------------------------------------------------------------------ the page
const when = (t) => (t ? new Date(String(t).replace(" ", "T").replace(/\+00$/, "Z")) : null);
const since = (t) => { const m = Math.round((Date.now() - when(t)) / 60000); return !Number.isFinite(m) ? "" : m < 60 ? `${Math.max(1, m)} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
/** The time left before a raid here can hand in its proof, counting down. */
function raidClock() {
  const left = raidIn(S, true), end = Date.now() + 1000 * (left || 0), node = el("span");
  return left == null ? "Check raid work" : ticking(node, () => { const s = (end - Date.now()) / 1000; node.textContent = s > 0 ? `In ${clock(s)}` : "Any moment"; });
}
export async function renderWar(main) {
  await fresh(); HOST.chrome();
  if (!S.planet) { put(main, board("War", part("Nothing to defend yet", "", el("p", {}, "You have no planet, so nobody can raid you. Explore one first."), el("div", { class: "row" }, btn("See your next step", () => HOST.go("planet"), "primary"))))); return; }
  const r = raidable(), cs = commandShip(), ore = storedOre(), visitor = S.planet.Planet.locationListStart, out = el("div", { class: "result" });
  const shield = Number(S.planet.planetAttributes?.planetaryShield || 0);
  const defending = (cs?.structDefenders || []).map((d) => d.defendingStructId || d.structId || d).filter((x) => typeof x === "string");
  const ready = defending.map(structById).filter((s) => guardReady(s, cs, S));
  const blocks = ready.filter((s) => s.Struct.operatingAmbit === cs.Struct.operatingAmbit).length;
  const strike = el("div", {}, el("p", { class: "hint" }, "Reading who is here…"));
  // With a raider at home, shooting it is what helps, so that comes before the guards.
  const here = !!visitor && fleetHome(), strikePart = S.fleet ? part("Attack", fleetHome() ? "whoever is at your planet" : el("span", {}, "whoever is at ", idLink(S.fleet.Fleet.locationId)), strike) : null;
  put(main, board("War",
    readings(
      reading(r.yes ? "enemy-shield-health" : "deflector-shield", "Your shields", r.yes ? "Down" : "Up", r.yes ? r.why.replace(/, so.*/, ".") : visitor ? el("span", {}, "Fleet ", idLink(visitor), " is here") : r.why, r.yes ? "bad" : visitor ? "warn" : "good"),
      reading("alpha-ore", "A raid would take", ore ? `${fmt(ore)} ore` : "Nothing", ore ? (visitor ? "The refinery can work, but its proof must wait for the raider to leave" : "Refine it to make it safe") : "You hold no stored ore", ore ? "warn" : ""),
      reading("defended", "Guards that take hits", String(blocks), !cs ? "You have no Command Ship to guard" : ready.length > blocks ? `${ready.length - blocks} more can counter in range` : blocks ? "They stand where your Command Ship does" : "Your Command Ship takes every hit", cs && !blocks ? "warn" : ""),
      visitor && r.yes ? reading("shield-health", "This raid can finish", raidClock(), ore ? `It takes your ${fmt(ore)} ore` : "You hold no ore to lose", "bad") : reading("shield-health", "A raid would need", shield ? raidWait(shield) : "Unknown", shield ? `From a fresh raid clock at shield ${fmt(shield)}` : "")),
    HOST.warLine(),
    here ? strikePart : null,
    part("Guarding your Command Ship", "", cs?.structAttributes?.isDestroyed ? "Wait for the chain to clear the Command Ship slot." : cs ? guards(cs, defending, out) : el("p", {}, "You have no Command Ship. Without one your shields are always down. ", btn("Build a Command Ship", () => HOST.buildOne("1"), "primary")), out, commandMoveRow(cs)),
    here ? null : strikePart,
    S.fleet ? part("Raid someone", "", raidFinder()) : null));
  if (S.fleet) attack().then((n) => { set(strike, n); if (HOST.toAttack && strike.isConnected) { HOST.toAttack = false; strike.parentNode.scrollIntoView({ block: "start" }); strike.querySelector("select, button")?.focus({ preventScroll: true }); } }).catch((e) => set(strike, el("p", { class: "bad" }, `Could not read who is here: ${e.message}`)));
  const [weak, raids, mine] = await Promise.all([apiData("/player/power/at-risk?limit=10"), apiData("/planet-raid/all/page/1?limit=10"), apiData(raidsOnPlayer(S.account.playerId, 10))]);
  const mineSays = (x) => {
    const d = x.detail_json || (() => { try { return JSON.parse(x.detail); } catch { return {}; } })();
    return raidSays(d?.status || d?.raidStatus || d?.raid_status, d?.seized_ore == null ? null : Number(d.seized_ore));
  };
  if (weak == null && raids == null && mine == null) { put(main, el("p", { class: "hint" }, "The guild's API did not answer, so raid history and other players' power are missing. Everything above comes from the chain.")); return; }
  const list = (rows) => el("ul", { class: "guards news" }, rows);
  put(main, board("Around you",
    part("Raids on you", "", Array.isArray(mine) && mine.length ? list(mine.map((x) => el("li", {}, mineSays(x), el("span", { class: "hint" }, "at ", idLink(x.planet_id)), el("small", {}, `${duration(Math.max(0, S.height - Number(x.block_height)))} ago`)))) : el("p", { class: "hint" }, mine == null ? "The guild's API did not answer." : "No raids on your planets in guild history.")),
    Array.isArray(raids) && raids.length ? part("Raids across the galaxy", "newest first", list(raids.map((x) => el("li", {}, raidSays(x.status, x.seized_ore == null ? null : Number(x.seized_ore)), el("span", { class: "hint" }, "Fleet ", idLink(x.fleet_id), " at ", idLink(x.planet_id), Number(x.seized_ore) ? `, took ${fmt(x.seized_ore)} ore` : ""), el("small", {}, since(x.updated_at)))))) : null,
    Array.isArray(weak) && weak.length ? part("Players short of power", "offline players cannot act; their shields are down only if their Command Ship is off", table(["Player", "Name", "Power free"], weak.map((x) => [idLink(x.player_id || x.id), x.username || "Unnamed", el("span", { class: Number(x.margin_p) < 0 ? "bad" : "" }, watts(x.margin_p), Number(x.margin_p) < 0 ? " (offline)" : "")]))) : null,
    part("", "", el("div", { class: "row" }, btn("Watch your planet live", () => HOST.go("stream"))))),
    raids ? rawBlock("Raw raids", "GET /api/planet-raid/all/page/1", raids) : null, weak ? rawBlock("Raw power list", "GET /api/player/power/at-risk", weak) : null);
}
