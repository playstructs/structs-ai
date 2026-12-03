// Sample Central Bank for the officer walkthroughs (L10 Guild bank), transcribed from the
// low-fi wireframes (specs.py; facts §4's worked example). Tidewright Union's bank is sample
// data, not on chain, and renders only inside a demoFrame. No imports: data only.

/** The bank in whole units: 10,000 Alpha behind 10,000 tokens, a 1% redeem fee. */
export const BANK = { token: "Tidewright token", collateral: 10000, supply: 10000, outFee: 0.01, inFee: 0, vaultAlpha: 150, vaultTokens: 3000, yours: 50, actor: "Marrow" };
/** The mint the board draws: 200 tokens for 100 Alpha (below par: −68 / +167 / +67). */
export const MINT = { alphaIn: 100, tokensOut: 200 };
export const CONFISCATE = {
  holders: [{ label: "Vesk's vault · 1-512 · 300 tokens", value: "vault", tokens: 300 }, { label: "Vesk · Agent key · 200 tokens", value: "key", tokens: 200 }, { label: "Offer 10-3 · collateral pool · priced in Tidewright tokens", value: "pool", tokens: 300, owed: 260 }],
  reason: "Tokens bought with a stolen key",
  reasonHint: "sent to Vesk as a message; the guild log shows who acted, on whom, what changed and the block, never the reason",
};
export const SEND_TO = [{ label: "Brannoc · 1-12", value: "Brannoc" }, { label: "Saltglass · 1-77", value: "Saltglass" }];
export const SPENDERS = "ranks 1–2 and Thistle";
