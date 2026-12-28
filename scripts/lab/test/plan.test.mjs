// The instruments' arithmetic, held to structsd's reference values and the published tables.
import test from "node:test";
import { tradeQuote } from "../src/chain/bank.js";
import assert from "node:assert/strict";
import { BLOCK, setBlock, asksAt, timedBits, firstLegal, raidRange, timedPlan, production, productionTime, power, shots, answer, slotsFit, rent, stakePower, stationPower } from "../src/docs/plan.js";

test("timed work follows timed_work.go", () => {
  assert.equal(firstLegal(25), 18, "the base shield opens at 18 blocks");
  assert.equal(raidRange(25), 25);
  assert.equal(raidRange(212), 165);
  assert.equal(raidRange(300), 250, "only the first 200 bonus points are discounted");
  assert.equal(timedBits(1, 160), 256);
  assert.equal(timedBits(160, 160), 4);
  for (const r of [25, 160, 765, 3600]) { const a = firstLegal(r); assert.ok(timedBits(a, r) <= 31 && timedBits(a - 1, r) > 31); }
});

test("waiting saves hashes and costs time", () => {
  const now = timedPlan(765, 1e6), late = timedPlan(765, 1e6, 3);
  assert.ok(now.age < late.age && now.hashes > late.hashes);
  assert.equal(timedPlan(765, 1e12).age, firstLegal(765), "a fast machine still waits for the opening");
});

test("an immediate raid counts work before the opening and keeps those trials as the target falls", () => {
  const plan = timedPlan(25, 1e6);
  // 18 blocks before submission opens, then at most seven more until 16 work.
  assert.ok(plan.busy > 29.26 && plan.busy < 29.27);
  assert.ok(plan.age * BLOCK > 29.43 && plan.age * BLOCK < 29.44);
  assert.equal(plan.hashes, plan.busy * 1e6);
  const fast = timedPlan(25, 1e12);
  assert.equal(fast.hashes, 2 ** 31);
  assert.equal(fast.age, 18);
  assert.ok(fast.busy < 0.003);
});

test("a candidate recorded before the gate can qualify at the opening even if it missed 31 bits", () => {
  // With range 2 and one try per second, three tries fit before the opening.
  // Only a 31-bit success stops the worker early. At the opening all three tries
  // qualify for the 4-bit target, and a miss then costs another 16 tries on average.
  const q = 1 - 2 ** -31, before = 1 + q + q * q, after = (15 / 16) ** 3 * 16;
  const plan = timedPlan(2, 1);
  assert.ok(Math.abs(plan.busy - (before + after)) < 1e-10);
  assert.ok(Math.abs(plan.age * BLOCK - (3 + after)) < 1e-10);
  const deferred = timedPlan(2, 1, 3);
  assert.equal(deferred.from, 2);
  assert.equal(deferred.busy, 16);
  assert.equal(deferred.age * BLOCK, 19);
});

test("delayed hashing starts at the selected gate and extremely low rates reach the floor", () => {
  const delayed = timedPlan(25, 1e6, 3);
  assert.equal(delayed.from, 23);
  assert.equal(delayed.hashes, 2048);
  assert.ok(Math.abs(delayed.age * BLOCK - (23 * BLOCK + delayed.busy)) < 1e-10);
  const slow = timedPlan(5000, 1e-6);
  assert.equal(slow.hashes, 16);
  assert.equal(slow.busy, 16e6);
  assert.throws(() => timedPlan(25, 0), RangeError);
});

test("the work chart uses the chain's timed target for a Command Ship and a raid", () => {
  for (const [range, age] of [[160, 93], [raidRange(25), 18], [raidRange(212), 96]]) {
    assert.equal(firstLegal(range), age);
    assert.ok(asksAt(age - 1, range) > 2 ** 31);
    assert.ok(asksAt(age, range) <= 2 ** 31);
    assert.equal(asksAt(range, range), 16);
  }
});

test("a measured block time moves the clock, not the difficulty", () => {
  const was = BLOCK, before = timedPlan(700, 1e6), first = firstLegal(765);
  setBlock(was * 4);
  assert.ok(timedPlan(700, 1e6).age < before.age, "longer blocks hold more hashes");
  assert.equal(firstLegal(765), first);
  setBlock(0); assert.equal(BLOCK, was * 4, "nonsense is ignored");
  setBlock(was);
});

test("three mining days make an ore, six refining days make a gram", () => {
  const d = production(14);
  assert.deepEqual(d.map((x) => x.mined ? 1 : 0).join(""), "00100100100100");
  assert.equal(d.findIndex((x) => x.paid), 7, "the refinery can start the day the first ore lands");
  assert.equal(d[1].refine, 0);
  assert.equal(d[13].ore, 2);
  const m = production(14, new Set([1]));
  assert.equal(m.findIndex((x) => x.mined), 4, "a missed day starts the streak again");
});

test("the production budget follows each day's actual jobs, including payouts and missed windows", () => {
  const d = production(9, new Set([3]), 1);
  // Mining the last ore enables today's refining step. The next day is skipped.
  assert.deepEqual(d.map((day) => productionTime(day, 1, 1e6).mean), [600, 600, 1200, 0, 600, 600, 600, 600, 600]);
  assert.deepEqual(productionTime(d[3], 8, 1e6), { jobs: 0, mean: 0, p95: 0 });
  assert.equal(productionTime(d[2], 2, 500000).mean, 4800);
  assert.equal(productionTime(production(1, new Set(), 0)[0], 1, 1e6).jobs, 0);
});

test("production reserves the 95th percentile across all proofs at the shared hash rate", () => {
  const d = production(3);
  const one = productionTime(d[0], 1, 1e6), both = productionTime(d[2], 1, 1e6);
  // One and two independent searches have closed-form survival probabilities.
  assert.ok(Math.abs(Math.exp(-one.p95 / 600) - 0.05) < 1e-9);
  const t = both.p95 / 600;
  assert.ok(Math.abs((1 + t) * Math.exp(-t) - 0.05) < 1e-9);
  assert.deepEqual(productionTime(d[0], 2, 1e6), both);
  assert.equal(productionTime(d[2], 1, 2e6).p95, both.p95 / 2);
  const limit = productionTime(d[2], 10000, 1e9);
  assert.equal(limit.jobs, 20000);
  assert.ok(Math.abs(limit.p95 - 20233.184556 * 0.6) < 0.001);
});

test("overloaded production days report how many players fit with the same confidence and reserve", () => {
  const d = production(3);
  assert.equal(productionTime(d[0], 125, 1e6).capacity, 124);
  assert.equal(productionTime(d[2], 10000, 1e6).capacity, 62);
  assert.equal(productionTime(d[2], 62, 1e6).capacity, undefined);
  assert.equal(productionTime(d[0], 1, 100).capacity, 0);
});

test("power adds up", () => {
  const T = { 1: { passiveDraw: "50000" }, 14: { passiveDraw: "500000" } };
  assert.deepEqual([power({ share: 575, counts: { 1: 1, 14: 1 } }, T)].map((p) => [p.use, p.free, p.online])[0], [575, 0, true]);
  assert.equal(power({ share: 574, counts: { 1: 1, 14: 1 } }, T).online, false);
});

const T = (o) => ({ primaryWeaponShots: 1, primaryWeaponShotSuccessRateNumerator: 1, primaryWeaponShotSuccessRateDenominator: 1, primaryWeaponDamage: 2, attackReduction: 0, counterAttack: 1, counterAttackSameAmbit: 1, attackCounterable: true, ...o });
test("reach, armour and answers", () => {
  const tank = T({ primaryWeaponAmbits: 4, primaryWeaponControl: "unguided", attackReduction: 1 });
  const bomber = T({ primaryWeaponAmbits: 6, primaryWeaponControl: "guided" });
  const battleship = T({ primaryWeaponAmbits: 6, primaryWeaponControl: "unguided", primaryWeaponArmourPiercing: true });
  const command = T({ primaryWeaponAmbits: 32, primaryWeaponControl: "guided", counterAttack: 2, counterAttackSameAmbit: 2 });
  assert.equal(shots(bomber, "air", tank, "land")[0].max, 1);
  assert.equal(shots(battleship, "space", tank, "land")[0].max, 2);
  assert.equal(shots(tank, "land", bomber, "air").length, 0);
  assert.equal(answer(bomber, "air", tank, "land"), 0);
  assert.equal(shots(command, "land", tank, "land").length, 1);
  assert.equal(shots(command, "air", tank, "land").length, 0);
  assert.equal(answer(tank, "land", command, "land"), 2);
  assert.equal(answer(T({ ...tank, attackCounterable: false }), "land", command, "land"), 0);
});

test("four slots to an ambit, shared by everything that can stand there", () => {
  const T = { 1: { category: "fleet", possibleAmbit: "30" }, 2: { category: "fleet", possibleAmbit: "16" }, 3: { category: "fleet", possibleAmbit: "16" }, 14: { category: "planet", possibleAmbit: "6" }, 16: { category: "planet", possibleAmbit: "16" } };
  assert.ok(slotsFit({ 1: 1, 2: 4 }, T), "the Command Ship can stand elsewhere");
  assert.ok(!slotsFit({ 2: 5 }, T));
  assert.ok(!slotsFit({ 2: 3, 3: 2 }, T), "two types share the same four");
  assert.ok(slotsFit({ 2: 4, 16: 4 }, T), "a fleet and a planet do not share");
  assert.ok(slotsFit({ 14: 8 }, T) && !slotsFit({ 14: 9 }, T), "land and water, four each");
});

test("the guild bank rounds for the pool, as BankConvert and BankRedeem do", () => {
  const g = { collateral: 100_000_000n, supply: 100_000_000n, inFee: "0.000000000000000000", outFee: "0.010000000000000000" };
  assert.equal(tradeQuote("in", 10_000_000n, g).output, 10_000_000n);
  assert.deepEqual(tradeQuote("out", 10_000_000n, g), { output: 9_900_000n, fee: 100_000n });
  assert.equal(tradeQuote("out", 10_000_000n, { ...g, collateral: 110_000_000n, supply: 200_000_000n, outFee: "0" }).output, 5_500_000n);
  assert.match(tradeQuote("out", 1n, { ...g, collateral: 1n, supply: 3n }).issue, /zero/);
  assert.match(tradeQuote("in", 1n, { ...g, inFee: "0.000000000000000001" }).issue, /zero/);
  assert.match(tradeQuote("in", 5n, { ...g, collateral: 0n }).issue, /needs/);
});

test("an agreement costs whole bundles × blocks × price", () => {
  assert.deepEqual(rent({ power: 2_000_000, bundle: 1_000_000, price: 1, blocks: 50_000 }), { whole: true, usable: 1_800_000n, stake: 1_875_000n, cost: 100_000n });
  const odd = rent({ power: 1_500_000, bundle: 1_000_000, price: 1, blocks: 50_000 });
  assert.equal(odd.whole, false); assert.equal(odd.near, 2_000_000); assert.equal(odd.cost, null);
});

test("stake projections apply per-infusion rounding, diversity and exact external room", () => {
  const rooms = Array(30).fill(null);
  assert.equal(stakePower(5_000_000n, 1, rooms).total, 4_800_000n);
  assert.equal(stakePower(5_000_000n, 2, rooms).total, 5_066_666n);
  assert.equal(stakePower(5_000_000n, 10, rooms).total, 7_200_000n);
  assert.equal(stakePower(30_000_000n, 30, rooms).total, 43_200_000n);
  assert.equal(stakePower(25n, 2, [12n, 13n]).own, 24n);
  assert.equal(stakePower(25n, 2, [12n, 12n]), null);
  assert.equal(stakePower(25n, 2, [null, 0n]), null);
  assert.equal(stakePower(25n, 2, [null]), null);
  assert.equal(stakePower(1n, 2, rooms), null);
  assert.equal(stakePower(12_961_992_018n, 1, [12_961_992_017n]), null);
});

test("entry station distributes only connected shares and applies the cap after division", () => {
  const capped = { capacity: "91747200", load: "0", connectionCapacity: "7000000", connectionCount: "5", connectionCapacityMaximum: "7000000" };
  assert.equal(stationPower(capped).distributed, 35_000_000n);
  assert.equal(stationPower(capped).joining, 7_000_000n);
  assert.equal(stationPower(capped, true).joining, 0n);
  const empty = { capacity: "2350080000", load: "200000000", connectionCapacity: "1915072000", connectionCount: "0", connectionCapacityMaximum: "0" };
  assert.equal(stationPower(empty).distributed, 0n);
  assert.equal(stationPower(empty).joining, 1_915_072_000n);
  assert.equal(stationPower({ ...empty, connectionCount: "2" }).joining, 638_357_333n);
  assert.equal(stationPower({ ...empty, capacity: "5" }).joining, 0n);
  assert.throws(() => stationPower({ ...empty, load: undefined }));
});
