// Guild: where you stand in yours, how its power reaches you, and how it compares with the rest.
// Members, ranks, the bank, power and settings each have a page of their own.

import { el, fmt, watts, apiData, lcdOr } from "../core.js";
import { S, fresh } from "../state.js";
import { idLink, rawBlock, put } from "../ui/base.js";
import { board, part, reading, readings, gauge, bigWatts } from "../ui/board.js";
import { usableMw } from "../chain/market.js";
import { pageLink } from "../ui/nav.js";
import { GUILD_NAV } from "./guildnav.js";
import { HOST } from "../host.js";

export async function renderGuildHome(main) {
  await fresh(); HOST.chrome();
  const gid = S.player.Player.guildId, subId = S.player.Player.substationId;
  put(main, el("div", { class: "sui-scope" }, GUILD_NAV("#guild")));
  const [guild, stats, directory, chain, sub] = await Promise.all([
    gid ? apiData(`/guild/${gid}`) : null, gid ? apiData(`/guild/${gid}/power/stats`) : null, apiData("/guild/directory"), gid ? lcdOr(`/structs/guild/${gid}`) : null, subId ? lcdOr(`/structs/substation/${subId}`) : null,
  ]);
  const dir = Array.isArray(directory) ? [...directory].sort((a, b) => Number(b.members) - Number(a.members)) : null;
  const G = chain?.Guild || {}, SG = sub?.gridAttributes || {}, joined = Number(SG.connectionCount || 0), share = Number(SG.connectionCapacity || 0), own = Number(S.player.gridAttributes?.capacity || 0);
  const members = guild?.member_count ?? dir?.find((d) => d.guild_id === gid)?.members, rank = S.player.Player.guildRank, entry = G.entryRank;
  const load = Number(stats?.total_load_p || 0), cap = Number(stats?.total_capacity_p || 0);
  const sentOn = Number(SG.load || 0), toShare = Math.max(0, Number(usableMw(SG.capacity || 0)) - sentOn);
  put(main, board("Your guild",
    gid ? readings(
      reading("players", guild?.name || G.name || gid, members == null ? "Unknown" : fmt(members), members == null ? "members: the guild's API did not answer" : Number(members) === 1 ? "member" : "members"),
      reading("player-indicator", "Your rank", String(rank || "None"), entry && String(rank) === String(entry) ? "The rank everyone joins at. Lower is more senior" : "Lower is more senior"),
      reading("energy", "Power it gives you", watts(share), own ? `Plus ${watts(own)} of your own` : "All the power you have", share ? "good" : ""),
      reading("energy", "Guild power in use", cap ? `${Math.round((100 * load) / cap)}%` : "Unknown", cap ? `${bigWatts(load)} of ${bigWatts(cap)}. Counts power members make for themselves` : "The guild's API did not answer", cap && load > cap ? "bad" : "", cap ? gauge(load / cap, load > cap ? "is-bad" : "") : null)) : part("You are in no guild", "", el("p", {}, "A guild gives you power. Pick one below, then ask to join.")),
    subId ? part("How power reaches you", "", el("div", { class: "feed" },
      el("div", {}, el("small", {}, "Substation ", idLink(subId), " receives"), el("b", {}, bigWatts(SG.capacity))),
      el("div", {}, el("small", {}, sentOn ? "Left after a tenth, and what it sends on" : "Left after it keeps a tenth"), el("b", {}, bigWatts(toShare))),
      el("div", {}, el("small", {}, "Shared by"), el("b", {}, `${fmt(joined)} ${joined === 1 ? "player" : "players"}`)),
      el("div", { class: "is-you" }, el("small", {}, "Each one gets"), el("b", {}, watts(share)))),
      el("p", { class: "hint" }, "A substation may also cap what one player gets. Its power grows only when someone routes more into it. ", el("a", { href: "/run/guild-power" }, "How guild power works")),
      el("div", { class: "sui-scope" }, pageLink("Guild power: substations and allocations", "#guild/power"))) : null,
    part("Every guild", dir ? "most members first" : "", dir ? el("ul", { class: "ranks" }, dir.slice(0, 12).map((r) => el("li", { class: r.guild_id === gid ? "is-you" : "" }, el("span", {}, el("strong", {}, r.name || "Unnamed"), el("small", {}, idLink(r.guild_id), r.guild_id === gid ? " yours" : "")), gauge(Number(r.members) / Math.max(1, Number(dir[0].members))), el("b", {}, `${fmt(r.members)} ${Number(r.members) === 1 ? "member" : "members"}`), el("b", {}, `${fmt(r.alpha)} g infused`))))
      : el("p", { class: "hint" }, "The guild's API did not answer."), el("p", { class: "hint" }, el("a", { href: "/guilds/" }, "The guild directory"), " has languages and community links."))),
    stats ? rawBlock("Power stats", `GET /api/guild/${gid}/power/stats`, stats) : null);
}
