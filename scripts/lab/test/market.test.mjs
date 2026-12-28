// The market and own-substation arithmetic against L13's board numbers and facts §6, §7 and §9:
// price per kWh and the floor, the buyer's close, held back and earnings, adding time and power,
// the two-signature state machine and the partial landing's text.
import test from "node:test";
import assert from "node:assert/strict";
import { powerInput, grossMw, validAmount, decAtoms, pct, pctToDec, mulDec, tokensPerKwh, alphaPerKwh, tokenAlpha, priceText, amountText, collateral, offerFits, durationFits, providerStatus, earningsPreview, usableMw, shareMw, moveForecast, closeEarly, heldBack, addTime, addPower, pendingEarnings, floorOf, offerEarnings, stepOf } from "../src/chain/market.js";
import { ownSubPlan, ownSubNext, ownSubStep, resumeFrom, partialText, PARTIAL_LINE, OWN_STEPS, powerAfterText } from "../src/chain/ownsub.js";

const MW = 1000;
const DAY = 14_400;
const RIDGELINE = 0.0001 * 1e6 / 1e6; // TOKEN_ALPHA: Alpha per token = Alpha per base unit (both scale by 1e6)

test("a price per mW per block, per kWh: rate × 600 tokens at 6 s a block (L13 kwh_tokens)", () => {
  assert.equal(tokensPerKwh(1), 600);
  assert.equal(tokensPerKwh(2), 1200, "offer 10-12's 2 uguild per mW per block is 1,200 tokens per kWh");
  assert.equal(tokensPerKwh(1, 5), 720, "at 5 s a block there are 720 blocks an hour");
  assert.ok(Math.abs(alphaPerKwh(1, "uguild.0-9", RIDGELINE) - 0.06) < 1e-9, "10-4: ≈ 0.06 Alpha/kWh");
  assert.ok(Math.abs(alphaPerKwh(2, "uguild.0-9", RIDGELINE) - 0.12) < 1e-9);
  assert.equal(alphaPerKwh(1, "ualpha", null), 600, "1 ualpha per mW per block is about 600 Alpha per kWh");
  assert.equal(alphaPerKwh(1, "uguild.0-5", null), null, "a token with no bank ratio has no Alpha figure");
});

test("a token's Alpha value comes from the guild bank's ratio, or is unknown", () => {
  assert.equal(tokenAlpha({ denom: "ualpha", rate_amount: "1", alpha_equivalent_rate_p: "1" }), 1);
  assert.equal(tokenAlpha({ denom: "uguild.0-1", rate_amount: "1", alpha_equivalent_rate_p: "0" }), null, "the live API reports 0 when the bank has no ratio");
  const offer = { denom: "uguild.0-9", rate_amount: "3", alpha_equivalent_rate_p: "1" };
  const bank = { guild_id: "0-9", denom: offer.denom, collateral: "6", supply: "10" };
  assert.equal(tokenAlpha({ ...offer, bank }), 0.6);
  assert.equal(tokenAlpha(offer), null);
  assert.equal(tokenAlpha({ ...offer, bank: { ...bank, guild_id: "0-8" } }), null);
  assert.equal(tokenAlpha({ ...offer, bank: { ...bank, supply: "0" } }), null);
  assert.equal(priceText(1, "ualpha", 1), "≈ 600 Alpha/kWh (1 ualpha per mW per block)");
  assert.match(priceText(1, "uguild.0-5", null), /^≈ 600 guild 0-5 tokens\/kWh, Alpha value unknown \(1 uguild\.0-5 per mW per block\)$/);
  assert.match(priceText(1, "uguild.0-9", RIDGELINE), /^≈ 0\.06 Alpha\/kWh · 600 guild 0-9 tokens\/kWh/);
});

test("the floor: FLOOR_WHY's 600 per kWh, 5,000 times a 0.12 Alpha/kWh offer, greyed", () => {
  const f = floorOf({ denom: "ualpha", ratio: 1, dearestAlphaKwh: 0.12 });
  assert.equal(f.alphaKwh, 600);
  assert.ok(Math.abs(f.times - 5000) < 1e-6);
  assert.equal(f.greyed, true);
  assert.match(f.why, /about 600 Alpha per kWh, 5,000 times the dearest offer/);
  const t = floorOf({ denom: "uguild.0-3", ratio: null, dearestAlphaKwh: 0.12 });
  assert.equal(t.greyed, false, "an unknown Alpha value can't be compared, so it is not greyed");
  assert.match(t.why, /600 tokens per kWh; their Alpha value is unknown/);
  assert.equal(floorOf({ denom: "ualpha", ratio: 1, dearestAlphaKwh: 600 }).greyed, false, "a market that already pays the floor");
});

test("buying: 3 days × 1,000 W × rate 1 = 43,200 tokens (L13 frame 2)", () => {
  const c = collateral({ durationBlocks: 3 * DAY, capacityMw: 1000 * MW, rate: 1 });
  assert.equal(c, 43_200_000_000n);
  assert.equal(amountText(c, "uguild.0-9"), "43,200 guild 0-9 tokens");
  assert.equal(amountText(10_000n, "ualpha"), "0.01 Alpha");
  const offer = { capacity_minimum: "500000", capacity_maximum: "2000000", duration_minimum: "14400", duration_maximum: "100800" };
  assert.equal(offerFits(offer, { capacityMw: 1000 * MW, durationBlocks: 3 * DAY }), "");
  assert.match(offerFits(offer, { capacityMw: 3000 * MW, durationBlocks: DAY }), /500–2,000 W/);
  assert.match(offerFits(offer, { capacityMw: 1000 * MW, durationBlocks: 10 }), /14,400–100,800 blocks/);
});

test("a substation's share is floor(90% in) less what it sends on, per player (facts §6)", () => {
  assert.equal(usableMw(1000 * MW), 900_000n);
  assert.equal(usableMw(7n), 6n, "floor(6.3)");
  assert.equal(shareMw({ incomingMw: 6000 * MW, outgoingMw: 0, players: 10 }), 540_000, "substation 4-9: 540 W each");
  assert.equal(shareMw({ incomingMw: 6000 * MW, outgoingMw: 1000 * MW, players: 10 }), 440_000, "1,000 W sold: 440 W each");
  assert.equal(shareMw({ incomingMw: 1000 * MW, outgoingMw: 2000 * MW, players: 3 }), 0, "never below zero");
});

test("closing early: 29,640 back and a 1,560-token penalty (L13 4a)", () => {
  const left = 2 * DAY + 4 * 600;
  const c = closeEarly({ remainingBlocks: left, rate: 1, capacityMw: 1000 * MW, consumerPenalty: "0.050000000000000000" });
  assert.equal(c.remaining, 31_200_000_000n);
  assert.equal(c.penalty, 1_560_000_000n);
  assert.equal(c.back, 29_640_000_000n);
});

test("held back: 1,200 tokens for 12,000 blocks served at 10% (L13 HELD_4), and an offer's earnings (GROSS, EARN, HELD)", () => {
  assert.equal(heldBack({ pastBlocks: 12_000, rate: 1, capacityMw: 1000 * MW, providerPenalty: "0.1" }), 1_200_000_000n);
  const e = offerEarnings([{ pastBlocks: DAY, capacityMw: 500 * MW }, { pastBlocks: DAY, capacityMw: 500 * MW }], { rate: 2, providerPenalty: "0.10" });
  assert.equal(e.gross, 28_800_000_000n);
  assert.equal(e.earned, 25_920_000_000n);
  assert.equal(e.held, 2_880_000_000n);
  assert.equal(pendingEarnings({ collateralReserve: "2000000", blocks: 1, rate: 2, loadMw: 1000 * MW, providerPenalty: "0.1" }), 1_800_000n, "about 1.8 tokens a block while 1,000 W run");
});

test("adding time is paid and doubling power halves an even term (L13 4b, 4c)", () => {
  const t = addTime({ capacityMw: 1000 * MW, blocks: DAY, rate: 1, providerPenalty: "0.1" });
  assert.equal(t.cost, 14_400_000_000n);
  assert.equal(t.held, 1_440_000_000n);
  const p = addPower({ remainingBlocks: 2 * DAY + 4 * 600, oldMw: 1000 * MW, addMw: 1000 * MW });
  assert.equal(p.newMw, 2_000_000n);
  assert.equal(p.remainingBlocks, BigInt(DAY + 2 * 600), "2 days 4 h → 1 day 2 h");
});

test("LegacyDec rates and truncated seller holdback", () => {
  assert.equal(decAtoms("0.050000000000000000"), 50_000_000_000_000_000n);
  assert.equal(decAtoms("1"), 10n ** 18n);
  assert.equal(pct("0.100000000000000000"), 10);
  assert.equal(pct("0.125"), 12.5);
  assert.equal(pct("0.000001"), 0.0001);
  assert.equal(pctToDec("5"), "0.05");
  assert.equal(pctToDec("0"), "0");
  assert.equal(pctToDec("100"), "1");
  assert.equal(pctToDec("12.5"), "0.125");
  assert.throws(() => pctToDec("101"));
  assert.equal(mulDec(999n, "0.5"), 499n, "truncated, as TruncateInt");
});

test("own substation: the power arithmetic before signing", () => {
  // The Lab player today: no power of its own, a 9,114 W share, 1,175 W of structs.
  const none = ownSubPlan({ capMw: 0, shareMw: 9_114_364, loadMw: 0, structsLoadMw: 1_175_000, xMw: 1000 * MW });
  assert.equal(none.chainMax, 0, "no power of its own: nothing to set aside");
  assert.equal(none.fits, false);
  // 2,000 W of its own, a 388 W share, 1,575 W drawn.
  const p = ownSubPlan({ capMw: 2_000_000, shareMw: 388_888, loadMw: 0, structsLoadMw: 1_575_000, xMw: 500_000 });
  assert.equal(p.chainMax, 2_000_000);
  assert.equal(p.onlineMax, 813_888);
  assert.equal(p.offlineAfterSet, false);
  assert.equal(p.subShare, 450_000, "90% of 500 W");
  assert.equal(p.offlineAfterMove, false, "leaving the 388 W share for 450 W: 2,075 W drawn of 2,450 W");
  assert.equal(p.lostOnMove, 50_000);
  const big = ownSubPlan({ capMw: 2_000_000, shareMw: 388_888, loadMw: 0, structsLoadMw: 1_575_000, xMw: 900_000 });
  assert.equal(big.offlineAfterSet, true, "900 W set aside passes the 813 W of room");
  assert.equal(powerAfterText(big.afterSet.draw, big.afterSet.cap), "offline, with 2,388 W of the 2,475 W you draw");
  assert.equal(powerAfterText(1_575_000, 1_588_000), "online at 1,575 of 1,588 W");
});

test("own substation: two signatures, one tracker, and every way back", () => {
  let s = { at: "choose" };
  assert.equal(ownSubStep(s), 1);
  s = ownSubNext(s, { type: "sign1" }); assert.equal(s.at, "wallet1"); assert.equal(OWN_STEPS[ownSubStep(s) - 1], "Set aside");
  assert.deepEqual(ownSubNext(s, { type: "rejected" }), { at: "choose", allocationId: "", substationId: "", failed: "rejected" }, "a rejected first signature changes nothing");
  s = ownSubNext(s, { type: "landed1", allocationId: "6-90" }); assert.equal(s.at, "partial"); assert.equal(s.allocationId, "6-90"); assert.equal(OWN_STEPS[ownSubStep(s) - 1], "Create substation");
  assert.equal(ownSubNext(s, { type: "sign1" }).at, "partial", "the first can't be signed twice");
  s = ownSubNext(s, { type: "sign2" }); assert.equal(s.at, "wallet2");
  const back = ownSubNext(s, { type: "refused" });
  assert.equal(back.at, "partial", "a refused second signature leaves the partial landing");
  assert.equal(back.allocationId, "6-90", "and the allocation it names");
  assert.equal(ownSubNext(back, { type: "undone" }).at, "choose", "deleting the allocation undoes the first");
  s = ownSubNext(s, { type: "landed2", substationId: "4-40" }); assert.equal(s.at, "made"); assert.equal(s.substationId, "4-40"); assert.equal(ownSubStep(s), 4);
  s = ownSubNext(ownSubNext(s, { type: "sign3" }), { type: "landed3" }); assert.equal(s.at, "done");
});

test("own substation: a page opened later picks the partial landing up from the chain", () => {
  const me = "1-14826";
  assert.equal(resumeFrom({ playerId: me }).at, "choose");
  const r = resumeFrom({ playerId: me, allocations: [{ id: "6-90", sourceObjectId: me, destinationId: "", type: "dynamic" }, { id: "6-91", sourceObjectId: me, destinationId: "4-9", type: "dynamic" }] });
  assert.equal(r.at, "partial"); assert.equal(r.allocationId, "6-90");
  assert.equal(resumeFrom({ playerId: me, allocations: [{ id: "6-92", sourceObjectId: me, destinationId: "", type: "providerAgreement" }] }).at, "choose", "a bought allocation is the market's, not this path's");
  const m = resumeFrom({ playerId: me, ownedSubstations: [{ id: "4-40" }], mySubstationId: "4-9" });
  assert.equal(m.at, "made"); assert.equal(m.substationId, "4-40");
  assert.equal(resumeFrom({ playerId: me, ownedSubstations: [{ id: "4-40" }], mySubstationId: "4-40" }).at, "choose", "already on it: nothing waits");
});

test("the partial landing says what exists, how to finish and how to undo", () => {
  const t = partialText({ allocationId: "6-90", xMw: 500_000, block: "3,856,200" });
  assert.ok(t.startsWith(PARTIAL_LINE), "the line starts 'Transaction 1 of 2 landed', so focus lands on it");
  assert.match(t, /allocation 6-90 sets aside 500 W of your power, not connected yet · read back at block 3,856,200/);
  assert.match(t, /No substation exists yet/);
  assert.match(t, /Finish: create the substation from 6-90/);
  assert.match(t, /Or undo: delete 6-90, and the 500 W is yours again/);
  assert.match(partialText({ allocationId: "6-90", xMw: 500_000, rejected: true }), /You cancelled transaction 2 of 2; it was not sent/);
  assert.match(partialText({ allocationId: "6-90", xMw: 500_000, refused: "The chain would refuse this, so nothing was sent. Not enough free power" }), /Transaction 2 of 2 was refused before it was sent: Not enough free power\. No substation/);
  assert.match(partialText({ allocationId: "6-90", xMw: 500_000, rejected: true, what: "the delete of 6-90" }), /You cancelled the delete of 6-90/);
});

test("a price is per step of power (rateCapacity), and power sells in whole steps", () => {
  const offer = { capacityMinimum: "500000", capacityMaximum: "5000000", durationMinimum: "1", durationMaximum: "100000", rateCapacity: "1000000" };
  assert.equal(stepOf(offer), 1_000_000); assert.equal(stepOf({ rateCapacity: "0" }), 1); assert.equal(stepOf({}), 1);
  // The rule the chain quotes by: 2,000,000 mW for 50,000 blocks at 1 ualpha is 100,000 ualpha.
  assert.equal(collateral({ durationBlocks: 50_000, capacityMw: 2_000_000, rate: 1, per: 1_000_000 }), 100_000n);
  assert.equal(offerFits(offer, { capacityMw: 2_000_000, durationBlocks: 10 }), "");
  assert.match(offerFits(offer, { capacityMw: 1_500_000, durationBlocks: 10 }), /steps of 1 kW/);
  assert.equal(closeEarly({ remainingBlocks: 100, rate: 3, capacityMw: 2_000_000, consumerPenalty: "0.05", per: 1_000_000 }).back, 570n);
  assert.equal(pendingEarnings({ collateralReserve: "60", blocks: 10, rate: 3, loadMw: 2_000_000, providerPenalty: "0.1", per: 1_000_000 }), 54n);
  assert.equal(addTime({ capacityMw: 2_000_000, blocks: 10, rate: 3, providerPenalty: "0.1", per: 1_000_000 }).cost, 60n);
  assert.equal(priceText(1, "ualpha", 1, 6, 1_000_000), "≈ 0.0006 Alpha/kWh (1 ualpha per kW per block)");
  assert.equal(floorOf({ denom: "ualpha", ratio: 1, dearestAlphaKwh: 0.12, per: 1_000_000 }).greyed, false, "a small enough price exists now");
});

test("buyer cancellation rounds up even a single atom and never exceeds cancelled principal", () => {
  const terms = { rate: 1, per: 1000, capacityMw: 1000, remainingBlocks: 21, consumerPenalty: "0.05" };
  assert.deepEqual(closeEarly(terms), { remaining: 21n, penalty: 2n, forfeited: 0n, back: 19n });
  assert.equal(closeEarly({ ...terms, consumerPenalty: "0.000000000000000001" }).penalty, 1n);
  assert.equal(closeEarly({ ...terms, remainingBlocks: 0 }).penalty, 0n);
  assert.equal(closeEarly({ ...terms, consumerPenalty: "0" }).back, 21n);
  assert.equal(closeEarly({ ...terms, consumerPenalty: "1" }).back, 0n);
  assert.equal(closeEarly({ ...terms, consumerPenalty: "1.01" }).penalty, 21n);
  assert.equal(closeEarly({ ...terms, remainingBlocks: "1000000000000000001" }).penalty, 50000000000000001n);
});

test("a buyer closing during provider teardown gets unused collateral and the seller's truncated holdback", () => {
  const terms = { rate: 3, capacityMw: 2000, per: 1000, pastBlocks: 3, remainingBlocks: 6, consumerPenalty: "0.05", providerPenalty: "0.25" };
  assert.deepEqual(closeEarly({ ...terms, closing: true }), { remaining: 36n, penalty: 0n, forfeited: 4n, back: 40n });
  assert.deepEqual(closeEarly(terms), { remaining: 36n, penalty: 2n, forfeited: 0n, back: 34n });
});

test("a resize cancels only service short of a whole block and rounds up the fee on that part", () => {
  const offer = { rate: { amount: "1" }, rateCapacity: "1000", consumerCancellationPenalty: "0.25", capacityMinimum: "1000", capacityMaximum: "10000", durationMinimum: "1", durationMaximum: "50" };
  const resize = { remainingBlocks: 19, oldMw: 1000, addMw: 9000, offer };
  assert.deepEqual(addPower(resize), { problem: "", newMw: 10000n, remainingBlocks: 1n, cancelled: 9n, penalty: 3n, back: 6n });
  assert.deepEqual(addPower({ ...resize, remainingBlocks: 20 }), { problem: "", newMw: 10000n, remainingBlocks: 2n, cancelled: 0n, penalty: 0n, back: 0n });
  assert.equal(addPower({ ...resize, offer: { ...offer, rate: { amount: "3" } } }).cancelled, 27n);
  assert.match(addPower({ ...resize, addMw: 500 }).problem, /steps/);
  assert.match(addPower({ ...resize, addMw: 10000 }).problem, /1–10 W/);
  assert.match(addPower({ ...resize, remainingBlocks: 9 }).problem, /one whole block/);
  assert.match(addPower({ ...resize, offer: { ...offer, durationMinimum: "2" } }).problem, /2–50 blocks/);
  assert.match(addPower({ ...resize, remainingBlocks: 510 }).problem, /1–50 blocks/);
  assert.match(addPower({ ...resize, offer: { ...offer, capacityMinimum: "10001" } }).problem, /per agreement/);
  assert.equal(durationFits(offer, 50), "");
  assert.match(durationFits(offer, 51), /1–50 blocks/);
  for (const flags of [{ closing: true }, { reserveSetAside: true }, { reserve_set_aside: true }]) {
    assert.match(offerFits({ ...offer, ...flags }, { capacityMw: 1000, durationBlocks: 5 }), /blocked/);
    assert.match(addPower({ ...resize, offer: { ...offer, ...flags } }).problem, /blocked/);
  }
});

test("checkpoint release is the difference of reserve ceilings plus unpaid earnings, subject to available collateral", () => {
  const p = { blocks: 1, loadMw: 1000, per: 1000, rate: 1, providerPenalty: "0.5", pendingEarnings: "3", collateralReserve: "10.000000000000000000" };
  assert.deepEqual(offerEarnings([{ pastBlocks: 1, capacityMw: 1 }, { pastBlocks: 1, capacityMw: 1 }], { rate: 1, providerPenalty: "0.25" }), { gross: 2n, held: 1n, earned: 1n });
  assert.equal(pendingEarnings(p), 3n, "10 minus ceil(9.5) releases nothing yet");
  assert.equal(pendingEarnings({ ...p, collateralReserve: "9.5" }), 4n, "ceil(9.5) minus 9 releases one");
  assert.equal(pendingEarnings({ ...p, collateralReserve: "10.000000000000000001" }), 4n);
  assert.equal(pendingEarnings({ ...p, blocks: 0 }), 3n, "retry outstanding earnings in the same block");
  assert.equal(pendingEarnings({ ...p, loadMw: 0, collateralReserve: "" }), 3n);
  assert.equal(pendingEarnings({ ...p, blocks: 2, reserveSetAside: true }), 0n, "a set-aside also blocks retries");
  assert.equal(pendingEarnings({ ...p, collateralReserve: "0.4" }), null, "do not quote an inconsistent reserve");
});

test("provider read-back checks recovery only after verified absence, including a multi-batch close", async () => {
  const id = "10-1", path = "/structs/provider/10-1", recovery = "/structs/provider-recovery/10-1";
  const reads = [], records = new Map([[path, { Provider: { id, closing: false } }]]);
  const read = async (key) => { reads.push(key); return records.get(key); };
  assert.equal((await providerStatus(id, read)).stage, "active");
  records.set(path, { Provider: { id, closing: true } });
  assert.equal((await providerStatus(id, read)).stage, "closing");
  assert.deepEqual(reads, [path, path]);
  records.set(path, null);
  records.set(recovery, { recovery: { providerId: id, ownerId: "1-42" } });
  assert.equal((await providerStatus(id, read)).stage, "recovery");
  records.set(recovery, null);
  assert.equal((await providerStatus(id, read)).stage, "absent");
  assert.deepEqual(reads, [path, path, path, recovery, path, recovery]);
  for (const failed of [path, recovery]) {
    await assert.rejects(providerStatus(id, async (key) => { if (key === failed) throw new Error("offline"); return null; }), /offline/);
    await assert.rejects(providerStatus(id, async (key) => key === failed ? {} : null), /verify/);
  }
});

test("earnings use the bounded preview, retain foreign assets in raw units and handle incomplete sweeps", async () => {
  const id = "10-1", preview = { providerId: id, coins: [{ amount: "125", denom: "ibc/ABC" }], incomplete: true };
  const read = async (path) => {
    if (path === "/structs/provider_earnings_address/10-1") return { internalAddressAssociation: [{ address: "earn" }] };
    assert.equal(path, "/structs/sweep-preview/earn");
    return preview;
  };
  assert.deepEqual(await earningsPreview(id, read), { ...preview, address: "earn" });
  assert.equal(amountText("125", "ibc/ABC"), "125 ibc/ABC");
  assert.equal(amountText("9007199254740993000001", "ualpha"), "9,007,199,254,740,993.000001 Alpha");
  preview.providerId = "10-2";
  await assert.rejects(earningsPreview(id, read), /sweep/);
  await assert.rejects(earningsPreview(id, async () => null), /address/);
});


test("station moves use usable primary power and the current capped share", () => {
  const station = { Substation: { id: "4-7", owner: "1-2" }, gridAttributes: { capacity: "100000", load: "0", connectionCount: "0", connectionCapacityMaximum: "0" } };
  const power = { player: { Player: { id: "1-2" }, gridAttributes: { capacity: "1000000" } }, usablePrimaryCapacity: 800000, load: 1000000,
    related: [station, { id: "6-1", destinationId: "4-7" }] };
  const forecast = () => moveForecast(power, "4-7", "6-1");
  assert.deepEqual(forecast(), { from: "", share: 90000, capacity: 890000, draw: 1000000, offline: true });
  Object.assign(station.gridAttributes, { capacity: "1100000", connectionCapacityMaximum: "500000" });
  assert.equal(forecast().share, 500000);
  station.gridAttributes.connectionCount = "1";
  assert.equal(forecast().share, 495000);
  station.Substation.deletionPending = true;
  assert.throws(forecast, /could not verify/i);
  station.Substation.deletionPending = false;
  power.related[1].destinationId = "4-8";
  assert.throws(forecast, /could not verify/i);
});

test("the smallest whole order covers the sole-station target without rounding inputs", () => {
  assert.equal(powerInput("1.001"), 1001);
  assert.equal(powerInput(".001"), 1);
  assert.equal(powerInput("1.0001"), 0);
  assert.equal(powerInput("1e3"), 0);
  assert.equal(powerInput("0.000001", 6), 1);
  assert.equal(grossMw(1_000_000, 1_000_000), 2_000_000);
  assert.equal(grossMw(1, 1000, 1501), 2000);
  for (const per of [1, 11, 1500]) for (const target of [1, 9, 10, 1350, 1351]) {
    const mw = grossMw(target, per);
    assert.ok(usableMw(mw) >= target);
    assert.ok(usableMw(mw - per) < target);
  }
  assert.equal(validAmount("9007199254740993"), true);
  assert.equal(validAmount(9007199254740992), false);
  assert.equal(validAmount(1n << 256n), false);
  assert.equal(validAmount(-1), false);
  assert.equal(alphaPerKwh("0", "ibc/ABC", null), 0);
});
