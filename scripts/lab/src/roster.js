// What a watched player needs, worst first. No reading and no page here, so it can be tested alone.

/** Player IDs in whatever was typed or pasted: { good, bad }. */
export function playerIds(text) {
  const all = String(text || "").split(/[\s,;]+/).filter(Boolean);
  return { good: [...new Set(all.filter((x) => /^1-\d+$/.test(x)))], bad: all.filter((x) => !/^1-\d+$/.test(x)) };
}
/** { rank, text, tone, down }: lower ranks need help sooner. `free` is null when the power could not be read. */
export function needOf({ free, ore, planet, raider, away, ship, read = true }) {
  if (!read) return { rank: 8, text: "Its planet or fleet could not be read", tone: "", down: false };
  if (!planet) return { rank: 6, text: "No planet yet", tone: "", down: false };
  const why = away ? "its fleet is away" : !ship || ship.isDestroyed ? "it has no Command Ship" : !ship.isBuilt ? "its Command Ship is not finished" : !ship.isOnline ? "its Command Ship is off" : "", down = !!why;
  if (raider && down) return { rank: 0, text: `Raider ${raider} is there and its shields are down: ${why}`, tone: "bad", down };
  if (free != null && free < 0) return { rank: 1, text: `Offline${raider ? `, with raider ${raider} there` : ""}: it can't act until power is freed`, tone: "bad", down };
  if (raider) return { rank: 2, text: `Raider ${raider} is there. Its shields hold`, tone: "bad", down };
  if (down && ore > 0) return { rank: 3, text: `Shields down, ${ore} ore at risk: ${why}`, tone: "warn", down };
  if (down) return { rank: 4, text: `Shields down: ${why}`, tone: "warn", down };
  if (ore > 0) return { rank: 5, text: "Guarded, with ore to refine", tone: "", down };
  return { rank: 7, text: "Nothing now", tone: "", down };
}
