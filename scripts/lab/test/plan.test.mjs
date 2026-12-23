// The instruments' arithmetic, held to structsd's reference values and the published tables.
import test from "node:test";
import assert from "node:assert/strict";
import { BLOCK, setBlock, classicPlan, asksAt, timedBits, firstLegal, raidRange, timedPlan, production, power, shots, answer, slotsFit, convertIn, redeemOut, rent, stakePower, stakeRoom } from "../src/docs/plan.js";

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

test("before v0.24.0 the difficulty falls with age, as types/work.go has it", () => {
  // Difficulty 3 comes at these ages: the waits the Hour 1 page gives for v0.23.0.
  for (const [range, age] of [[700, 569], [14000, 10340], [28000, 20230]]) {
    assert.equal(classicPlan(range, 1e12, 3).from, age);
    assert.equal(asksAt(true, age, range), 4096);
    assert.equal(asksAt(true, age - 1, range), 65536);
  }
  const now = classicPlan(700, 1e6), late = classicPlan(700, 1e6, 3);
  assert.ok(now.age < late.age && now.hashes > 100 * late.hashes, "starting now is sooner and far dearer");
  assert.ok(classicPlan(700, 1e9).age < now.age, "a faster machine finishes sooner");
});

test("a measured block time moves the clock, not the difficulty", () => {
  const was = BLOCK, before = classicPlan(700, 1e6), first = firstLegal(765);
  setBlock(was * 4);
  assert.ok(classicPlan(700, 1e6).age < before.age, "longer blocks hold more hashes");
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
  const g = { pot: 100_000_000n, tokens: 100_000_000n, inFee: "0.000000000000000000", outFee: "0.010000000000000000" };
  assert.equal(convertIn(10_000_000n, g), 10_000_000n);
  assert.equal(redeemOut(10_000_000n, g), 9_900_000n);
  assert.equal(redeemOut(10_000_000n, { ...g, pot: 110_000_000n, tokens: 200_000_000n, outFee: "0" }), 5_500_000n); // the worked example on the page
  assert.equal(redeemOut(1n, { ...g, pot: 1n, tokens: 3n }), 0n);
  assert.equal(convertIn(1n, { ...g, inFee: "0.000000000000000001" }), 0n); // any fee takes at least one unit
  assert.equal(convertIn(5n, { ...g, pot: 0n }), 0n);
});

test("an agreement costs whole bundles × blocks × price", () => {
  assert.deepEqual(rent({ power: 2_000_000, bundle: 1_000_000, price: 1, blocks: 50_000 }), { whole: true, near: 2_000_000, cost: 100_000 });
  const odd = rent({ power: 1_500_000, bundle: 1_000_000, price: 1, blocks: 50_000 });
  assert.equal(odd.whole, false); assert.equal(odd.near, 2_000_000); assert.equal(odd.cost, null);
});

test("staking pays 96%, and more when it is spread", () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-3, `${a} is not ${b}`);
  near(stakePower(5, 1).total, 4.8); near(stakePower(5, 2).total, 4.8 * 1.05556); near(stakePower(5, 10).total, 7.2); near(stakePower(5, 30).total, 7.2);
});
test("the room in a reactor counts the new stake in the total", () => {
  const room = stakeRoom(200, 1000); // (200 + x) / (1000 + x) = 0.3
  assert.ok(Math.abs((200 + room) / (1000 + room) - 0.3) < 1e-9); assert.equal(stakeRoom(400, 1000), 0);
});
