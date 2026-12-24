// Shots: what a weapon reaches, what one volley should do, and which ship should fire it. No
// dependencies and no DOM, so it is tested in Node. The rules are in knowledge/mechanics/combat.md.

export const BIT = { water: 2, land: 4, air: 8, space: 16 };
const chance = (n, d) => Number(d) > 0 ? Number(n) / Number(d) : 0;
const count = (value) => /^\d+$/.test(value) ? Number(value) : NaN;

export function weaponOf(t, sys) {
  if (!t || Number(t[`${sys}Damage`] || 0) <= 0 || t[sys] === "noActiveWeaponry") return null;
  return { sys, control: t[`${sys}Control`], ambits: Number(t[`${sys}Ambits`] || 0), shots: Number(t[`${sys}Shots`] || 1), sure: Number(t[`${sys}GuaranteedShots`] || 0), odds: Number(t[`${sys}ShotSuccessRateDenominator`]) ? Number(t[`${sys}ShotSuccessRateNumerator`]) / Number(t[`${sys}ShotSuccessRateDenominator`]) : 1, blockable: t[`${sys}Blockable`] !== false, counterable: t[`${sys}Counterable`] !== false && t.attackCounterable !== false, damage: Number(t[`${sys}Damage`] || 0), recoil: Number(t[`${sys}RecoilDamage`] || 0), charge: Number(t[`${sys}Charge`] || 0), piercing: !!t[`${sys}ArmourPiercing`] };
}
export const weaponsOf = (t) => ["primaryWeapon", "secondaryWeapon"].map((k) => weaponOf(t, k)).filter(Boolean);
// Only consider guards present at the battle. Assignments can outlast a fleet's visit.
// An unread owner is a possible threat, never evidence that a counter is safe.
const online = (s, ctx) => ctx?.online?.get(s.Struct.owner);
const ready = (s, ctx) => s?.structAttributes?.isOnline && !s.structAttributes.isDestroyed && online(s, ctx) !== false;
const guardsOf = (target, all, ctx) => (target.structDefenders || [])
  .map((d) => all.find((x) => x.Struct.id === (d.defendingStructId || d.structId || d)))
  .filter((s) => ready(s, ctx) && s.Struct.id !== target.Struct.id && ctx?.types?.[s.Struct.type]?.canDefend !== false);
const blocker = (target, guards) => guards.find((g) => g.Struct.operatingAmbit === target.Struct.operatingAmbit);
export const wallOf = (target, all, ctx) => blocker(target, guardsOf(target, all, ctx));

/** A satellite rolls after unit evasion. Cannons fire once per targeted planet, even on an evade. */
function planetaryDefense(w, target, t, ctx) {
  const s = target.Struct, p = ctx?.planet?.Planet, a = ctx?.planet?.planetAttributes;
  const onPlanet = s.locationType === "planet", planetary = t.category === "planet" || (!t.category && onPlanet);
  const guided = onPlanet && w.control === "guided", counterable = planetary && w.counterable;
  const defense = { jam: 0, cannons: 0, incomplete: false };
  if (!guided && !counterable) return defense;
  if (!p?.owner || p.id !== s.locationId) return { ...defense, incomplete: true };
  const powered = ctx.online?.get(p.owner);
  if (counterable) {
    const cannons = count(a?.defensiveCannonQuantity);
    if (!Number.isSafeInteger(cannons)) defense.incomplete = true;
    else defense.cannons = cannons;
  }
  if (powered !== false && guided && !s.owner) defense.incomplete = true;
  if (powered !== false && guided && p.owner === s.owner) {
    const n = count(a?.lowOrbitBallisticsInterceptorNetworkSuccessRateNumerator), d = count(a?.lowOrbitBallisticsInterceptorNetworkSuccessRateDenominator);
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || n > d) defense.incomplete = true;
    else defense.jam = chance(n, d);
  }
  if (powered == null && (defense.cannons || defense.jam)) defense.incomplete = true;
  return { ...defense, powered };
}

/**
 * One target per volley. Guards counter before the hit. A surviving target can counter
 * afterwards, then recoil and planetary cannon fire resolve. Use the high end of the risk
 * range for ranking. Unknown power or planetary data must follow the shot into confirmation.
 */
export function forecast(w, attacker, target, all, types, ctx) {
  const t = types[target.Struct.type] || {}, hp = Number(target.structAttributes?.health || 0), mine = Number(attacker.structAttributes?.health || 0);
  const cut = w.piercing ? 0 : Number(t.attackReduction || 0);
  const deal = (n) => (n ? Math.max(1, n * w.damage - cut) : 0), least = deal(w.odds >= 1 ? w.shots : w.sure), most = deal(w.shots);
  const planet = planetaryDefense(w, target, t, ctx);
  const unit = chance(t[`${w.control}DefensiveSuccessRateNumerator`], t[`${w.control}DefensiveSuccessRateDenominator`]);
  const evasion = unit + (1 - unit) * planet.jam, rate = Math.round(100 * evasion);
  const guards = guardsOf(target, all, ctx), wall = w.blockable ? blocker(target, guards) || null : null;
  const at = attacker.Struct.operatingAmbit;
  const counter = (s) => {
    if (!w.counterable || !ready(s, ctx)) return 0;
    const type = types[s.Struct.type], same = s.Struct.operatingAmbit === at, reach = type?.primaryWeaponAmbits | type?.secondaryWeaponAmbits;
    if (!(reach & BIT[at]) && !(same && (reach & 32))) return 0;
    return Number(type?.[same ? "counterAttackSameAmbit" : "counterAttack"] || 0);
  };
  const guardDamage = guards.reduce((sum, s) => sum + counter(s), 0);
  const uncertain = (s) => !!s.Struct.owner && online(s, ctx) == null;
  let incomplete = planet.incomplete || !types[target.Struct.type] || !hp || !mine || guards.some((s) => !types[s.Struct.type] || (uncertain(s) && (s === wall || counter(s))));
  const stopped = guardDamage >= mine && !incomplete;
  const destroys = !wall && !stopped && least >= hp && !evasion && !incomplete;
  const targetDamage = destroys || stopped ? 0 : counter(target);
  if (targetDamage && uncertain(target)) incomplete = true;
  let cannon = stopped ? 0 : planet.cannons;
  // Cannon counts and owner power are checked after destruction removes the target's draw.
  if (cannon && destroys && target.structAttributes.isOnline && t.planetaryDefenses === "defensiveCannon") cannon--;
  if (cannon && planet.powered === false) {
    if (!wall && most >= hp && target.structAttributes.isOnline && Number(t.passiveDraw) > 0) incomplete = true;
    else cannon = 0;
  }
  const hurt = guardDamage + targetDamage + (stopped ? 0 : w.recoil || 0) + cannon, deadly = hurt >= mine && hurt > 0;
  const range = least === most ? `${most}` : `${least} to ${most}`;
  const fewest = Math.ceil(hp / most), mostHits = Math.ceil(hp / least);
  const hits = least && hp > least ? `, ${fewest === mostHits ? fewest : `${fewest} to ${mostHits}`} hits to destroy it` : "";
  const effect = stopped ? "Defender counters destroy your ship before the volley lands"
    : wall ? `${types[wall.Struct.type]?.type || "A guard"} ${wall.Struct.id} ${incomplete || evasion ? "can take" : "takes"} the hit`
    : destroys ? `${range} damage destroys it` : `${range} damage on a hit${least >= hp ? ", enough to destroy it" : hits}`;
  const evade = evasion ? `Evades ${planet.powered == null && planet.jam ? "up to " : ""}${rate}% of volleys${planet.jam ? " with Jamming Satellite cover" : ""}` : "";
  const sources = [
    guardDamage + targetDamage && `${guardDamage + targetDamage} damage from counters`,
    !stopped && w.recoil && `${w.recoil} from recoil`,
    cannon && `${cannon} damage from planetary cannon fire`,
  ].filter(Boolean);
  const risk = hurt ? `Your ship risks ${sources.join(" and ")}${deadly ? ", enough to destroy it" : ""}${cannon ? ". Cannons can fire even after an evade or block" : ""}` : "";
  const answer = incomplete ? `Forecast incomplete. Power or defense data is uncertain. ${risk || "Damage to your ship is unknown"}` : risk || "No return damage expected";
  return { effect, evade, rate, most, hurt, cannon, answer, wall, kills: destroys, deadly, incomplete, says: `${effect}. ${evade ? evade + ". " : ""}${answer}.` };
}

/** The attack event records satellite evasion separately from the target's own defenses. */
export function evadedBy(s) {
  if (s.evadedByPlanetaryDefenses) return ["lowOrbitBallisticInterceptorNetwork", 2].includes(s.evadedByPlanetaryDefensesCause) ? "a Jamming Satellite" : "the planet's defenses";
  if (!s.evaded) return "";
  return { signalJamming: "its Signal Jamming", defensiveManeuver: "its Defensive Maneuver", stealthMode: "its stealth" }[s.evadedCause] || "its own defenses";
}

/** These damage sources are recorded apart from defender and target counters. */
export function attackDamage(d) {
  const lines = [];
  for (const s of d.eventAttackShotDetail || []) {
    if (Number(s.postDestructionDamage) > 0) lines.push(`Post-destruction damage hit your ship for ${s.postDestructionDamage}.`);
  }
  if (Number(d.recoilDamage) > 0) lines.push(`Recoil hit your ship for ${d.recoilDamage}.`);
  if (Number(d.planetaryDefenseCannonDamage) > 0) lines.push(`Planetary cannon fire dealt ${d.planetaryDefenseCannonDamage} damage${d.planetaryDefenseCannonDamageDestroyedAttacker ? " and destroyed your ship" : ""}.`);
  return lines;
}
/** Why this weapon cannot hit this target, or null. Reach 32 means the attacker's own ambit. */
export function cannotHit(w, attacker, target) {
  const mask = w.ambits & 32 ? w.ambits | (BIT[attacker.Struct.operatingAmbit] || 0) : w.ambits;
  if (!target.structAttributes?.isBuilt) return "Still building: it can't be attacked yet";
  if (!(mask & (BIT[target.Struct.operatingAmbit] || 0))) return `Can't reach ${target.Struct.operatingAmbit}`;
  if (target.structAttributes?.isHidden && target.Struct.operatingAmbit !== attacker.Struct.operatingAmbit) return "Hidden: only reachable from its own ambit";
  return null;
}

/**
 * How good a shot is, lower first. The one that wins the fight (`aim`: the raider's Command Ship, or the
 * guard standing in front of it) leads, then hits that cost you nothing, then hits that hurt, then shots a
 * guard takes, then shots that lose your ship, incomplete forecasts and targets out of reach.
 */
export function shotRank(w, attacker, target, all, types, aim = "", ctx) {
  if (cannotHit(w, attacker, target)) return 90;
  const f = forecast(w, attacker, target, all, types, ctx);
  const cost = f.incomplete ? 70 : f.deadly ? 60 : f.wall ? 40 : f.hurt ? 20 : 10;
  return cost - (target.Struct.id === aim && !f.incomplete && !f.deadly && !f.wall ? 15 : 0) + f.rate / 20 - Math.min(4, f.most) - (f.kills ? 2 : 0);
}
/** What has to go down first to win: the key target, or the guard that takes hits for it, or the guard's own guard. */
export function aimOf(key, all, ctx) {
  const seen = new Set();
  for (let at = key; at; ) { seen.add(at); const g = wallOf(at, all, ctx); if (!g || seen.has(g)) return at.Struct.id; at = g; }
  return "";
}
/**
 * The ship and weapon to open the fight with: { ship, sys } or null when nothing reaches anyone. The
 * Command Ship holds your shields up, so it is the last to be offered while another ship can hit something.
 */
export function bestShot(armed, targets, types, aim = "", ctx, only = "") {
  let best = null;
  for (const a of armed) for (const w of weaponsOf(types[a.Struct.type])) for (const t of targets) {
    if (only && t.Struct.id !== only) continue;
    const r = shotRank(w, a, t, targets, types, aim, ctx);
    if (r >= 90) continue;
    const score = r + (String(a.Struct.type) === "1" ? (r >= 60 ? 30 : 50) : 0);
    if (!best || score < best.score) best = { ship: a.Struct.id, sys: w.sys, target: t.Struct.id, score };
  }
  return best;
}
