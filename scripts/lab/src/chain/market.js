// The power market's arithmetic, with no dependencies, so it can be tested in Node (facts §9).
// - A price is a whole number of a token's smallest unit (provider.rate) for each step of power, per
//   block. A step is provider.rateCapacity mW, set when the offer is made; it came with v0.24.0, and
//   offers from before it have a step of 1 mW. It is `per` here. Power sells in whole steps only.
// - Collateral = duration (blocks) × capacity ÷ per × rate, held up front from the buyer's vault
//   (msg_server_agreement_open.go); a duration increase pays capacity × blocks × rate more.
// - Penalties are LegacyDec strings ("0.100000000000000000"); every payout truncates
//   (agreement_cache.go:346-377, provider_cache.go:484-510). Sums here are BigInt, so they
//   match the chain to the unit.
// - ≈ figures per kWh assume the block time the Lab measured (6 s if unknown).
// - A guild token's Alpha value comes from one place, the Central Bank's ratio as the Guild API
//   reports it (alpha_equivalent_rate_p ÷ rate_amount): TOKEN_ALPHA on the boards.

export const UNIT = 1_000_000n;           // base units in one whole token (ualpha → Alpha, uguild → token)
export const DEC = 10n ** 18n;            // LegacyDec scale
const MW_PER_KW = 1_000_000;              // 1 kW = 1,000,000 mW

/** "0.050000000000000000" or "0.05" → 50000000000000000n (atoms of 1e-18). Bad input → 0n. */
export function decAtoms(s) {
  const m = /^(\d+)(?:\.(\d{1,18}))?\d*$/.exec(String(s ?? "").trim());
  if (!m) return 0n;
  return BigInt(m[1]) * DEC + BigInt((m[2] || "").padEnd(18, "0"));
}
/** A LegacyDec as a percent for screens: "0.05" → 5, "0.125" → 12.5. */
export const pct = (s) => Number(decAtoms(s) * 10000n / DEC) / 100;
/** 5 (percent, as typed) → "0.05", the decimal ProviderCreate takes. */
export function pctToDec(p) {
  const n = Number(p);
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error("A percent from 0 to 100");
  const atoms = BigInt(Math.round(n * 1e4)) * 10n ** 12n; // 4 decimals of a percent
  const whole = atoms / DEC, frac = (atoms % DEC).toString().padStart(18, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : String(whole);
}
const big = (n) => BigInt(String(n ?? 0).split(".")[0] || 0);
/** amount × dec, truncated, as the chain's LegacyDec.Mul(...).TruncateInt() does. */
export const mulDec = (amount, dec) => (big(amount) * decAtoms(dec)) / DEC;

/** Blocks in an hour at a block time. */
export const blocksPerHour = (blockSeconds = 6) => 3600 / (Number(blockSeconds) || 6);

// ---- price ---------------------------------------------------------------------------
/** An offer's step of power in mW, however it was read; absent or 0 means 1. */
export const stepOf = (offer) => Number(offer?.rate_capacity ?? offer?.rateCapacity) || 1;
const steps = (capacityMw, per) => big(capacityMw) / big(per || 1);
const perText = (per) => (per === 1_000_000 ? "kW" : per === 1000 ? "W" : per === 1 ? "mW" : `${num(per, 0)} mW`);
/** Whole tokens per kWh for a rate in base units per step per block: rate × 1 kW ÷ step × blocks an hour ÷ 1,000,000. */
export const tokensPerKwh = (rate, blockSeconds = 6, per = 1) => Number(rate) * MW_PER_KW / per * blocksPerHour(blockSeconds) / Number(UNIT);
/**
 * Alpha per base unit of a denom: 1 for ualpha; for a guild token, the Central Bank's ratio
 * (alpha_equivalent_rate_p ÷ rate_amount, from GET /api/provider/market). null when unknown.
 */
export function tokenAlpha({ denom, rate_amount, alpha_equivalent_rate_p } = {}) {
  if (denom === "ualpha") return 1;
  const r = Number(rate_amount), a = Number(alpha_equivalent_rate_p);
  return r > 0 && a > 0 ? a / r : null;
}
/** Alpha per kWh, or null when the token's Alpha value is unknown. */
export function alphaPerKwh(rate, denom, ratio, blockSeconds = 6, per = 1) {
  if (denom === "ualpha") return tokensPerKwh(rate, blockSeconds, per);
  return ratio == null ? null : tokensPerKwh(rate, blockSeconds, per) * ratio;
}
/** "guild 0-5 tokens" for uguild.0-5; "Alpha" for ualpha. */
export const tokenName = (denom) => (denom === "ualpha" ? "Alpha" : /^uguild\./.test(denom) ? `guild ${denom.slice(7)} tokens` : denom);
/** A number for a screen: d decimals, or three figures when those decimals would round it to nothing. */
export const num = (n, d = 2) => Number(n).toLocaleString("en-US", n && Math.abs(n) < 10 ** -d * 10 ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: d });
/** Base units as whole tokens with their name: "43,200 guild 0-9 tokens", "0.01 Alpha". */
export function amountText(base, denom) {
  const b = big(base), w = b / UNIT, f = (b % UNIT).toString().padStart(6, "0").replace(/0+$/, "");
  const n = `${Number(w).toLocaleString("en-US")}${f ? "." + f : ""}`;
  return `${n} ${tokenName(denom)}`;
}
/**
 * The price as the chain stores it, with its ≈ per-kWh figure:
 * "≈ 600 Alpha/kWh (1 ualpha per mW per block)", or for a token whose Alpha value is
 * unknown "600 guild 0-5 tokens/kWh, Alpha value unknown (1 uguild.0-5 per mW per block)".
 */
export function priceText(rate, denom, ratio, blockSeconds = 6, per = 1) {
  const unit = `(${num(rate, 0)} ${denom} per ${perText(per)} per block)`;
  if (denom === "ualpha") return `≈ ${num(tokensPerKwh(rate, blockSeconds, per))} Alpha/kWh ${unit}`;
  const t = `${num(tokensPerKwh(rate, blockSeconds, per))} ${tokenName(denom)}/kWh`;
  return ratio == null ? `≈ ${t}, Alpha value unknown ${unit}` : `≈ ${num(alphaPerKwh(rate, denom, ratio, blockSeconds, per), 4)} Alpha/kWh · ${t} ${unit}`;
}

// ---- buying ----------------------------------------------------------------------------
/** What an agreement costs up front, in base units: duration × whole steps of capacity × rate. */
export const collateral = ({ durationBlocks, capacityMw, rate, per }) => big(durationBlocks) * steps(capacityMw, per) * big(rate);
/** Whether an amount fits an offer's ranges; the reason when it does not. */
export function offerFits(offer, { capacityMw, durationBlocks }) {
  const c = Number(capacityMw), d = Number(durationBlocks);
  const cmin = Number(offer.capacity_minimum ?? offer.capacityMinimum), cmax = Number(offer.capacity_maximum ?? offer.capacityMaximum);
  const dmin = Number(offer.duration_minimum ?? offer.durationMinimum), dmax = Number(offer.duration_maximum ?? offer.durationMaximum);
  if (!(c > 0)) return "Enter the power to buy.";
  if (c < cmin || c > cmax) return `This offer sells ${Math.floor(cmin / 1000).toLocaleString("en-US")}–${Math.floor(cmax / 1000).toLocaleString("en-US")} W per agreement.`;
  const per = stepOf(offer);
  if (c % per) return `This offer sells power in steps of ${perText(per) === "kW" ? "1 kW" : `${num(per / 1000, 3)} W`}.`;
  if (!(d > 0)) return "Enter the length in blocks.";
  if (d < dmin || d > dmax) return `This offer sells ${dmin.toLocaleString("en-US")}–${dmax.toLocaleString("en-US")} blocks.`;
  return "";
}
/** A substation's share per player: (floor(90% of what comes in) − what it sends on) ÷ players (facts §6). */
export const usableMw = (incoming) => { const i = big(incoming); return i / 10n * 9n + i % 10n * 9n / 10n; };
export function shareMw({ incomingMw, outgoingMw = 0, players }) {
  const u = usableMw(incomingMw), out = big(outgoingMw), n = BigInt(Math.max(1, Number(players) || 1));
  return u > out ? Number((u - out) / n) : 0;
}

// ---- your agreements -------------------------------------------------------------------
/**
 * Closing early (PayoutConsumerCancellationPenaltyAndReturnCollateral): remaining = blocks left ×
 * rate × capacity; penalty = trunc(remaining × consumerPenalty); back = remaining − penalty.
 */
export function closeEarly({ remainingBlocks, rate, capacityMw, consumerPenalty, per }) {
  const remaining = big(remainingBlocks) * big(rate) * steps(capacityMw, per);
  const penalty = mulDec(remaining, consumerPenalty);
  return { remaining, penalty, back: remaining - penalty };
}
/** The provider's held-back share of one agreement so far: trunc(blocks served × rate × capacity × providerPenalty). */
export const heldBack = ({ pastBlocks, rate, capacityMw, providerPenalty, per }) => mulDec(big(pastBlocks) * big(rate) * steps(capacityMw, per), providerPenalty);
/** Adding time: pays capacity × blocks × rate more; providerPenalty of it is held back. */
export function addTime({ capacityMw, blocks, rate, providerPenalty, per }) {
  const cost = steps(capacityMw, per) * big(blocks) * big(rate);
  return { cost, held: mulDec(cost, providerPenalty) };
}
/** Adding power: no payment; the time left is rescaled to remaining × old ÷ new (agreement_cache.go:754-904). */
export function addPower({ remainingBlocks, oldMw, addMw }) {
  const o = big(oldMw), n = o + big(addMw);
  return { newMw: n, remainingBlocks: n > 0n ? big(remainingBlocks) * o / n : 0n };
}

// ---- selling -----------------------------------------------------------------------------
/** Earnings not yet in the pool: trunc((now − checkpoint) × rate × load × (1 − providerPenalty)) (Checkpoint). */
export function pendingEarnings({ blocks, rate, loadMw, providerPenalty, per }) {
  const gross = big(blocks) * big(rate) * steps(loadMw, per);
  return gross - mulDec(gross, providerPenalty);
}
/**
 * The floor of a denom: its smallest nonzero price is 1 base unit per step per block. Returns
 * { tokensKwh, alphaKwh, times, greyed, why }: greyed when even that floor costs more per kWh
 * than the dearest offer on the market now (no buyer would pay it). FLOOR_WHY's words.
 */
export function floorOf({ denom, ratio, dearestAlphaKwh = null, blockSeconds = 6, per = 1 }) {
  const tokensKwh = tokensPerKwh(1, blockSeconds, per);
  const alphaKwh = alphaPerKwh(1, denom, ratio, blockSeconds, per);
  const times = alphaKwh != null && dearestAlphaKwh > 0 ? alphaKwh / dearestAlphaKwh : null;
  const greyed = times != null && times > 1;
  const name = tokenName(denom);
  const tokenPart = denom === "ualpha" ? "" : `; in ${name} it is ${num(tokensKwh)} tokens per kWh`;
  const why = alphaKwh == null
    ? `The smallest price in ${name}, 1 ${denom} per ${perText(per)} per block, is ${num(tokensKwh)} tokens per kWh; their Alpha value is unknown, so it can't be compared with the market.`
    : `The smallest price in ${name}, 1 ${denom} per ${perText(per)} per block, is about ${num(alphaKwh, 4)} Alpha per kWh${times != null ? (times > 1 ? `, ${num(times)} times the dearest offer on the market (${num(dearestAlphaKwh, 4)} Alpha per kWh)` : `, no more than the dearest offer on the market (${num(dearestAlphaKwh, 4)} Alpha per kWh)`) : ""}${tokenPart}.`;
  return { tokensKwh, alphaKwh, times, greyed, why };
}
/** What one offer's earnings come to: { gross, earned, held } in base units, from its agreements. */
export function offerEarnings(agreements, { rate, providerPenalty, per }) {
  let gross = 0n, held = 0n;
  for (const a of agreements) {
    const g = big(a.pastBlocks) * big(rate) * steps(a.capacityMw, per);
    gross += g; held += mulDec(g, providerPenalty);
  }
  return { gross, earned: gross - held, held };
}

/** Access policies, in the board's words. */
export const POLICY = {
  openMarket: { who: "anyone", value: 0 },
  guildMarket: { who: "only players given access", value: 1 },
  closedMarket: { who: "no one: paused", value: 2 },
};
