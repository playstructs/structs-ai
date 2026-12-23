// Who a raid could reach: the War board's search must find every kind of opening.
import test from "node:test";
import assert from "node:assert/strict";
import { raidCandidates, shipDown } from "../src/raids.js";

const fleet = (n, status = "onStation", ship = `5-${n}`) => ({ id: `9-${n}`, owner: `1-${n}`, status, commandStruct: ship });

test("an open planet is known at once when the fleet is away or has no Command Ship", () => {
  const c = raidCandidates([fleet(1, "away"), fleet(2, "onStation", ""), fleet(3), fleet(4), fleet(9, "away")], new Map([["1-1", 2], ["1-2", 1], ["1-3", 5], ["1-9", 7]]), new Map(), "1-9");
  assert.deepEqual(c.open.map((r) => [r.f.owner, r.why]), [["1-1", "Fleet away"], ["1-2", "No Command Ship"]]);
  assert.deepEqual(c.check.map((f) => f.owner), ["1-3"]); // 1-4 holds no ore, 1-9 is you
  assert.equal(c.holders, 3);
});

test("ships at home are checked from the lowest power use up, and the rest are counted", () => {
  const ore = new Map([["1-1", 1], ["1-2", 1], ["1-3", 1]]), draw = new Map([["1-1", 5e6], ["1-2", 4e5], ["1-3", 9e5]]);
  const c = raidCandidates([fleet(1), fleet(2), fleet(3)], ore, draw, "1-9", 2);
  assert.deepEqual(c.check.map((f) => f.owner), ["1-2", "1-3"]);
  assert.equal(c.unchecked, 1);
  assert.equal(raidCandidates([fleet(1), fleet(2)], ore, draw, "1-9", Infinity).unchecked, 0);
});

test("only a finished ship that is on keeps a planet shut", () => {
  const ship = (a) => ({ Struct: {}, structAttributes: a });
  assert.equal(shipDown(ship({ isBuilt: true, isOnline: true })), "");
  assert.equal(shipDown(ship({ isBuilt: true })), "Command Ship off");
  assert.equal(shipDown(ship({})), "Command Ship not finished");
  assert.equal(shipDown(ship({ isBuilt: true, isOnline: true, isDestroyed: true })), "No Command Ship");
  assert.equal(shipDown(null), "No Command Ship");
});
