// The signing stack, loaded only when something signs or makes a key: cosmjs, the secp256k1
// curve, bip39 and the generated transaction codecs. core.js imports it with import(), so the
// Lab's first page does not carry it (see the bundle budget in test/bundle.test.mjs).

import { DirectSecp256k1HdWallet, Registry, makeAuthInfoBytes, makeSignDoc, encodePubkey } from "@cosmjs/proto-signing";
import { encodeSecp256k1Pubkey } from "@cosmjs/amino";
import { Secp256k1, sha256 } from "@cosmjs/crypto";
import { toHex, toBase64, fromBase64 } from "@cosmjs/encoding";
import { TxRaw } from "cosmjs-types/cosmos/tx/v1beta1/tx";
import { msgTypes } from "./registry.js";

export { DirectSecp256k1HdWallet, makeAuthInfoBytes, makeSignDoc, encodePubkey, encodeSecp256k1Pubkey, Secp256k1, sha256, toHex, toBase64, fromBase64, TxRaw };

/** Every message codec the Lab can sign; Registry.encode runs each payload through fromPartial. */
export const registry = new Registry(msgTypes);
