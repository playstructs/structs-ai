---
title: "Situation: Offline / cannot act"
description: Load exceeded capacity and you cannot build, mine, fight or defend. Sixty-second diagnosis, then the recovery steps in order.
find: no power, out of energy, out of power, power gone, load over capacity, power go down, power went down, power dropped, lost power, less power, im offline, everything turned off
---

# Offline

You are offline when your load is above your capacity. Nothing brings you back except less load or more power, and shedding load works at once, costs nothing and works while you are offline:

```sh
structsd tx structs struct-deactivate --from [key] --gas auto --gas-adjustment 1.5 -- [struct-id]
```

Turn off what you need least and keep the Command Ship on: it guards your ore. Not sure that power is the cause, or what to turn off? Check first.

**Did your power fall by itself?** Everyone connected to your guild's substation shares it equally, so each new member makes your share smaller. It also falls when a source stops or an agreement ends.

## What still works

| Works while offline | Refused until you are back |
|---|---|
| Every query | Exploring, moving the fleet |
| `struct-deactivate`, `struct-trash`, `struct-build-cancel` | Starting or finishing a build, `struct-activate` |
| `reactor-infuse`, `reactor-defuse` | Mining and refining proofs |
| Joining a substation or guild with more power | Attacking, setting defenders, stealth, finishing a raid |
| Sending Alpha or tokens, permissions, keys | |

A Command Ship that is on stays on, so your ore keeps its guard.

## 60-second diagnosis

```sh
structsd query structs player [player-id]
structsd query structs substation [substation-id]
```

1. Read the player and connected station at the same height. Compare primary capacity plus the station’s `connectionCapacity` against `load + structsLoad`. A player without a station has zero secondary capacity. A failed station read is unresolved.
2. Check the live source. A reactor can lose generation if its validator is jailed or unbonded. Check expired agreements, disconnected feeds, closing stations and new connections. A depot counts as one share even when empty.
3. Check unfinished builds and active bookings. The public load already excludes expired bookings. A built Extractor or Refinery defaults to offline. If only a rig fails, inspect its activation blocker, charge, ore and power. `under_raid` blocks submission independently of supply.

## Do this, in order

1. Shed nonessential loads with `struct-deactivate` or `struct-deactivate-batch`. Both work while the player is offline and cost zero charge. Keep your Command Ship online whenever possible. **An unfinished build** holds its full draw, and `struct-deactivate` refuses it: drop it with `struct-build-cancel`. **Power you gave away** counts too: lower a dynamic allocation, or connect yourself to the substation an automated one feeds. Switching off a rig that is working ends today's step. Assess lost generator supply before deactivating it.
2. Restore the lost source or arrange more power. Check [energy procedures](/skills/structs-energy/SKILL.html) and operator limits before spending. Confirm the station can supply its share.
3. Reactivate one unit at a time, allowing two charge per activation. For an Extractor or Refinery on v0.24.0, confirm with `production-by-player [player-id]` that today's step is still open: a new activation starts a new attempt. On v0.23.0 there is no daily window and that query does not exist: just reactivate.
4. Verify the committed result, live grid values, station share and the specific unit's online state. A positive stored margin alone does not establish live capacity.

## Stop / escalate

- If combat damaged a generator, follow [under attack](under-attack.md). Investigate unexplained defusions as a possible [compromise](suspected-compromise.md).
- Escalate expenditure above operator limits and any irreversible generator infusion. Pause new bookings if the public readings cannot be reconciled.

## See also

- Skill: [energy](/skills/structs-energy/SKILL.html)
- Mechanics: [power](../../knowledge/mechanics/power.md) · [energy](../../knowledge/mechanics/energy.md)
