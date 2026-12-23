// The Lab's own modules against a chain that misbehaves. Each case here was a real bug: the page said
// "nothing was sent" about a transaction that had landed, called structs it could not read "none", or
// worked on a proof the chain had moved past. Bundled and run by ../money.test.mjs.
import { net, J, HTML, PHRASE } from "./env.js";
import test from "node:test";
import assert from "node:assert/strict";
import * as core from "../../src/core.js";
import * as state from "../../src/state.js";
import { send } from "../../src/send.js";
import { signAndSend } from "../../src/ui/sign.js";
import { runJob, findJobs, easyAt, structsOf } from "../../src/engine.js";
import { search, searchBinary, sha256Hex, binaryProof, limitFor } from "../../src/pow.js";

core.CONFIG.blockSeconds = 0.0001; // a wait for blocks takes no real time
// The hashing worker, on this thread.
globalThis.Worker = class {
  postMessage(d) { this.d = d; queueMicrotask(() => { for (let at = d.start; this.d;) { const r = d.challenge ? searchBinary(d.challenge, d.limit, at, d.stride, 5000) : search(d.prefix, d.target, at, d.stride, 5000); if (r.found) { this.onmessage?.({ data: { type: "found", ...r } }); return; } at = r.next; } }); }
  terminate() { this.d = null; this.onmessage = null; }
};
const [me] = await (await core.walletFromWords(PHRASE)).getAccounts();
const player = () => { core.saveAccount({ mnemonic: PHRASE, address: me.address, playerId: "1-7", guildId: "0-1" }); return core.loadAccount(); };
const chain = () => net.on("/auth/v1beta1/accounts/", { account: { sequence: "3", account_number: "9" } }).on("/simulate", { gas_info: { gas_used: "100" } });
const lands = (height = "500") => net.on("/cosmos/tx/v1beta1/txs/", { tx_response: { code: 0, txhash: "AB12", height, events: [] } }).on("/cosmos/tx/v1beta1/txs", (u, o) => (o.method === "POST" ? { tx_response: { code: 0, txhash: "AB12" } } : { tx_response: { code: 0, txhash: "AB12", height, events: [] } }));
const words = (n) => n.kids.map((k) => k.textContent).join(" ");
const screen = () => { const said = []; return { said, dec: new Proxy({ opts: { steps: [] } }, { get: (t, k) => (k in t ? t[k] : (...a) => said.push([k, String(a[0])])) }) }; };
const infuse = () => core.buildMsg("/structs.structs.MsgStructGeneratorInfuse", { structId: "5-1", infuseAmount: "5000000ualpha" }, core.loadAccount());

test("a transaction that landed is never called refused, even when the next read fails", async () => {
  net.reset(); player(); chain(); lands(); net.on("blocks/latest", () => HTML(502));
  const out = new N("div");
  assert.equal((await send("/structs.structs.MsgStructTrash", { structId: "5-1" }, out)).code, 0);
  assert.match(words(out), /Included in block 500/); assert.match(words(out), /could not be read again/); assert.doesNotMatch(words(out), /refused|nothing was sent/i);
  const { said, dec } = screen();
  await signAndSend({ dec, msgs: [infuse()], summary: "x", onLanded: async () => { await state.refresh(); return { text: "read back" }; } });
  assert.equal(said.at(-1)[0], "landed"); assert.match(said.at(-1)[1], /Landed in block 500/);
});

test("a lost answer to a broadcast is looked up, not called unsent", async () => {
  net.reset(); player(); chain(); lands("501"); net.on("/cosmos/tx/v1beta1/txs", (u, o) => (o.method === "POST" ? HTML(504) : { tx_response: { code: 0, height: "501", events: [] } }));
  const res = await core.broadcastNow(core.loadAccount(), infuse());
  assert.equal(res.stage, "block"); assert.ok(core.landed(res));
  net.on("/cosmos/tx/v1beta1/txs/", () => HTML(502)); // now nobody can say
  const unsure = await core.broadcastNow(core.loadAccount(), infuse());
  assert.equal(unsure.stage, "pending"); assert.match(unsure.txhash, /^[0-9A-F]{64}$/); assert.equal(core.landed(unsure), false);
  const { said, dec } = screen();
  await signAndSend({ dec, msgs: [infuse()], summary: "x" });
  assert.equal(said.at(-1)[0], "late"); assert.match(said.at(-1)[1], /Don't send it again/);
});

test("a struct that could not be read is an error, not an empty slot", async () => {
  net.reset(); net.on("/structs/struct/5-1", () => HTML(429)).on("/structs/struct/5-2", () => J({ code: 2, message: "codespace structs code 1050: object not found" }, 500)).on("/structs/struct/5-3", { Struct: { id: "5-3" } });
  await assert.rejects(structsOf(["5-1", "5-3"]));
  assert.deepEqual((await structsOf(["5-2", "5-3"])).map((s) => s.Struct.id), ["5-3"]);
  net.on("/structs/address/", () => HTML(502));
  await assert.rejects(core.playerIdFor("structs1abc"), "no answer is not the same as no player");
});

test("news about one key never overwrites another", async () => {
  net.reset(); net.on("/structs/address/", { playerId: "1-50" });
  const old = { address: "old", mnemonic: "OLD", playerId: null };
  core.saveAccount({ address: "imported", mnemonic: "IMPORTED", playerId: "1-7" });
  await core.waitForPlayer({ ...old }, () => {});
  assert.equal(core.loadAccount().mnemonic, "IMPORTED");
  core.forgetAccount();
  await core.waitForPlayer({ ...old }, () => {});
  assert.equal(core.loadAccount(), null);
});

const proofOf = async (job, target) => { let paid; const res = await runJob(job, core.loadAccount(), target, (r) => { if (r.phase === "sending") paid = r.payload; }); return { paid, res }; };

test("before v0.24.0: a clock that restarted during the wait is hashed at its new start", async () => {
  net.reset(); player(); chain(); lands();
  let h = 100100; net.on("blocks/latest", () => ({ block: { header: { height: String(h += 4000) } } }))
    .on("/structs/struct/5-1", { Struct: { locationId: "2-1" } }).on("/structs/planet/2-1", { planetAttributes: { blockStartOreMine: "102000" } });
  const { paid } = await proofOf({ v: 1, kind: "mine", id: "5-1", start: 100000, range: 14000, prefix: "5-1MINE100000NONCE" }, 4);
  assert.equal(sha256Hex(`5-1MINE102000NONCE${paid.nonce}`).hex, paid.proof);
  net.on("/structs/planet/2-1", { planetAttributes: { blockStartOreMine: "0" } });
  await assert.rejects(proofOf({ v: 1, kind: "mine", id: "5-1", start: 100000, range: 14000, prefix: "5-1MINE100000NONCE" }, 4), /over/);
});

const b64 = (hex) => Buffer.from(hex, "hex").toString("base64");
const C1 = "a1".repeat(32), C2 = "b2".repeat(32);

test("from v0.24.0: a build is proved against the challenge the chain has now", async () => {
  net.reset(); player(); chain(); lands();
  let reads = 0;
  net.on("/structs/work/build/5-9", () => { reads++; return { category: "build", objectId: "5-9", status: reads < 2 ? "waiting" : "eligible", challenge: b64(reads < 3 ? C1 : C2), height: String(1000 + reads * 400), startHeight: "1000", workRange: "700", requiredBits: 12, work: "4096" }; });
  const { paid } = await proofOf({ v: 2, kind: "build", id: "5-9", start: 1000, range: 700 }, 12);
  const p = binaryProof(C2, paid.nonce); // the challenge changed under the first proof, so a new one was made
  assert.equal(p.hex, paid.proof); assert.ok(p.score <= limitFor(16));
});

const day = (over = {}, win = {}) => ({ window: { deadline: String(Math.floor(Date.now() / 1000) + 3600), work: "4096", height: "2000", ...win }, production: { kind: 1, required: 3, progress: 1, nextStep: 2, solvedToday: false, online: false, activationBlocker: "", submissionBlocker: "inactive", ...over } });

test("from v0.24.0: a day's step switches the machine on, then hands in its puzzle", async () => {
  net.reset(); player(); chain();
  let on = false; const kinds = [];
  net.on("/structs/production/struct/5-3", () => day(on ? { online: true, activationBlocker: "active", submissionBlocker: "", job: { startHeight: "2000", challenge: b64(C1), work: "4096" } } : {}));
  net.on("/cosmos/tx/v1beta1/txs", (u, o) => { if (o.method === "POST") { kinds.push(Buffer.from(JSON.parse(o.body).tx_bytes, "base64").toString("latin1").match(/Msg\w+/)[0]); on = true; return { tx_response: { code: 0, txhash: "AB" } }; } return { tx_response: { code: 0, height: "2001", events: [] } }; });
  const job = { v: 2, kind: "mine", id: "5-3", day: { solved: false } };
  const { paid } = await proofOf(job, 12);
  assert.deepEqual(kinds.map((k) => k.replace(/[^A-Za-z]/g, "")).map((k) => k.replace(/(Activate|Complete).*/, "$1")), ["MsgStructActivate", "MsgStructOreMinerComplete"]);
  assert.ok(binaryProof(C1, paid.nonce).score <= limitFor(4096)); assert.equal(job.day.step, 2);
});

test("from v0.24.0: the jobs a snapshot holds, and why one can't start", async () => {
  net.reset();
  const type = (id, name) => ({ id, type: name, passiveDraw: "500000" });
  const rig = (id, t, a = {}) => ({ Struct: { id, type: t, owner: "1-7" }, structAttributes: { isBuilt: true, ...a } });
  const S = { daily: true, at: Date.now(), height: 2000, types: { 14: type("14", "Ore Extractor"), 15: type("15", "Ore Refinery") }, planet: { Planet: { id: "2-1" } }, fleet: { Fleet: { id: "9-7", locationId: "2-1" } },
    structs: [rig("5-3", "14"), rig("5-4", "15"), rig("5-5", "15", { isBuilt: false })], player: { gridAttributes: { capacity: "600000", structsLoad: "50000" } } };
  net.on("/struct/5-3", day()).on("/struct/5-4", day({ kind: 2, required: 6, progress: 0, nextStep: 1, activationBlocker: "no_ore" })).on("/work/build/5-5", { status: "waiting", startHeight: "1990", workRange: "700" });
  const [build, mine, refine] = await findJobs(S);
  assert.equal(build.kind, "build"); assert.ok(easyAt(build, S) > S.at);
  assert.equal(mine.blocked, null); assert.equal(easyAt(mine, S), S.at); assert.deepEqual([mine.day.step, mine.day.of], [2, 3]);
  assert.match(refine.blocked, /no stored ore/);
  const tight = { ...S, jobs: null, player: { gridAttributes: { capacity: "600000", structsLoad: "200000" } } };
  assert.match((await findJobs(tight))[1].blocked, /needs 500 W/);
  net.on("/struct/5-3", day({ solvedToday: true, activationBlocker: "solved_today" }));
  const done = (await findJobs({ ...S, jobs: null }))[1];
  assert.ok(done.day.solved && !done.blocked && easyAt(done, S) > Date.now(), "it waits for the next day");
});

test("a job for the old rules stops when the network has moved to the new ones", async () => {
  net.reset(); player(); chain(); lands();
  net.on("blocks/latest", { block: { header: { height: "110000", time: new Date().toISOString() } } }).on("/node_info", { application_version: { version: "0.24.0" } })
    .on("/structs/struct/5-1", { structAttributes: { blockStartBuild: "100000" } });
  await assert.rejects(runJob({ v: 1, kind: "build", id: "5-1", start: 100000, range: 200, prefix: "5-1BUILD100000NONCE" }, core.loadAccount(), 4, () => {}), (e) => e.moved === true);
  assert.equal(net.sent.length, 0);
});

test("a pause in the chain is noticed, and does not stretch the block time", async () => {
  net.reset(); const now = Date.now(), at = (h) => ({ block: { header: { height: String(h), time: new Date(now - (5000 - h) * 1500 - (h < 4700 ? 3600000 : 0)).toISOString() } } });
  net.on("/blocks/", (u) => at(Number(u.split("/").pop()))).on("blocks/latest", at(5000));
  const was = core.CONFIG.blockSeconds; assert.equal(await core.measureBlockSeconds(), 1.5); core.CONFIG.blockSeconds = was;
  await core.height(); assert.equal(core.paused(), false);
  net.on("blocks/latest", { block: { header: { height: "5000", time: new Date(now - 400000).toISOString() } } });
  await core.height(); assert.equal(core.paused(), true);
  net.on("blocks/latest", { block: { header: { height: "5001", time: new Date().toISOString() } } });
  await core.height(); assert.equal(core.paused(), false);
});
