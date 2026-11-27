// Checks the Lab's proof-of-work against Node's SHA-256 and the chain's rules as the docs state them
// (knowledge/mechanics/hashing.md). Run: npm test
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { sha256Hex, search, difficulty, ageFor, hashInput } from "../src/pow.js";

const node = (s) => createHash("sha256").update(s).digest("hex");
for (const s of ["", "abc", "5-1BUILD1NONCE42", "9-5@2-10RAID1300000NONCE7", "x".repeat(55), "y".repeat(56), "z".repeat(119)]) {
  assert.equal(sha256Hex(s).hex, node(s), `sha256 of ${s.length} bytes`);
}
// The docs' worked hash inputs.
assert.equal(hashInput.build("5-1", 1) + 42, "5-1BUILD1NONCE42");
assert.equal(hashInput.mine("14-5", 1283900) + 7, "14-5MINE1283900NONCE7");
assert.equal(hashInput.refine("15-5", 1290000) + 7, "15-5REFINE1290000NONCE7");
assert.equal(hashInput.raid("9-5", "2-10", 1300000) + 7, "9-5@2-10RAID1300000NONCE7");
// Difficulty: 64 while fresh, 1 once age reaches the range.
assert.equal(difficulty(1, 700), 64);
assert.equal(difficulty(200, 200), 1);
assert.equal(difficulty(14000, 14000), 1);
// The docs' time-to-D=3 table, in blocks of 6 s: mine ~17.2 h, refine ~33.7 h, refinery build ~57 min.
const hours = (b) => (b * 6) / 3600;
assert.ok(Math.abs(hours(ageFor(3, 14000)) - 17.2) < 0.1);
assert.ok(Math.abs(hours(ageFor(3, 28000)) - 33.7) < 0.1);
assert.ok(Math.abs(ageFor(3, 700) * 6 / 60 - 57) < 1);
// A found proof really clears its difficulty.
const r = search("5-758599BUILD3800494NONCE", 4, 0, 1, 5_000_000);
assert.ok(r.found);
assert.equal(node("5-758599BUILD3800494NONCE" + r.nonce), r.hex);
assert.ok(r.hex.startsWith("0000"));
console.log("pow: all checks pass");
