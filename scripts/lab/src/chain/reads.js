// Reads the market and guild-power boards share: chain REST first, the Guild API where the chain
// has no query (a player's agreements, substations by owner, players on a substation).
// Nothing here is sample data. A read the page can do without returns null and the page says it is
// unknown; one it decides on (what you own, who buys from you) throws, because "could not read your
// agreements" and "you have none" lead to different clicks.

import { lcdOr, lcdMaybe, apiData } from "../core.js";
import { S } from "../state.js";
import { PERM } from "./perms.js";
import { pages, uint } from "./snapshot.js";

const list = (x) => (Array.isArray(x) ? x : []);

/* Who may open an agreement with a guild-market provider. The chain checks PermProviderOpen
 * (bit 18) on the provider: its owner, the owner of the guild that owns it, a direct grant, or
 * a guild-rank grant that covers your rank (provider_cache.go CanOpenAgreement,
 * permissions_context.go PermissionCheck). Being in the provider's guild is not enough. */
const OPEN_ACCESS = new Map();
export function canOpenWith(providerId) {
  if (!OPEN_ACCESS.has(providerId)) OPEN_ACCESS.set(providerId, (async () => {
    const me = S.account.playerId, P = S.player.Player;
    const prov = (await lcdMaybe(`/structs/provider/${providerId}`))?.Provider;
    if (!prov) return { ok: null, why: "The chain has no such provider." };
    if (prov.owner === me) return { ok: true, why: "You own this provider, so you may buy from it." };
    if (String(prov.owner || "").startsWith("0-")) {
      const g = (await lcdMaybe(`/structs/guild/${prov.owner}`))?.Guild;
      if (g?.owner === me) return { ok: true, why: "You own the guild that owns this provider, so you may buy from it." };
    }
    const direct = (await lcdMaybe(`/structs/permission/${providerId}@${me}`))?.permissionRecord;
    if (Number(direct?.value || 0) & PERM.ProviderOpen) return { ok: true, why: "You hold a direct grant to buy from this provider." };
    if (P.guildId) {
      const res = await lcdMaybe(`/structs/guild_rank_permission/object/${providerId}/guild/${P.guildId}`);
      const slot = (res?.guild_rank_permission_records || res?.guildRankPermissionRecords || []).find((x) => Number(x.permissions) & PERM.ProviderOpen);
      const rank = Number(P.guildRank || 0);
      if (slot && Number(slot.rank) > 0 && rank > 0 && Number(slot.rank) >= rank) return { ok: true, why: `Your guild's rank ${slot.rank} or more senior may buy from this provider, and you are rank ${rank}.` };
      if (slot) return { ok: false, why: `Only your guild's rank ${slot.rank} or more senior may buy from this provider; you are rank ${rank || "unknown"}. The chain would refuse the agreement.`, owner: prov.owner };
    }
    return { ok: false, why: "You have no access to this provider: it sells only to players it has given access, by ownership, a direct grant or a guild rank. The chain would refuse the agreement.", owner: prov.owner };
  })().catch(() => { OPEN_ACCESS.delete(providerId); return { ok: null, why: "The chain could not be asked, so whether you may buy is unknown." }; }));
  return OPEN_ACCESS.get(providerId);
}
export const forgetAccess = () => OPEN_ACCESS.clear();

/** Who can buy from an offer, for you: { ok, why } (ok null while unknown). */
export async function accessFor(offer) {
  const p = offer.access_policy ?? offer.accessPolicy;
  if (p === "openMarket") return { ok: true, why: "Anyone can buy." };
  if (p === "closedMarket") return { ok: false, why: "Paused: no one can buy, its owner included." };
  return canOpenWith(offer.id);
}

/** Your vault's address and every balance in it, by denom (ualpha and guild tokens). */
export async function vaultBalances(ownerId) {
  const v = await lcdOr(`/structs/vault/${ownerId}`);
  if (!v?.address) return { address: "", by: null };
  try {
    const by = {};
    for (const c of await pages(`/cosmos/bank/v1beta1/balances/${v.address}`, "balances")) {
      if (!c.denom || c.denom in by) throw new Error("Invalid or duplicate vault denomination.");
      by[c.denom] = uint(c.amount);
    }
    return { address: v.address, by };
  } catch { return { address: v.address, by: null }; }
}

/** One allocation with its power: { id, type, sourceObjectId, destinationId, controller, powerMw }. */
export async function allocationOf(id) {
  const a = await lcdMaybe(`/structs/allocation/${id}`);
  return a?.Allocation ? { ...a.Allocation, powerMw: Number(a.gridAttributes?.power || 0) } : null;
}
/** Allocations by source or destination, each with its power. */
export async function allocationsBy(kind, id) {
  const r = await lcdMaybe(`/structs/allocation_by_${kind}/${id}?pagination.limit=100`);
  const rows = r?.Allocation || [];
  const full = await Promise.all(rows.slice(0, 40).map((a) => allocationOf(a.id)));
  return r ? full.filter(Boolean) : null;
}

/** A substation as the chain has it, with what comes in and what it sends on. */
export async function substationFacts(id, { allocations = true } = {}) {
  const [s, incoming, outgoing] = await Promise.all([lcdMaybe(`/structs/substation/${id}`), allocations ? allocationsBy("destination", id) : null, allocations ? allocationsBy("source", id) : null]);
  if (!s?.Substation) return null;
  const g = s.gridAttributes || {};
  return { id, sub: s.Substation, owner: s.Substation.owner, incomingMw: Number(g.capacity || 0), outgoingMw: Number(g.load || 0), shareMw: Number(g.connectionCapacity || 0), players: Number(g.connectionCount || 0), maxMw: Number(g.connectionCapacityMaximum || 0), incoming, outgoing, closing: !!(s.Substation.deletion_pending ?? s.Substation.deletionPending) };
}

/** The substations an owner holds (the Guild API's catalog; the chain has no by-owner query). */
export async function substationsOwnedBy(owner) {
  return list(await apiData(`/substation/owner/${owner}/page/1`, { ttl: 15000 }));
}
/** The offers an owner holds (Guild API catalog), each re-read from the chain. */
export async function providersOwnedBy(owner) {
  const rows = list(await apiData(`/provider/owner/${owner}/page/1`, { ttl: 15000 }));
  const full = await Promise.all(rows.map((r) => lcdMaybe(`/structs/provider/${r.id}`)));
  return full.filter((x) => x?.Provider).map((x) => ({ ...x.Provider, grid: x.gridAttributes || {} }));
}

/** Your agreements: the Guild API's market view, each re-read from the chain with its provider and allocation. */
export async function myAgreements(playerId) {
  const rows = await apiData(`/agreement/owner/${playerId}/market`, { ttl: 10000 });
  if (rows == null) return null;
  const out = await Promise.all(list(rows).map(async (r) => {
    const id = r.id || r.agreement_id;
    const a = (await lcdMaybe(`/structs/agreement/${id}`))?.Agreement;
    if (!a) return null;
    const [p, alloc] = await Promise.all([lcdMaybe(`/structs/provider/${a.providerId}`), allocationOf(a.allocationId)]);
    return { ...a, api: r, provider: p?.Provider || null, providerGrid: p?.gridAttributes || {}, allocation: alloc };
  }));
  return out.filter(Boolean);
}

/** An offer's agreements on chain (agreement_by_provider). */
export async function agreementsOf(providerId) {
  const r = await lcdMaybe(`/structs/agreement_by_provider/${providerId}?pagination.limit=100`);
  return r ? r.Agreement || [] : null;
}

/** An offer's earnings pool: its address and balances by denom. */
export async function earningsPool(providerId) {
  const r = await lcdOr(`/structs/provider_earnings_address/${providerId}`);
  const address = r?.internalAddressAssociation?.[0]?.address || "";
  if (!address) return { address: "", by: null };
  const b = await lcdOr(`/cosmos/bank/v1beta1/balances/${address}`);
  const by = {};
  for (const c of b?.balances || []) by[c.denom] = BigInt(c.amount || 0);
  return { address, by: b ? by : null };
}
