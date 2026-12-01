// L9 Ranks, read-only: #guild/ranks (the rank ladder) and #guild/rank-permissions (what each
// rank can do, one tab per object). The register is read from the chain
// (/structs/guild_rank_permission/object/<id>/guild/<guild>); the Guild API lists which objects
// have one and, through the roster, how many members hold each rank. Changing ranks, rank
// permissions or rank sales needs ownership or a direct admin grant, so this page says so once
// and draws no controls for them (officer and owner flows come later, in demo).

import { el, fmt, lcdOr, apiData } from "../core.js";
import { S, fresh } from "../state.js";
import { idLink, rawBlock } from "../ui/base.js";
import { dataTable, tabs } from "../ui/region.js";
import { card, stateBlock } from "../ui/sui.js";
import { pageLink, localNav, page } from "../ui/nav.js";
import { HOST } from "../host.js";
import { GUILD_NAV } from "./guildnav.js";
import { PERM, hasBit, bitWords } from "../chain/perms.js";
import { registerRows, rankBands, bandWords, slotWords } from "../chain/ranks.js";

const sui = (...kids) => el("div", { class: "sui-scope ranks" }, ...kids);
/** A guild permission in plain words, its chain name after. */
const WORDS = { GuildMembership: "invite, approve, remove (one chain permission)", GuildUGCUpdate: "edit names and pictures", TokenTransfer: "spend the guild vault", GuildTokenMint: "mint tokens", GuildTokenBurn: "burn tokens", SubstationConnection: "connect players", SourceAllocation: "allocate power", AllocationConnection: "connect allocations", ProviderOpen: "buy from an offer", Update: "update", Delete: "delete", GuildEndpointUpdate: "change the endpoint", GuildJoinConstraintsUpdate: "change join rules", GuildSubstationUpdate: "change the entry substation", TokenInfuse: "infuse", TokenDefuse: "defuse", TokenMigrate: "migrate stake", ProviderWithdraw: "withdraw provider earnings", Play: "play" };
const words = (bit) => WORDS[bit] || bitWords(bit);
/** uguild.<id> as whole guild tokens. */
const tok = (u) => (Number(u || 0) / 1e6).toLocaleString("en-US", { maximumFractionDigits: 6 });
const NAV = () => GUILD_NAV("#guild/ranks");

/** Everything the two pages read. */
async function readRanks() {
  await fresh();
  const gid = S.player.Player.guildId, pid = S.account.playerId;
  const [chainGuild, listed, guild, direct, directory] = await Promise.all([
    lcdOr(`/structs/guild/${gid}`), apiData(`/permission-guild-rank/guild/${gid}/page/1`), apiData(`/guild/${gid}`), lcdOr(`/structs/permission/${gid}@${pid}`), apiData("/guild/directory"),
  ]);
  const G = chainGuild?.Guild || {};
  const objects = [...new Set([gid, G.entrySubstationId, ...(Array.isArray(listed) ? listed.map((r) => r.object_id) : [])].filter(Boolean))];
  const regs = await Promise.all(objects.map((o) => lcdOr(`/structs/guild_rank_permission/object/${o}/guild/${gid}`)));
  const records = regs.flatMap((r) => r?.guild_rank_permission_records || []);
  // The chain keeps no member list, and the Guild API's roster carries no ranks
  // (GuildManager::getGuildRoster), so members per rank stay unknown.
  const memberRanks = null;
  const directVal = Number(direct?.permissionRecord?.value ?? direct?.permission?.value ?? direct?.value ?? 0);
  const owner = G.owner === pid, admin = owner || hasBit(directVal, PERM.Admin);
  return { gid, pid, G, objects, records, rows: registerRows(records), memberRanks, memberCount: Number(guild?.member_count ?? (Array.isArray(directory) ? directory.find((d) => d.guild_id === gid)?.members : null)) || null, owner, admin, regs };
}
/** The one line that says who can change these, and why you can't. */
function standing(r) {
  if (r.owner) return stateBlock("info", "You own the guild: every permission, by ownership, whatever your rank. The Lab reads these from the chain; changing them is shown as a walkthrough with sample data.");
  if (r.admin) return stateBlock("info", "You hold a direct admin grant on the guild. The Lab reads these from the chain; changing them is shown as a walkthrough with sample data.");
  return stateBlock("info", `You are rank ${S.player.Player.guildRank}. You can see these; changing a member's rank, a rank permission or rank sales needs ownership or a direct admin grant, and you hold neither.`);
}
/** The standing line, then the way to the officer walkthrough (sample data). */
const standingAndDemo = (r) => [standing(r), el("p", {}, pageLink("See how an officer changes ranks", "#guild/officer-ranks"))];
const objName = (r, id) => (id === r.gid ? "the guild" : id === r.G.entrySubstationId ? `substation ${id} (entry)` : KIND[String(id).split("-")[0]] ? `${KIND[String(id).split("-")[0]]} ${id}` : id);
const KIND = { 1: "player", 2: "planet", 3: "reactor", 4: "substation", 5: "struct", 6: "allocation", 10: "offer" };

// ---------------------------------------------------------------- #guild/ranks
async function renderRanks(main) {
  const r = await readRanks(); HOST.chrome();
  const entry = Number(r.G.entryRank || 101);
  const bands = rankBands(r.rows, entry, r.memberRanks);
  const can = (b) => {
    if (!b.holds.length) return "nothing by rank";
    const by = new Map();
    for (const h of b.holds) by.set(h.objectId, [...(by.get(h.objectId) || []), words(h.bit)]);
    return [...by].map(([o, ws]) => `${ws.join(", ")}${o === r.gid ? "" : ` on ${objName(r, o)}`}`).join("; ");
  };
  const sales = Number(r.G.rankPurchaseMinimumRank || 0) > 0;
  main.append(sui(NAV(1),
    el("p", { class: "part-headline" }, `Ranks · rank sales ${sales ? "on" : "off"}`),
    el("p", {}, `Lower number = more trust: 1 is the top, ${entry} the entry rank.`),
    dataTable({ caption: `Ranks in use${r.memberCount ? ` · ${fmt(r.memberCount)} members` : ""}`, cols: ["rank", "members", "can"],
      rows: bands.map((b) => [bandWords(b), b.members == null ? "—" : fmt(b.members), can(b)]) }),
    r.memberRanks ? null : el("p", { class: "hint" }, "Members per rank: the chain keeps no member list and the Guild API's roster carries no ranks, so the column shows —."),
    el("p", { class: "hint" }, `Computed from the rank register: ${r.rows.length} permission slot${r.rows.length === 1 ? "" : "s"} on ${r.objects.length} object${r.objects.length === 1 ? "" : "s"}, read from the chain at block ${fmt(S.height)}. Admin never comes from a rank. You are rank ${S.player.Player.guildRank}.`),
    standingAndDemo(r),
    card(`Rank sales · ${sales ? "on" : "off"}`, [sales
      ? el("p", {}, `Ranks ${r.G.rankPurchaseMinimumRank} to ${entry - 1} are on sale to members: base price ${tok(r.G.rankPurchaseBasePrice)} guild tokens for the first rank up from ${entry}, plus ${tok(r.G.rankPurchaseStepIncrease)} for each rank after that. ${r.G.joinByRankPurchaseEnabled ? "Non-members can join by buying a rank." : "Non-members can't buy their way in."}`)
      : el("p", {}, "No rank is on sale. Setting up sales needs ownership or a direct admin grant.")]),
    el("ul", { class: "part-links" }, el("li", {}, pageLink("What each rank can do", "#guild/rank-permissions")), el("li", {}, pageLink("Keys on your player", "#keys"))),
    rawBlock("The rank register, as the chain has it", `GET /structs/guild_rank_permission/object/{id}/guild/${r.gid}`, r.records),
  ));
}

// ---------------------------------------------------------------- #guild/rank-permissions
async function renderRankPerms(main) {
  const r = await readRanks(); HOST.chrome();
  const tabFor = (o) => ({ label: o === r.gid ? "The guild" : objName(r, o).replace(/^\w/, (c) => c.toUpperCase()), render: () => {
    const rows = r.rows.filter((x) => x.objectId === o);
    return [dataTable({ caption: `On ${objName(r, o)}`, cols: ["permission", "ranks"], rows: rows.map((x) => [`${words(x.bit)[0].toUpperCase()}${words(x.bit).slice(1)}`, slotWords(x.rank)]) }),
      rows.length ? null : el("p", { class: "hint" }, `No rank holds anything on ${objName(r, o)}: its register has no slot set.`),
      el("p", { class: "hint" }, "Every other permission on it: no rank. Admin: never by rank. Each slot is one rank number; every member at or below it holds the permission, so a range always starts at rank 1."),
      el("p", {}, idLink(o))];
  } });
  main.append(sui(NAV(2), el("p", { class: "part-headline" }, "What each rank can do"),
    tabs(r.objects.map(tabFor), { label: "Objects with a rank register" }),
    standingAndDemo(r)));
}

export function registerRanks() {
  page("guild", "ranks", "Ranks", renderRanks);
  page("guild", "rank-permissions", "What each rank can do", renderRankPerms);
}
