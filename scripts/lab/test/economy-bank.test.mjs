import test from "node:test";
import assert from "node:assert/strict";
import { toUnits, tradeQuote, unitsText } from "../src/chain/bank.js";
import { net } from "./browser/env.js";
import { tool, nodes } from "./browser/economy.js";

const max = (1n << 64n) - 1n;
test("the public bank rejects amounts outside the event limits and pools without a price", () => {
  const bank = { supply: max, collateral: max, inFee: "0", outFee: "0" };
  assert.equal(toUnits(unitsText(max)), max);
  for (const v of ["1,2", "4.0000001", "1e7", "."]) assert.equal(toUnits(v), null);
  assert.equal(tradeQuote("out", max, bank).output, max);
  assert.match(tradeQuote("out", max + 1n, bank).issue, /limit/);
  assert.match(tradeQuote("in", 1n, bank).issue, /supply limit/);
  assert.match(tradeQuote("out", max, { ...bank, collateral: max + 1n, outFee: "0.99" }).issue, /before fees/);
  assert.equal(tradeQuote("out", 1n, { ...bank, collateral: 2n * max }).output, 2n);
  assert.match(tradeQuote("out", 2n, { ...bank, supply: 1n }).issue, /Only 0.000001/);
  for (const inFee of [null, "", "1.0", "-0.1", "0.0000000000000000001"]) {
    assert.match(tradeQuote("in", 1n, { ...bank, inFee }).issue, /verify/);
  }
  for (const way of ["in", "out"]) {
    assert.match(tradeQuote(way, 1n, { ...bank, supply: 0n }).issue, /needs/);
    assert.match(tradeQuote(way, 1n, { ...bank, supply: null }).issue, /unknown/);
  }
});

const windowAt = (height) => ({ window: { height, chainId: "structstestnet-111" } });
const coin = (amount, denom = "ualpha") => ({ amount, denom });
const page2 = "&pagination.key=%2B%2F%3D", more = { pagination: { next_key: "+/=" } };
const banks = "/structs/guild_bank_collateral_address", infusions = "/structs/infusion", guilds = "/structs/guild?";
function pools() {
  net.reset();
  net.on("/structs/production/window", windowAt("500"))
    .on(banks, { internalAddressAssociation: [{ objectId: "0-2", address: "empty" }], ...more })
    .on(banks + "?pagination.limit=1000" + page2, { internalAddressAssociation: [{ objectId: "0-8", address: "pool" }] })
    .on("/spendable_balances/empty/by_denom?denom=ualpha", { balance: coin("1") })
    .on("/spendable_balances/pool/by_denom?denom=ualpha", { balance: coin("6101000000") })
    .on("/supply/by_denom?denom=ualpha", { amount: coin("9007199254740993") })
    .on("/staking/v1beta1/pool", { pool: { bonded_tokens: "5", not_bonded_tokens: "1" } })
    .on(infusions, { Infusion: [{ destinationType: "reactor", fuel: "5" }], ...more })
    .on(infusions + "?pagination.limit=1000" + page2, { Infusion: [{ destinationType: "struct", fuel: "27" }] });
}

test("Alpha accounting uses every page, keeps residual balances distinct from spendable coins and retries a crossed block", async () => {
  pools();
  const heights = ["499", "500", "500"];
  let reads = 0;
  net.on("/structs/production/window", () => windowAt(heights.shift()))
    .on("/supply/by_denom?denom=ualpha", () => ({ amount: coin(++reads === 1 ? "12500000000" : "9007199254740993") }));
  const { textContent } = await tool("supply");
  assert.equal(reads, 2);
  assert.match(textContent, /9,007,199,254\.740993/);
  assert.ok(textContent.includes(unitsText(9007199254740993n - 6101000001n - 6n)));
  assert.match(textContent, /At block500.*Other balances.*6,101\.000001.*0\.000027 Alpha/);
  assert.doesNotMatch(textContent, /free to spend/i);
});

test("a missing coin, repeated page, negative residual or continuously moving height suppresses supply totals", async () => {
  for (const [path, reply] of [
    ["/spendable_balances/pool", { balance: { denom: "ualpha" } }],
    ["/spendable_balances/pool", { balance: coin("1", "other") }],
    [infusions, { Infusion: [], ...more }],
    ["/supply/by_denom?denom=ualpha", { amount: coin("1") }],
    ["/structs/production/window", (() => { let n = 50; return () => windowAt(++n); })()],
  ]) {
    pools();
    net.on(path, reply);
    assert.match((await tool("supply")).textContent, /Could not verify/, path);
  }
});

test("the docs show pools with no supply and quote a tiny trade down to the last base unit", async () => {
  pools();
  const guild = (id) => ({ id, bankConvertInFee: "0", bankConvertOutFee: "0" });
  net.on(guilds, { Guild: [guild("0-2")], ...more })
    .on(guilds + "pagination.limit=1000" + page2, { Guild: [guild("0-8")] })
    .on("/supply/by_denom?denom=uguild.0-2", { amount: coin("0", "uguild.0-2") })
    .on("/supply/by_denom?denom=uguild.0-8", { amount: coin("1000000", "uguild.0-8") });
  const body = await tool("bank");
  assert.match(body.textContent, /No supply.*block 500.*You get0.001639 tokens/);
  const input = nodes(body).find((n) => n.tag === "input");
  input.value = "0.0000009";
  input.fire("input");
  assert.match(body.textContent, /six decimal places/);
  assert.doesNotMatch(body.textContent, /You get/);
  input.value = "0.000001";
  input.fire("input");
  assert.match(body.textContent, /pays zero/);
  const zero = await tool("bank", { player: { Player: { guildId: "0-2" } } });
  assert.match(zero.textContent, /needs both/);
  assert.doesNotMatch(zero.textContent, /You get/);
  net.on("/supply/by_denom?denom=uguild.0-2", {});
  assert.match((await tool("bank")).textContent, /Could not verify/);
});
