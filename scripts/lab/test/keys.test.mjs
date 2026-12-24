// L9 Keys and L7 Agent rules: the address-registration proof (types/address_proof.go), the
// permission bit sets a key edit writes, the address walk, the rank ladder, and ask expiry.
import test from "node:test";
import assert from "node:assert/strict";
import { Secp256k1, Secp256k1Signature, sha256 } from "@cosmjs/crypto";
import { fromHex, toHex, toBech32 } from "@cosmjs/encoding";
import { rawSecp256k1PubkeyToRawAddress } from "@cosmjs/amino";
import { registerProofText, proofDigest, signRegisterProof, walkAddresses, addressPagePath, sweepSummary } from "../src/chain/keys.js";
import { PERM, PERM_ALL, bitsOf, maskOf, permDiff, permNames, keyDiffWords, keyWarn, KEY_ROWS } from "../src/chain/perms.js";
import { registerRows, rankBands, bandWords, slotWords } from "../src/chain/ranks.js";
import { ASK_TTL_BLOCKS, askState, settle, placeAsk, endAsk, withdrawMoot, askLine, doorResponse, verdictWords } from "../src/chain/asks.js";

const ADDR = "structs1ul8sd7nk573aw2gyzzwn2ahxqzrq0qg70en5e9";

test("the proof text is AddressRegisterProofInput: chain, activity, player, address, nonce", () => {
  assert.equal(registerProofText("structstestnet-111", "1-579", ADDR, 0), `CHAINstructstestnet-111|REGISTERADDRESSPLAYER1-579ADDRESS${ADDR}NONCE0`);
  assert.equal(registerProofText("structstestnet-111", "1-579", ADDR, "7"), `CHAINstructstestnet-111|REGISTERADDRESSPLAYER1-579ADDRESS${ADDR}NONCE7`, "the nonce read back as a string");
  assert.throws(() => registerProofText("structstestnet-111", "5-1", ADDR, 0), /player ID/, "only a player can own a key");
  assert.throws(() => registerProofText("", "1-1", ADDR, 0));
});

test("the proof's digest is sha256 of the UTF-8 text, the bytes cosmos-sdk's VerifySignature hashes", () => {
  const text = registerProofText("structstestnet-111", "1-1", ADDR, 0);
  assert.equal(toHex(proofDigest(text)), toHex(sha256(new TextEncoder().encode(text))));
  assert.equal(proofDigest(text).length, 32);
});

test("a signed proof verifies against the key, is 64 bytes of r‖s, and its key is the address", async () => {
  const priv = fromHex("8f0b7a1c3d5e7f9a2b4c6d8e0f1a3b5c7d9e1f2a4b6c8d0e2f4a6b8c0d2e4f61");
  const kp = await Secp256k1.makeKeypair(priv);
  const pubkey = Secp256k1.compressPubkey(kp.pubkey);
  const address = toBech32("structs", rawSecp256k1PubkeyToRawAddress(pubkey));
  const p = await signRegisterProof({ chainId: "structstestnet-111", playerId: "1-579", address, nonce: 0, privkey: priv, pubkey });
  assert.equal(p.pubkey.length, 66, "the 33-byte compressed key, as hex");
  assert.equal(p.signature.length, 128, "64 bytes: the chain reads only r‖s");
  const sig = Secp256k1Signature.fromFixedLength(fromHex(p.signature));
  assert.ok(await Secp256k1.verifySignature(sig, proofDigest(p.text), pubkey));
  assert.ok(!(await Secp256k1.verifySignature(sig, proofDigest(p.text.replace("NONCE0", "NONCE1")), pubkey)), "a burned nonce no longer verifies");
  const s = BigInt("0x" + p.signature.slice(64));
  const n = BigInt("0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141");
  assert.ok(s <= n / 2n, "low-S, which cosmos-sdk requires");
});

test("the address walk follows next_key to the end, keeps each address once, and encodes the key", async () => {
  const pages = { null: { address: [], pagination: { next_key: "a+b/=" } }, "a+b/=": { address: [{ address: "structs1x", playerId: "1-9" }], pagination: { next_key: "c" } }, c: { address: [{ address: "structs1x", playerId: "1-9" }, { address: "structs1y", playerId: "1-9" }], pagination: { next_key: null } } };
  const seen = [];
  const { rows, pages: n } = await walkAddresses(async (k) => { seen.push(k); return pages[k]; });
  assert.deepEqual(rows.map((r) => r.address), ["structs1x", "structs1y"]);
  assert.equal(n, 3);
  assert.deepEqual(seen, [null, "a+b/=", "c"]);
  assert.equal(addressPagePath("1-9", "a+b/="), "/structs/address_by_player/1-9?pagination.limit=1000&pagination.key=a%2Bb%2F%3D");
  assert.equal(addressPagePath("1-9"), "/structs/address_by_player/1-9?pagination.limit=1000");
  await assert.rejects(walkAddresses(async () => ({ address: [], pagination: { next_key: "again" } }), { maxPages: 5 }), /did not end/);
});

test("permission bit sets: names to mask and back, and what an edit takes and gives", () => {
  assert.equal(maskOf(["Play", "HashBuild"]), 1 + 1048576);
  assert.deepEqual(bitsOf(1 + 1048576), ["Play", "HashBuild"]);
  assert.equal(maskOf([]), 0);
  assert.equal(maskOf(["Play", "Play"]), 1, "a name counts once");
  assert.throws(() => maskOf(["Build"]), /Unknown permission/);
  assert.deepEqual(bitsOf(PERM_ALL).length, 25);
  assert.equal(permNames(PERM_ALL), "All 25 permissions");
  assert.equal(permNames(33554431), "All 25 permissions", "the primary key's mask on chain");
  const before = maskOf(["Play", "HashBuild", "HashMine"]), after = maskOf(["SubstationConnection"]);
  assert.deepEqual(permDiff(before, after), { lost: ["Play", "HashBuild", "HashMine"], gained: ["SubstationConnection"] });
  assert.equal(keyDiffWords("Agent key", before, after), "Agent key loses play, build and mine, and gains connect players");
  assert.equal(keyDiffWords("Agent key", before, before), "Agent key keeps what it holds");
  assert.match(keyWarn(before, after), /^Anything this key starts .* refused.*; any build and mine job it is computing fails when it submits/);
  assert.equal(keyWarn(after, before), "", "gaining warns of nothing");
  assert.ok(KEY_ROWS.every(([n]) => n in PERM));
});

test("the rank ladder: one slot per permission, bands most trusted first, admin never by rank", () => {
  const rows = registerRows([
    { objectId: "0-1", guildId: "0-1", permissions: String(PERM.GuildUGCUpdate), rank: "1" },
    { objectId: "0-1", guildId: "0-1", permissions: String(PERM.GuildMembership + PERM.Admin), rank: "10" },
    { objectId: "4-1", guildId: "0-1", permissions: String(PERM.SubstationConnection), rank: "20" },
    { objectId: "4-1", guildId: "0-1", permissions: String(PERM.Delete), rank: "0" },
  ]);
  assert.deepEqual(rows.map((r) => `${r.objectId} ${r.bit} ${r.rank}`), ["0-1 GuildMembership 10", "0-1 GuildUGCUpdate 1", "4-1 SubstationConnection 20"]);
  const bands = rankBands(rows, 101, [1, 3, 10, 11, 20, 101, 101]);
  assert.deepEqual(bands.map(bandWords), ["1", "2–10", "11–20", "21–101"]);
  assert.deepEqual(bands.map((b) => b.members), [1, 2, 2, 2]);
  assert.deepEqual(bands[0].holds.map((h) => h.bit), ["GuildMembership", "GuildUGCUpdate", "SubstationConnection"]);
  assert.deepEqual(bands[3].holds, [], "the entry band holds nothing by rank");
  assert.equal(rankBands([], 101)[0].members, null, "members unknown without a roster");
  assert.deepEqual(rankBands([], 101).map(bandWords), ["1–101"]);
  assert.equal(slotWords(0), "no rank");
  assert.equal(slotWords(1), "rank 1 only");
  assert.equal(slotWords(10), "ranks 1–10");
});

test("asks expire N blocks after they are made, and an ended ask is not repeated at once", () => {
  const prop = { key: "build:14", from: "autopilot", q: "Start an Ore Extractor?" };
  let { list, placed } = placeAsk([], prop, 1000);
  assert.equal(placed.expires, 1000 + ASK_TTL_BLOCKS);
  assert.equal(askState(placed, 1000 + ASK_TTL_BLOCKS - 1), "open");
  assert.equal(askState(placed, 1000 + ASK_TTL_BLOCKS), "expired");
  assert.equal(placeAsk(list, prop, 1001).placed, null, "one open ask per key");
  list = settle(list, 1700);
  assert.equal(list[0].status, "expired");
  assert.equal(list[0].endedAt, 1600);
  assert.match(askLine(list[0], 1700), /^Expired at block 1,600: nobody answered within 600 blocks · nothing sent$/);
  assert.equal(placeAsk(list, prop, 2199).placed, null, "not repeated until a TTL after it ended");
  const again = placeAsk(list, prop, 2200);
  assert.ok(again.placed);
  list = endAsk(again.list, again.placed.id, "refused", 2210);
  assert.equal(askLine(list[0], 2300), "Refused by you at block 2,210 · nothing sent");
  assert.equal(endAsk(list, list[0].id, "signed", 2300)[0].status, "refused", "an ended ask stays ended");
  const w = withdrawMoot(placeAsk([], prop, 50).list, [], 60, "the extractor exists");
  assert.equal(askLine(w[0], 70), "Withdrawn at block 60: the extractor exists · nothing sent");
  assert.equal(withdrawMoot(placeAsk([], { ...prop, from: "machine door" }, 50).list, [], 60)[0].status, "open", "the autopilot withdraws only its own asks");
  const door = { ...prop, from: "machine door" };
  const d1 = placeAsk([], door, 10), d2 = endAsk(d1.list, d1.placed.id, "withdrawn", 11);
  assert.ok(placeAsk(d2, door, 12).placed, "an ask you sent yourself can be sent again at once");
});

test("the machine door's response and verdict say what the chain would do, and that nothing was sent", () => {
  const pass = doorResponse("/structs.structs.MsgStructAttack", { ok: true, gas: 120000, events: [{ type: "structs.structs.EventAttack" }, { type: "message" }], objects: [{ kind: "struct", id: "5-9" }] }, "a ready defender of 5-9 in space blocks the shot: 5-12");
  assert.deepEqual(pass, { message: "MsgStructAttack", dry_run: "pass", signed: false, sent: false, gas_used: 120000, events: ["structs.structs.EventAttack"], objects: ["struct 5-9"], blocked_if: "a ready defender of 5-9 in space blocks the shot: 5-12" });
  assert.match(verdictWords(pass), /^Pass: .*1 Structs event\. It can still do nothing once it lands: a ready defender.* Nothing was signed or sent\.$/);
  const fail = doorResponse("/structs.structs.MsgStructAttack", { ok: false, code: 1400, codespace: "structs", reason: "the target is destroyed" });
  assert.equal(fail.dry_run, "fail");
  assert.equal(verdictWords(fail), "Fail: the chain would refuse MsgStructAttack (code 1400, codespace structs): the target is destroyed. Nothing was signed or sent.");
});

test("permNames: each of the 25 bits has the value and name knowledge/mechanics/permissions.md gives it", async () => {
  const { readFileSync } = await import("node:fs");
  const doc = readFileSync(new URL("../../../knowledge/mechanics/permissions.md", import.meta.url), "utf8");
  const rows = [...doc.matchAll(/^\| `Perm(\w+)` \| .* \| (\d+) \| (\d+) \|$/gm)].map(([, name, value, bit]) => ({ bit: Number(bit), value: Number(value), name }));
  assert.equal(rows.length, 25, "the doc's bit table has 25 rows");
  for (const { bit, value, name } of rows) {
    assert.equal(value, 2 ** bit, `bit ${bit}'s value`);
    assert.equal(PERM[name], value, `${name} is bit ${bit}`);
    assert.deepEqual(bitsOf(value), [name], `${value} is ${name} alone`);
    assert.equal(maskOf([name]), value);
  }
  assert.equal(permNames(0), "none");
  assert.equal(permNames(1), "play");
  assert.equal(permNames(12), "update, delete", "the doc's PermUpdate | PermDelete example");
  assert.equal(permNames(1 + 1048576), "play, hash build");
  assert.equal(permNames(16777216), "guild UGC update");
  assert.equal(permNames(2 ** 25), "none", "bits past 24 are ignored");
  const allButPlay = permNames(PERM_ALL - 1).split(", ");
  assert.equal(allButPlay.length, 24, "every bit but play is named, not summarised");
  assert.deepEqual([allButPlay[0], allButPlay[9], allButPlay[23]], ["admin", "substation connection", "guild UGC update"]);
});

test("sweep previews distinguish missing, empty and partial selections without rounding balances", () => {
  assert.match(sweepSummary(null), /unavailable/);
  assert.match(sweepSummary({ coins: [], incomplete: false }), /selects no coins/);
  const partial = sweepSummary({ coins: [{ denom: "ualpha", amount: "9007199254740993" }], incomplete: true });
  assert.match(partial, /9007199254740993 ualpha/);
  assert.match(partial, /Incomplete sweep/);
  assert.match(partial, /settlement/);
  assert.match(sweepSummary({ coins: [], incomplete: true }), /Incomplete sweep/);
});
