// A guild's rank register, read as a ladder (facts §3): each permission on each object has
// one slot, a rank; every member whose rank number is at or below it holds that permission.
// Lower numbers are more trusted; 1 is the top and the guild's entry rank the bottom. Admin
// never comes from a rank. No dependencies, so it can be tested in Node.

import { PERM_BITS, bitsOf } from "./perms.js";

/**
 * The register as rows: [{ objectId, bit, rank }], one per permission slot, from the chain's
 * guild_rank_permission records ({ objectId, guildId, permissions, rank }). A record's
 * permissions may name more than one bit; each gets its own row. A slot of rank 0 holds nothing.
 */
export function registerRows(records) {
  const out = new Map();
  for (const r of records || []) {
    const rank = Number(r.rank || 0);
    if (!(rank > 0)) continue;
    for (const bit of bitsOf(r.permissions)) {
      if (bit === "Admin") continue; // never by rank (permissions_context.go)
      const k = `${r.objectId}|${bit}`;
      out.set(k, { objectId: r.objectId, bit, rank: Math.max(rank, out.get(k)?.rank || 0) });
    }
  }
  return [...out.values()].sort((a, b) => a.objectId.localeCompare(b.objectId) || PERM_BITS.indexOf(a.bit) - PERM_BITS.indexOf(b.bit));
}

/**
 * The ladder: bands of ranks that hold the same permissions, most trusted first.
 * rows from registerRows; entryRank the guild's entry rank (101 by default); memberRanks the
 * ranks of the members, when known (null leaves members unknown).
 * Returns [{ lo, hi, holds: [{ objectId, bit }], members }].
 */
export function rankBands(rows, entryRank = 101, memberRanks = null) {
  const entry = Number(entryRank) || 101;
  const cuts = [...new Set(rows.map((r) => Math.min(r.rank, entry)))].sort((a, b) => a - b);
  if (cuts[cuts.length - 1] !== entry) cuts.push(entry);
  const bands = [];
  let lo = 1;
  for (const hi of cuts) {
    if (hi < lo) continue;
    const members = memberRanks ? memberRanks.filter((m) => Number(m) >= lo && Number(m) <= hi).length : null;
    bands.push({ lo, hi, holds: rows.filter((r) => r.rank >= hi).map(({ objectId, bit }) => ({ objectId, bit })), members });
    lo = hi + 1;
  }
  return bands;
}
/** "1", "3–5" or "101": a band's ranks in words. */
export const bandWords = (b) => (b.lo === b.hi ? `${b.lo}` : `${b.lo}–${b.hi}`);
/** Who holds a slot of rank r: "ranks 1–10", "rank 1 only", or "no rank". */
export const slotWords = (rank) => (!(Number(rank) > 0) ? "no rank" : Number(rank) === 1 ? "rank 1 only" : `ranks 1–${rank}`);
