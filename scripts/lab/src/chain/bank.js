// Guild bank arithmetic (facts §4), in base units with BigInt, so the screen quotes what the
// chain pays. No dependencies beyond market.js's decimals, so it can be tested in Node.
//
// - Redeem pays floor(amount × collateral ÷ supply) − ceil(outFee × gross) ualpha; the fee
//   stays in collateral (guild_cache.go:543-624).
// - Convert (Alpha → tokens) pays floor((α − ceil(inFee × α)) × supply ÷ collateral) tokens;
//   it needs supply > 0 and collateral > 0 (guild_cache.go:453-532).
// - A mint moves Alpha from the guild vault into collateral and puts new tokens in the guild
//   vault; the minter chooses both numbers, so a mint below the pool's ratio dilutes every
//   other holder (guild_cache.go:373-437, facts §4 "checked r9" and "checked r16").

import { decAtoms, DEC, UNIT } from "./market.js";

const big = (x) => BigInt(x || 0);
const ceilDiv = (a, b) => (a + b - 1n) / b;

/** ceil(fee × amount) for a LegacyDec fee ("0.010000000000000000") and a base-unit amount. */
export function feeOf(amount, fee) {
  const a = big(amount), f = decAtoms(fee);
  return a > 0n && f > 0n ? ceilDiv(a * f, DEC) : 0n;
}

/**
 * What a redeem pays, in ualpha: { gross, fee, net }. amount is uguild base units;
 * collateral ualpha; supply uguild. A redeem with no supply pays nothing.
 */
export function redeemQuote({ amount, collateral, supply, outFee = "0" }) {
  const a = big(amount), c = big(collateral), s = big(supply);
  if (a <= 0n || s <= 0n) return { gross: 0n, fee: 0n, net: 0n };
  const gross = (a * c) / s;
  const fee = feeOf(gross, outFee);
  return { gross, fee, net: gross > fee ? gross - fee : 0n };
}

/** What a convert of α ualpha buys, in uguild: { fee, tokens }. Null when the bank holds nothing to price against. */
export function convertQuote({ alpha, collateral, supply, inFee = "0" }) {
  const a = big(alpha), c = big(collateral), s = big(supply);
  if (s <= 0n || c <= 0n) return null;
  if (a <= 0n) return { fee: 0n, tokens: 0n };
  const fee = feeOf(a, inFee);
  return { fee, tokens: ((a - fee) * s) / c };
}

// Public bank messages require a positive minimum. A pool can hold more
// Alpha than a single redemption can pay, even before deducting its fee.
const MAX = (1n << 64n) - 1n;
export function tradeQuote(way, amount, { supply, collateral, inFee, outFee }) {
  if (supply == null || collateral == null) return { issue: "The bank's supply or backing is unknown." };
  if (!supply || !collateral) return { issue: "A trade needs both tokens in circulation and Alpha in the pool." };
  if (!(amount > 0n)) return { issue: "Enter a positive amount with at most six decimal places." };
  if (amount > MAX || supply > MAX) return { issue: "The amount or supply exceeds the bank limit." };
  const rate = way === "in" ? inFee : outFee;
  if (!/^0(?:\.\d{1,18})?$/.test(rate)) return { issue: "Could not verify the guild fee." };
  if (way === "in") {
    const { fee, tokens } = convertQuote({ alpha: amount, supply, collateral, inFee });
    if (supply + tokens > MAX) return { issue: "This trade would exceed the token supply limit." };
    if (tokens > 0n) return { fee, output: tokens };
  } else {
    if (amount > supply) return { issue: `Only ${unitsText(supply)} tokens exist.` };
    const { gross, fee, net } = redeemQuote({ amount, supply, collateral, outFee });
    if (gross > MAX) return { issue: "The payout before fees exceeds the redemption limit." };
    if (net > 0n) return { fee, output: net };
  }
  return { issue: "This amount pays zero after fees and rounding. Try a larger amount." };
}

/** Keep at least 99% of the quote. Round up to the next base unit so a positive quote always has a positive floor. */
export function defaultFloor(net) {
  return ceilDiv(big(net) * 99n, 100n);
}

/** Base units → whole units as text, at most `dp` decimals, no trailing zeros ("49.5", "10,000"). */
export function unitsText(u, dp = 6) {
  const n = big(u), neg = n < 0n, a = neg ? -n : n;
  const whole = a / UNIT, frac = a % UNIT;
  const scale = 10n ** BigInt(6 - dp);
  const f = (frac / scale).toString().padStart(dp, "0").replace(/0+$/, "");
  return `${neg ? "−" : ""}${whole.toLocaleString("en-US")}${f ? `.${f}` : ""}`;
}
/** Whole units typed by a person ("49.5") → base units; null when it is not a number. */
export function toUnits(text) {
  const m = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,6}))?$/.exec(String(text ?? "").trim());
  if (!m) return null;
  return BigInt(m[1].replace(/,/g, "")) * UNIT + BigInt((m[2] || "").padEnd(6, "0"));
}

/** Alpha per token, and what one token redeems for after the fee, as numbers for a sentence. */
export function ratioOf({ collateral, supply, outFee = "0" }) {
  const c = Number(collateral || 0), s = Number(supply || 0);
  if (!(s > 0)) return { each: null, pays: null };
  const each = c / s;
  return { each, pays: each * (1 - Number(decAtoms(outFee)) / 1e18) };
}

/**
 * What a mint does to holders, in whole Alpha (numbers, for a preview). Inputs are whole
 * units: the bank before (collateral, supply), the out-fee as a fraction, the guild vault's
 * tokens and Alpha, and the mint (alphaIn, tokensOut). Redeem value is tokens × ratio ×
 * (1 − fee), as a redeem pays it.
 */
export function mintEffect({ collateral, supply, fee = 0, vaultTokens, vaultAlpha, alphaIn, tokensOut }) {
  const before = collateral / supply, after = (collateral + alphaIn) / (supply + tokensOut);
  const keep = 1 - fee;
  const others = supply - vaultTokens;
  const othersDelta = others * (after - before) * keep;
  const vaultTokensDelta = ((vaultTokens + tokensOut) * after - vaultTokens * before) * keep;
  return {
    before, after,
    paysBefore: before * keep, paysAfter: after * keep,
    dilutes: after < before,                 // below par: ▲, it takes value from other holders
    others, othersDelta,                     // the tokens outside the guild vault
    vaultTokensDelta,                        // the vault's tokens' redeem value
    vaultTotalDelta: vaultTokensDelta - alphaIn, // less the Alpha the vault pays in
    feeKept: alphaIn * fee,                  // the fee on the Alpha added, which no redeem value includes
    vaultShort: alphaIn > vaultAlpha,
    parTokens: Math.floor(alphaIn / before), // tokens that keep every token at today's ratio
  };
}

/**
 * What a confiscate-and-burn does: collateral is untouched, so the backing of every remaining
 * token rises (facts §4). Whole units; returns the backing each group gains, before fees.
 */
export function burnEffect({ collateral, supply, burned, vaultTokens }) {
  const before = collateral / supply, after = collateral / (supply - burned);
  const others = supply - burned - vaultTokens;
  return { before, after, vaultGain: vaultTokens * (after - before), othersGain: others * (after - before), others };
}

/** Rank sale price from the entry rank to `rank`: n steps of base + (k − 1)·step (types/guild_rank_price.go). */
export function rankPrice({ entry = 101, rank, base, step }) {
  const n = Math.max(0, entry - rank);
  return n * base + (step * n * (n - 1)) / 2;
}
