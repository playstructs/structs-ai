// L14 Standings: Sector Blitz as Guild Stack counts it, never as the chain. The chain keeps no
// leaderboard; Guild Stack counts points off-chain from raid and membership events
// (api/webapp/sector-blitz.md, api/webapp/influence.md, knowledge/mechanics/contests.md).
// No dependencies, so Node can test it. It never makes a figure up: when Guild Stack does
// not answer, or answers with no complete count, it says so; when no contest runs, it says
// "No contest running".

const n = (v) => Number(v ?? 0) || 0;
const fmt = (v) => n(v).toLocaleString("en-US");
const ord = (k) => { const s = ["th", "st", "nd", "rd"], v = k % 100; return `${k}${s[(v - 20) % 10] || s[v] || s[0]}`; };
export const SECTORS = [44, 127, 999];

/**
 * standingsView(pub, { you, blockSeconds, now }) → what Standings shows.
 * pub is the `data` of GET /api/public/sector-blitz (or null when it did not answer).
 * state: "unreachable" | "unavailable" | "none" | "active" | "results".
 */
export function standingsView(pub, { you = "", blockSeconds = 6, now = Date.now() } = {}) {
  if (pub == null || typeof pub !== "object") return { state: "unreachable", title: "Sector Blitz · standings unknown", say: "Guild Stack did not answer, so the standings are unknown right now. They are not zero; try again shortly." };
  if (pub.available === false) return { state: "unavailable", title: "Sector Blitz · standings unknown", say: "Guild Stack has no complete count right now, so these are not zero standings: try again shortly." };
  const c = pub.contest;
  if (!c || !c.contest_id || pub.phase === "none" || !pub.phase) return { state: "none", title: "Sector Blitz · no contest running", say: "No contest is running", next: "Next contest · when announced" };
  const name = (g) => g?.profile?.name || g?.name || g?.guild_id || "";
  const names = Object.fromEntries((pub.guilds || []).map((g) => [g.guild_id, name(g)]));
  const nameOf = (id) => names[id] || id;
  const sectors = SECTORS.map((sec) => {
    const rows = (pub.standings || []).filter((r) => n(r.sector) === sec && n(r.points) > 0);
    const top = rows.filter((r) => String(r.sector_rank) === "1");
    if (!top.length) return { sector: sec, holders: [], text: `Sector ${sec}: no holder, no points yet` };
    if (top.length > 1 || top.some((r) => r.tied_for_lead)) {
      return { sector: sec, holders: top.map((r) => r.guild_id), text: `Sector ${sec}: shared, ${fmt(top[0].points)} each, ${top.map((r) => nameOf(r.guild_id)).join(" and ")} tied on sector and total points` };
    }
    return { sector: sec, holders: [top[0].guild_id], text: `Sector ${sec}: held by ${nameOf(top[0].guild_id)}, ${fmt(top[0].points)} sector points` };
  });
  const guilds = [...(pub.guilds || [])].sort((a, b) => n(a.rank) - n(b.rank));
  const tied = (g) => guilds.filter((h) => h !== g && String(h.rank) === String(g.rank)).length > 0;
  const rows = guilds.map((g) => ({
    id: g.guild_id, name: name(g), yours: !!you && g.guild_id === you,
    place: `${ord(n(g.rank))}${tied(g) ? ", tied" : ""}`, sectors: n(g.sectors_controlled), points: n(g.points), pointsText: fmt(g.points),
  }));
  const end = n(c.end_height), h = n(c.height);
  const final = pub.phase === "results" || (end && h > end);
  const left = Math.max(0, end - h);
  const when = new Date(now + left * blockSeconds * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  const line = final
    ? `Final · contest ${c.contest_id} ended at block ${fmt(end)}`
    : `Provisional · counted at block ${fmt(h)} · final after block ${fmt(end)}, about ${when} at ${blockSeconds} s a block`;
  return { state: final ? "results" : "active", title: `Sector Blitz · contest ${c.contest_id}${final ? " · final" : ""}`, contest: c, line, sectors, rows, nameOf };
}

/** A guild's points by sector, from the same public read: covered, held, points, and who holds it. */
export function guildSectors(pub, guildId) {
  const v = standingsView(pub);
  if (!v.rows) return null;
  const all = pub.standings || [];
  const rows = SECTORS.map((sec) => {
    const mine = all.find((r) => n(r.sector) === sec && r.guild_id === guildId);
    const s = v.sectors.find((x) => x.sector === sec);
    const holder = s.holders.length ? s.holders.map(v.nameOf).join(" and ") : "no holder";
    const holderPts = s.holders.length ? fmt(all.find((r) => n(r.sector) === sec && r.guild_id === s.holders[0])?.points) : "0";
    return { sector: sec, covered: n(mine?.unique_planets), held: n(mine?.held_planets), points: n(mine?.points), holder, holderPts };
  });
  const g = (pub.guilds || []).find((x) => x.guild_id === guildId);
  return { name: v.nameOf(guildId), total: n(g?.points), rows, view: v };
}

/** The rules Guild Stack documents (knowledge/mechanics/contests.md; api/webapp/influence.md), not checked against its source. */
export const POINT_RULES = [
  ["The coverage rule", "100 per distinct defending planet a member raided successfully, when raider and defender were in different, nonempty guilds"],
  ["The claim rule", "200 per planet whose latest successful raid was by an eligible member; a later ineligible raid clears the claim"],
  ["The sector rule", "In each sector, the guild with the most sector points holds it; a tie goes to more total points; guilds still tied share it; a sector with no points has no holder"],
  ["The ranking rule", "Guilds rank by sectors held, then total points; the docs name no tie-break after that, so tied guilds are shown tied"],
];
