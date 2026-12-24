import test from "node:test";
import assert from "node:assert/strict";
import { rigPlan, guardReady, checkBlockers, guardingRange, buildBlocker, raidProduction } from "../src/chain/readiness.js";

const ship = (id, type, extra = {}) => ({
  Struct: { id, type, owner: "1-1", locationId: "9-1", locationType: "fleet", operatingAmbit: "land" },
  structAttributes: { isOnline: true, isBuilt: true, ...extra },
});
const type = (id) => ({ id, buildDraw: "500000", buildCharge: "1" });
const state = () => ({
  account: { playerId: "1-1" }, player: { gridAttributes: { ore: "0" } },
  fleet: { Fleet: { id: "9-1", commandStruct: "5-1", locationId: "2-1" } },
  planet: { Planet: { id: "2-1", landSlots: "2", land: ["5-4", ""] }, gridAttributes: { ore: "1" } },
  structs: [ship("5-1", "1"), ship("5-4", "14", { isDestroyed: true })],
  effectivePower: { margin: 500000, charge: 1 },
  types: { 1: type("1"), 2: { canDefend: true }, 14: type("14"), 15: type("15") },
});

test("a destroyed rig cannot mine but its occupied slot is unavailable", () => {
  const s = state(), p = rigPlan(s);
  assert.equal(p.want, 14);
  assert.equal(p.slot, 1);
  assert.equal(p.why(14), "");
  s.planet.Planet.land[1] = "5-6";
  assert.equal(rigPlan(s).slot, -1);
  assert.match(rigPlan(s).why(14), /No free land slot/);
  s.planet.gridAttributes.ore = "0";
  assert.equal(rigPlan(s).want, null);
  s.player.gridAttributes.ore = "2";
  assert.equal(rigPlan(s).want, 15, "stored ore still needs refining");
});

test("builds check command slot, active ship, fleet location, charge and effective headroom", () => {
  const s = state();
  s.effectivePower.charge = 0;
  assert.match(rigPlan(s).why(14), /charge/);
  s.effectivePower.charge = 1;
  s.effectivePower.margin--;
  assert.match(rigPlan(s).why(14), /power/);
  s.effectivePower.margin++;
  s.fleet.Fleet.locationId = "2-2";
  assert.match(rigPlan(s).why(14), /home/);
  s.fleet.Fleet.locationId = "2-1";
  s.structs[0].structAttributes.isOnline = false;
  assert.match(rigPlan(s).why(14), /online/);
  s.structs[0].structAttributes.isDestroyed = true;
  assert.match(buildBlocker(s, type("1")), /clear/);
  s.fleet.Fleet.commandStruct = "";
  assert.equal(buildBlocker(s, type("1")), "");
  assert.match(rigPlan(s).why(14), /Command Ship/);
});

test("raid guidance accounts for activation, running power and delayed submission", () => {
  assert.match(raidProduction, /solve proofs/);
  assert.match(raidProduction, /2 charge.*500 W/);
  assert.match(raidProduction, /Submission waits/);
});

test("the Command Ship has no ready blocker when the ship or its owner is offline", () => {
  const s = state(), guard = ship("5-2", "2"), target = s.structs[0];
  assert.ok(guardReady(guard, target, s));
  guard.structAttributes.isOnline = false;
  assert.equal(guardReady(guard, target, s), false);
  guard.structAttributes.isOnline = true;
  s.effectivePower.margin = -1;
  assert.equal(guardReady(guard, target, s), false);
  s.effectivePower.margin = 0;
  s.types[2].canDefend = false;
  assert.equal(guardReady(guard, target, s), false);
});

test("a departed fleet's assignment persists but cannot block until it returns with power", async () => {
  const target = ship("5-4", "14");
  Object.assign(target.Struct, { locationType: "planet", locationId: "2-1" });
  target.structDefenders = ["5-1", "5-2", "5-3"];
  const all = { "5-4": target, "5-1": ship("5-1", "2"), "5-2": ship("5-2", "2"), "5-3": ship("5-3", "2", { isDestroyed: true }) };
  let reads = 0;
  const check = (locationId, margin) => checkBlockers({
    readStruct: async (id) => all[id], readFleet: async () => ({ Fleet: { locationId } }),
    readPower: async () => { reads++; return { margin }; }, types: state().types,
  })("5-4");
  assert.deepEqual((await check("2-2", 0)).ready, []);
  assert.equal(reads, 0);
  assert.deepEqual((await check("2-1", -1)).ready, []);
  assert.equal(reads, 1, "one read for both guards");
  assert.deepEqual((await check("2-1", 0)).ready, ["5-1", "5-2"]);
  assert.equal((await check("2-1", null)).unknown, true);
  assert.equal((await check(null, 0)).unknown, true);
  const a = all["5-1"].Struct;
  assert.equal(guardingRange(a, { ...a, locationId: "9-2" }), false);
});
