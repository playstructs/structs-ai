// L8 Running a guild, read live: #guild/members, #guild/requests and #guild/settings. Every
// value is read from the chain (the guild record, players' ranks and substations, the rank
// register) or from the Guild API where the chain keeps nothing (the roster, membership
// applications). The Lab's player is a member, so owner and officer acts (approve, remove,
// settings edits) are not offered here: each page says who could, and links to the officer
// walkthrough, which is drawn with sample data (boards/guild-demo.js).

import { el, fmt, lcdOr, apiData, grams, forget } from "../core.js";
import { S, fresh } from "../state.js";
import { idLink, rawBlock } from "../ui/base.js";
import { dataTable, disclosure } from "../ui/region.js";
import { stateBlock, button } from "../ui/sui.js";
import { pageLink, page } from "../ui/nav.js";
import { HOST } from "../host.js";
import { GUILD_NAV } from "./guildnav.js";
import { PERM } from "../chain/perms.js";
import { registerRows, slotWords } from "../chain/ranks.js";
const fill = (n, ...kids) => n.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));

const sui = (...kids) => el("div", { class: "sui-scope guild" }, ...kids);
const PAGE = 20;
const POLICY = { closed: "closed", permissioned: "with permission", member: "any member" };
const ago = (at) => { const m = Math.round((Date.now() - at) / 60000); return m < 1 ? "just now" : `${m} min ago`; };
const list = (x) => (Array.isArray(x) ? x : Array.isArray(x?.rows) ? x.rows : Array.isArray(x?.members) ? x.members : []);

/** Everything the three pages read. */
async function readGuild() {
  await fresh();
  const gid = S.player.Player.guildId, pid = S.account.playerId;
  if (!gid) return { gid: "", pid };
  const [chain, api, reg, direct] = await Promise.all([
    lcdOr(`/structs/guild/${gid}`), apiData(`/guild/${gid}`, { ttl: 60000 }),
    lcdOr(`/structs/guild_rank_permission/object/${gid}/guild/${gid}`), lcdOr(`/structs/permission/${gid}@${pid}`),
  ]);
  const G = chain?.Guild || {};
  const rows = registerRows(reg?.guild_rank_permission_records || []);
  const slot = (bit) => rows.find((r) => r.objectId === gid && r.bit === bit)?.rank || 0;
  const rank = Number(S.player.Player.guildRank || 0);
  const directVal = Number(direct?.permissionRecord?.value ?? 0);
  const owner = G.owner === pid;
  const holds = (bit) => owner || Math.floor(directVal / PERM[bit]) % 2 === 1 || (slot(bit) > 0 && rank > 0 && rank <= slot(bit));
  return { gid, pid, G, api, name: api?.name || G.name || gid, rows, slot, rank, owner, directVal, holds, memberCount: Number(api?.member_count ?? 0) || null };
}

/** Pending applications for the guild: { requests, invites, rows, ok }. The Guild API keeps them; the chain has no list. */
async function readApplications(gid) {
  const rows = await apiData(`/guild-membership-application/guild/${gid}/page/1`, { ttl: 20000 });
  if (rows == null) return { ok: false, rows: [], requests: [], invites: [] };
  const pending = list(rows).filter((r) => !r.status || /propos|pending/i.test(String(r.status)));
  const isInvite = (r) => /invite/i.test(String(r.join_type ?? r.joinType ?? ""));
  return { ok: true, rows: list(rows), requests: pending.filter((r) => !isInvite(r)), invites: pending.filter(isInvite) };
}

/** How players get in, said in words from the chain's guild record (facts §1, §2). */
function getIn(g) {
  const min = Number(g.G.joinInfusionMinimum || 0), entry = g.G.entryRank || "101";
  const pol = (p, verb) => (p === "closed" ? `closed · no one can ${verb}` : p === "member" ? `any member ${verb === "request" ? "approves" : "invites"}` : `people with membership rights ${verb === "request" ? "approve" : "invite"}`);
  const salesOn = Number(g.G.rankPurchaseMinimumRank || 0) > 0;
  return [
    `Direct join · minimum ${min === 0 ? "0 Alpha" : `${grams(min)} of stake`}${min === 0 ? " · anyone can join" : ""}`,
    `Requests · ${pol(g.G.joinInfusionMinimumBypassByRequest, "request")}`,
    `Invites · ${pol(g.G.joinInfusionMinimumBypassByInvite, "invite")}`,
    `Rank purchase · ${salesOn ? (g.G.joinByRankPurchaseEnabled ? `on · non-members can buy in at rank ${entry} or better` : "members only") : "off · rank sales can let non-members buy in"}`,
  ];
}
/** What you may do here, said once, with the way to the walkthrough. */
function standing(g, what, doing, bit = "GuildMembership", rights = "membership rights", href = "#guild/officer") {
  const m = g.slot(bit);
  const lead = g.owner ? "You own the guild." : `You are rank ${g.rank || "unknown"}.`;
  const can = g.holds(bit)
    ? ` You hold ${rights}${g.owner ? "" : m ? ` (ranks ${slotWords(m).replace(/^ranks? /, "")})` : " by a direct grant"}: the chain would let you ${what}. The Lab draws those acts as a walkthrough with sample data, so nothing here signs them.`
    : ` ${doing} need${/ and /.test(doing) ? "" : "s"} ${rights} on the guild${m ? `, which ${slotWords(m)} hold` : ", which no rank holds here"}, or a direct grant; you hold neither.`;
  return [stateBlock("info", lead + can), el("p", {}, pageLink("See how an officer does this", href))];
}
const noGuild = (main) => main.append(sui(GUILD_NAV(""), stateBlock("empty", "Your player is in no guild, so there are no members, requests or settings to read.")));

// ---------------------------------------------------------------- #guild/members
async function renderMembers(main) {
  const g = await readGuild(); HOST.chrome();
  if (!g.gid) return noGuild(main);
  const [apps, roster] = await Promise.all([readApplications(g.gid), apiData(`/guild/${g.gid}/roster`, { ttl: 300000 })]);
  const readAt = Date.now();
  const members = [...list(roster)].sort((a, b) => Number(b.alpha_p || 0) - Number(a.alpha_p || 0));
  const total = g.memberCount ?? members.length;
  const waiting = apps.requests.length;
  let shown = Math.min(PAGE, members.length);
  const tableSlot = el("div", {}), status = el("p", { class: "part-chip-count", role: "status" });
  async function drawTable() {
    const rows = members.slice(0, shown);
    const chain = await Promise.all(rows.map((r) => lcdOr(`/structs/player/${r.id}`)));
    fill(tableSlot, dataTable({
      caption: `Members · ${fmt(rows.length)} of ${fmt(total)} shown · read from Guild Stack ${ago(readAt)}; ranks and substations from the chain`,
      cols: ["name", "rank", "substation", "Alpha infused"],
      rows: rows.map((r, i) => {
        const P = chain[i]?.Player || {};
        return [el("span", {}, r.username || "no name", " ", idLink(r.id), r.id === g.pid ? " · you" : "", r.id === g.G.owner ? " · owner" : ""),
          P.guildRank ? String(P.guildRank) : "—", P.substationId ? idLink(P.substationId) : "none", grams(r.alpha_p)];
      }),
    }));
    status.textContent = `Showing ${fmt(rows.length)} of ${fmt(members.length)} members`;
  }
  const more = button(`Show ${PAGE} more`, { onClick: async () => { shown = Math.min(members.length, shown + PAGE); await drawTable(); if (shown >= members.length) more.remove(); } });
  const refresh = button("Refresh", { onClick: () => { forget(`/guild/${g.gid}/roster`); forget("/guild-membership-application/"); HOST.redraw(); } });
  main.append(sui(GUILD_NAV("#guild/members"),
    el("p", { class: "part-headline" }, `${g.name} · ${apps.ok && waiting ? `${waiting} request${waiting === 1 ? "" : "s"} waiting` : `${fmt(total)} members${apps.ok ? " · no request waiting" : ""}`}`),
    el("p", { class: "part-caption", id: "gm-in" }, "How players get in"),
    el("ul", { class: "part-list", "aria-labelledby": "gm-in" }, getIn(g).map((t) => el("li", {}, t))),
    apps.ok && waiting ? el("div", {}, el("p", { class: "part-caption", id: "gm-needs" }, "Waiting"), el("ul", { class: "part-links", "aria-labelledby": "gm-needs" }, el("li", {}, pageLink(`${waiting} request${waiting === 1 ? "" : "s"} waiting`, "#guild/requests")))) : null,
    members.length ? tableSlot : stateBlock("empty", "Guild Stack lists no members for this guild."),
    members.length ? status : null,
    members.length > shown ? more : null,
    el("div", { class: "part-answers" }, refresh),
    el("p", { class: "hint" }, "The chain has no member list: the roster comes from Guild Stack, and each shown member's rank and substation are read from the chain. There is no Leave button: the chain has none; a member leaves by joining or founding another guild."),
    standing(g, "remove members ranked below you, approve requests and invite players", "Removing members, answering requests and inviting players"),
  ));
  if (members.length) await drawTable();
}

// ---------------------------------------------------------------- #guild/requests
async function renderRequests(main) {
  const g = await readGuild(); HOST.chrome();
  if (!g.gid) return noGuild(main);
  const apps = await readApplications(g.gid);
  const pol = g.G.joinInfusionMinimumBypassByRequest;
  const row = (r) => [idLink(r.player_id), String(r.join_type ?? "—"), String(r.status ?? "—"), r.proposer ? idLink(r.proposer) : "—", r.substation_id ? idLink(r.substation_id) : "—"];
  main.append(sui(GUILD_NAV("#guild/members"),
    el("p", { class: "part-headline" }, apps.ok ? (apps.requests.length ? `${apps.requests.length} request${apps.requests.length === 1 ? "" : "s"} waiting` : "No request waiting") : "Requests"),
    pol === "closed" ? stateBlock("info", `Requests are closed: players can't file one.${apps.requests.length ? ` The ${apps.requests.length} already waiting can't be approved or denied until requests reopen; each player can still withdraw.` : ""}`)
      : el("p", {}, `Requests are ${POLICY[pol] || pol}: ${pol === "member" ? "any member" : "players with membership rights"} can approve or deny them. Approving never checks the join minimum.`),
    !apps.ok ? stateBlock("warning", "Guild Stack did not return this guild's applications, so the requests waiting are unknown.")
      : apps.requests.length ? dataTable({ caption: `Requests · ${apps.requests.length}`, cols: ["player", "how", "status", "proposed by", "substation"], rows: apps.requests.map(row) })
      : stateBlock("empty", "No request is waiting."),
    apps.ok && apps.invites.length ? dataTable({ caption: `Invites waiting · ${apps.invites.length}`, cols: ["player", "how", "status", "proposed by", "substation"], rows: apps.invites.map(row) }) : null,
    el("p", { class: "hint" }, "Only pending rows exist on chain; an approved, denied or withdrawn application is deleted, so its history lives in Guild Stack's events."),
    standing(g, "approve or deny requests", "Approving or denying a request"),
    rawBlock("Applications, as Guild Stack has them", `GET /api/guild-membership-application/guild/${g.gid}/page/1`, apps.rows),
  ));
}

// ---------------------------------------------------------------- #guild/settings
async function renderSettings(main) {
  const g = await readGuild(); HOST.chrome();
  if (!g.gid) return noGuild(main);
  const G = g.G;
  const pct = (d) => `${(Number(d || 0) * 100).toLocaleString("en-US", { maximumFractionDigits: 4 })}%`;
  const join = g.slot("GuildJoinConstraintsUpdate"), subSlot = g.slot("GuildSubstationUpdate");
  const who = (slot) => (slot ? `${slotWords(slot)}, the owner or a direct grant` : "");
  const rows = [
    ["Direct join minimum", Number(G.joinInfusionMinimum || 0) === 0 ? "0 Alpha" : `${grams(G.joinInfusionMinimum)} of stake`, who(join)],
    ["Requests", POLICY[G.joinInfusionMinimumBypassByRequest] || G.joinInfusionMinimumBypassByRequest || "—", who(join)],
    ["Invites", POLICY[G.joinInfusionMinimumBypassByInvite] || G.joinInfusionMinimumBypassByInvite || "—", who(join)],
    ["Entry rank", String(G.entryRank ?? "—"), "never a rank"],
    ["Entry substation", G.entrySubstationId ? idLink(G.entrySubstationId) : "—", subSlot ? `${who(subSlot)}, plus connection rights` : "plus connection rights"],
    ["Primary reactor", G.primaryReactorId ? idLink(G.primaryReactorId) : "—", "never a rank"],
    ["Redeem fee", pct(G.bankConvertOutFee), "never a rank"],
    ["Fee to buy tokens", pct(G.bankConvertInFee), "never a rank"],
    ["Rank sales", Number(G.rankPurchaseMinimumRank || 0) > 0 ? `ranks ${G.rankPurchaseMinimumRank}–${Number(G.entryRank || 101) - 1}` : "off", "never a rank"],
  ];
  const changers = !join ? "The owner or a direct grant changes the join rules; no rank holds them yet." : `The owner, a direct grant, or ${slotWords(join)} change the join rules.`;
  main.append(sui(GUILD_NAV("#guild/settings"),
    el("p", { class: "part-headline" }, "Guild settings"),
    el("section", { class: "part-card", "aria-labelledby": "gs-join" }, el("h3", { id: "gs-join", class: "part-card-head" }, "Join rules"),
      el("p", {}, changers),
      dataTable({ caption: "Settings, read from the chain", cols: ["setting", "now", "who else can change it"], rows })),
    el("p", { class: "hint" }, `The minimum only gates direct joins: requests and invites never check it. ${Number(G.joinInfusionMinimum || 0) === 0 ? "At 0, anyone can join directly, whoever approves requests. " : ""}The entry rank, primary reactor, bank fees and rank sales need ownership or a direct admin grant, never a rank.`),
    el("section", { class: "part-card", "aria-labelledby": "gs-own" }, el("h3", { id: "gs-own", class: "part-card-head" }, "Ownership"),
      el("p", {}, g.owner ? "You own this guild." : el("span", {}, "Owned by ", G.owner ? idLink(G.owner) : "unknown", ". Only the owner, or a direct admin, can hand it over; whoever holds direct admin could take it without them."))),
    standing(g, "change the join rules", "Changing the join rules", "GuildJoinConstraintsUpdate", "the right to change join rules", "#guild/officer-settings"),
    disclosure("Where these come from", () => [rawBlock("Chain: the guild", `GET /structs/guild/${g.gid}`, G)]),
  ));
}

export function registerGuild() {
  page("guild", "members", "Members", renderMembers);
  page("guild", "requests", "Requests", renderRequests);
  page("guild", "settings", "Settings", renderSettings);
}
