// The transaction rules the shared parts sign by: the 40-message cap and how a batch is
// split, which codespace a code belongs to, and the IDs a transaction's events name.
import test from "node:test";
import assert from "node:assert/strict";
import { MSG_CAP_TX, chunk, codespaceFor, codespaceOf, codeLabel, eventObjects, createdIds } from "../src/chain/tx.js";

test("a transaction holds at most 40 messages", () => {
  assert.equal(MSG_CAP_TX, 40);
  const fifty = Array.from({ length: 50 }, (_, i) => i);
  const parts = chunk(fifty);
  assert.deepEqual(parts.map((p) => p.length), [40, 10]);
  assert.deepEqual(parts.flat(), fifty, "order is kept");
  assert.deepEqual(chunk(Array(40).fill(0)).map((p) => p.length), [40]);
  assert.deepEqual(chunk(Array(41).fill(0)).map((p) => p.length), [40, 1]);
  assert.deepEqual(chunk(Array(80).fill(0)).map((p) => p.length), [40, 40]);
  assert.deepEqual(chunk([]), []);
  assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
  assert.throws(() => chunk([1], 0));
});

test("each code is paired with its own codespace", () => {
  assert.equal(codespaceFor(2000), "structs-ante");
  assert.equal(codespaceFor(2040), "structs-ante");
  assert.equal(codespaceFor(2059), "structs-ante");
  assert.equal(codespaceFor(2060), null);
  assert.equal(codespaceFor(1100), "structs");
  assert.equal(codespaceFor(1999), "structs");
  assert.equal(codespaceFor(5), null);
  assert.equal(codeLabel(2040), "code 2040, codespace structs-ante");
  assert.equal(codeLabel(2040, "structs"), "code 2040, codespace structs-ante", "an ante code is never said with the module's codespace");
  assert.equal(codeLabel(1710, "structs"), "code 1710, codespace structs");
  assert.equal(codeLabel(5, "sdk"), "code 5, codespace sdk");
  assert.equal(codeLabel(7, "staking"), "code 7, codespace staking");
  assert.equal(codespaceOf("failed: codespace structs-ante code 2040"), "structs-ante");
  assert.equal(codespaceOf("message cap reached (2040)"), "structs-ante");
  assert.equal(codespaceOf("permission denied (1100)"), "structs");
});

test("created IDs are read from typed events", () => {
  const res = { events: [
    { type: "message", attributes: [{ key: "action", value: "/structs.structs.MsgSubstationCreate" }] },
    { type: "structs.structs.EventSubstation", attributes: [{ key: "substation", value: JSON.stringify({ id: "4-12", owner: "1-5" }) }] },
    { type: "structs.structs.EventAllocation", attributes: [{ key: "allocation", value: JSON.stringify({ id: "6-40", sourceObjectId: "3-1" }) }] },
    { type: "structs.structs.EventDelete", attributes: [{ key: "objectId", value: JSON.stringify("6-39") }] },
    { type: "structs.structs.EventSubstation", attributes: [{ key: "substation", value: JSON.stringify({ id: "4-12" }) }] },
  ] };
  assert.deepEqual(eventObjects(res).map((o) => `${o.kind}:${o.id}`), ["substation:4-12", "allocation:6-40", "delete:6-39"]);
  assert.deepEqual(createdIds(res, "substation"), ["4-12"]);
  assert.deepEqual(createdIds(res, "allocation"), ["6-40"]);
  // Older nodes base64-encode attribute values.
  const b64 = { events: [{ type: "structs.structs.EventStruct", attributes: [{ key: "c3RydWN0dXJl", value: Buffer.from(JSON.stringify({ id: "5-9" })).toString("base64") }] }] };
  assert.deepEqual(createdIds(b64, "struct"), ["5-9"]);
});
