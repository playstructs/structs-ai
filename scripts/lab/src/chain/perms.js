// The 25 permission bits (knowledge/mechanics/permissions.md), with no dependencies.
export const PERM_BITS = ["Play", "Admin", "Update", "Delete", "TokenTransfer", "TokenInfuse", "TokenMigrate", "TokenDefuse", "SourceAllocation", "GuildMembership", "SubstationConnection", "AllocationConnection", "GuildTokenBurn", "GuildTokenMint", "GuildEndpointUpdate", "GuildJoinConstraintsUpdate", "GuildSubstationUpdate", "ProviderWithdraw", "ProviderOpen", "ReactorGuildCreate", "HashBuild", "HashMine", "HashRefine", "HashRaid", "GuildUGCUpdate"];
export const PERM = Object.fromEntries(PERM_BITS.map((n, i) => [n, 2 ** i]));
export const PERM_ALL = 2 ** 25 - 1;
/** "hash build" from "HashBuild"; "guild UGC update" from "GuildUGCUpdate". */
export const bitWords = (n) => n.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").split(" ").map((w) => (/^[A-Z]{2,}$/.test(w) ? w : w.toLowerCase())).join(" ");
/** "play, hash build" from a mask; "All 25 permissions" for every bit. */
export function permNames(val) {
  const v = Number(val);
  if (v === PERM_ALL) return "All 25 permissions";
  const names = bitsOf(v).map(bitWords);
  return names.length ? names.join(", ") : "none";
}
export const hasBit = (val, bit) => Math.floor(Number(val) / bit) % 2 === 1;
/** The bit names a mask holds, in bit order. Bits past 24 are ignored. */
export const bitsOf = (val) => PERM_BITS.filter((_, i) => Math.floor(Number(val) / 2 ** i) % 2 === 1);
/** The mask of a list of bit names. Unknown names throw, so a typo never signs a smaller mask. */
export function maskOf(names) {
  let m = 0;
  for (const n of new Set(names)) { if (!(n in PERM)) throw new Error(`Unknown permission ${n}`); m += PERM[n]; }
  return m;
}
/** What a change of mask takes and gives: { lost: [names], gained: [names] }, in bit order. */
export function permDiff(before, after) {
  const b = new Set(bitsOf(before)), a = new Set(bitsOf(after));
  return { lost: PERM_BITS.filter((n) => b.has(n) && !a.has(n)), gained: PERM_BITS.filter((n) => a.has(n) && !b.has(n)) };
}

/**
 * The permissions a key on your player is usually given, in plain words, with what the ante
 * checks each one for (app/ante/maps.go). Starting a build needs play; finishing one needs
 * hash build on the signing key (facts §10).
 */
export const KEY_ROWS = [
  ["Play", "play: explore, start builds, attack, move the fleet"],
  ["HashBuild", "finish builds (hash build)"],
  ["HashMine", "finish mining (hash mine)"],
  ["HashRefine", "finish refining (hash refine)"],
  ["SubstationConnection", "connect players to a substation"],
  ["TokenTransfer", "send Alpha from your vault"],
];
const SHORT = { Play: "play", HashBuild: "build", HashMine: "mine", HashRefine: "refine", HashRaid: "raid", SubstationConnection: "connect players", TokenTransfer: "send from your vault", Delete: "revoke keys and delete" };
/** A bit's short word ("build" for HashBuild), else its chain name in words. */
export const shortWord = (n) => SHORT[n] || bitWords(n);
const and = (xs) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** "Agent key loses play and build, and gains mine": one sentence for an edit's Takes. */
export function keyDiffWords(name, before, after) {
  const { lost, gained } = permDiff(before, after);
  const parts = [lost.length ? `loses ${and(lost.map(shortWord))}` : "", gained.length ? `gains ${and(gained.map(shortWord))}` : ""].filter(Boolean);
  return parts.length ? `${name} ${parts.join(", and ")}` : `${name} keeps what it holds`;
}
/**
 * What stops when bits go, said before you sign (facts §10: completions need the hash bit on
 * the signing key, refused with 2011). "" when nothing that runs depends on what is lost.
 */
export function keyWarn(before, after) {
  const { lost } = permDiff(before, after);
  const jobs = lost.filter((n) => ["HashBuild", "HashMine", "HashRefine", "HashRaid"].includes(n)).map((n) => SHORT[n]);
  const out = [];
  if (lost.includes("Play")) out.push("anything this key starts (builds, moves, attacks) is refused from now on: each needs play");
  if (jobs.length) out.push(`any ${and(jobs)} job it is computing fails when it submits, since finishing one needs that permission on the key`);
  if (lost.includes("TokenTransfer")) out.push("it can no longer send Alpha from your vault");
  const s = out.join("; ");
  return s ? `${s[0].toUpperCase()}${s.slice(1)}.` : "";
}
