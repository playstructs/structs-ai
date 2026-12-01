// Keys on a player, as the chain has them: the address-registration proof a new key signs,
// and the walk over /structs/address_by_player, which pages over every address on chain.

import { Secp256k1, sha256 } from "@cosmjs/crypto";
import { toHex } from "@cosmjs/encoding";

/**
 * The text a new key signs to consent to joining a player (types/address_proof.go,
 * AddressRegisterProofInput): the chain id, the player, the address and the address's proof
 * nonce, which the chain burns when the registration lands. Before the v0.22 upgrade it was
 * PLAYER<id>ADDRESS<addr>; the testnet is past it (structs-webapp RegistrationProof.js).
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
 * Every address registered to a player. The chain filters its page over the whole address
 * store, so most pages come back empty with a next_key (ENDPOINTS.md): walk them at the
 * chain's maximum of 1,000 a page until next_key is null. getPage(key) returns the JSON body.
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
