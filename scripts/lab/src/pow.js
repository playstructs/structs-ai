// Proof-of-work for Structs, shared by the page and the hashing workers. Two rules live here:
// text proofs, which the chain takes before structsd v0.24.0, and binary proofs from v0.24.0 on
// (the second half of this file). The engine picks one from the version the chain runs.
//
// The text rule (x/structs/types/work.go, explained in knowledge/mechanics/hashing.md):
//   hashInput  = {id}{KEYWORD}{blockStart}NONCE{nonce}        build / mine / refine
//              = {fleetId}@{planetId}RAID{blockStart}NONCE{nonce}   raid
//   proof      = lowercase hex sha256(hashInput)
//   valid when the proof starts with `difficulty` hex zeros, and
//   difficulty = 64 - max{k : range^k <= age^63}, or 64 while age <= 1.

/** The chain's difficulty for an operation `age` blocks old with this range. Exact integer maths, like the chain. */
export function difficulty(age, range) {
  age = BigInt(Math.max(0, Math.floor(Number(age))));
  range = BigInt(range);
  if (age <= 1n || range <= 1n) return 64;
  const ageTo63 = age ** 63n;
  let k = 0, r = 1n;
  for (let i = 1; i <= 63; i++) { r *= range; if (r > ageTo63) break; k = i; }
  return 64 - k;
}

/** The smallest age, in blocks, at which difficulty has fallen to `target`. */
export function ageFor(target, range) {
  if (target >= 64) return 0;
  let lo = 2, hi = 2;
  while (difficulty(hi, range) > target) hi *= 2;
  while (lo < hi) { const mid = Math.floor((lo + hi) / 2); if (difficulty(mid, range) <= target) hi = mid; else lo = mid + 1; }
  return lo;
}

export const hashInput = {
  build: (id, start) => `${id}BUILD${start}NONCE`,
  mine: (id, start) => `${id}MINE${start}NONCE`,
  refine: (id, start) => `${id}REFINE${start}NONCE`,
  raid: (fleetId, planetId, start) => `${fleetId}@${planetId}RAID${start}NONCE`,
};

// ---------------------------------------------------------------- SHA-256
// A small, allocation-free SHA-256 for short ASCII inputs (the hash inputs above are
// under 64 bytes, so most hashes are one compression). Written out here rather than
// using a library so each attempt costs only the compression, not object churn.
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const W = new Uint32Array(64);
const H = new Uint32Array(8);
const BUF = new Uint8Array(128);

function compress(off) {
  for (let i = 0; i < 16; i++) { const j = off + i * 4; W[i] = (BUF[j] << 24) | (BUF[j + 1] << 16) | (BUF[j + 2] << 8) | BUF[j + 3]; }
  rounds();
}
/** One SHA-256 compression of the 16 words already in W, added into H. */
function rounds() {
  for (let i = 16; i < 64; i++) {
    const a = W[i - 15], b = W[i - 2];
    const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
    const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0;
  }
  let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
}

function init() {
  H[0] = 0x6a09e667; H[1] = 0xbb67ae85; H[2] = 0x3c6ef372; H[3] = 0xa54ff53a; H[4] = 0x510e527f; H[5] = 0x9b05688c; H[6] = 0x1f83d9ab; H[7] = 0x5be0cd19;
}

/** Hash the ASCII string `s` (≤ 119 bytes) into H. */
function sha256Ascii(s) {
  const n = s.length;
  for (let i = 0; i < n; i++) BUF[i] = s.charCodeAt(i);
  const blocks = n + 9 <= 64 ? 1 : 2;
  BUF.fill(0, n, blocks * 64);
  BUF[n] = 0x80;
  const bits = n * 8, end = blocks * 64;
  BUF[end - 4] = (bits >>> 24) & 255; BUF[end - 3] = (bits >>> 16) & 255; BUF[end - 2] = (bits >>> 8) & 255; BUF[end - 1] = bits & 255;
  init();
  compress(0);
  if (blocks === 2) compress(64);
}

/** Leading hex zeros of the hash in H. */
function zeros() {
  let z = 0;
  for (let i = 0; i < 8; i++) {
    const w = H[i];
    if (w === 0) { z += 8; continue; }
    return z + (Math.clz32(w) >> 2);
  }
  return z;
}

function hex() {
  let s = "";
  for (let i = 0; i < 8; i++) s += (H[i] >>> 0).toString(16).padStart(8, "0");
  return s;
}

/** Hash one input and return { hex, zeros }. Used to show and verify single attempts. */
export function sha256Hex(s) { sha256Ascii(s); return { hex: hex(), zeros: zeros() }; }

/**
 * Try nonces start, start+stride, … for up to `count` attempts. Returns the first
 * nonce that clears `target` hex zeros, plus the best attempt and a sample, so a
 * learner can watch what the search looks like.
 */
export function search(prefix, target, start, stride, count) {
  let best = -1, bestNonce = 0, bestHex = "", nonce = start;
  for (let i = 0; i < count; i++, nonce += stride) {
    sha256Ascii(prefix + nonce);
    const z = zeros();
    if (z > best) { best = z; bestNonce = nonce; bestHex = hex(); }
    if (z >= target) return { found: true, nonce, hex: hex(), zeros: z, tried: i + 1, best, bestNonce, bestHex, next: nonce + stride };
  }
  sha256Ascii(prefix + (nonce - stride));
  return { found: false, tried: count, best, bestNonce, bestHex, sample: { nonce: nonce - stride, hex: hex() }, next: nonce };
}

// ---------------------------------------------------------------- binary proofs (structsd v0.24.0 on)
//
// The chain hands out a 32-byte challenge for each job (x/structs/types/timed_work.go and
// production_work.go), so nothing here has to rebuild it:
//   proof  = sha256(challenge ‖ nonce as 8 big-endian bytes), 64 lowercase hex characters
//   score  = the proof's first 8 bytes, as a number
//   valid when score ≤ floor((2^64 − 1) ÷ work); work is the average number of tries.
// A build or raid's work is 2^bits, with bits = max(4, 256 − max{k : range^k ≤ age^252}), and no
// proof is taken while bits > 31. A mine or refine step has one fixed amount of work.

/** The most work the chain accepts a build or raid proof at: the job opens when it falls to this. */
export const OPENING_BITS = 31;
const FLOOR_BITS = 4;

/** Bits of work a build or raid needs at this age; 256 while nothing can be submitted. */
export function timedBits(age, range) {
  age = Math.max(0, Math.floor(Number(age))); range = Math.floor(Number(range));
  if (age < 2 || range < 2) return 256;
  if (age >= range) return FLOOR_BITS;
  const top = BigInt(age) ** 252n, r = BigInt(range);
  let k = Math.max(0, Math.floor((252 * Math.log(age)) / Math.log(range)) - 1);
  while (r ** BigInt(k + 1) <= top) k++;
  while (k > 0 && r ** BigInt(k) > top) k--;
  return Math.max(FLOOR_BITS, 256 - k);
}
/** The smallest age at which a build or raid needs no more than `bits` of work. */
export function ageForBits(bits, range) {
  let lo = 2, hi = Math.max(2, Math.floor(Number(range)));
  if (bits <= FLOOR_BITS) return hi;
  while (lo < hi) { const mid = Math.floor((lo + hi) / 2); if (timedBits(mid, range) <= bits) hi = mid; else lo = mid + 1; }
  return lo;
}
/** The range a raid's work falls over: the shield, with its part between 25 and 225 counted at three quarters. */
export function raidRange(shield) {
  shield = Math.floor(Number(shield)) || 0;
  const band = Math.max(0, Math.min(shield - 25, 200));
  return shield - band + Math.floor((band * 75) / 100);
}
/** The highest score that clears this much work. */
export const limitFor = (work) => 0xffffffffffffffffn / BigInt(work);

const wordsOf = (hex) => Array.from({ length: 8 }, (_, i) => parseInt(hex.slice(i * 8, i * 8 + 8), 16) | 0);
function binaryHash(words, nonce) {
  for (let i = 0; i < 8; i++) W[i] = words[i];
  W[8] = Math.floor(nonce / 4294967296); W[9] = nonce; W[10] = 0x80000000; W[11] = W[12] = W[13] = W[14] = 0; W[15] = 320;
  init(); rounds();
}
/** Hash one nonce against a challenge (hex): { hex, score, bits }, bits being the leading zero bits of the score. */
export function binaryProof(challenge, nonce) {
  binaryHash(wordsOf(challenge), Number(nonce));
  const h = hex();
  return { hex: h, score: BigInt("0x" + h.slice(0, 16)), bits: scoreBits() };
}
const scoreBits = () => (H[0] ? Math.clz32(H[0]) : 32 + Math.clz32(H[1]));

/** The binary twin of search(): the first nonce whose score is at or under `limit`. `best` counts zero bits. */
export function searchBinary(challenge, limit, start, stride, count) {
  const words = wordsOf(challenge), hi = Number(limit >> 32n), lo = Number(limit & 0xffffffffn);
  let best = -1, bestNonce = 0, bestHex = "", nonce = start;
  for (let i = 0; i < count; i++, nonce += stride) {
    binaryHash(words, nonce);
    const z = scoreBits();
    if (z > best) { best = z; bestNonce = nonce; bestHex = hex(); }
    if (H[0] < hi || (H[0] === hi && H[1] <= lo)) return { found: true, nonce, hex: hex(), zeros: z, tried: i + 1, best, bestNonce, bestHex, next: nonce + stride };
  }
  binaryHash(words, nonce - stride);
  return { found: false, tried: count, best, bestNonce, bestHex, sample: { nonce: nonce - stride, hex: hex() }, next: nonce };
}
