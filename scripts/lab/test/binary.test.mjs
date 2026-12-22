// The proofs structsd takes from v0.24.0 on, checked against numbers printed by the chain's own code
// (TimedTarget, FirstLegalHeight, RaidRange and WorkDigest in x/structs/types) and its wire vectors.
import test from "node:test";
import assert from "node:assert/strict";
import { timedBits, ageForBits, raidRange, limitFor, binaryProof, searchBinary, OPENING_BITS } from "../src/pow.js";

// range → [age, bits]
const TIMED = {"2": [[0, 256], [1, 256], [2, 4], [3, 4], [10, 4], [50, 4], [119, 4], [120, 4], [300, 4], [1999, 4], [14000, 4]], "120": [[0, 256], [1, 256], [2, 220], [3, 199], [10, 135], [50, 51], [119, 5], [120, 4], [300, 4], [1999, 4], [14000, 4]], "160": [[0, 256], [1, 256], [2, 222], [3, 202], [10, 142], [50, 62], [119, 19], [120, 19], [300, 4], [1999, 4], [14000, 4]], "225": [[0, 256], [1, 256], [2, 224], [3, 205], [10, 149], [50, 74], [119, 34], [120, 34], [300, 4], [1999, 4], [14000, 4]], "700": [[0, 256], [1, 256], [2, 230], [3, 214], [10, 168], [50, 106], [119, 73], [120, 72], [300, 37], [1999, 4], [14000, 4]], "2500": [[0, 256], [1, 256], [2, 234], [3, 221], [10, 182], [50, 130], [119, 103], [120, 102], [300, 73], [1999, 12], [14000, 4]], "14400": [[0, 256], [1, 256], [2, 238], [3, 228], [10, 196], [50, 154], [119, 131], [120, 130], [300, 106], [1999, 56], [14000, 5]], "30000": [[0, 256], [1, 256], [2, 240], [3, 230], [10, 200], [50, 161], [119, 140], [120, 139], [300, 117], [1999, 71], [14000, 23]]};
// range → the first age a proof is taken at
const OPENS = {"2": 2, "120": 72, "160": 93, "225": 126, "700": 347, "2500": 1082, "14400": 5163, "30000": 9941};
const RAID = [[0, 0], [25, 25], [26, 25], [100, 81], [225, 175], [226, 176], [900, 850]];
const DIGEST = [["00070e151c232a31383f464d545b626970777e858c939aa1a8afb6bdc4cbd2d9", "0", "248ef2974459ec29cf699647e00e2b857f30552caf3bc9c934836eb31c6ab183"], ["00070e151c232a31383f464d545b626970777e858c939aa1a8afb6bdc4cbd2d9", "1", "3cb42edda1679a85b355879b29f474d663ffcef29c5f4bf5e13ffe15dc619e81"], ["00070e151c232a31383f464d545b626970777e858c939aa1a8afb6bdc4cbd2d9", "4294967296", "57e702a183daf00b27b97f84d215bc08b5961b529a504405bf29ebd30b7ba998"], ["00070e151c232a31383f464d545b626970777e858c939aa1a8afb6bdc4cbd2d9", "9007199254740991", "521b45fbbbb8ab4ac9c8a4c1ec123958cd9e114a4e82f49bd2c3d8ec450216e3"]];

test("build and raid work falls as the chain says", () => {
  for (const [range, rows] of Object.entries(TIMED)) for (const [age, bits] of rows) assert.equal(timedBits(age, range), bits, `range ${range}, age ${age}`);
  for (const [range, age] of Object.entries(OPENS)) assert.equal(ageForBits(OPENING_BITS, range), age, `range ${range} opens`);
  for (const [shield, range] of RAID) assert.equal(raidRange(shield), range, `shield ${shield}`);
});

test("the hash and the score match the chain", () => {
  for (const [challenge, nonce, hex] of DIGEST) assert.equal(binaryProof(challenge, nonce).hex, hex, `nonce ${nonce}`);
  // TestProductionWireVectors: work 65,536
  for (const [nonce, seed, proof] of [["24258", "879ca5f58008ccc782e6622f45e9209601d09c65c20319b021a678460c77f005", "0000b42cf43edec03a788ba0f7dab46f73d3a14b4107846174d05e8f12eff837"], ["7933", "9524bace7104fc9bf3f80c50b81f41e014837d98c958b8696fd8f353222614ad", "0000d7da858bf518f33db1a8b2d464db65618514685baa1a44d806790aafd5f4"]]) {
    const p = binaryProof(seed, nonce);
    assert.equal(p.hex, proof);
    assert.ok(p.score <= limitFor(65536));
    // The search stops at the first nonce that clears it, and no earlier one does.
    const found = searchBinary(seed, limitFor(65536), 0, 1, 100000);
    assert.ok(found.found && found.nonce <= Number(nonce) && binaryProof(seed, found.nonce).score <= limitFor(65536));
  }
  // A limit no hash meets in a few tries is never reported as found.
  assert.equal(searchBinary("00".repeat(32), 1n, 0, 1, 1000).found, false);
});
