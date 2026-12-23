// Which ship should fire at what: the raider's Command Ship first, or whoever stands in front of it.
import test from "node:test";
import assert from "node:assert/strict";
import { aimOf, bestShot, cannotHit, forecast, shotRank, weaponsOf } from "../src/shots.js";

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
