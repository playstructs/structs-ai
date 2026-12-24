// The guild bank's arithmetic against facts §4 and L10's board numbers: the redeem pays
// floor(amount × backing ÷ supply) less the fee rounded up; a convert floors its tokens; a mint
// below par moves redeem value from the other holders to the guild vault (−68 / +167 / +67);
// a burn raises the backing of every remaining token; the rank-sale price curve.
import test from "node:test";
import assert from "node:assert/strict";
import { feeOf, redeemQuote, convertQuote, defaultFloor, unitsText, toUnits, ratioOf, mintEffect, burnEffect, rankPrice } from "../src/chain/bank.js";
import { BANK, MINT } from "../src/demo/bank.js";

const U = 1_000_000n;

test("the fee is the LegacyDec times the amount, rounded up", () => {
  assert.equal(feeOf(50n * U, "0.010000000000000000"), 500_000n);
  assert.equal(feeOf(49_509_803n, "0.01"), 495_099n, "495,098.03 rounds up to 495,099");
  assert.equal(feeOf(1n, "0.01"), 1n, "any fee on a non-zero amount is at least 1 base unit");
  assert.equal(feeOf(100n * U, "0"), 0n);
  assert.equal(feeOf(0n, "0.5"), 0n);
});

test("a redeem pays floor(amount × backing ÷ supply) less ceil(fee × gross)", () => {
  // L10 frame 3: 10,000 Alpha behind 10,000 tokens, a 1% fee: 50 tokens pay 49.5 Alpha.
  const q = redeemQuote({ amount: 50n * U, collateral: 10_000n * U, supply: 10_000n * U, outFee: "0.010000000000000000" });
  assert.deepEqual(q, { gross: 50n * U, fee: 500_000n, net: 49_500_000n });
  assert.equal(unitsText(q.net), "49.5");
  // L10 frame 2a: after the mint, 10,100 behind 10,200: 50 tokens pay about 49.0.
  const after = redeemQuote({ amount: 50n * U, collateral: 10_100n * U, supply: 10_200n * U, outFee: "0.01" });
  assert.equal(after.gross, 49_509_803n, "the gross is floored");
  assert.equal(after.fee, 495_099n, "the fee is ceiled");
  assert.equal(after.net, 49_014_704n);
  assert.equal(unitsText(after.net, 1), "49");
  // Rounding never favours the redeemer: 1 base unit at an uneven ratio.
  assert.equal(redeemQuote({ amount: 1n, collateral: 2n, supply: 3n, outFee: "0" }).net, 0n, "floor(2/3) = 0");
  assert.deepEqual(redeemQuote({ amount: 5n, collateral: 10n, supply: 0n }), { gross: 0n, fee: 0n, net: 0n }, "no supply pays nothing");
});

test("a convert buys floor((Alpha − ceil(fee × Alpha)) × supply ÷ backing) tokens", () => {
  assert.deepEqual(convertQuote({ alpha: 100n * U, collateral: 10_000n * U, supply: 10_000n * U, inFee: "0" }), { fee: 0n, tokens: 100n * U });
  assert.deepEqual(convertQuote({ alpha: 100n * U, collateral: 10_000n * U, supply: 10_000n * U, inFee: "0.01" }), { fee: U, tokens: 99n * U });
  assert.equal(convertQuote({ alpha: 7n, collateral: 3n, supply: 2n }).tokens, 4n, "floor(7 × 2 ÷ 3) = 4");
  assert.equal(convertQuote({ alpha: 1n, collateral: 0n, supply: 5n }), null, "the chain needs backing above 0");
  assert.equal(convertQuote({ alpha: 1n, collateral: 5n, supply: 0n }), null, "and supply above 0");
});

test("Accept at least preserves 99% down to a single base unit", () => {
  assert.equal(unitsText(defaultFloor(49_500_000n)), "49.005");
  assert.equal(unitsText(defaultFloor(19_999n)), "0.0198");
  assert.equal(unitsText(9000n), "0.009");
  assert.equal(unitsText(defaultFloor(9000n)), "0.00891");
  assert.equal(defaultFloor(1n), 1n);
  assert.equal(defaultFloor(0n), 0n);
  assert.equal(toUnits(unitsText("9007199254740993")), 9007199254740993n);
  assert.equal(unitsText(defaultFloor(48_100_000n)), "47.619");
  assert.equal(toUnits("49.5"), 49_500_000n);
  assert.equal(toUnits("1,000"), 1_000_000_000n);
  assert.equal(toUnits("0.0000001"), null, "more than 6 decimals is not a number of base units");
  assert.equal(toUnits("abc"), null);
});

test("the ratio sentence: 1.00 Alpha each, 0.99 after the fee", () => {
  const r = ratioOf({ collateral: 10_000n * U, supply: 10_000n * U, outFee: "0.01" });
  assert.equal(r.each, 1);
  assert.ok(Math.abs(r.pays - 0.99) < 1e-12);
  assert.deepEqual(ratioOf({ collateral: 1n, supply: 0n }), { each: null, pays: null });
});

test("a mint of 200 tokens for 100 Alpha: −68 to the others, +167 on the vault's tokens, +67 in all (facts §4)", () => {
  const e = mintEffect({ collateral: BANK.collateral, supply: BANK.supply, fee: BANK.outFee, vaultTokens: BANK.vaultTokens, vaultAlpha: BANK.vaultAlpha, alphaIn: MINT.alphaIn, tokensOut: MINT.tokensOut });
  assert.equal(e.others, 7000, "the 7,000 tokens outside the guild vault");
  assert.equal(Math.round(e.othersDelta), -68, "6,930 → about 6,862");
  assert.equal(Math.round(e.vaultTokensDelta), 167, "2,970 → about 3,137");
  assert.equal(Math.round(e.vaultTotalDelta), 67, "less the 100 Alpha the vault pays in");
  assert.equal(Math.round(e.feeKept), 1, "the 1% fee on the 100 Alpha added stays in the pool");
  assert.equal(e.dilutes, true, "below par: ▲");
  assert.equal(e.after.toFixed(2), "0.99");
  assert.equal(e.paysAfter.toFixed(2), "0.98");
  assert.equal(e.parTokens, 100, "100 tokens keep every token at 1.00 Alpha");
  const par = mintEffect({ collateral: 10000, supply: 10000, fee: 0.01, vaultTokens: 3000, vaultAlpha: 150, alphaIn: 100, tokensOut: 100 });
  assert.equal(par.dilutes, false, "at par nobody loses: no ▲");
  assert.equal(Math.round(par.othersDelta), 0);
  assert.equal(mintEffect({ collateral: 10000, supply: 10000, vaultTokens: 3000, vaultAlpha: 150, alphaIn: 200, tokensOut: 400 }).vaultShort, true, "L10 2b: the vault holds only 150");
});

test("a burn leaves the backing in the pool: the vault's 3,000 gain about 93, the others about 207 (L10 4)", () => {
  const b = burnEffect({ collateral: 10000, supply: 10000, burned: 300, vaultTokens: 3000 });
  assert.equal(Math.round(b.vaultGain), 93);
  assert.equal(Math.round(b.othersGain), 207);
  assert.equal(b.others, 6700);
});

test("rank sales: the nth rank up from 101 costs base + (n − 1) steps (L9 7)", () => {
  assert.equal(rankPrice({ rank: 100, base: 1, step: 0.1 }), 1);
  assert.equal(Math.round(rankPrice({ rank: 5, base: 1, step: 0.1 }) * 10) / 10, 552);
  assert.equal(Math.round(rankPrice({ rank: 6, base: 1, step: 0.1 }) * 10) / 10, 541.5);
  assert.equal(Math.round(rankPrice({ rank: 10, base: 1, step: 0.1 }) * 10) / 10, 500.5);
  assert.equal(Math.round(rankPrice({ rank: 20, base: 1, step: 0.1 }) * 10) / 10, 405);
  assert.equal(rankPrice({ rank: 5, base: 0, step: 0 }), 0, "0 and 0: every rank free");
  assert.equal(Math.round(rankPrice({ rank: 5, base: 0, step: 0.1 })), 456, "a 0 base: rank 5 costs 456");
});
