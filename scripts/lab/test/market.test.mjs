// The market and own-substation arithmetic against L13's board numbers and facts §6, §7 and §9:
// price per kWh and the floor, the buyer's close, held back and earnings, adding time and power,
// the two-signature state machine and the partial landing's text.
import test from "node:test";
import assert from "node:assert/strict";
import { decAtoms, pct, pctToDec, mulDec, tokensPerKwh, alphaPerKwh, tokenAlpha, priceText, amountText, collateral, offerFits, usableMw, shareMw, closeEarly, heldBack, addTime, addPower, pendingEarnings, floorOf, offerEarnings, stepOf } from "../src/chain/market.js";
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
  assert.equal(tokenAlpha({ denom: "uguild.0-9", rate_amount: "10", alpha_equivalent_rate_p: "1" }), 0.1);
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
  assert.equal(pendingEarnings({ blocks: 1, rate: 2, loadMw: 1000 * MW, providerPenalty: "0.1" }), 1_800_000n, "about 1.8 tokens a block while 1,000 W run");
});

test("adding time is paid; adding power is not, and halves the time left (L13 4b, 4c)", () => {
  const t = addTime({ capacityMw: 1000 * MW, blocks: DAY, rate: 1, providerPenalty: "0.1" });
  assert.equal(t.cost, 14_400_000_000n);
  assert.equal(t.held, 1_440_000_000n);
  const p = addPower({ remainingBlocks: 2 * DAY + 4 * 600, oldMw: 1000 * MW, addMw: 1000 * MW });
  assert.equal(p.newMw, 2_000_000n);
  assert.equal(p.remainingBlocks, BigInt(DAY + 2 * 600), "2 days 4 h → 1 day 2 h");
});

test("LegacyDec penalties: exact, truncated, and typed as a percent", () => {
  assert.equal(decAtoms("0.050000000000000000"), 50_000_000_000_000_000n);
  assert.equal(decAtoms("1"), 10n ** 18n);
  assert.equal(pct("0.100000000000000000"), 10);
  assert.equal(pct("0.125"), 12.5);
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

test("from v0.24.0 a price is per step of power (rateCapacity), and power sells in whole steps", () => {
  const offer = { capacityMinimum: "500000", capacityMaximum: "5000000", durationMinimum: "1", durationMaximum: "100000", rateCapacity: "1000000" };
  assert.equal(stepOf(offer), 1_000_000); assert.equal(stepOf({ rateCapacity: "0" }), 1); assert.equal(stepOf({}), 1);
  // The rule the chain quotes by: 2,000,000 mW for 50,000 blocks at 1 ualpha is 100,000 ualpha.
  assert.equal(collateral({ durationBlocks: 50_000, capacityMw: 2_000_000, rate: 1, per: 1_000_000 }), 100_000n);
  assert.equal(offerFits(offer, { capacityMw: 2_000_000, durationBlocks: 10 }), "");
  assert.match(offerFits(offer, { capacityMw: 1_500_000, durationBlocks: 10 }), /steps of 1 kW/);
  assert.equal(closeEarly({ remainingBlocks: 100, rate: 3, capacityMw: 2_000_000, consumerPenalty: "0.05", per: 1_000_000 }).back, 570n);
  assert.equal(pendingEarnings({ blocks: 10, rate: 3, loadMw: 2_000_000, providerPenalty: "0.1", per: 1_000_000 }), 54n);
  assert.equal(addTime({ capacityMw: 2_000_000, blocks: 10, rate: 3, providerPenalty: "0.1", per: 1_000_000 }).cost, 60n);
  assert.equal(priceText(1, "ualpha", 1, 6, 1_000_000), "≈ 0.0006 Alpha/kWh (1 ualpha per kW per block)");
  assert.equal(floorOf({ denom: "ualpha", ratio: 1, dearestAlphaKwh: 0.12, per: 1_000_000 }).greyed, false, "a small enough price exists now");
});
