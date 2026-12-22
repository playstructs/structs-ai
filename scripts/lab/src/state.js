// The latest snapshot of your game, read from the chain and the Guild API, and the
// small questions every area asks of it. Importers see `S` as a live binding.

import { loadAccount, lcd, lcdOr, height, structTypes, api, apiData, AMBIT_ORDER } from "./core.js";
import { structsOf } from "./engine.js";

export let S = null; // the latest snapshot of your game
let LOADING = null;
let GUILD_READS = true;
/** Read the public chain only. The Guild API needs a signed login, which costs the docs pages the whole signing stack. */
export const chainOnly = () => { GUILD_READS = false; };

export async function loadState() {
  const account = loadAccount();
  if (!account?.playerId) return null;
  const [h, player] = await Promise.all([height(), lcd(`/structs/player/${account.playerId}`), structTypes()]);
  const planetId = player.Player?.planetId;
  const fleetId = player.Player?.fleetId;
  const [planet, fleet, power, oreRes] = await Promise.all([
    planetId ? lcdOr(`/structs/planet/${planetId}`) : null,
    fleetId ? lcdOr(`/structs/fleet/${fleetId}`) : null,
    GUILD_READS ? apiData(`/player/${account.playerId}/power`, { ttl: 15000 }) : null,
    GUILD_READS ? api(`/player/${account.playerId}/ore/stats`, { ttl: 15000 }).catch(() => null) : null,
  ]);
  // Without the Guild API, the share a substation passes on has to be read from the substation itself.
  const substation = !power && player.Player?.substationId ? await lcdOr(`/structs/substation/${player.Player.substationId}`) : null;
  const ids = new Set();
  if (planet) for (const a of AMBIT_ORDER) for (const id of planet.Planet[a] || []) if (id) ids.add(id);
  if (fleet) { if (fleet.Fleet.commandStruct) ids.add(fleet.Fleet.commandStruct); for (const a of AMBIT_ORDER) for (const id of fleet.Fleet[a] || []) if (id) ids.add(id); }
  const structs = await structsOf([...ids]);
  // The ore-stats row is absent (null) until a player first mines: that is zero, not a failure.
  const oreOk = !!oreRes?.success;
  const oreStats = oreOk ? (oreRes.data || { mined: "0", seized: "0", forfeited: "0" }) : null;
  S = { account, height: h, player, planet, fleet, structs, power, substation, oreStats, types: await structTypes(), at: Date.now() };
  return S;
}
/** The snapshot, re-read only when it is more than 10 seconds old. */
export function fresh() { return S && Date.now() - S.at < 10000 ? Promise.resolve(S) : refresh(); }
export function refresh() {
  if (!LOADING) LOADING = loadState().finally(() => { LOADING = null; });
  return LOADING;
}

export const structById = (id) => S?.structs.find((s) => s.Struct.id === id);
export const typeName = (s) => S?.types[s.Struct.type]?.type || `type ${s.Struct.type}`;
export const commandShip = () => S?.fleet && structById(S.fleet.Fleet.commandStruct);
export const charge = () => (S ? S.height - Number(S.player.gridAttributes?.lastAction || 0) : 0);
export const storedOre = () => Number(S?.player.gridAttributes?.ore || 0);
export const vaultUalpha = () => Number(S?.player.playerInventory?.rocks?.amount || 0);
export const fleetHome = () => !!S?.fleet && S.fleet.Fleet.locationId === S.player.Player.planetId;
export function raidable() {
  const cs = commandShip();
  if (!S?.planet) return { yes: false, why: "You have no planet yet." };
  if (!fleetHome()) return { yes: true, why: "Your fleet is away, so your Command Ship is not home to defend your planet." };
  if (!cs) return { yes: true, why: "You have no Command Ship." };
  if (!cs.structAttributes?.isBuilt) return { yes: true, why: "Your Command Ship is not finished." };
  if (!cs.structAttributes?.isOnline) return { yes: true, why: "Your Command Ship is switched off." };
  return { yes: false, why: "Your Command Ship is home and online." };
}
export function powerNumbers() {
  const p = S?.power;
  if (p) {
    const capacity = Number(p.capacity_p || 0) + Number(p.connection_capacity_p || 0), load = Number(p.total_load_p ?? (Number(p.load_p || 0) + Number(p.structs_load_p || 0)));
    return { capacity, load, margin: Number(p.margin_p ?? capacity - load), source: "Guild API" };
  }
  const g = S?.player.gridAttributes || {};
  const cap = Number(g.capacity || 0) + Number(S?.substation?.gridAttributes?.connectionCapacity || 0), load = Number(g.load || 0) + Number(g.structsLoad || 0);
  return { capacity: cap, load, margin: cap - load, source: "chain" };
}
