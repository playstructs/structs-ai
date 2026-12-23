// Whose ore a raid could take: the rules behind the War board's search. No reading and no page here, so it can be tested alone.
export const LIKELY = 200; // how many Command Ships that are at home to look at, least power in use first
/**
 * Which players' ore a raid could take now. Reading 5,000 Command Ships one by one takes minutes, so look first at the
 * players who use the least power: a ship that is off or never finished draws nothing.
 */
export function raidCandidates(fleets, ore, draw, me, likely = LIKELY) {
  const holders = fleets.filter((f) => f.owner !== me && ore.get(f.owner) > 0);
  const open = holders.filter((f) => f.status !== "onStation" || !f.commandStruct).map((f) => ({ f, why: f.status !== "onStation" ? "Fleet away" : "No Command Ship" }));
  const home = holders.filter((f) => f.status === "onStation" && f.commandStruct).sort((a, b) => (draw.get(a.owner) || 0) - (draw.get(b.owner) || 0));
  return { holders: holders.length, open, check: home.slice(0, likely), unchecked: Math.max(0, home.length - likely) };
}
export const shipDown = (cs) => (!cs?.Struct || cs.structAttributes?.isDestroyed ? "No Command Ship" : !cs.structAttributes?.isBuilt ? "Command Ship not finished" : !cs.structAttributes.isOnline ? "Command Ship off" : "");
