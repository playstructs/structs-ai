import test from "node:test";
import assert from "node:assert/strict";
import { ledgerPath, ledgerAmount, raidsOnPlayer, visitHistory } from "../src/chain/history.js";

const page = (data, height = "110") => ({ data, meta: { height }, success: true });
const row = (id, action, amount_p, direction = "credit", denom = "ualpha", block_height = "109") =>
  ({ id: String(id), action, amount_p, direction, denom, block_height });
const event = (seq, block_height = "108", category = "struct_attack") =>
  ({ seq: String(seq), planet_id: "2-3", time: "2026-12-24T01:10:00.000003Z", block_height, category });

test("Vault lists every movement and preserves fractional Alpha and exact base units", () => {
  assert.equal(ledgerPath("1-1", 1, 25), "/ledger/list/player/1-1/page/1?limit=25");
  assert.equal(ledgerAmount(row(1, "sent", "500000", "debit")), "0.5 g");
  assert.equal(ledgerAmount(row(2, "received", "1")), "1 µg");
  assert.equal(ledgerAmount(row(3, "sale", "18446744073709551615", "credit", "uguild.0-7")), "18,446,744,073,709,551,615 uguild.0-7");
  assert.equal(ledgerAmount(row(4, "refined", "1234567001")), "1,234.567001 g");
  assert.equal(ledgerAmount(row(5, "received", null)), "Unknown");
});

test("an outgoing raid and a vault transfer are neither an inbound raid nor a refinery payout", async () => {
  assert.match(raidsOnPlayer("1-1", 10), /role=planet_owner/);
  const log = await visitHistory(async (path) => {
    if (path.startsWith("/ledger/list/player/")) return page([row(1, "received", "1000000"), row(2, "genesis", "0", "credit", "ualpha", "0")]);
    if (path.includes("role=planet_owner")) return page([]);
    return page([event(1, "107", "raid_status")]);
  }, "1-1", 100);
  assert.equal(log.raided, false);
  assert.equal(log.refined, 0n);
  assert.equal(log.events[0].category, "raid_status");
});

test("a split block drains in ascending order. The saved height excludes later indexed events", async () => {
  const calls = [];
  const log = await visitHistory(async (path) => {
    calls.push(path);
    assert.match(path, /include_meta=1/);
    if (path.startsWith("/ledger/list/player/")) return page([
      row(1, "refined", "1000000"), row(2, "refined", "1", "debit", "ore"), row(3, "mined", "1", "credit", "ore"),
      row(4, "forfeited", "0", "debit", "ore"), row(5, "refined", "5000000", "credit", "ualpha", "100"),
    ]);
    assert.match(path, /since_height=100/);
    assert.match(path, /order=asc/);
    if (path.includes("role=planet_owner")) return page([event(1, "101", "raid_status")], "112");
    return page(path.includes("/page/1?") ? Array.from({ length: 200 }, (_, i) => event(i)) : [event(200), event(201, "111")], "112");
  }, "1-1", 100);
  assert.equal(calls.length, 4);
  assert.equal(log.height, 110);
  assert.equal(log.count, 201);
  assert.equal(log.events.length, 15);
  assert.equal(log.events.at(-1).seq, "200");
  assert.equal(log.refined, 1000000n);
  assert.equal(log.mined, 1);
  assert.equal(log.raided, true);
  assert.equal(log.forfeited, 0);
});

test("overlapping ledger pages count a movement once and exclude new arrivals", async () => {
  const log = await visitHistory(async (path) => {
    if (!path.startsWith("/ledger/")) return page([]);
    if (path.includes("/page/1?")) return page(Array.from({ length: 200 }, (_, i) => row(i, "refined", "1")));
    return page([row(199, "refined", "1"), row(200, "refined", "1")], "111");
  }, "1-1", 100);
  assert.equal(log.refined, 201n);
});

test("initial visit starts at the guild height. Failed reads or partial pages yield no checkpoint", async () => {
  assert.deepEqual(await visitHistory(async () => page([]), "1-1"), { height: 110 });
  await assert.rejects(visitHistory(async () => page([], "95"), "1-1", 100));
  await assert.rejects(visitHistory(async () => page([], null), "1-1", 100));
  await assert.rejects(visitHistory(async (path) => {
    if (path.includes("/page/2?")) return { success: false };
    if (path.includes("/planet-activity/") && !path.includes("role=")) return page(Array.from({ length: 200 }, (_, i) => event(i)));
    return page([]);
  }, "1-1", 100));
});
