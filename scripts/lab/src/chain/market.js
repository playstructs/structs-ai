// The power market's arithmetic, with no dependencies, so it can be tested in Node (facts §9).
// - A price is a whole number of a token's smallest unit (provider.rate) for each step of power, per
//   block. A step is provider.rateCapacity mW, named `per` here. Power sells in whole steps.
// - Collateral = duration (blocks) × capacity ÷ per × rate, held up front from the buyer's vault
//   (msg_server_agreement_open.go); each extra block costs capacity ÷ per × rate.
// - Penalties use LegacyDec. Buyer fees round up, forfeited seller holdbacks round down,
//   and checkpoint releases use the difference of reserve ceilings (agreement_cache.go,
//   provider_cache.go). Keep amounts and fractional reserves exact with BigInt.
// - ≈ figures per kWh assume the block time the Lab measured (6 s if unknown).
// - A guild token's Alpha value comes from one place, the Central Bank's ratio as the Guild API
//   reports it (collateral ÷ supply).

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
export const pct = (s) => Number(decAtoms(s)) / 1e16;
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
/** Positive W or kW typed as a decimal. Never round a fractional mW or an unsafe integer. */
export function powerInput(value, decimals = 3) {
  const s = String(value).trim(), [w, f = ""] = s.split(".");
  if (!/^\d*\.?\d+$/.test(s) || f.length > decimals) return 0;
  const n = Number(w + f.padEnd(decimals, "0"));
  return Number.isSafeInteger(n) ? n : 0;
}
/** Cosmos coin amounts are unsigned and bounded by sdkmath.Int. */
export const validAmount = (v) => (typeof v !== "number" || Number.isSafeInteger(v)) && /^\d{1,78}$/.test(v) && BigInt(v) < (1n << 256n);
/** Minimum whole bundles delivering the target on a new station with a single connection. */
export function grossMw(target, per, min = 1) {
  const needed = (big(target) * 10n + 8n) / 9n, step = big(per), lower = big(min);
  return Number(((needed > lower ? needed : lower) + step - 1n) / step * step);
}
/** An offer's step of power in mW, however it was read; absent or 0 means 1. */
export const stepOf = (offer) => Number(offer?.rate_capacity ?? offer?.rateCapacity) || 1;
const steps = (capacityMw, per) => big(capacityMw) / big(per || 1);
const perText = (per) => (per === 1_000_000 ? "kW" : per === 1000 ? "W" : per === 1 ? "mW" : `${num(per, 0)} mW`);
/** Whole tokens per kWh for a rate in base units per step per block: rate × 1 kW ÷ step × blocks an hour ÷ 1,000,000. */
export const tokensPerKwh = (rate, blockSeconds = 6, per = 1) => Number(rate) * MW_PER_KW / per * blocksPerHour(blockSeconds) / Number(UNIT);
/** Compare offers at the bank's ratio. A per-block Alpha price loses fractional base units. */
export function tokenAlpha({ denom, bank } = {}) {
  if (denom === "ualpha") return 1;
  if (!bank || bank.denom !== denom || denom !== `uguild.${bank.guild_id}`) return null;
  const ratio = Number(bank.collateral) / Number(bank.supply);
  return ratio > 0 && Number.isFinite(ratio) ? ratio : null;
}
/** Alpha per kWh, or null when the token's Alpha value is unknown. */
export function alphaPerKwh(rate, denom, ratio, blockSeconds = 6, per = 1) {
  if (!validAmount(rate) || !denom) return null;
  if (big(rate) === 0n) return 0;
  if (denom === "ualpha") return tokensPerKwh(rate, blockSeconds, per);
  return ratio == null ? null : tokensPerKwh(rate, blockSeconds, per) * ratio;
}
/** "guild 0-5 tokens" for uguild.0-5; "Alpha" for ualpha. */
export const tokenName = (denom) => (denom === "ualpha" ? "Alpha" : /^uguild\.0-\d+$/.test(denom) ? `guild ${denom.slice(7)} tokens` : denom);
/** A number for a screen: d decimals, or three figures when those decimals would round it to nothing. */
export const num = (n, d = 2) => Number(n).toLocaleString("en-US", n && Math.abs(n) < 10 ** -d * 10 ? { maximumSignificantDigits: 3 } : { maximumFractionDigits: d });
/** Base units as whole tokens with their name: "43,200 guild 0-9 tokens", "0.01 Alpha". */
export function amountText(base, denom) {
  const b = big(base), w = b / UNIT, f = (b % UNIT).toString().padStart(6, "0").replace(/0+$/, "");
  if (denom !== "ualpha" && !/^uguild\.0-\d+$/.test(denom)) return `${b.toLocaleString("en-US")} ${denom}`;
  const n = `${w.toLocaleString("en-US")}${f ? "." + f : ""}`;
  return `${n} ${tokenName(denom)}`;
}
/**
 * The price as the chain stores it, with its ≈ per-kWh figure:
 * "≈ 600 Alpha/kWh (1 ualpha per mW per block)", or for a token whose Alpha value is
 * unknown "600 guild 0-5 tokens/kWh, Alpha value unknown (1 uguild.0-5 per mW per block)".
 */
export function priceText(rate, denom, ratio, blockSeconds = 6, per = 1) {
  if (!validAmount(rate) || !denom) return "Price unavailable";
  const unit = `(${big(rate).toLocaleString("en-US")} ${denom} per ${perText(per)} per block)`;
  if (big(rate) === 0n) return `Free ${unit}`;
  if (denom === "ualpha") return `≈ ${num(tokensPerKwh(rate, blockSeconds, per))} Alpha/kWh ${unit}`;
  if (!/^uguild\.0-\d+$/.test(denom)) return `${unit} · Alpha value unknown`;
  const t = `${num(tokensPerKwh(rate, blockSeconds, per))} ${tokenName(denom)}/kWh`;
  return ratio == null ? `≈ ${t}, Alpha value unknown ${unit}` : `≈ ${num(alphaPerKwh(rate, denom, ratio, blockSeconds, per), 4)} Alpha/kWh · ${t} ${unit}`;
}

// ---- buying ----------------------------------------------------------------------------
/** What an agreement costs up front, in base units: duration × whole steps of capacity × rate. */
export const collateral = ({ durationBlocks, capacityMw, rate, per }) => big(durationBlocks) * steps(capacityMw, per) * big(rate);
export function agreementBlocker(offer) {
  if (offer.closing) return "The seller is closing this offer. New agreements and changes are blocked.";
  if (offer.reserveSetAside || offer.reserve_set_aside) return "The reserve is set aside. New agreements and changes are blocked.";
  return "";
}
/** Whether an amount fits an offer's ranges; the reason when it does not. */
export function offerFits(offer, { capacityMw, durationBlocks }) {
  const blocked = agreementBlocker(offer);
  if (blocked) return blocked;
  const c = Number(capacityMw);
  const cmin = Number(offer.capacity_minimum ?? offer.capacityMinimum), cmax = Number(offer.capacity_maximum ?? offer.capacityMaximum);
  if (!Number.isSafeInteger(c) || c <= 0) return "Enter the power to buy.";
  if (c < cmin || c > cmax) return `This offer sells ${num(cmin / 1000, 3)}–${num(cmax / 1000, 3)} W per agreement.`;
  const per = stepOf(offer);
  if (c % per) return `This offer sells power in steps of ${perText(per) === "kW" ? "1 kW" : `${num(per / 1000, 3)} W`}.`;
  return durationFits(offer, durationBlocks);
}
/** Extensions check the total duration. Current capacity bounds apply only to opens and resizes. */
export function durationFits(offer, durationBlocks) {
  const d = Number(durationBlocks);
  const dmin = Number(offer.duration_minimum ?? offer.durationMinimum), dmax = Number(offer.duration_maximum ?? offer.durationMaximum);
  if (!Number.isSafeInteger(d) || d <= 0) return "Enter the length in blocks.";
  if (d < dmin || d > dmax) return `This offer sells ${dmin.toLocaleString("en-US")}–${dmax.toLocaleString("en-US")} blocks.`;
  return "";
}
/** A substation's share per player: (floor(90% of what comes in) − what it sends on) ÷ players (facts §6). */
export const usableMw = (incoming) => { const i = big(incoming); return i / 10n * 9n + i % 10n * 9n / 10n; };
export function shareMw({ incomingMw, outgoingMw = 0, players, maxMw = 0, closing = false }) {
  const u = usableMw(incomingMw), out = big(outgoingMw), n = big(players || 0) || 1n;
  const perPlayer = !closing && u > out ? (u - out) / n : 0n;
  const cap = big(maxMw);
  return Number(cap > 0n && perPlayer > cap ? cap : perPlayer);
}

/** Confirm a newly made station still has the buyer's allocation before proposing a move. */
export function moveForecast(power, stationId, allocationId) {
  const [station, allocation] = power.related;
  const sub = station?.Substation, grid = station?.gridAttributes;
  const fields = [grid?.capacity, grid?.load, grid?.connectionCount, grid?.connectionCapacityMaximum];
  if (!stationId || sub?.id !== stationId || sub.owner !== power.player.Player.id || sub.deletionPending || sub.deletion_pending ||
      allocation?.id !== allocationId || allocation.destinationId !== stationId || power.player.Player.substationId === stationId ||
      !fields.every((x) => /^\d+$/.test(x))) throw new Error("Could not verify the new substation and its allocation.");
  const share = shareMw({ incomingMw: grid.capacity, outgoingMw: grid.load, players: BigInt(grid.connectionCount) + 1n, maxMw: grid.connectionCapacityMaximum });
  const capacity = power.usablePrimaryCapacity + share;
  if (![capacity, power.load].every(Number.isSafeInteger)) throw new Error("Could not verify power after moving.");
  return { from: power.player.Player.substationId || "", share, capacity, draw: power.load, offline: power.load > capacity };
}

// ---- your agreements -------------------------------------------------------------------
const ceilUnits = (atoms) => (atoms + DEC - 1n) / DEC;
function buyerFee(cancelled, percent) {
  const fee = ceilUnits(cancelled * decAtoms(percent));
  return fee > cancelled ? cancelled : fee;
}
/** A buyer closing during seller teardown gets provider-cancellation terms. */
export function closeEarly({ remainingBlocks, rate, capacityMw, consumerPenalty, per, closing, pastBlocks, providerPenalty }) {
  const remaining = collateral({ durationBlocks: remainingBlocks, rate, capacityMw, per });
  const penalty = closing ? 0n : buyerFee(remaining, consumerPenalty);
  const forfeited = closing ? heldBack({ pastBlocks, rate, capacityMw, per, providerPenalty }) : 0n;
  return { remaining, penalty, forfeited, back: remaining - penalty + forfeited };
}
/** The provider's held-back share of one agreement so far: trunc(blocks served × rate × capacity × providerPenalty). */
export const heldBack = ({ pastBlocks, rate, capacityMw, providerPenalty, per }) => mulDec(big(pastBlocks) * big(rate) * steps(capacityMw, per), providerPenalty);
/** Adding time: pays capacity × blocks × rate more; providerPenalty of it is held back. */
export function addTime({ capacityMw, blocks, rate, providerPenalty, per }) {
  const cost = steps(capacityMw, per) * big(blocks) * big(rate);
  return { cost, held: mulDec(cost, providerPenalty) };
}
/** Resizing rebases the service window. Any principal short of a whole block is cancelled. */
export function addPower({ remainingBlocks, oldMw, addMw, offer = {} }) {
  const old = big(oldMw), newMw = old + big(addMw);
  const durationBlocks = newMw > 0n ? big(remainingBlocks) * old / newMw : 0n;
  const problem = newMw <= old ? "Enter the power to add." : !durationBlocks ? "Too little time remains for one whole block."
    : offerFits(offer, { capacityMw: newMw, durationBlocks });
  const quote = { newMw, remainingBlocks: durationBlocks, problem };
  if (problem) return quote;
  const price = { per: stepOf(offer), rate: offer.rate?.amount };
  const cancelled = collateral({ ...price, durationBlocks: remainingBlocks, capacityMw: old })
    - collateral({ ...price, durationBlocks, capacityMw: newMw });
  const penalty = buyerFee(cancelled, offer.consumerCancellationPenalty);
  return { ...quote, cancelled, penalty, back: cancelled - penalty };
}

// ---- selling -----------------------------------------------------------------------------
/** Amount due at a checkpoint before the spendable collateral cap. A set-aside blocks even retries. */
export function pendingEarnings({ blocks, rate, loadMw, providerPenalty, per, collateralReserve, pendingEarnings, reserveSetAside }) {
  if (reserveSetAside) return 0n;
  const gross = big(blocks) * big(rate) * steps(loadMw, per);
  const release = gross * (DEC - decAtoms(providerPenalty));
  const reserve = decAtoms(collateralReserve);
  if (release > reserve) return null;
  return big(pendingEarnings) + ceilUnits(reserve) - ceilUnits(reserve - release);
}

/** read returns null only for a verified missing record. A failed read must never certify payout. */
export async function providerStatus(id, read) {
  const record = await read(`/structs/provider/${id}`);
  if (record !== null) {
    if (record?.Provider?.id !== id) throw new Error("Could not verify the offer.");
    return { stage: record.Provider.closing ? "closing" : "active", record };
  }
  const payout = await read(`/structs/provider-recovery/${id}`);
  if (payout === null) return { stage: "absent" };
  if (payout?.recovery?.providerId !== id || !payout.recovery.ownerId) throw new Error("Could not verify the payout.");
  return { stage: "recovery", payout };
}

/** The provider sweep selects a bounded set of coins, including donated assets. */
export async function earningsPreview(id, read) {
  const pool = await read(`/structs/provider_earnings_address/${id}`);
  const address = pool?.internalAddressAssociation?.[0]?.address;
  if (!address) throw new Error("Could not verify the earnings address.");
  const sweep = await read(`/structs/sweep-preview/${address}`);
  if (sweep?.providerId !== id || !Array.isArray(sweep.coins)) throw new Error("Could not verify the earnings sweep.");
  return { ...sweep, address };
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
/** Whole units reserved on the combined service of these agreements. Seller forfeiture is per agreement. */
export function offerEarnings(agreements, { rate, providerPenalty, per }) {
  const gross = agreements.reduce((total, a) => total + collateral({ durationBlocks: a.pastBlocks, capacityMw: a.capacityMw, rate, per }), 0n);
  const held = ceilUnits(gross * decAtoms(providerPenalty));
  return { gross, earned: gross - held, held };
}

/** Access policies, in the board's words. */
export const POLICY = {
  openMarket: { who: "anyone", value: 0 },
  guildMarket: { who: "only players given access", value: 1 },
  closedMarket: { who: "no one: paused", value: 2 },
};
