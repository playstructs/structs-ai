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
import { search, searchBinary, binaryProof, limitFor } from "../../src/pow.js";

core.CONFIG.blockSeconds = 0.0001; // a wait for blocks takes no real time
// The hashing worker, on this thread.
globalThis.Worker = class {
  postMessage(d) { this.d = d; queueMicrotask(() => { for (let at = d.start; this.d;) { const r = d.challenge ? searchBinary(d.challenge, d.limit, at, d.stride, 5000) : search(d.prefix, d.target, at, d.stride, 5000); if (r.found) { this.onmessage?.({ data: { type: "found", ...r } }); return; } at = r.next; } }); }
  terminate() { this.d = null; this.onmessage = null; }
};
const [me] = await (await core.walletFromWords(PHRASE)).getAccounts();
const player = () => { core.saveAccount({ mnemonic: PHRASE, address: me.address, playerId: "1-7", guildId: "0-1" }); return core.loadAccount(); };
const nodeInfo = { application_version: { version: "0.24.0" }, default_node_info: { network: core.CONFIG.chainId } };
const chain = () => net.on("/node_info", nodeInfo).on("/auth/v1beta1/accounts/", { account: { sequence: "3", account_number: "9" } }).on("/simulate", { gas_info: { gas_used: "100" } });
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

const b64 = (hex) => Buffer.from(hex, "hex").toString("base64");
const C1 = "a1".repeat(32), C2 = "b2".repeat(32);

test("a build is proved against the challenge the chain has now", async () => {
  net.reset(); player(); chain(); lands();
  power();
  let reads = 0;
  net.on("/structs/work/build/5-9", () => { reads++; return { category: "build", objectId: "5-9", proofVersion: 1, firstLegalHeight: "1500", status: reads < 2 ? "waiting" : "eligible", challenge: b64(reads < 3 ? C1 : C2), height: reads < 2 ? "1400" : "2000", startHeight: "1000", workRange: "700", requiredBits: 4, work: "16", limit: String(limitFor(16)) }; });
  const { paid } = await proofOf({ v: 2, kind: "build", id: "5-9", start: 1000, range: 700 }, 12);
  const p = binaryProof(C2, paid.nonce); // the challenge changed under the first proof, so a new one was made
  assert.equal(p.hex, paid.proof); assert.ok(p.score <= limitFor(16));
});

const raidJob = () => ({ v: 2, kind: "raid", id: "9-2", target: "2-8", start: 1975, range: 25 });
const raidWork = (height, bits, challenge = C1) => ({
  category: "raid", objectId: "9-2", planetId: "2-8", proofVersion: 1, status: "eligible", challenge: b64(challenge),
  height: String(height), startHeight: "1975", firstLegalHeight: "1993", workRange: "25",
  requiredBits: bits, work: String(2 ** bits), limit: String(limitFor(2 ** bits)),
});

test("a falling raid target accepts the worker's best progress after a final live check", { timeout: 2000 }, async (t) => {
  net.reset(); player(); chain(); lands(); power();
  let reads = 0, starts = 0;
  net.on("/structs/work/raid/9-2", () => ++reads === 1 ? raidWork(1993, 30) : raidWork(2000, 4));
  const sample = searchBinary(C1, limitFor(16), 0, 1, 5000);
  assert.ok(sample.best >= 4 && sample.best < 30);
  t.mock.method(Worker.prototype, "postMessage", function (msg) {
    starts++;
    assert.equal(msg.limit, limitFor(2 ** 30));
    this.onmessage({ data: { ...sample, type: "progress" } }); // never sends "found"
  });
  const { paid } = await proofOf(raidJob(), 31);
  assert.equal(starts, 1);
  assert.equal(reads, 3);
  assert.equal(paid.proof, sample.bestHex);
  assert.equal(paid.nonce, String(sample.bestNonce));
  assert.equal(net.sent.length, 1);
});

test("a changing challenge retires the old worker and a malformed refresh cannot authorize a send", { timeout: 2000 }, async (t) => {
  const post = Worker.prototype.postMessage, starts = [];
  t.mock.method(Worker.prototype, "postMessage", function (msg) {
    starts.push(msg.challenge);
    if (msg.challenge === C2) return post.call(this, msg);
    this.onmessage({ data: { ...searchBinary(C1, limitFor(16), 0, 1, 5000), type: "progress" } });
  });
  net.reset(); player(); chain(); lands(); power();
  let reads = 0;
  net.on("/structs/work/raid/9-2", () => ++reads === 1 ? raidWork(1993, 30) : raidWork(2000, 4, C2));
  const { paid } = await proofOf(raidJob(), 31);
  assert.deepEqual(starts, [C1, C2]);
  assert.equal(paid.proof, binaryProof(C2, paid.nonce).hex);
  reads = 0;
  net.on("/structs/work/raid/9-2", () => ++reads === 1 ? raidWork(1993, 30) : { ...raidWork(2000, 4), limit: "123" });
  await assert.rejects(proofOf(raidJob(), 31), /verify this proof target/);
  assert.equal(net.sent.length, 1);
});

test("the final power read can still prevent submission after the target relaxes", { timeout: 2000 }, async (t) => {
  net.reset(); player(); chain(); lands(); power();
  let reads = 0;
  net.on("/structs/work/raid/9-2", () => ++reads === 1 ? raidWork(1993, 30) : raidWork(2000, 4));
  t.mock.method(Worker.prototype, "postMessage", function () {
    this.onmessage({ data: { ...searchBinary(C1, limitFor(16), 0, 1, 5000), type: "progress" } });
  });
  await assert.rejects(runJob(raidJob(), core.loadAccount(), 31, (r) => {
    if (r.phase === "found") power({ supply: "0" });
  }), /exceeds your capacity/);
  assert.equal(net.sent.length, 0);
});

test("invalid bit ceilings cannot put a timed job into a permanent wait", async () => {
  for (const bits of [1, 3, 4.5, 32, NaN]) await assert.rejects(proofOf(raidJob(), bits), /whole number of bits/);
});

const deadline = String(Math.floor(Date.now() / 1000) + 3600);
const day = (over = {}, win = {}) => ({
  window: { chainId: core.CONFIG.chainId, version: 1, day: "300", deadline, limit: String(limitFor(4096)), work: "4096", height: "2000", ...win },
  production: { playerId: "1-7", planetId: "2-1", structId: "5-3", attempt: "1", kind: 1, required: 3, progress: 1, nextStep: 2,
    solvedToday: false, online: false, hasOre: true, activationBlocker: "", submissionBlocker: "inactive", ...over },
});
const rigType = { id: "14", type: "Ore Extractor", passiveDraw: "500000", activateCharge: "2" };
const step = () => ({ v: 2, kind: "mine", id: "5-3", type: rigType, day: { solved: false } });
const active = (over = {}) => day({ online: true, activationBlocker: "active", submissionBlocker: "", attempt: "2", firstLegalHeight: "2000",
  job: { day: "300", version: 1, startHeight: "1999", step: 2, challenge: b64(C1), work: "4096" }, ...over });
function power({ supply = "600000", raw = "1000000", share = "0", draw = "100000", load = "0", lastAction = "1998", complete = true } = {}) {
  const player = { Player: { id: "1-7", planetId: "2-1", substationId: "4-1" }, gridAttributes: { capacity: raw, structsLoad: draw, load, lastAction } };
  net.on("/structs/player/1-7", player)
    .on("/structs/owner/1-7/reactor-diversity", { stored: { ownerId: "1-7" }, storedCapacity: raw, usablePrimaryCapacity: supply, infusionInventoryComplete: complete })
    .on("/structs/substation/4-1", { Substation: { id: "4-1" }, gridAttributes: { connectionCapacity: share } })
    .on("blocks/latest", { block: { header: { height: "2000" } } })
    .on("/structs/production/window", { window: day().window });
}
test("power reads use verified primary capacity, one substation share and exact signed headroom", async () => {
  net.reset(); power({ supply: "0", share: "300000" });
  const p = await core.readPlayerPower("1-7");
  assert.deepEqual([p.capacity, p.margin, p.charge], [300000, 200000, 2]);
  power({ supply: "9007199254740992", draw: "9007199254740993" });
  assert.equal((await core.readPlayerPower("1-7")).margin, -1);
  power({ complete: false });
  await assert.rejects(core.readPlayerPower("1-7"), /incomplete/);
  power(); net.on("/structs/production/window", { window: day({}, { height: "2001" }).window });
  await assert.rejects(core.readPlayerPower("1-7", 2000), /crossed a block/);
  assert.equal((await core.readPlayerPower("1-7")).height, 2001);
});
test("an unavailable or incompatible network version pauses work even after a verified read", async () => {
  net.reset(); player(); chain(); power(); net.on("/structs/production/struct/", active());
  assert.ok(core.supportedVersion(await core.netVersion(true)));
  for (const answer of [HTML(502), {}, { ...nodeInfo, application_version: { version: "0.25.0" } }]) {
    net.on("/node_info", answer instanceof Response ? () => HTML(502) : answer);
    await assert.rejects(proofOf(step(), 12), /Could not verify/);
    assert.ok(!core.supportedVersion(await core.netVersion()));
  }
  assert.deepEqual(await findJobs({ workReady: false }), []);
  assert.equal(net.sent.length, 0);
});

test("a day's step switches the machine on, then hands in its puzzle", async () => {
  net.reset(); player(); chain();
  let on = false; const kinds = [];
  power();
  net.on("/structs/production/struct/5-3", () => on ? active() : day());
  net.on("/cosmos/tx/v1beta1/txs", (u, o) => { if (o.method === "POST") { kinds.push(Buffer.from(JSON.parse(o.body).tx_bytes, "base64").toString("latin1").match(/Msg\w+/)[0]); on = true; return { tx_response: { code: 0, txhash: "AB" } }; } return { tx_response: { code: 0, height: "2001", events: [] } }; });
  const job = step();
  const { paid } = await proofOf(job, 12);
  assert.deepEqual(kinds.map((k) => k.replace(/[^A-Za-z]/g, "")).map((k) => k.replace(/(Activate|Complete).*/, "$1")), ["MsgStructActivate", "MsgStructOreMinerComplete"]);
  assert.ok(binaryProof(C1, paid.nonce).score <= limitFor(4096)); assert.equal(job.day.step, 2);
});

test("a machine checks activation cost, charge and every submission blocker before spending work", async () => {
  net.reset(); player(); chain(); power();
  for (const blocker of ["no_ore", "invalid_challenge", "inactive", "unrecognized"]) {
    net.on("/structs/production/struct/", active({ submissionBlocker: blocker }));
    await assert.rejects(proofOf(step(), 12), (e) => !!e.blocked);
  }
  net.on("/structs/production/struct/", day({ activationBlocker: "invalid_location" }));
  await assert.rejects(proofOf(step(), 12), /home planet/);
  net.on("/structs/production/struct/", day());
  power({ supply: "300000" });
  await assert.rejects(proofOf(step(), 12), /needs 500 W/);
  power({ lastAction: "1999" });
  await assert.rejects(proofOf(step(), 12), /2 charge/);
  assert.equal(net.sent.length, 0);
});
test("a raid only blocks hand-in, and repeated checks use one valid proof", async () => {
  net.reset(); player(); chain(); lands(); power();
  let reads = 0, hashes = 0;
  net.on("/structs/production/struct/", () => active(++reads <= 3 ? { underRaid: true, submissionBlocker: "under_raid" } : {}));
  const solve = () => runJob(step(), core.loadAccount(), 12, (r) => { if (r.phase === "found") hashes++; });
  await assert.rejects(solve(), /under raid/);
  await assert.rejects(solve(), /under raid/);
  assert.equal(net.sent.length, 0);
  await solve();
  assert.equal(hashes, 1);
  assert.equal(net.sent.length, 1);
});
test("after hashing, a changed attempt, depleted ore, solved day or replacement challenge stops hand-in", async () => {
  net.reset(); player(); chain(); power();
  let attempts = 10;
  for (const changes of [{ attempt: "99" }, { submissionBlocker: "no_ore" }, { solvedToday: true }, { job: { ...active().production.job, challenge: b64(C2) } }]) {
    const attempt = String(++attempts);
    let reads = 0;
    net.on("/structs/production/struct/", () => active({ attempt, ...(++reads === 1 ? {} : changes) }));
    await assert.rejects(proofOf(step(), 12), (e) => !!e.blocked);
    assert.equal(reads, 2);
  }
  assert.equal(net.sent.length, 0);
});

test("the same activation-block proof can land in the first legal block", async () => {
  net.reset(); player(); chain(); lands(); power();
  const view = active({ attempt: "41", firstLegalHeight: "2001", submissionBlocker: "activation_block" });
  view.production.job.startHeight = "2000";
  net.on("/structs/production/struct/", () => view);
  let hashes = 0;
  const solve = () => runJob(step(), core.loadAccount(), 12, (r) => { if (r.phase === "found") hashes++; });
  await assert.rejects(solve(), /block after activation/);
  assert.equal(net.sent.length, 0);
  view.production.submissionBlocker = "";
  view.window.height = "2001";
  net.on("blocks/latest", { block: { header: { height: "2001" } } }).on("/structs/production/window", { window: view.window });
  await solve();
  assert.equal(hashes, 1);
  assert.equal(net.sent.length, 1);
});
test("a lost version check or a change in supply after hashing stops hand-in", async () => {
  net.reset(); player(); chain(); power();
  net.on("/structs/production/struct/", active({ attempt: "42" }));
  await assert.rejects(runJob(step(), core.loadAccount(), 12, ({ phase }) => {
    if (phase === "found") net.on("/node_info", {});
  }), /Could not verify/);
  chain();
  net.on("/structs/production/struct/", active({ attempt: "43" }));
  await assert.rejects(runJob(step(), core.loadAccount(), 12, ({ phase }) => {
    if (phase === "found") power({ supply: "0" });
  }), /exceeds your capacity/);
  assert.equal(net.sent.length, 0);
});

test("the jobs a snapshot holds, and why one can't start", async () => {
  net.reset();
  const type = (id, name) => ({ id, type: name, passiveDraw: "500000", activateCharge: "2" });
  const rig = (id, t, a = {}) => ({ Struct: { id, type: t, owner: "1-7" }, structAttributes: { isBuilt: true, ...a } });
  const S = { daily: true, workReady: true, effectivePower: { margin: 550000, charge: 3 }, at: Date.now(), height: 2000, types: { 14: type("14", "Ore Extractor"), 15: type("15", "Ore Refinery") }, planet: { Planet: { id: "2-1" } }, fleet: { Fleet: { id: "9-7", locationId: "2-1" } },
    structs: [rig("5-3", "14"), rig("5-4", "15"), rig("5-5", "15", { isBuilt: false })], player: { Player: { id: "1-7" }, gridAttributes: { capacity: "600000", structsLoad: "50000" } } };
  net.on("/struct/5-3", day()).on("/struct/5-4", day({ kind: 2, structId: "5-4", required: 6, progress: 0, nextStep: 1, activationBlocker: "no_ore" })).on("/work/build/5-5", { status: "waiting", startHeight: "1990", workRange: "700" });
  const [build, mine, refine] = await findJobs(S);
  assert.equal(build.kind, "build"); assert.ok(easyAt(build, S) > S.at);
  assert.equal(mine.blocked, null); assert.equal(easyAt(mine, S), S.at); assert.deepEqual([mine.day.step, mine.day.of], [2, 3]);
  assert.match(refine.blocked, /no stored ore/);
  const tight = { ...S, jobs: null, effectivePower: { margin: 400000, charge: 3 } };
  assert.match((await findJobs(tight))[1].blocked, /needs 500 W/);
  net.on("/struct/5-4", day({ kind: 2, structId: "5-4", required: 6 }));
  const [, deferred, first] = await findJobs({ ...S, jobs: null });
  assert.equal(first.blocked, null);
  assert.match(deferred.blocked, /needs 500 W/);
  assert.match((await findJobs({ ...S, jobs: null, effectivePower: { margin: 1200000, charge: 3 } }))[1].blocked, /needs 2 charge/);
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

import { fieldText, fieldValue, ambitChoices } from "../../src/chain/form.js";
import { sheetLines } from "../../src/ui/sign.js";
import { AuthInfo } from "cosmjs-types/cosmos/tx/v1beta1/tx";

test("message fields round-trip exact SDK coins and allow a depot import with no ambit", async () => {
  const account = player();
  const { registry } = await core.signer();
  const coin = { denom: "uguild.0-2", amount: "9007199254740993" };
  for (const [name, key, value] of [
    ["VaultSend", "amount", [{ denom: "ualpha", amount: "25" }, coin]],
    ["VaultIBCTransfer", "amount", coin], ["ProviderCreate", "rate", coin],
  ]) {
    const url = "/structs.structs.Msg" + name, spec = core.schemas[url][key];
    const input = fieldValue(spec, fieldText(spec, value));
    const msg = core.buildMsg(url, { [key]: input }, account);
    assert.deepEqual(msg.value[key], value);
    assert.deepEqual(registry.decode(registry.encodeAsAny(msg))[key], value);
    assert.throws(() => fieldValue(spec, "0.01ualpha"));
  }
  const url = "/structs.structs.MsgFleetDepotBuy";
  const choices = ambitChoices(url, core.AMBITS);
  assert.equal(choices.none, 0);
  assert.equal(ambitChoices("/structs.structs.MsgStructMove", core.AMBITS).none, undefined);
  const msg = core.buildMsg(url, { deliveryMode: "depot", slot: "0", recipientDepotId: "21-2",
    operatingAmbit: fieldValue(core.schemas[url].operatingAmbit, String(choices.none)), quantity: "2" }, account);
  const decoded = registry.decode(registry.encodeAsAny(msg));
  assert.equal(decoded.operatingAmbit, 0);
  assert.equal(String(decoded.slot), "0");
  assert.equal(decoded.deliveryMode, "depot");
});

test("a preview has a signer slot but never invokes the wallet signature or broadcast", async (t) => {
  net.reset(); const account = player(); chain();
  const { DirectSecp256k1HdWallet, TxRaw, fromBase64 } = await core.signer();
  const spy = t.mock.method(DirectSecp256k1HdWallet.prototype, "signDirect", () => { throw new Error("Unapproved signature"); });
  let tx;
  net.on("/simulate", (_, o) => {
    tx = TxRaw.decode(fromBase64(JSON.parse(o.body).tx_bytes));
    return { gas_info: { gas_used: "12345" } };
  });
  assert.equal(await core.simulate(account, infuse()), 12345);
  assert.equal(spy.mock.callCount(), 0);
  assert.equal(net.sent.length, 0);
  assert.equal(tx.signatures.length, 1);
  assert.deepEqual([...tx.signatures[0]], Array(64).fill(0));
  assert.equal(String(AuthInfo.decode(tx.authInfoBytes).signerInfos[0].sequence), "3");
});

test("a priced batch uses the exact displayed fee and refuses an unknown price before signing", async (t) => {
  net.reset(); const account = player(); chain(); lands();
  const { DirectSecp256k1HdWallet, TxRaw, fromBase64 } = await core.signer();
  const spy = t.mock.method(DirectSecp256k1HdWallet.prototype, "signDirect");
  const tx = [infuse(), core.buildMsg("/structs.structs.MsgVaultIBCTransfer", { amount: { denom: "ualpha", amount: "3" } }, account)];
  await signAndSend({ msgs: tx, dec: screen().dec });
  assert.equal(spy.mock.callCount(), 0);
  assert.equal(net.sent.length, 0);
  await assert.rejects(core.broadcastNow(account, tx), /fee/);
  net.on("/node/v1beta1/config", { minimum_gas_price: "0.010ualpha" });
  const feeChecks = [];
  net.on("/simulate", (_, o) => {
    const raw = TxRaw.decode(fromBase64(JSON.parse(o.body).tx_bytes));
    const quoted = AuthInfo.decode(raw.authInfoBytes).fee.amount[0].amount;
    feeChecks.push(quoted);
    return quoted === "0" ? { gas_info: { gas_used: "100" } } : { code: 5, message: "insufficient funds for fees" };
  });
  await signAndSend({ msgs: tx, dec: screen().dec });
  assert.deepEqual(feeChecks, ["0", "2"]);
  assert.equal(spy.mock.callCount(), 0);
  assert.equal(net.sent.length, 0);
  chain();
  let sent;
  net.on("/cosmos/tx/v1beta1/txs", (_, o) => {
    if (o.body) sent = TxRaw.decode(fromBase64(JSON.parse(o.body).tx_bytes));
    return { tx_response: { code: 0, height: "500", txhash: "AB12", events: [] } };
  });
  const lines = sheetLines({ typeUrls: tx.map((m) => m.typeUrl), fee: (await core.simulateFull(account, tx)).fee });
  assert.match(lines.join(" "), /2 ualpha .*gas limit 150/);
  assert.equal((await signAndSend({ msgs: tx, dec: screen().dec })).stage, "block");
  assert.equal(spy.mock.callCount(), 1);
  const fee = AuthInfo.decode(sent.authInfoBytes).fee;
  assert.equal(String(fee.gasLimit), "150");
  assert.deepEqual(fee.amount, [{ amount: "2", denom: "ualpha" }]);
});

test("a stopped job cannot sign from the queue or broadcast after an in-flight signature", async (t) => {
  net.reset(); const account = player(); chain(); lands();
  const { DirectSecp256k1HdWallet } = await core.signer();
  let cancelled = false;
  const check = () => { if (cancelled) throw new Error("Stopped."); };
  const sign = DirectSecp256k1HdWallet.prototype.signDirect;
  const spy = t.mock.method(DirectSecp256k1HdWallet.prototype, "signDirect", async function (...args) {
    const result = await sign.apply(this, args);
    cancelled = true;
    return result;
  });
  const release = await core.hold();
  const pending = core.broadcast(account, infuse(), { check });
  cancelled = true;
  release();
  await assert.rejects(pending, /Stopped/);
  assert.equal(spy.mock.callCount(), 0);
  cancelled = false;
  await assert.rejects(core.broadcast(account, infuse(), { check }), /Stopped/);
  assert.equal(spy.mock.callCount(), 1);
  assert.equal(net.sent.length, 0);
});

test("block time reports a fresh median, a dated cached sample or the fallback", async (t) => {
  net.reset();
  const key = "structs-lab-blocktime-v2", now = Date.UTC(2026, 11, 25, 23, 10);
  t.mock.method(Date, "now", () => now);
  localStorage.setItem(key, "{"); // broken storage must not prevent a live sample
  const times = { latest: 0, 4600: 610000, 4200: 1234000, 3800: 2034000 };
  net.on("/blocks/", (u) => {
    const id = u.split("/").pop();
    return { block: { header: { height: id === "latest" ? "5000" : id, time: new Date(now - times[id]).toISOString() } } };
  });
  assert.equal(await core.measureBlockSeconds(), 1.56);
  assert.match(core.blockTimeLabel(), /1\.56 s per block .*median of three 400-block averages .*sample from 2026-12-25 23:10 UTC/);
  assert.doesNotMatch(core.blockTimeLabel(), /cached|fallback/);
  net.reset();
  assert.equal(await core.measureBlockSeconds(), 1.56);
  assert.match(core.blockTimeLabel(), /cached sample from 2026-12-25 23:10 UTC/);
  for (const c of [{ at: now - 86400000, s: 1.56 }, { at: now + 1, s: 1.56 }, { at: now, s: 0 }]) {
    localStorage.setItem(key, JSON.stringify(c));
    assert.equal(await core.measureBlockSeconds(), 1.5);
    assert.equal(core.blockTimeLabel(), "1.5 s per block · fallback estimate");
  }
  localStorage.removeItem(key);
});
