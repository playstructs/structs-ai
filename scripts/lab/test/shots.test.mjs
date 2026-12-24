// Which ship should fire at what: the raider's Command Ship first, or whoever stands in front of it.
import test from "node:test";
import assert from "node:assert/strict";
import { aimOf, attackDamage, bestShot, cannotHit, evadedBy, forecast, shotRank, weaponsOf } from "../src/shots.js";

const gun = (ambits, damage, more = {}) => ({ primaryWeapon: "gun", primaryWeaponControl: "unguided", primaryWeaponAmbits: String(ambits), primaryWeaponShots: "1", primaryWeaponGuaranteedShots: "1", primaryWeaponDamage: String(damage), primaryWeaponCharge: "3", ...more });
const TYPES = { 1: { type: "Command Ship", counterAttack: "2", counterAttackSameAmbit: "2", ...gun(32, 2) }, 9: { type: "Tank", counterAttack: "1", counterAttackSameAmbit: "1", attackReduction: "1", unitDefenses: "armour", ...gun(4, 2) }, 5: { type: "Starfighter", ...gun(16, 2) } };
const ship = (id, type, ambit, health = 3, guards = []) => ({ Struct: { id, type: String(type), operatingAmbit: ambit }, structAttributes: { isBuilt: true, isOnline: true, health: String(health) }, structDefenders: guards.map((g) => ({ defendingStructId: g })) });

test("the aim is the key ship, or the guard at the end of the line in front of it", () => {
  const key = ship("5-1", 1, "land", 6, ["5-2"]), tank = ship("5-2", 9, "land", 3, ["5-3"]), last = ship("5-3", 9, "land");
  assert.equal(aimOf(key, [key, tank, last]), "5-3");
  assert.equal(aimOf(key, [key, tank]), "5-2");
  assert.equal(aimOf(key, [key]), "5-1");
  assert.equal(aimOf(key, [key, ship("5-2", 9, "space")]), "5-1"); // a guard in another ambit takes no hits
  assert.equal(aimOf(ship("5-1", 1, "land", 6, ["5-2"]), [ship("5-2", 9, "land", 3, ["5-2"])]), "5-2"); // no endless walk
  assert.equal(aimOf(null, []), "");
});

test("the Command Ship is offered only when nothing else can reach anyone", () => {
  const cs = ship("5-10", 1, "land", 6), tank = ship("5-11", 9, "land"), foe = ship("5-1", 9, "land", 3);
  assert.equal(bestShot([cs, tank], [foe], TYPES).ship, "5-11");
  assert.equal(bestShot([cs, ship("5-12", 5, "space")], [foe], TYPES).ship, "5-10");
  assert.equal(bestShot([ship("5-12", 5, "space")], [foe], TYPES), null);
});

test("shots rank: the aim, then free hits, then blocked, then deadly, then out of reach", () => {
  const me = ship("5-11", 9, "land", 1), w = weaponsOf(TYPES[9])[0];
  const quiet = ship("5-1", 5, "land"), blocked = ship("5-2", 5, "land", 3, ["5-4"]), far = ship("5-3", 5, "space"), wall = ship("5-4", 5, "land"), biter = ship("5-5", 9, "land");
  const all = [far, biter, blocked, wall, quiet], order = [...all].sort((a, b) => shotRank(w, me, a, all, TYPES, "5-4") - shotRank(w, me, b, all, TYPES, "5-4")).map((x) => x.Struct.id);
  assert.deepEqual(order, ["5-4", "5-1", "5-2", "5-5", "5-3"]);
  assert.equal(forecast(w, me, biter, all, TYPES).deadly, true);
  assert.equal(cannotHit(w, me, far), "Can't reach space");
});

const COMBAT = {
  ...TYPES,
  1: { ...TYPES[1], primaryWeaponControl: "guided", category: "fleet" },
  8: { type: "Mobile Artillery", ...gun(6, 2), attackCounterable: false },
  14: { type: "Ore Extractor", category: "planet", canDefend: false },
  19: { type: "Planetary Defense Cannon", category: "planet", canDefend: false, planetaryDefenses: "defensiveCannon" },
};
const guided = weaponsOf(COMBAT[1])[0], ballistic = weaponsOf(COMBAT[9])[0];
function battle() {
  const attacker = ship("5-3", 1, "land", 1), target = ship("5-8", 14, "land", 6);
  Object.assign(target.Struct, { owner: "1-2", locationType: "planet", locationId: "2-2" });
  const planet = { Planet: { owner: "1-2", id: "2-2" }, planetAttributes: {
    defensiveCannonQuantity: "1", lowOrbitBallisticsInterceptorNetworkSuccessRateNumerator: "1", lowOrbitBallisticsInterceptorNetworkSuccessRateDenominator: "3",
  } };
  return { attacker, target, ctx: { planet, online: new Map([["1-2", true]]), types: COMBAT } };
}

test("a Jamming Satellite can evade a Command Ship's volley and a cannon can still destroy the ship", () => {
  const { attacker, target, ctx } = battle();
  const f = forecast(guided, attacker, target, [target], COMBAT, ctx);
  assert.equal(f.rate, 33);
  assert.equal(f.hurt, 1);
  assert.equal(f.deadly, true);
  assert.equal(f.incomplete, false);
  assert.match(f.says, /Jamming Satellite.*planetary cannon.*destroy/);
  const fleet = ship("5-9", 5, "land");
  assert.equal(bestShot([attacker], [target, fleet], COMBAT, "", ctx).target, fleet.Struct.id);
  assert.equal(forecast(guided, attacker, fleet, [fleet], COMBAT, ctx).hurt, 0);
  assert.equal(forecast(guided, attacker, fleet, [fleet], COMBAT, ctx).rate, 0);
});

test("the network checks guidance and ownership, while cannon fire checks counterability once per attack", () => {
  const { attacker, target, ctx } = battle();
  const volley = forecast({ ...ballistic, shots: 3 }, attacker, target, [target], COMBAT, ctx);
  assert.equal(volley.rate, 0);
  assert.equal(volley.hurt, 1);
  assert.equal(volley.kills, true);
  assert.equal(forecast(weaponsOf(COMBAT[8])[0], attacker, target, [target], COMBAT, ctx).hurt, 0);
  const indirect = forecast({ ...guided, counterable: false }, attacker, target, [target], COMBAT, ctx);
  assert.equal(indirect.rate, 33);
  assert.equal(indirect.hurt, 0);
  target.Struct.owner = "1-3";
  const other = forecast(guided, attacker, target, [target], COMBAT, ctx);
  assert.equal(other.rate, 0);
  assert.equal(other.cannon, 1);
});

test("destroying an active cannon removes its damage unless the volley can be evaded or blocked", () => {
  const { attacker, target, ctx } = battle();
  target.Struct.type = "19";
  target.structAttributes.health = "2";
  assert.equal(forecast(ballistic, attacker, target, [target], COMBAT, ctx).hurt, 0);
  const evadable = forecast(guided, attacker, target, [target], COMBAT, ctx);
  assert.equal(evadable.kills, false);
  assert.equal(evadable.cannon, 1);
  const guard = ship("5-9", 5, "land");
  target.structDefenders = [guard.Struct.id];
  const blocked = forecast(ballistic, attacker, target, [target, guard], COMBAT, ctx);
  assert.equal(blocked.wall, guard);
  assert.equal(blocked.cannon, 1);
});

test("offline backing disables both planetary systems, offline ships and their owners cannot counter or block", () => {
  const { attacker, target, ctx } = battle();
  ctx.online.set("1-2", false);
  const guard = ship("5-9", 9, "land");
  guard.Struct.owner = "1-2";
  target.structDefenders = [guard.Struct.id];
  const f = forecast(guided, attacker, target, [target, guard], COMBAT, ctx);
  assert.equal(f.rate, 0);
  assert.equal(f.hurt, 0);
  assert.equal(f.wall, null);
  assert.equal(aimOf(target, [target, guard], ctx), target.Struct.id);
  assert.equal(forecast(guided, attacker, guard, [guard], COMBAT, ctx).hurt, 0);
  ctx.online.set("1-2", true);
  assert.equal(aimOf(target, [target, guard], ctx), guard.Struct.id);
  const stopped = forecast(guided, attacker, target, [target, guard], COMBAT, ctx);
  assert.equal(stopped.hurt, 1);
  assert.equal(stopped.cannon, 0);
  assert.match(stopped.effect, /before the volley lands/);
  guard.structAttributes.isOnline = false;
  assert.equal(forecast(guided, attacker, guard, [guard], COMBAT, ctx).hurt, 0);
});

test("unverified owner power or planetary attributes cannot produce a safe forecast or a preferred shot", () => {
  const { attacker, target, ctx } = battle();
  ctx.online.clear();
  const possible = forecast(guided, attacker, target, [target], COMBAT, ctx);
  assert.equal(possible.incomplete, true);
  assert.equal(possible.deadly, true);
  assert.match(possible.says, /up to 33%.*Forecast incomplete/);
  const tank = ship("5-9", 9, "land");
  tank.Struct.owner = "1-2";
  assert.equal(forecast(guided, attacker, tank, [tank], COMBAT, ctx).incomplete, true);
  ctx.online.set("1-2", true);
  delete ctx.planet.planetAttributes;
  const unknown = forecast(guided, attacker, target, [target], COMBAT, ctx);
  assert.equal(unknown.incomplete, true);
  assert.match(unknown.says, /unknown/);
  assert.doesNotMatch(unknown.says, /No return|Nothing here/);
  assert.equal(bestShot([attacker], [target, ship("5-4", 5, "land")], COMBAT, target.Struct.id, ctx).target, "5-4");
});

test("the attack receipt distinguishes a planetary evade and cannon damage from misses and counter damage", () => {
  const shot = { evaded: false, evadedByPlanetaryDefenses: true, evadedByPlanetaryDefensesCause: "lowOrbitBallisticInterceptorNetwork", damageDealt: "0" };
  assert.equal(evadedBy(shot), "a Jamming Satellite");
  assert.equal(evadedBy({ evaded: true, evadedCause: "signalJamming" }), "its Signal Jamming");
  assert.equal(evadedBy({ damageDealt: "0" }), "");
  const receipt = attackDamage({ eventAttackShotDetail: [shot], recoilDamage: "0", planetaryDefenseCannonDamage: "1", planetaryDefenseCannonDamageDestroyedAttacker: true });
  assert.deepEqual(receipt, ["Planetary cannon fire dealt 1 damage and destroyed your ship."]);
  assert.deepEqual(attackDamage({ planetaryDefenseCannonDamage: "0", eventAttackShotDetail: [{ targetCounteredDamage: "1" }] }), []);
});
