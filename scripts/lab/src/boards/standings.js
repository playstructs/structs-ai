// L14 Standings: #watch/standings, #watch/standings/<guild> and #watch/points. Read only, and
// off-chain: Sector Blitz is counted by Guild Stack, which guilds run, not by the chain, the
// game's own record. The public read (/api/public/sector-blitz) needs no sign-in; with the
// Lab's sign-in, Guild Stack's Influence API (/api/influence/contests/<c>/standings) is read
// too, for the block its count was published at. When neither answers with a running contest,
// the page says so. It never shows sample figures.

import { el, fmt, CONFIG, api, apiData, loadAccount } from "../core.js";
import { S } from "../state.js";
import { idLink } from "../ui/base.js";
import { dataTable, tabs } from "../ui/region.js";
import { card, stateBlock } from "../ui/sui.js";
import { page, pageLink, backLink } from "../ui/nav.js";
import { standingsView, guildSectors, POINT_RULES } from "../chain/standings.js";
import { WATCH_NAV } from "./watch.js";

const sui = (...kids) => el("div", { class: "sui-scope watch standings" }, ...kids);
const NOT_CHAIN = () => el("p", { class: "watch-offchain" }, el("strong", {}, "Guild Stack, not chain. "), "Counted by Guild Stack, which guilds run, not by the chain, the game's own record; How points work is its documentation.");
const yours = () => S?.player?.Player?.guildId || "";

/** The public read, and the authenticated one when the Lab can sign in. */
async function readStandings() {
  const pub = await apiData("/public/sector-blitz", { ttl: 15000 });
  let inf = null;
  if (pub?.contest?.contest_id && loadAccount()?.playerId) {
    const d = await api(`/influence/contests/${pub.contest.contest_id}/standings`, { ttl: 30000 }).catch(() => null);
    inf = d?.success ? { data: d.data, meta: d.meta || d.data?.meta || null } : null;
  }
  return { pub, inf };
}

async function renderStandings(main, route) {
  const gid = (route.rest || [])[0];
  if (gid) return renderGuildPoints(main, gid);
  const box = sui(WATCH_NAV("#watch/standings"));
  main.append(box);
  const loading = stateBlock("loading", "Reading Sector Blitz from Guild Stack…");
  box.append(loading);
  const { pub, inf } = await readStandings();
  loading.remove();
  const v = standingsView(pub, { you: yours(), blockSeconds: CONFIG.blockSeconds });
  box.append(el("h3", { class: "part-headline" }, v.title), NOT_CHAIN(), el("ul", { class: "part-links" }, el("li", {}, pageLink("How points work", "#watch/points"))));
  if (v.state === "none") {
    box.append(card("No contest is running", [el("p", {}, "Next contest · when announced"), el("p", { class: "hint" }, "Guild Stack names no running contest and no recent results. Past contests' final standings are in Guild Stack's authenticated Influence API.")]));
    return;
  }
  if (!v.rows) { box.append(stateBlock("warning", v.say)); return; }
  const counted = inf?.meta?.projected_height;
  box.append(el("p", { class: "part-status is-meta" }, v.line, counted ? ` · Influence build counted to block ${fmt(counted)}` : ""),
    el("p", { class: "part-caption", id: "st-sec" }, `Sectors · ${v.sectors.length}`),
    el("ul", { class: "part-list", "aria-labelledby": "st-sec" }, v.sectors.map((s) => el("li", {}, s.text))),
    tabs([
      { label: "Guilds", render: () => v.rows.length ? dataTable({ caption: "Guilds · ranked by sectors held, then points: more points can rank lower", cols: ["guild", "place", "sectors", "points"],
        rows: v.rows.map((r) => [el("span", {}, pageLink(`${r.name}${r.yours ? " (yours)" : ""}`, `#watch/standings/${r.id}`), " ", idLink(r.id)), r.place, String(r.sectors), r.pointsText]) }) : stateBlock("empty", "No guild has scored yet.") },
      { label: "Players", render: () => { const slot = el("div", {}, stateBlock("loading", "Reading players…")); playersInto(slot); return slot; } },
    ], { label: "Standings" }),
    el("p", { class: "hint" }, "Read from ", el("code", {}, "GET /api/public/sector-blitz"), inf ? el("span", {}, " and, with the Lab's sign-in, ", el("code", {}, `/api/influence/contests/${v.contest.contest_id}/standings`)) : loadAccount()?.playerId ? " (the Influence API did not answer with the Lab's sign-in)" : "", ". The public read refreshes every few seconds."));
}

async function playersInto(slot) {
  const d = await apiData("/public/sector-blitz/players", { ttl: 15000 });
  const rows = Array.isArray(d?.data) ? d.data : null;
  slot.replaceChildren(rows == null ? stateBlock("warning", "Guild Stack did not answer; player standings are unknown right now.")
    : !rows.length ? stateBlock("empty", "No player has scored yet.")
      : dataTable({ caption: `Players · the top ${rows.length}, by personal points (not shares of guild points)`, cols: ["player", "place", "guild", "points"],
        rows: rows.map((r) => [el("span", {}, r.profile?.username || "no name", " ", idLink(r.player_id)), String(r.rank), r.profile?.tag || r.guild_id || "none", fmt(r.points)]) }));
}

async function renderGuildPoints(main, gid) {
  const box = sui(WATCH_NAV("#watch/standings"));
  main.append(box);
  const { pub } = await readStandings();
  const g = guildSectors(pub, gid);
  if (!g) { box.append(stateBlock("warning", standingsView(pub).say || "No contest running"), backLink("Back to standings", "#watch/standings")); return; }
  box.append(el("h3", { class: "part-headline" }, `${g.name} · ${fmt(g.total)} points`), NOT_CHAIN(),
    dataTable({ caption: "By sector", cols: ["sector", "planets covered", "claims held", "points", "holder", "holder's points"],
      rows: g.rows.map((r) => [String(r.sector), fmt(r.covered), fmt(r.held), fmt(r.points), r.holder, r.holderPts]) }),
    el("p", { class: "hint" }, "Every point traces to a raid event with its block; the per-event history is in Guild Stack's authenticated Influence API."),
    el("ul", { class: "part-links" }, el("li", {}, pageLink("How points work", "#watch/points")), el("li", {}, backLink("Back to standings", "#watch/standings"))));
}

function renderPoints(main) {
  main.append(sui(WATCH_NAV("#watch/standings"),
    el("h3", { class: "part-headline" }, "How points work"),
    el("p", { class: "watch-offchain" }, el("strong", {}, "Guild Stack, not chain. "), "Counted by Guild Stack, which guilds run, not by the chain, the game's own record; these are the rules it documents, not checked against its source."),
    dataTable({ caption: "The rules", cols: ["rule", "how it counts"], rows: POINT_RULES.map(([r, t]) => [r, t]) }),
    el("p", {}, "Points follow current membership to the last block: a joiner's raids count for their new guild unless it already covers that planet; the old guild keeps any coverage another member shares; a claim follows its holder."),
    el("ul", { class: "part-links" }, el("li", {}, pageLink("Contests, in full", "/knowledge/mechanics/contests")), el("li", {}, backLink("Back to standings", "#watch/standings")))));
}

export function registerStandings() {
  page("watch", "standings", "Standings", renderStandings);
  page("watch", "points", "How points work", renderPoints);
}
