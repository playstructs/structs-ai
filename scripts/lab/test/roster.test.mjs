// The operator's list: who needs help first.
import test from "node:test";
import assert from "node:assert/strict";
import { needOf, playerIds } from "../src/roster.js";

const on = { isBuilt: true, isOnline: true }, base = { free: 100, ore: 0, planet: "2-1", raider: "", away: false, ship: on };
test("trouble is ranked: a raid that can finish, offline, a raid held off, open with ore, open, fine", () => {
  const rank = (x) => needOf({ ...base, ...x }).rank;
  const order = [{ raider: "9-2", ship: { isBuilt: true } }, { free: -1 }, { raider: "9-2" }, { away: true, ore: 2 }, { away: true }, { ore: 1 }, { planet: "" }, {}].map(rank);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.equal(needOf({ ...base, away: true, ore: 2 }).down, true);
});
test("what could not be read is said, never shown as fine", () => {
  assert.match(needOf({ ...base, read: false }).text, /could not be read/);
  assert.equal(needOf({ ...base, free: null }).tone, "");
});
test("player IDs are taken from a pasted list, and the rest named", () => {
  assert.deepEqual(playerIds("1-5, 1-6\n1-5;2-9 bob"), { good: ["1-5", "1-6"], bad: ["2-9", "bob"] });
});
