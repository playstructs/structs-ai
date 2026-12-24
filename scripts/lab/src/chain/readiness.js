// A wreck still occupies its slot until the sweep clears the ID.
export function buildBlocker(state, type) {
  const f = state?.fleet?.Fleet;
  if (!f || !state.planet) return "Explore a planet first.";
  if (f.locationId !== state.planet.Planet.id) return "Bring your fleet home first.";
  if (!type) return "Read the struct type first.";
  const cs = state.structs.find((s) => s.Struct.id === f.commandStruct);
  if (f.commandStruct && (!cs || cs.structAttributes?.isDestroyed)) return "Wait for the chain to clear the Command Ship slot.";
  if (String(type.id) === "1") {
    if (cs) return "Your fleet already has a Command Ship.";
  } else if (!cs?.structAttributes?.isBuilt || !cs.structAttributes.isOnline) return "Your Command Ship must be built and online.";
  const { charge, margin } = state.effectivePower || {};
  if (![charge, margin, Number(type.buildCharge), Number(type.buildDraw)].every(Number.isFinite)) return "Check charge and power first.";
  if (charge < Number(type.buildCharge)) return `Wait for ${type.buildCharge} charge.`;
  if (margin < Number(type.buildDraw)) return "Free more power first.";
  return "";
}

export function rigPlan(state) {
  const planet = state.planet;
  const mine = (id) => state.structs.find((s) => String(s.Struct.type) === id && s.Struct.owner === state.account.playerId && !s.structAttributes?.isDestroyed);
  const ex = mine("14"), rf = mine("15");
  const buried = Number(planet?.gridAttributes?.ore);
  const stored = Number(state.player?.gridAttributes?.ore);
  const needMine = buried > 0, needRefine = needMine || stored > 0;
  const want = needMine && !ex ? 14 : needRefine && !rf ? 15 : null;
  const land = planet?.Planet.land || [];
  const slots = Number(planet?.Planet.landSlots ?? land.length);
  let slot = 0;
  while (slot < slots && land[slot]) slot++;
  if (!(slot < slots)) slot = -1;
  const why = (id) => buildBlocker(state, state.types[id]) || (slot < 0 ? "No free land slot. Check occupied slots and wait for any wrecks to clear." : "");
  return { ex, rf, needMine, needRefine, want, slot, why };
}

// A registration can outlive a fleet move. Two different fleets cannot
// guard each other even when both fleets orbit the same planet.
export function guardingRange(defender, target, fleetAt) {
  if (!defender?.locationId || !target?.locationId) return null;
  if (defender.locationId === target.locationId) return true;
  if (defender.locationType === target.locationType) return false;
  const [fleet, planet] = defender.locationType === "fleet" ? [defender, target] : [target, defender];
  const at = fleetAt?.get(fleet.locationId);
  return at ? at === planet.locationId : null;
}

export function guardReady(s, target, state) {
  return !!(s?.Struct && target?.Struct && !target.structAttributes?.isDestroyed &&
    s.Struct.id !== target.Struct.id && s.Struct.owner === state.account.playerId &&
    s.structAttributes?.isOnline && !s.structAttributes.isDestroyed && state.types[s.Struct.type]?.canDefend &&
    state.effectivePower?.margin >= 0 && state.effectivePower.margin != null &&
    guardingRange(s.Struct, target.Struct, new Map([[state.fleet?.Fleet.id, state.fleet?.Fleet.locationId]])));
}

export const raidProduction = "Rigs can switch on and solve proofs. Each start costs 2 charge and uses 500 W. Submission waits for the visitor to leave.";

/** Check each registered blocker where its fleet is now. Missing reads are
 * unknown, never evidence that an attack is clear. Share reads across targets. */
export function checkBlockers({ readStruct, readFleet, readPower, types }) {
  const once = (read) => {
    const cache = new Map();
    return (id) => {
      if (!cache.has(id)) cache.set(id, read(id).catch(() => null));
      return cache.get(id);
    };
  };
  const struct = once(readStruct), fleet = once(readFleet), power = once(readPower);
  return async (targetId, attacker) => {
    const target = await struct(targetId);
    if (!target?.Struct) return { unknown: true, ready: [] };
    const ids = (target.structDefenders || []).map((d) => d.defendingStructId || d.structId || d).filter((id) => id !== targetId && id !== attacker);
    const ready = await Promise.all(ids.map(async (id) => {
      const d = await struct(id), g = d?.Struct, t = target.Struct;
      if (!g?.owner || !d.structAttributes || !types[g.type]) return null;
      if (g.operatingAmbit !== t.operatingAmbit || !types[g.type].canDefend || d.structAttributes.isDestroyed || !d.structAttributes.isOnline) return false;
      const fleetAt = new Map();
      if (g.locationType !== t.locationType) {
        const fid = g.locationType === "fleet" ? g.locationId : t.locationId;
        fleetAt.set(fid, (await fleet(fid))?.Fleet?.locationId);
      }
      const near = guardingRange(g, t, fleetAt);
      if (!near) return near;
      const owner = await power(g.owner);
      if (!Number.isFinite(owner?.margin)) return null;
      return owner.margin >= 0 && id;
    }));
    return { unknown: ready.includes(null), ready: ready.filter(Boolean), ambit: target.Struct.operatingAmbit };
  };
}
