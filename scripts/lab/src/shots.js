// Shots: what a weapon reaches, what one volley should do, and which ship should fire it. No
// dependencies and no DOM, so it is tested in Node. The rules are in knowledge/mechanics/combat.md.

export const BIT = { water: 2, land: 4, air: 8, space: 16 };
const pct = (n, d) => (Number(d) > 0 ? Math.round((100 * Number(n)) / Number(d)) : 0);

export function weaponOf(t, sys) {
  if (!t || Number(t[`${sys}Damage`] || 0) <= 0 || t[sys] === "noActiveWeaponry") return null;
  return { sys, control: t[`${sys}Control`], ambits: Number(t[`${sys}Ambits`] || 0), shots: Number(t[`${sys}Shots`] || 1), sure: Number(t[`${sys}GuaranteedShots`] || 0), odds: Number(t[`${sys}ShotSuccessRateDenominator`]) ? Number(t[`${sys}ShotSuccessRateNumerator`]) / Number(t[`${sys}ShotSuccessRateDenominator`]) : 1, blockable: t[`${sys}Blockable`] !== false, counterable: t[`${sys}Counterable`] !== false && t.attackCounterable !== false, damage: Number(t[`${sys}Damage`] || 0), charge: Number(t[`${sys}Charge`] || 0), piercing: !!t[`${sys}ArmourPiercing`] };
}
export const weaponsOf = (t) => ["primaryWeapon", "secondaryWeapon"].map((k) => weaponOf(t, k)).filter(Boolean);
/** The guard in the target's own ambit that takes a blockable shot for it, or undefined. */
export const wallOf = (target, all) => guardsOf(target, all).find((g) => g.Struct.operatingAmbit === target.Struct.operatingAmbit);
const guardsOf = (target, all) => (target.structDefenders || []).map((d) => all.find((x) => x.Struct.id === (d.defendingStructId || d.structId || d))).filter((x) => x?.structAttributes?.isOnline);

/**
 * What one shot should do, from the type records and combat.md: { effect, evade, answer, says } in
 * words, and { rate, most, hurt, wall, kills, deadly } to sort by.
 * Armour comes off the volley once and never below 1; a guard in the target's ambit takes the whole
 * volley; every guard that reaches you, and the target if it lives, can shoot back once.
 */
export function forecast(w, attacker, target, all, types) {
  const t = types[target.Struct.type] || {}, hp = Number(target.structAttributes?.health || 0), cut = w.piercing ? 0 : Number(t.attackReduction || 0);
  const deal = (n) => (n ? Math.max(1, n * w.damage - cut) : 0), least = deal(w.odds >= 1 ? w.shots : w.sure), most = deal(w.shots);
  const rate = w.control === "guided" ? pct(t.guidedDefensiveSuccessRateNumerator, t.guidedDefensiveSuccessRateDenominator) : pct(t.unguidedDefensiveSuccessRateNumerator, t.unguidedDefensiveSuccessRateDenominator);
  const guards = guardsOf(target, all), wall = w.blockable ? wallOf(target, all) || null : null;
  const at = attacker.Struct.operatingAmbit, reaches = (x) => weaponsOf(types[x.Struct.type]).some((v) => (v.ambits & 32 ? v.ambits | (BIT[x.Struct.operatingAmbit] || 0) : v.ambits) & BIT[at]);
  const back = (x) => Number(types[x.Struct.type]?.[x.Struct.operatingAmbit === at ? "counterAttackSameAmbit" : "counterAttack"] || 0);
  const kills = least >= hp, mine = Number(attacker.structAttributes?.health || 0);
  const shooters = !w.counterable ? [] : [...guards, ...(kills && !rate && !wall ? [] : [target])].filter((x) => reaches(x) && back(x));
  const hurt = shooters.reduce((n, x) => n + back(x), 0);
  const range = least === most ? `${most}` : `${least} to ${most}`;
  const effect = wall ? `${types[wall.Struct.type]?.type || "A guard"} ${wall.Struct.id} takes the hit` : kills ? `${range} damage: destroys it` : least > 0 ? `${range} damage: ${Math.ceil(hp / most) === Math.ceil(hp / least) ? Math.ceil(hp / least) : `${Math.ceil(hp / most)} to ${Math.ceil(hp / least)}`} shots to destroy it` : `Up to ${most} damage`;
  const answer = hurt ? `Answers with up to ${hurt} damage${hurt >= mine ? ", enough to destroy your ship" : ""}` : "Nothing here can shoot back";
  return { effect, evade: rate ? `Evades ${rate}% of the time` : "", rate, most, hurt, answer, wall, kills: kills && !wall, deadly: hurt >= mine && hurt > 0, says: `${effect}. ${rate ? `It evades ${rate}% of the time. ` : ""}${answer}.` };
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
 * guard takes, then shots that lose your ship, then targets out of reach.
 */
export function shotRank(w, attacker, target, all, types, aim = "") {
  if (cannotHit(w, attacker, target)) return 90;
  const f = forecast(w, attacker, target, all, types);
  const cost = f.deadly ? 60 : f.wall ? 40 : f.hurt ? 20 : 10;
  return cost - (target.Struct.id === aim && !f.deadly && !f.wall ? 15 : 0) + f.rate / 20 - Math.min(4, f.most) - (f.kills ? 2 : 0);
}
/** What has to go down first to win: the key target, or the guard that takes hits for it, or the guard's own guard. */
export function aimOf(key, all) {
  const seen = new Set();
  for (let at = key; at; ) { seen.add(at); const g = wallOf(at, all); if (!g || seen.has(g)) return at.Struct.id; at = g; }
  return "";
}
/**
 * The ship and weapon to open the fight with: { ship, sys } or null when nothing reaches anyone. The
 * Command Ship holds your shields up, so it is the last to be offered while another ship can hit something.
 */
export function bestShot(armed, targets, types, aim = "") {
  let best = null;
  for (const a of armed) for (const w of weaponsOf(types[a.Struct.type])) for (const t of targets) {
    const r = shotRank(w, a, t, targets, types, aim);
    if (r >= 90) continue;
    const score = r + (String(a.Struct.type) === "1" ? (r >= 60 ? 30 : 50) : 0);
    if (!best || score < best.score) best = { ship: a.Struct.id, sys: w.sys, target: t.Struct.id, score };
  }
  return best;
}
