// Keys on a player, as the chain has them: the address-registration proof a new key signs,
// and the walk over /structs/address_by_player, which pages over the player's registered addresses.

import { Secp256k1, sha256 } from "@cosmjs/crypto";
import { toHex } from "@cosmjs/encoding";

/**
 * The text a new key signs to consent to joining a player (types/address_proof.go,
 * AddressRegisterProofInput): the chain id, the player, the address and the address's proof
 * nonce, which the chain burns when the registration lands.
 */
export function registerProofText(chainId, playerId, address, nonce = 0) {
  if (!chainId || !/^1-\d+$/.test(String(playerId)) || !/^structs1[0-9a-z]+$/.test(String(address))) throw new Error("A proof needs a chain id, a player ID (1-N) and a structs1 address.");
  const n = BigInt(nonce ?? 0);
  if (n < 0n) throw new Error("A proof nonce is never negative.");
  return `CHAIN${chainId}|REGISTERADDRESSPLAYER${playerId}ADDRESS${address}NONCE${n}`;
}
/** The 32 bytes the key signs: sha256 of the text (cosmos-sdk secp256k1 VerifySignature hashes the message). */
export const proofDigest = (text) => sha256(new TextEncoder().encode(text));
/**
 * Sign a proof with a key's private key: { text, pubkey, signature } in hex, as
 * MsgAddressRegister takes them (proofPubKey: the 33-byte compressed key; proofSignature:
 * r‖s, 64 bytes; the chain reads only the first 64, as structs-webapp's WalletManager signs).
 */
export async function signRegisterProof({ chainId, playerId, address, nonce, privkey, pubkey }) {
  const text = registerProofText(chainId, playerId, address, nonce);
  const sig = await Secp256k1.createSignature(proofDigest(text), privkey);
  return { text, pubkey: toHex(pubkey), signature: toHex(sig.toFixedLength()).slice(0, 128) };
}

/**
 * Follow the player's opaque continuation key until it is empty. getPage(key) returns
 * the JSON body. A page can contain up to 1,000 addresses.
 * Returns [{ address, playerId, permissions, proofNonce }], each address once.
 */
export async function walkAddresses(getPage, { maxPages = 200 } = {}) {
  const out = new Map();
  let key = null, pages = 0;
  do {
    const d = await getPage(key);
    pages++;
    for (const a of d?.address || []) if (a?.address) out.set(a.address, a);
    key = d?.pagination?.next_key || null;
    if (pages >= maxPages && key) throw new Error(`Stopped after ${pages} pages: the address list did not end.`);
  } while (key);
  return { rows: [...out.values()], pages };
}
/** The REST path for one page of a player's addresses. */
export const addressPagePath = (playerId, key) => `/structs/address_by_player/${playerId}?pagination.limit=1000${key ? `&pagination.key=${encodeURIComponent(key)}` : ""}`;

/** A sweep preview selects bank coins before staking settlement. Preserve the base units. */
export function sweepSummary(preview) {
  if (!Array.isArray(preview?.coins)) return "Sweep preview unavailable. Check the source address and vault before signing.";
  const amounts = preview.coins.map(({ amount, denom }) => `${amount} ${denom}`);
  const selection = amounts.length ? `Selected for the vault — ${amounts.join(", ")}.` : "The preview selects no coins.";
  const warning = preview.incomplete ? " Incomplete sweep. Funds may stay at this address." : "";
  return selection + warning + " Staking settlement can change the final amounts.";
}
