// The latest snapshot of your game, read from the chain and the Guild API, and the
// small questions every area asks of it. Importers see `S` as a live binding.

import { loadAccount, lcd, lcdMaybe, height, structTypes, api, apiData, AMBIT_ORDER, netVersion, atLeast } from "./core.js";
import { structsOf } from "./engine.js";

export let S = null; // the latest snapshot of your game
let LOADING = null;
let GUILD_READS = true;
/** Read the public chain only. The Guild API needs a signed login, which costs the docs pages the whole signing stack. */
export const chainOnly = () => { GUILD_READS = false; };

/**
 * Read everything the boards draw. A failed read throws and leaves the last snapshot standing:
 * an empty slot on screen must mean an empty slot on the chain.
 */
export async function loadState() {
  const account = loadAccount();
  if (!account?.playerId) return null;
  const [h, player, , net] = await Promise.all([height(), lcd(`/structs/player/${account.playerId}`), structTypes(), netVersion()]);
  const planetId = player.Player?.planetId;
  const fleetId = player.Player?.fleetId;
  // What stands on a planet or in a fleet is read as soon as that one answers.
  const idsOf = (o) => (o ? [o.commandStruct, ...AMBIT_ORDER.flatMap((a) => o[a] || [])].filter(Boolean) : []);
  const [[planet, onPlanet], [fleet, inFleet], substation] = await Promise.all([
    planetId ? lcdMaybe(`/structs/planet/${planetId}`).then(async (p) => [p, await structsOf(idsOf(p?.Planet))]) : [null, []],
    fleetId ? lcdMaybe(`/structs/fleet/${fleetId}`).then(async (f) => [f, await structsOf(idsOf(f?.Fleet))]) : [null, []],
    // The share a substation passes on is part of your power, and it is on the substation itself.
    player.Player?.substationId ? lcdMaybe(`/structs/substation/${player.Player.substationId}`) : null,
  ]);
  // A raider's fleet stands at your planet, so it is part of the picture: whose it is and what it brought.
  const at = planet?.Planet?.locationListStart, foe = at && await lcdMaybe(`/structs/fleet/${at}`);
  const raider = foe?.Fleet ? await Promise.all([structsOf(idsOf(foe.Fleet)), lcdMaybe(`/structs/player/${foe.Fleet.owner}`)]).then(([ships, who]) => ({ fleet: foe.Fleet, name: who?.Player?.name || "", structs: ships.filter((x) => !x.structAttributes?.isDestroyed) })) : null;
  const seen = new Set(), structs = [...onPlanet, ...inFleet].filter((s) => !seen.has(s.Struct.id) && seen.add(s.Struct.id));
  // From structsd v0.24.0, mining and refining take one step a day, each with its own puzzle (see engine.js).
  const now = { account, height: h, player, planet, fleet, structs, raider, power: S?.power ?? null, substation, oreStats: S?.oreStats ?? null, types: await structTypes(), at: Date.now(), daily: atLeast(net, 0, 24) };
  // The guild's own numbers need its login, and so the signing code. The first drawing doesn't wait for them; later ones do.
  now.guild = guildNumbers(account).then((g) => Object.assign(now, g));
  if (S?.account.playerId === account.playerId) await now.guild;
  else now.guild.then(() => { if (S === now) LATE(); });
  S = now;
  return S;
}
async function guildNumbers(account) {
  if (!GUILD_READS) return { power: null, oreStats: null };
  const [power, ore] = await Promise.all([
    apiData(`/player/${account.playerId}/power`, { ttl: 15000 }),
    api(`/player/${account.playerId}/ore/stats`, { ttl: 15000 }).catch(() => null),
  ]);
  // The ore-stats row is absent (null) until a player first mines: that is zero, not a failure.
  return { power, oreStats: ore?.success ? (ore.data || { mined: "0", seized: "0", forfeited: "0" }) : null };
}
let LATE = () => {};
/** Called when the guild's numbers reach a snapshot that was already drawn. */
export const onGuildNumbers = (fn) => { LATE = fn; };
/** The snapshot, re-read only when it is more than 10 seconds old. */
export function fresh() { return S && Date.now() - S.at < 10000 ? Promise.resolve(S) : refresh(); }
export function refresh() {
  if (!LOADING) LOADING = loadState().finally(() => { LOADING = null; });
  return LOADING;
}
/** Resolves when no read is under way. */
export const settled = async () => { await LOADING?.catch(() => {}); };
/** A read that starts now. After a transaction lands, a load already under way may have read the state before it. */
export async function reread() {
  await settled();
  return refresh();
}

export const structById = (id) => S?.structs.find((s) => s.Struct.id === id);
export const typeName = (s) => S?.types[s.Struct.type]?.type || `type ${s.Struct.type}`;
export const commandShip = () => S?.fleet && structById(S.fleet.Fleet.commandStruct);
export const charge = () => (S ? S.height - Number(S.player.gridAttributes?.lastAction || 0) : 0);
export const storedOre = () => Number(S?.player.gridAttributes?.ore || 0);
export const vaultUalpha = () => Number(S?.player.playerInventory?.rocks?.amount || 0);
export const fleetHome = () => !!S?.fleet && S.fleet.Fleet.locationId === S.player.Player.planetId;
/** What exploring destroys, in words: "3 structs and 1 unfinished build", or "". */
export function leaves() {
  const here = AMBIT_ORDER.flatMap((a) => S.planet?.Planet[a] || []).filter(Boolean).map(structById).filter((x) => x && !x.structAttributes?.isDestroyed);
  const built = here.filter((x) => x.structAttributes?.isBuilt).length, going = here.length - built, n = (k, one) => (k ? `${k} ${one}${k === 1 ? "" : "s"}` : "");
  return [n(built, "struct"), n(going, "unfinished build")].filter(Boolean).join(" and ");
}
/** The words for switching a struct on or off: the sheet's title, what it costs and does, and the toast once it lands. */
export function flipSays(id, online, jobs = []) {
  const s = structById(id), t = S.types[s?.Struct.type], name = t?.type || id, w = `${Math.floor(Number(t?.passiveDraw || 0) / 1000).toLocaleString("en-US")} W`, rig = ["14", "15"].includes(String(s?.Struct.type));
  const day = jobs.find((j) => j.id === id)?.day;
  if (!online) return { title: `Switch on ${name}?`, summary: `Costs 2 charge. It uses ${w}${S.daily && rig ? " until today's proof is in, then switches itself off" : ""}.`, says: `${name} switched on.` };
  const cost = id === S.fleet?.Fleet.commandStruct ? " While it is off, your shields are down and your fleet can't move or build."
    : rig && S.daily ? ` Today's puzzle is cancelled. ${day?.done ? `Your ${day.done} finished step${day.done === 1 ? " stays" : "s stay"} if you still do today's before 00:00 UTC.` : "You can start it again today."}`
      : rig ? " Its proof clock stops, and starts from nothing when you switch it on." : "";
  return { title: `Switch off ${name}?`, summary: `Frees ${w}. Costs no charge, and 2 charge to switch it back on.${cost}`, says: `${name} switched off. ${w} freed.` };
}
export function raidable() {
  const cs = commandShip();
  if (!S?.planet) return { yes: false, why: "You have no planet yet." };
  if (!fleetHome()) return { yes: true, why: "Your fleet is away, so your Command Ship is not home to hold your shields up." };
  if (!cs) return { yes: true, why: "You have no Command Ship." };
  if (!cs.structAttributes?.isBuilt) return { yes: true, why: "Your Command Ship is not finished." };
  if (!cs.structAttributes?.isOnline) return { yes: true, why: "Your Command Ship is switched off." };
  return { yes: false, why: "Your Command Ship is home and online." };
}
/** Your power, all from the chain and the same block, so every screen agrees. The Guild API fills in only when the substation could not be read. */
export function powerNumbers() {
  const p = S?.power, g = S?.player.gridAttributes || {};
  if (p && S.player.Player?.substationId && !S.substation) {
    const capacity = Number(p.capacity_p || 0) + Number(p.connection_capacity_p || 0), load = Number(p.total_load_p ?? (Number(p.load_p || 0) + Number(p.structs_load_p || 0)));
    return { capacity, load, margin: capacity - load, source: "Guild API" };
  }
  const cap = Number(g.capacity || 0) + Number(S?.substation?.gridAttributes?.connectionCapacity || 0), load = Number(g.load || 0) + Number(g.structsLoad || 0);
  return { capacity: cap, load, margin: cap - load, source: "chain" };
}
