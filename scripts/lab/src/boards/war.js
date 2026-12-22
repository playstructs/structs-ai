// War: what a raider would find at your planet, who guards your Command Ship, a shot at whoever stands
// where your fleet is, and where to raid. The galaxy's own fights come last.
// Guided weapons are "smart", unguided are "ballistic": Signal Jamming evades guided ones, Defensive
// Maneuver evades unguided ones, and armour takes damage off each hit (knowledge/mechanics/combat.md).

import { el, fmt, pretty, watts, duration, apiData, lcd, lcdOr, AMBIT_BIT, AMBIT_ORDER } from "../core.js";
import { S, fresh, commandShip, charge, storedOre, fleetHome, raidable, typeName, structById } from "../state.js";
import { ageFor, ageForBits, raidRange, OPENING_BITS } from "../pow.js";
import { structsOf } from "../engine.js";
import { idLink, linkify, table, rawBlock, set, put, btn } from "../ui/base.js";
import { art } from "../ui/art.js";
import { board, part, reading, readings } from "../ui/board.js";
import { send } from "../send.js";
import { HOST } from "../host.js";
import { commandMoveRow } from "./move.js";

const words = (s) => String(s || "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();
const pic = (type) => (art(type) ? el("img", { src: art(type), alt: "", width: "64", height: "64" }) : null);
const chargeSays = () => (charge() >= 5 ? "full" : `${Math.max(0, charge())} of 5`);

// ------------------------------------------------------------------ your planet: the readings and the guards
const RAID_SAYS = {
  initiated: ["Raider arrived", "Mining and refining pause until it leaves."],
  shieldsVulnerable: ["Shields down", "The raider's proof clock is running."],
  ongoing: ["Shields restored", "The defender came back, so the raid cannot finish."],
  raidSuccessful: ["Raid succeeded", "The raider took all the stored ore."],
  attackerDefeated: ["Raider defeated", "Its Command Ship was destroyed and its fleet went home."],
  attackerRetreated: ["Raider withdrew", ""],
  demilitarized: ["Planet finished", "The owner moved on, so the raider was sent home."],
};
const raidSays = (st, ore) => { const [a, b] = RAID_SAYS[st] || [words(st) || "Unknown", ""]; return el("span", {}, el("strong", {}, a), st === "raidSuccessful" && ore === 0 ? el("small", {}, "The planet held no ore, so it took nothing.") : b ? el("small", {}, b) : null); };

/** Each ship in your fleet and what it does for the Command Ship: takes hits for it, shoots back, or nothing. */
function guards(cs, defending, out) {
  const ships = S.structs.filter((s) => s.Struct.locationType === "fleet" && s.Struct.id !== cs.Struct.id && !s.structAttributes?.isDestroyed);
  if (!ships.length) return el("p", {}, "You have no other ships, so nothing can guard it. ", el("a", { href: "#planet" }, "Build one in your fleet"), ". One in ", el("strong", {}, cs.Struct.operatingAmbit), " can take hits for it.");
  const redraw = () => HOST.redraw();
  return el("ul", { class: "guards" }, ships.sort((a, b) => defending.includes(b.Struct.id) - defending.includes(a.Struct.id)).map((s) => {
    const on = defending.includes(s.Struct.id), same = s.Struct.operatingAmbit === cs.Struct.operatingAmbit, ready = s.structAttributes?.isOnline;
    return el("li", { class: on ? "is-on" : "" }, el("span", { class: "draw-pic" }, pic(s.Struct.type)),
      el("span", {}, el("strong", {}, typeName(s)), el("small", {}, idLink(s.Struct.id), ` in ${s.Struct.operatingAmbit}${ready ? "" : s.structAttributes?.isBuilt ? ", off" : ", building"}`)),
      el("span", {}, on ? el("strong", { class: "ok" }, same ? "Takes hits for it" : "Shoots back only") : el("span", { class: "hint" }, same ? "Could take hits for it" : "Could shoot back")),
      on ? btn("Stand down", () => send("/structs.structs.MsgStructDefenseClear", { defenderStructId: s.Struct.id }, out, { sheet: true, summary: `${typeName(s)} ${s.Struct.id} stops guarding your Command Ship.`, after: redraw }), "quiet")
        : ready ? btn("Guard it", () => send("/structs.structs.MsgStructDefenseSet", { defenderStructId: s.Struct.id, protectedStructId: cs.Struct.id }, out, { sheet: true, summary: `${typeName(s)} ${s.Struct.id} guards your Command Ship. Costs 1 charge.`, after: redraw }), "quiet") : el("span"));
  }));
}

// ------------------------------------------------------------------ attack
const ATTACK = "/structs.structs.MsgStructAttack";
const CONTROL = { guided: "guided (smart)", unguided: "unguided (ballistic)" };
const pct = (n, d) => (Number(d) > 0 ? Math.round((100 * Number(n)) / Number(d)) : 0);
const reach = (mask) => { const m = Number(mask) || 0, a = AMBIT_ORDER.filter((x) => m & AMBIT_BIT[x]); if (m & 32) a.push("its own ambit"); return a.join(", ") || "nothing"; };
function weaponOf(t, sys) {
  if (!t || Number(t[`${sys}Damage`] || 0) <= 0 || t[sys] === "noActiveWeaponry") return null;
  return { sys, control: t[`${sys}Control`], ambits: Number(t[`${sys}Ambits`] || 0), shots: Number(t[`${sys}Shots`] || 1), damage: Number(t[`${sys}Damage`] || 0), charge: Number(t[`${sys}Charge`] || 0), piercing: !!t[`${sys}ArmourPiercing`] };
}
const weaponsOf = (t) => ["primaryWeapon", "secondaryWeapon"].map((k) => weaponOf(t, k)).filter(Boolean);
/** What this target's defense does to this weapon: { text, bad }. */
function defenseAgainst(w, t) {
  const g = pct(t?.guidedDefensiveSuccessRateNumerator, t?.guidedDefensiveSuccessRateDenominator), u = pct(t?.unguidedDefensiveSuccessRateNumerator, t?.unguidedDefensiveSuccessRateDenominator);
  switch (t?.unitDefenses) {
    case "signalJamming": return w.control === "guided" ? { text: `Signal Jamming evades this weapon ${g}% of the time`, bad: true } : { text: "Its Signal Jamming does not stop this weapon" };
    case "defensiveManeuver": return w.control === "unguided" ? { text: `Defensive Maneuver evades this weapon ${u}% of the time`, bad: true } : { text: "Its Defensive Maneuver does not stop this weapon" };
    case "armour": return w.piercing ? { text: "This weapon goes through its armour" } : { text: `Armour takes ${t.attackReduction || 1} off each hit`, bad: true };
    case "stealthMode": return { text: "Can hide from other ambits" };
    case "indirectCombatModule": return { text: "Its own attacks cannot be countered" };
    default: return { text: "No defense of its own" };
  }
}
/** Why this weapon cannot hit this target, or null. Reach 32 means the attacker's own ambit. */
function cannotHit(w, attacker, target) {
  const mask = w.ambits & 32 ? w.ambits | (AMBIT_BIT[attacker.Struct.operatingAmbit] || 0) : w.ambits;
  if (!target.structAttributes?.isBuilt) return "Still building: it can't be attacked yet";
  if (!(mask & (AMBIT_BIT[target.Struct.operatingAmbit] || 0))) return `Can't reach ${target.Struct.operatingAmbit}`;
  if (target.structAttributes?.isHidden && target.Struct.operatingAmbit !== attacker.Struct.operatingAmbit) return "Hidden: only reachable from its own ambit";
  return null;
}
/** Everyone else's structs where your fleet is: the planet's structs, its owner's fleet if home, and visiting fleets. */
async function targetsAt(loc) {
  const me = S.account.playerId;
  const planet = loc === S.player.Player.planetId ? S.planet : await lcdOr(`/structs/planet/${loc}`);
  if (!planet?.Planet) return [];
  const P = planet.Planet;
  const fleetIds = new Set([P.locationListStart, P.locationListLast].filter(Boolean));
  if (P.owner && P.owner !== me) { const o = await lcdOr(`/structs/player/${P.owner}`); if (o?.Player?.fleetId) fleetIds.add(o.Player.fleetId); }
  fleetIds.delete(S.fleet?.Fleet.id);
  const fleets = (await Promise.all([...fleetIds].map((f) => lcdOr(`/structs/fleet/${f}`)))).filter((f) => f?.Fleet && f.Fleet.locationId === loc);
  const ids = new Set();
  for (const a of AMBIT_ORDER) for (const id of P[a] || []) if (id) ids.add(id);
  for (const f of fleets) { if (f.Fleet.commandStruct) ids.add(f.Fleet.commandStruct); for (const a of AMBIT_ORDER) for (const id of f.Fleet[a] || []) if (id) ids.add(id); }
  return (await structsOf([...ids])).filter((s) => s.Struct.owner !== me && !s.structAttributes?.isDestroyed);
}
const EVADED_BY = { signalJamming: "its Signal Jamming", defensiveManeuver: "its Defensive Maneuver", stealthMode: "its stealth" };
/** The chain's EventAttack, read back as sentences: hit, evaded (and by what), blocked, countered. */
function attackOutcome(res) {
  const ev = (res?.events || []).find((e) => e.type === "structs.structs.EventAttack");
  const raw = ev?.attributes?.find((a) => a.key === "eventAttackDetail")?.value;
  let d = null;
  try { d = typeof raw === "string" ? JSON.parse(raw) : raw; } catch { d = null; }
  if (!d) return el("p", { class: "hint" }, "The chain did not report the attack's details here; open the transaction to see its events.");
  const counters = [];
  const lines = (d.eventAttackShotDetail || []).map((s, i) => {
    for (const c of s.eventAttackDefenderCounterDetail || []) counters.push(c);
    const who = el("span", {}, `Shot ${i + 1} at `, idLink(s.targetStructId), ": ");
    if (s.evaded) {
      const cause = EVADED_BY[s.evadedCause] || (/planet/i.test(s.evadedCause || "") ? "the planet's defenses (a Jamming Satellite evades guided weapons aimed at planet structs)" : words(s.evadedCause));
      return el("li", {}, who, el("strong", { class: "bad" }, "evaded"), ` by ${cause}.`, s.evadedCause === "signalJamming" ? " Try an unguided weapon, like a Tank's." : s.evadedCause === "defensiveManeuver" ? " Try a guided weapon." : "");
    }
    if (s.blocked) return el("li", {}, who, el("strong", {}, "blocked"), " by ", idLink(s.blockedByStructId), ", which took the hit instead.");
    return el("li", {}, who, Number(s.damageDealt) > 0 ? el("strong", { class: "ok" }, "hit") : "missed",
      Number(s.damage) > 0 ? ` for ${s.damage} damage, health ${s.targetHealthBefore} to ${s.targetHealthAfter}` : "",
      s.targetDestroyed ? el("strong", {}, ", destroyed") : "", s.targetCountered ? `; it hit back for ${s.targetCounteredDamage}` : "", ".");
  });
  return el("div", { class: "card" }, el("h4", { class: "label" }, "What happened"),
    el("ul", {}, lines, counters.map((c) => el("li", {}, "A defender countered: ", ...linkify(Object.entries(c).filter(([, v]) => v && v !== "0" && v !== false).map(([k, v]) => `${words(k)} ${v}`).join(", ")), "."))),
    el("p", {}, "Your ship ", idLink(d.attackerStructId), `: health ${d.attackerHealthBefore} to ${d.attackerHealthAfter}`, Number(d.attackerHealthAfter) < Number(d.attackerHealthBefore) ? " (counter-attacks hit it)." : "."),
    el("details", { class: "raw" }, el("summary", {}, "The attack event"), el("pre", {}, ...linkify(pretty(d)))));
}
async function attack() {
  const F = S.fleet?.Fleet, me = S.account.playerId;
  const armed = S.structs.filter((s) => s.Struct.locationType === "fleet" && s.Struct.owner === me && s.structAttributes?.isOnline && weaponsOf(S.types[s.Struct.type]).length);
  if (!armed.length) return el("p", {}, "You have no armed ship switched on. ", el("a", { href: "#planet" }, "Build one in your fleet"), ": a Tank fights on land, a Starfighter in space.");
  const targets = await targetsAt(F.locationId);
  if (!targets.length) return el("p", {}, fleetHome() ? "Nobody is at your planet, so there is nothing to shoot. Your ships fire only at what stands where your fleet is: raid someone to reach theirs." : "Nobody else's structs are here.");
  const pickA = el("select", { "aria-label": "Attacking ship" }, armed.map((s) => el("option", { value: s.Struct.id }, `${typeName(s)} ${s.Struct.id}, in ${s.Struct.operatingAmbit}`)));
  const pickW = el("select", { "aria-label": "Weapon" }), info = el("p", { class: "hint" }), rows = el("ul", { class: "guards targets" }), out = el("div", { class: "result" });
  const draw = (keep) => {
    const a = armed.find((s) => s.Struct.id === pickA.value) || armed[0], ws = weaponsOf(S.types[a.Struct.type]), prev = keep ? pickW.value : "";
    pickW.replaceChildren(...ws.map((w) => el("option", { value: w.sys, selected: w.sys === prev }, `${w.sys === "primaryWeapon" ? "Primary" : "Secondary"}, reaches ${reach(w.ambits)}`)));
    const w = ws.find((x) => x.sys === pickW.value) || ws[0];
    set(info, `${w.shots} shot${w.shots === 1 ? "" : "s"} of ${w.damage} damage, ${CONTROL[w.control] || w.control}${w.piercing ? ", armour-piercing" : ""}. Costs ${w.charge} charge; yours is ${chargeSays()}.`);
    set(rows, [...targets].sort((x, y) => !!cannotHit(w, a, x) - !!cannotHit(w, a, y)).map((s) => {
      const tt = S.types[s.Struct.type], why = cannotHit(w, a, s), d = defenseAgainst(w, tt);
      const p = { operatingStructId: a.Struct.id, targetStructId: [s.Struct.id], weaponSystem: w.sys };
      return el("li", { class: why ? "is-no" : "" }, el("span", { class: "draw-pic" }, pic(s.Struct.type)),
        el("span", {}, el("strong", {}, tt?.type || "Struct"), el("small", {}, idLink(s.Struct.id), " of ", idLink(s.Struct.owner), ` in ${s.Struct.operatingAmbit}, ${s.structAttributes?.health ?? "?"} of ${tt?.maxHealth ?? "?"} health`)),
        el("span", {}, why ? el("span", { class: "hint" }, why) : el("span", { class: d.bad ? "warn" : "hint" }, d.text)),
        why ? el("span") : el("span", { class: "row" }, btn("Test", () => send(ATTACK, p, out, { really: false }), "quiet"), btn("Attack", () => send(ATTACK, p, out, { sheet: true, summary: `Fire ${a.Struct.id}'s ${w.sys === "primaryWeapon" ? "primary" : "secondary"} weapon at ${s.Struct.id}. Costs ${w.charge} charge; a shot can't be taken back.`, after: (res) => put(out, attackOutcome(res)) }), "danger")));
    }));
  };
  pickA.onchange = () => draw(false); pickW.onchange = () => draw(true); draw(false);
  return [el("div", { class: "row" }, el("label", { class: "field" }, "Ship", pickA), el("label", { class: "field" }, "Weapon", pickW)), info, rows, el("p", { class: "hint" }, "Test asks the chain whether it would accept the shot and sends nothing. A guard in the target's ambit can take the hit instead, and anything in reach can shoot back."), out];
}

// ------------------------------------------------------------------ raid: who is open right now
let RAID_SCAN = null;
async function scanRaidTargets(status) {
  const me = S.account.playerId, fleets = [];
  let key = "";
  for (let page = 0; page < 50; page++) {
    set(status, `Reading every fleet on the chain… ${fmt(fleets.length)}`);
    const r = await lcd(`/structs/fleet?pagination.limit=1000${key ? `&pagination.key=${encodeURIComponent(key)}` : ""}`);
    fleets.push(...(r.Fleet || []));
    key = r.pagination?.next_key;
    if (!key) break;
  }
  const cands = fleets.filter((f) => f.owner !== me && (f.status !== "onStation" || !f.commandStruct)), rows = [];
  for (let i = 0; i < cands.length; i += 6) {
    set(status, `Checking ${fmt(Math.min(i + 6, cands.length))} of ${fmt(cands.length)} players whose fleet is away or has no Command Ship…`);
    const recs = await Promise.all(cands.slice(i, i + 6).map((f) => lcdOr(`/structs/player/${f.owner}`).then((p) => ({ f, p }))));
    for (const { f, p } of recs) { const ore = Number(p?.gridAttributes?.ore || 0); if (p?.Player?.planetId && ore > 0) rows.push({ f, p, ore }); }
  }
  // A planet takes one visiting fleet at a time: say when one is already there.
  await Promise.all(rows.map(async (r) => { const pl = await lcdOr(`/structs/planet/${r.p.Player.planetId}`); r.visitor = pl?.Planet?.locationListStart || ""; }));
  RAID_SCAN = { at: Date.now(), rows: rows.sort((a, b) => !!a.visitor - !!b.visitor || b.ore - a.ore), fleets: fleets.length, checked: cands.length };
}
function raidFinder() {
  const F = S.fleet.Fleet, status = el("p", { class: "hint", role: "status" }, ""), out = el("div"), sent = el("div", { class: "result" });
  const move = (planetId, says) => send("/structs.structs.MsgFleetMove", { fleetId: F.id, destinationLocationId: planetId }, sent, { sheet: true, summary: says, after: () => HOST.redraw() });
  const go = (planetId) => move(planetId, `Send your fleet to ${planetId}. It costs no charge. Until your fleet is home again your own planet is open${storedOre() > 0 ? `, and a raid would take your ${fmt(storedOre())} ore` : ""}. The raid proof appears in Hashing once you arrive.`);
  const to = el("input", { placeholder: "2-123", size: "12", spellcheck: "false", autocapitalize: "none", autocorrect: "off", "aria-label": "Planet to send your fleet to" });
  const goTyped = () => { const v = to.value.trim(); if (!/^2-\d+$/.test(v)) { set(sent, el("p", { class: "bad", role: "alert" }, "Enter a planet ID. Planets start with 2-, like 2-123.")); to.focus(); return; } go(v); };
  const draw = () => {
    if (!RAID_SCAN) return;
    set(out, RAID_SCAN.rows.length ? el("ul", { class: "guards raids" }, RAID_SCAN.rows.slice(0, 20).map((r) => {
      const planetId = r.p.Player.planetId;
      return el("li", { class: r.visitor ? "is-no" : "" }, el("b", { class: "raid-ore" }, fmt(r.ore), el("small", {}, "ore")),
        el("span", {}, el("strong", {}, r.p.Player.name || "Unnamed"), el("small", {}, idLink(r.p.Player.id), " on ", idLink(planetId))),
        el("span", { class: "hint" }, r.visitor ? el("span", {}, "Another fleet is there: ", idLink(r.visitor)) : r.f.status !== "onStation" ? "Fleet away" : "No Command Ship"),
        !r.visitor && F.locationId !== planetId ? btn("Send your fleet", () => go(planetId), "quiet") : el("span"));
    })) : el("p", {}, "No open planet holds ore right now. Try again later."),
    el("p", { class: "hint" }, `${RAID_SCAN.rows.length > 20 ? `The richest 20 of ${fmt(RAID_SCAN.rows.length)}. ` : ""}Read ${fmt(RAID_SCAN.fleets)} fleets at ${new Date(RAID_SCAN.at).toLocaleTimeString()}. It misses players whose Command Ship is home but switched off, and anything can change before you arrive.`));
  };
  draw();
  return [el("p", {}, "A raid takes a player's stored ore, and works only while their Command Ship is away, off or gone. Your own planet is open while your fleet is out."),
    el("div", { class: "row" }, btn(RAID_SCAN ? "Look again" : "Find open planets", async (e) => {
      e.target.disabled = true;
      try { await scanRaidTargets(status); set(status, ""); draw(); } catch (err) { set(status, "The search failed: " + err.message); }
      e.target.disabled = false;
    }, "primary"), fleetHome() ? null : btn("Bring your fleet home", () => move(S.player.Player.planetId, "Bring your fleet home. Moving a fleet costs no charge."))), status, out,
    el("form", { class: "row", onsubmit: (e) => { e.preventDefault(); goTyped(); } }, el("label", { class: "row" }, "Or send your fleet to planet ", to), el("button", { class: "btn", type: "submit" }, "Send")), sent,
    el("details", {}, el("summary", {}, "How a raid works"), el("ol", {},
      el("li", {}, "Send your fleet. A planet takes one visiting fleet at a time, and moving costs no charge."),
      el("li", {}, "If their Command Ship is home and on, destroy it: that brings the shields down."),
      el("li", {}, "The raid proof appears in Hashing. It gets easier with time; a bigger shield makes that slower. Autopilot never raids."),
      el("li", {}, "When the chain accepts it you take all their stored ore, and nothing else. ", el("a", { href: "/raid/" }, "The full guide"))))];
}

// ------------------------------------------------------------------ the page
const when = (t) => (t ? new Date(String(t).replace(" ", "T").replace(/\+00$/, "Z")) : null);
const since = (t) => { const m = Math.round((Date.now() - when(t)) / 60000); return !Number.isFinite(m) ? "" : m < 60 ? `${Math.max(1, m)} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
export async function renderWar(main) {
  await fresh(); HOST.chrome();
  if (!S.planet) { put(main, board("War", part("Nothing to defend yet", "", el("p", {}, "You have no planet, so nobody can raid you. Explore one first."), el("div", { class: "row" }, btn("See your next step", () => HOST.go("planet"), "primary"))))); return; }
  const r = raidable(), cs = commandShip(), ore = storedOre(), visitor = S.planet.Planet.locationListStart, out = el("div", { class: "result" });
  const shield = Number(S.planet.planetAttributes?.planetaryShield || 0);
  const defending = (cs?.structDefenders || []).map((d) => d.defendingStructId || d.structId || d).filter((x) => typeof x === "string");
  const blocks = defending.filter((id) => structById(id)?.Struct.operatingAmbit === cs.Struct.operatingAmbit).length;
  const strike = el("div", {}, el("p", { class: "hint" }, "Reading who is here…"));
  put(main, board("War",
    readings(
      reading(r.yes || visitor ? "enemy-shield-health" : "deflector-shield", "Your planet", visitor ? "Raider" : r.yes ? "Open" : "Safe", visitor ? el("span", {}, "Fleet ", idLink(visitor), " is here") : r.why.replace(/, so.*/, "."), r.yes || visitor ? "bad" : "good"),
      reading("alpha-ore", "A raid would take", ore ? `${fmt(ore)} ore` : "Nothing", ore ? "Refine it to make it safe" : "You hold no stored ore", ore ? "warn" : ""),
      reading("defended", "Guards that take hits", String(blocks), !cs ? "You have no Command Ship to guard" : defending.length > blocks ? `${defending.length - blocks} more shoot back only` : blocks ? "They stand where your Command Ship does" : "Your Command Ship takes every hit", cs && !blocks ? "warn" : ""),
      reading("shield-health", "A raid would need", shield ? duration(S.daily ? ageForBits(OPENING_BITS, raidRange(shield)) : ageFor(3, shield)) : "Unknown", shield ? `From when your shields drop, at shield ${fmt(shield)}` : "")),
    part("Guarding your Command Ship", "", cs ? guards(cs, defending, out) : el("p", {}, "You have no Command Ship. Without one your planet is always open. ", btn("Build a Command Ship", () => HOST.buildOne("1"), "primary")), out, commandMoveRow(cs)),
    S.fleet ? part("Attack", fleetHome() ? "whoever is at your planet" : el("span", {}, "whoever is at ", idLink(S.fleet.Fleet.locationId)), strike) : null,
    S.fleet ? part("Raid someone", "", raidFinder()) : null));
  if (S.fleet) attack().then((n) => set(strike, n)).catch((e) => set(strike, el("p", { class: "bad" }, `Could not read who is here: ${e.message}`)));
  const [weak, raids, mine] = await Promise.all([apiData("/player/power/at-risk?limit=10"), apiData("/planet-raid/all/page/1?limit=10"), apiData(`/planet-activity/player/${S.account.playerId}/page/1?category=raid_status&limit=10`)]);
  const statusOf = (x) => { const d = x.detail_json || (() => { try { return JSON.parse(x.detail); } catch { return {}; } })(); return d?.status || d?.raidStatus || d?.raid_status || ""; };
  if (weak == null && raids == null && mine == null) { put(main, el("p", { class: "hint" }, "The guild's API did not answer, so raid history and other players' power are missing. Everything above comes from the chain.")); return; }
  const list = (rows) => el("ul", { class: "guards news" }, rows);
  put(main, board("Around you",
    part("Raids on you", "", Array.isArray(mine) && mine.length ? list(mine.map((x) => el("li", {}, raidSays(statusOf(x)), el("span", { class: "hint" }, "at ", idLink(x.planet_id)), el("small", {}, `${duration(Math.max(0, S.height - Number(x.block_height)))} ago`)))) : el("p", { class: "hint" }, mine == null ? "The guild's API did not answer." : "Nobody has raided you.")),
    Array.isArray(raids) && raids.length ? part("Raids across the galaxy", "newest first", list(raids.map((x) => el("li", {}, raidSays(x.status, Number(x.seized_ore)), el("span", { class: "hint" }, "Fleet ", idLink(x.fleet_id), " at ", idLink(x.planet_id), Number(x.seized_ore) ? `, took ${fmt(x.seized_ore)} ore` : ""), el("small", {}, since(x.updated_at)))))) : null,
    Array.isArray(weak) && weak.length ? part("Players short of power", "offline players cannot act; their planet is open only if their Command Ship is off", table(["Player", "Name", "Power free"], weak.map((x) => [idLink(x.player_id || x.id), x.username || "Unnamed", el("span", { class: Number(x.margin_p) < 0 ? "bad" : "" }, watts(x.margin_p), Number(x.margin_p) < 0 ? " (offline)" : "")]))) : null,
    part("", "", el("div", { class: "row" }, btn("Watch your planet live", () => HOST.go("stream"))))),
    raids ? rawBlock("Raw raids", "GET /api/planet-raid/all/page/1", raids) : null, weak ? rawBlock("Raw power list", "GET /api/player/power/at-risk", weak) : null);
}
