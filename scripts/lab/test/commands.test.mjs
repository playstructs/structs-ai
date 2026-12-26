import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { elsewhere } from "../src/chain/commands.js";
import { automaticJobs } from "../src/chain/autopilot.js";
import { priced, gasFee, feeLine } from "../src/chain/tx.js";

const msg = (name) => "/structs.structs.Msg" + name;
const copy = (name, p) => elsewhere(msg(name), p);
const offer = {
  substationId: "4-1", ownerId: "0-2", rate: { amount: "1", denom: "ualpha" }, rateCapacity: "1000000",
  capacityMinimum: "1000000", capacityMaximum: "10000000", durationMinimum: "5", durationMaximum: "100",
  providerCancellationPenalty: "0.25", consumerCancellationPenalty: "0.35", accessPolicy: 0,
};
const agreement = { providerId: "10-1", duration: "12", capacity: "3000000", ownerId: "0-2" };
const revoke = { address: "structs1qyqszqgpqyqszqgpqyqszqgpqyqszqgpkjwea5", priorityDenoms: ["uguild.0-8", "uguild.0-3"] };

test("copying a transaction preserves all economic options and the account that owns it", () => {
  const cli = copy("ProviderCreate", offer).cli;
  assert.match(cli, /--owner-id 0-2 --rate-capacity 1000000 .* -- 4-1 1ualpha open-market 0.25 0.35 1000000 10000000 5 100$/);
  assert.equal(copy("ProviderCreate", { ...offer, accessPolicy: "openMarket" }).cli, cli);
  assert.equal(copy("ProviderCreate", { ...offer, rate: null }), null);
  assert.match(copy("AgreementOpen", agreement).cli, /--owner-id 0-2 .* -- 10-1 12 3000000$/);
  assert.match(copy("ProviderDelete", { providerId: "10-1", batchSize: 2 }).cli, /--batch-size 2 /);
  assert.match(copy("AddressRevoke", revoke).cli, /--priority-denoms uguild.0-8,uguild.0-3 /);
  const infusion = { validatorAddress: "reactor", amount: { denom: "ualpha", amount: "9007199254740993" } };
  assert.match(copy("ReactorInfuse", { ...infusion, ownerId: "0-4" }).cli, /--owner-id 0-4 .* -- reactor 9007199254740993ualpha$/);
  assert.match(copy("ReactorInfuse", { ...infusion, delegatorAddress: "source" }).cli, /--delegator-address source /);
  assert.match(copy("AllocationCreate", { controller: "0-2", sourceObjectId: "1-2", power: "100" }).cli, /--allocation-type static --controller 0-2 /);
  assert.match(copy("PlanetExplore", { playerId: "1-5", name: "New Earth" }).cli, / -- 1-5 'New Earth'$/);
});

test("timed CLI copies never start above the chosen threshold", () => {
  for (const job of ["StructBuildComplete", "PlanetRaidComplete"]) {
    for (let startBits = 4; startBits <= 31; startBits++) {
      const { cli } = elsewhere(msg(job), { structId: "5-10", fleetId: "9-8" }, { startBits });
      assert.ok(cli.includes(` -D ${Math.floor(startBits / 4)} `));
    }
  }
});

test("only timed jobs use -D and the Lab offers no unsupported Desktop worker", () => {
  for (const job of ["StructOreMinerComplete", "StructOreRefineryComplete", "StructBuildComplete", "PlanetRaidComplete"]) {
    const { cli, mcp } = copy(job, { structId: "5-10", fleetId: "9-8" });
    assert.equal(mcp, null);
    assert.equal(cli.includes(" -D "), !job.includes("Ore"));
    assert.ok(cli.endsWith(job.startsWith("Planet") ? "-- 9-8" : "-- 5-10"));
  }
});

if (process.env.STRUCTSD_BIN) test("release CLI reconstructs the copied terms offline", () => {
  const generate = (name, payload) => {
    const line = copy(name, payload).cli.split(" ");
    // Replace only the network, local key and gas options. No node or key is used.
    const args = [...line.slice(1, line.indexOf("--from")), "--from", revoke.address, "--offline", "--account-number", "1", "--sequence", "2", "--generate-only", "--gas", "100000", ...line.slice(line.indexOf("--"))];
    return JSON.parse(execFileSync(process.env.STRUCTSD_BIN, args)).body.messages[0];
  };
  const provider = generate("ProviderCreate", offer);
  assert.equal(provider.ownerId, offer.ownerId);
  assert.equal(provider.rateCapacity, offer.rateCapacity);
  assert.deepEqual(provider.rate, offer.rate);
  assert.equal(provider.accessPolicy, "openMarket");
  assert.equal(provider.providerCancellationPenalty, "0.250000000000000000");
  assert.equal(generate("AgreementOpen", agreement).ownerId, "0-2");
  assert.equal(Number(generate("ProviderDelete", { providerId: "10-1", batchSize: 2 }).batchSize), 2);
  assert.deepEqual(generate("AddressRevoke", revoke).priorityDenoms, revoke.priorityDenoms);
});

test("off cancels a pending read and automatic work, leaving manual jobs alone", async () => {
  const auto = { auto: true, status: "running", job: { id: "5-2" } };
  const manual = { status: "running", job: { id: "5-1" } };
  const stopped = [];
  const controller = automaticJobs([auto, manual], (id) => stopped.push(id));
  let finish;
  const ready = () => true;
  const pending = controller.discover(() => new Promise((resolve) => { finish = resolve; }), ready);
  controller.cancel();
  finish([{ id: "5-3" }]);
  assert.equal(await pending, undefined);
  assert.equal(auto.job.aborted, true);
  assert.deepEqual(stopped, ["5-2"]);
  assert.equal(manual.job.aborted, undefined);
  assert.deepEqual(await controller.discover(async () => ["new"], ready), ["new"]);
  let on = true;
  assert.equal(await controller.discover(async () => { on = false; return ["late"]; }, () => on), undefined);
});

test("ordinary gas applies to any batch containing a priced message and rounds up exactly", () => {
  for (const name of ["VaultIBCTransfer", "GuildCreate", "ReactorRestart"]) assert.ok(priced(msg(name)));
  assert.equal(priced(msg("VaultSend")), false);
  const q = gasFee("0.2other,0.010000000000000001ualpha", 200);
  assert.equal(q.gas, "300");
  assert.equal(q.amount[0].amount, "4");
  assert.match(feeLine(q), /4 ualpha/);
  assert.equal(gasFee("", 100).amount[0].amount, "0");
  for (const input of [undefined, "0.1other", "unknown"]) assert.throws(() => gasFee(input, 100));
  assert.throws(() => gasFee("0ualpha", 0));
});
