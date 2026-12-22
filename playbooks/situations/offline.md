---
title: "Situation: Offline / cannot act"
description: Load exceeded capacity and you cannot build, mine, fight or defend. Sixty-second diagnosis, then the recovery steps in order.
find: no power, out of energy, out of power, power gone, load over capacity
---

# Situation: Offline / cannot act

Power failures can affect a player, one struct or a whole station. Check which action failed before dismantling production.

## 60-second diagnosis

```sh
structsd query structs player [player-id]
structsd query structs substation [substation-id]
structsd query structs production-by-player [player-id]
```

1. Read the player and connected station at the same height. Compare primary capacity plus the station’s `connectionCapacity` against `load + structsLoad`. A player without a station has zero secondary capacity. A failed station read is unresolved.
2. Check the live source. A reactor can lose generation if its validator is jailed or unbonded. Check expired agreements, disconnected feeds, closing stations and new connections. A depot counts as one share even when empty.
3. Check unfinished builds and active bookings. The public load already excludes expired bookings. A built Extractor or Refinery defaults to offline. If only a rig fails, inspect its activation blocker, charge, ore and power. `under_raid` blocks submission independently of supply.

## Do this, in order

1. Shed nonessential loads with `struct-deactivate` or `struct-deactivate-batch`. Both work while the player is offline and cost zero charge. Keep your Command Ship online whenever possible. Canceling an active producer invalidates the attempt. Assess lost generator supply before deactivating it.
2. Restore the lost source or arrange more power. Check [energy procedures](/skills/structs-energy/SKILL.html) and operator limits before spending. Confirm the station can supply its share.
3. Reactivate one unit at a time, allowing two charge per activation. For producers confirm the daily operation remains available. A new activation requires a fresh challenge.
4. Verify the committed result, effective grid values, station share and the specific unit's online state. A positive stored margin alone does not establish live capacity.

## Stop / escalate

- If combat damaged a generator, follow [under attack](under-attack.md). Investigate unexplained defusions as a possible [compromise](suspected-compromise.md).
- Escalate expenditure above operator limits and any irreversible generator infusion. Pause new bookings if the public readings cannot be reconciled.

## See also

- Skill: [energy](/skills/structs-energy/SKILL.html)
- Mechanics: [power](../../knowledge/mechanics/power.md) · [energy](../../knowledge/mechanics/energy.md)
