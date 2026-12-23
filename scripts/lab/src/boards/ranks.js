// L9 Ranks, read-only: #guild/ranks (the rank ladder) and #guild/rank-permissions (what each
// rank can do, one tab per object). The register is read from the chain
// (/structs/guild_rank_permission/object/<id>/guild/<guild>); the Guild API lists which objects
// have one and, through the roster, how many members hold each rank. Changing ranks, rank
// permissions or rank sales needs ownership or a direct admin grant, so this page says so once
// and draws no controls for them (officer and owner flows come later, in demo).

import { el, fmt, lcdOr, apiData } from "../core.js";
import { S, fresh } from "../state.js";
import { idLink, rawBlock } from "../ui/base.js";
import { dataTable, tabs, disclosure } from "../ui/region.js";
import { card, stateBlock } from "../ui/sui.js";
import { pageLink, localNav, page } from "../ui/nav.js";
import { paged } from "../ui/board.js";
import { HOST } from "../host.js";
import { GUILD_NAV } from "./guildnav.js";
import { PERM, hasBit, bitWords } from "../chain/perms.js";
import { registerRows, rankBands, bandWords, slotWords } from "../chain/ranks.js";

const sui = paged("ranks");
/** A guild permission in plain words, its chain name after. */
const WORDS = { GuildMembership: "invite, approve, remove (one chain permission)", GuildUGCUpdate: "edit names and pictures", TokenTransfer: "spend the guild vault", GuildTokenMint: "mint tokens", GuildTokenBurn: "burn tokens", SubstationConnection: "connect players", SourceAllocation: "allocate power", AllocationConnection: "connect allocations", ProviderOpen: "buy from an offer", Update: "change it", Delete: "delete it", GuildEndpointUpdate: "change the endpoint", GuildJoinConstraintsUpdate: "change join rules", GuildSubstationUpdate: "change the entry substation", TokenInfuse: "infuse", TokenDefuse: "defuse", TokenMigrate: "migrate stake", ProviderWithdraw: "withdraw provider earnings", Play: "play" };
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
  return stateBlock("info", "Only the owner, or someone given admin rights directly, can change ranks, what they may do, or rank sales.");
}
/** The standing line, then the way to the officer walkthrough (sample data). */
const standingAndDemo = (r) => [standing(r), el("p", {}, pageLink("See how an officer changes ranks", "#guild/officer-ranks"))];
const objName = (r, id) => (id === r.gid ? "the guild" : id === r.G.entrySubstationId ? `substation ${id} (entry)` : KIND[String(id).split("-")[0]] ? `${KIND[String(id).split("-")[0]]} ${id}` : id);
const KIND = { 1: "player", 2: "planet", 3: "reactor", 4: "substation", 5: "struct", 6: "allocation", 10: "offer" };

// ---------------------------------------------------------------- #guild/ranks
async function renderRanks(main) {
  const r = await readRanks(); HOST.chrome();
  const entry = Number(r.G.entryRank || 101);
  // No message deletes a guild, so that right does nothing on one and would only alarm.
  const bands = rankBands(r.rows.filter((x) => !(x.bit === "Delete" && x.objectId === r.gid)), entry, r.memberRanks), any = bands.some((b) => b.holds.length);
  const can = (b) => {
    if (!b.holds.length) return "nothing by rank";
    const by = new Map();
    for (const h of b.holds) by.set(h.objectId, [...(by.get(h.objectId) || []), words(h.bit)]);
    return [...by].map(([o, ws]) => `${objName(r, o)}: ${ws.join(", ")}`).join("; ");
  };
  const sales = Number(r.G.rankPurchaseMinimumRank || 0) > 0;
  main.append(sui(NAV(1),
    el("p", {}, `A lower number means more trust: 1 is the top and ${entry} is where everyone starts. You are rank ${S.player.Player.guildRank}.`),
    any ? dataTable({ caption: "What each rank may do", cols: ["rank", "may"], rows: bands.map((b) => [bandWords(b), can(b)]) }) : el("p", {}, "Ranks give no powers in this guild yet. Everything goes through the owner, or someone the owner gave a right directly."),
    standingAndDemo(r),
    card(sales ? "Ranks on sale" : "Rank sales", [sales
      ? el("p", {}, `Ranks ${r.G.rankPurchaseMinimumRank} to ${entry - 1} are on sale to members: base price ${tok(r.G.rankPurchaseBasePrice)} guild tokens for the first rank up from ${entry}, plus ${tok(r.G.rankPurchaseStepIncrease)} for each rank after that. ${r.G.joinByRankPurchaseEnabled ? "Non-members can join by buying a rank." : "Non-members can't buy their way in."}`)
      : el("p", {}, "No rank is on sale.")]),
    el("ul", { class: "part-links" }, el("li", {}, pageLink("The same, object by object", "#guild/rank-permissions")), el("li", {}, pageLink("Keys on your player", "#keys"))),
    disclosure("Where this comes from", () => [el("p", { class: "hint" }, `The chain's rank register: ${r.rows.length} permission${r.rows.length === 1 ? "" : "s"} on ${r.objects.length} object${r.objects.length === 1 ? "" : "s"}, at block ${fmt(S.height)}. A rank never carries admin rights. How many members hold each rank is not recorded anywhere the Lab can read.`), rawBlock("The rank register", `GET /structs/guild_rank_permission/object/{id}/guild/${r.gid}`, r.records)]),
  ));
}

// ---------------------------------------------------------------- #guild/rank-permissions
async function renderRankPerms(main) {
  const r = await readRanks(); HOST.chrome();
  const tabFor = (o) => ({ label: o === r.gid ? "The guild" : objName(r, o).replace(/^\w/, (c) => c.toUpperCase()), render: () => {
    const rows = r.rows.filter((x) => x.objectId === o && !(x.bit === "Delete" && o === r.gid));
    if (!rows.length) return [el("p", {}, `No rank gives anyone powers on ${objName(r, o)}. Only its owner, or someone the owner gave a right directly, can act on it.`), el("p", { class: "hint" }, "Look it up: ", idLink(o))];
    return [dataTable({ caption: `On ${objName(r, o)}`, cols: ["permission", "ranks"], rows: rows.map((x) => [`${words(x.bit)[0].toUpperCase()}${words(x.bit).slice(1)}`, slotWords(x.rank)]) }),
      el("p", { class: "hint" }, "Anything not listed belongs to no rank. A rank can never give admin rights."),
      el("p", { class: "hint" }, "Look it up: ", idLink(o))];
  } });
  main.append(sui(NAV(2),
    tabs(r.objects.map(tabFor), { label: "Objects with a rank register" }),
    standingAndDemo(r)));
}

export function registerRanks() {
  page("guild", "ranks", "Ranks", renderRanks);
  page("guild", "rank-permissions", "What each rank can do", renderRankPerms);
}
