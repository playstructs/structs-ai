---
title: "Fleet mechanics: ships and movement"
description: Fleet status, ID mapping, Command Ship rules, movement, and which operations are available on-station versus away.
---

# Fleet

Follow `Player.fleetId` to `structsd query structs fleet [fleet-id]`. Confirm `Fleet.owner`, `locationId`, `status`, `commandStruct` and occupied slots at the same height as the planet.

---

## Fleet Status

| Status | Can Build on Planets | Can Raid |
|--------|----------------------|----------|
| onStation | Yes | No |
| away | No | Yes |

---

## Fleet ID Mapping

```
fleetId = "9-{index}"
```

Fleet index matches player index: player `1-N` has fleet `9-N`. The id is canonical decimal with no padding — `9-7`, never `9-07`; a padded fleet id is rejected by `fleet-move` and raid messages.

| Player ID | Fleet ID |
|-----------|----------|
| 1-11 | 9-11 |
| 1-18 | 9-18 |

---

## Command Ship

| Rule | Description |
|------|-------------|
| Limit | 1 per player |
| Planet building | Required online |
| Home defense | Defends the home planet's shields only while the fleet is on station — while it is away, the shields are down |
| Raids | Fleet away; raider's player online |
| Grant | Gifted, already built, when your fleet is first created (normally at your first explore; `FleetCache` in `x/structs/keeper/fleet_cache.go`) |

---

## Operations by Fleet Status

| Operation | onStation | away |
|-----------|-----------|------|
| Initiate a planet or fleet build | Yes, with an online Command Ship except for rebuilding that ship | No |
| Complete a pending timed build | Check `build-work` and power | Same |
| Activate an existing producer | Check power, booking and ore | Same |
| Submit production | Requires a clear home visitor queue | Same |
| Personal depot purchase or sale | Requires a clear home visitor queue | No |
| Explore a new planet | Requires zero buried ore on the current planet | No |
| Finish a raid | No | Only the front visitor with eligible work |

Moving the fleet puts your shields down at home, even with the Command Ship online. Production checks the rig's home planet and the visiting queue independently of the owner's fleet position. See [combat](combat.md#visiting-fleet-queue).

### Fleet Depot delivery

For personal trades, the player must be online at an active home planet with the fleet on station and no visitors. The signing player needs play and token-transfer authority. Only fleet types 2–13 trade. A purchase needs an online Command Ship, room under the build limit, a free compatible slot and passive power. A full-health hull arrives online with its own struct ID and the [ShippedIn bit](building.md#status-field-numeric). Status 135 is an online purchased ship.

A sale requires the player's own built, online, full-health ship in its recorded slot. It can proceed with the Command Ship offline. Check `structsd query structs fleet-depot-sell-work [struct-id]` for blockers and use a separate sale proof. Build completion and sale share the same per-struct proof limit, so use separate blocks. The sale retires the ship ID and clears its defense links immediately. Depot imports move inventory between depots without deploying ships. Neither a sale nor an import is combat destruction.

## Fleet Movement

Use `structsd tx structs fleet-move --from [key] --gas auto --gas-adjustment 1.5 -- [fleet-id] [destination-planet-id]`. The owner and Command Ship must be online, and the destination must be active. The fleet changes location when the transaction commits. A `fleet-move` spends no charge. Changing a Command Ship’s ambit uses `struct-move` and costs three charge.

A foreign planet accepts `1 + locationListExtra` visitors, normally one. Its home fleet takes no visitor slot. A full queue rejects arrival with `queue_full`. `locationListStart` points to the front visitor, `locationListLast` to the tail. A fleet’s `locationListForward` points toward the front and `locationListBackward` toward the tail.

Only the front visitor can complete a raid. Check `structsd query structs raid-work [fleet-id]`. Promotion can keep the old start height but the incoming fleet has its own challenge. Defense assignments survive movement. A defender out of range cannot block or counter until it returns and passes readiness.

### Fleet Return Conditions

The fleet stays away until moved or sent home. A successful raid returns the fleet automatically, including a zero-ore success. Destruction of its Command Ship also sends it home. A defending owner at home with zero buried ore can explore, completing the planet, destroying its planetary structs and sending all visitors home.

**Depletion alone leaves an active planet open to visits and raids.** Check status and the owner's current planet. Exploration completes the old planet, which then rejects movement and raids. The first exploration has no prior planet to check.

## Command Ship Details

| Property | Value |
|----------|-------|
| Power requirement | 50 W (`PassiveDraw` 50,000 mW) |
| Location type | Fleet only (`locationType = fleet`) |
| Initial grant | The fleet and its Command Ship are created the first time the player's fleet is used — normally the first `planet-explore`. The Command Ship starts online only if the player can carry its 50 W draw (`x/structs/keeper/fleet_cache.go`, `struct_context.go`) |
| Common mistake | Trying to build Command Ship on planet -- must be in fleet |

---

## See Also

- [Building Mechanics](building.md) — Fleet on station requirement
- [Combat](combat.md) — Raid requirements (fleet away, shields down)
- [Planets](planet.md) — Exploration, planet ownership
- [Fleet fields](../../schemas/records.md#fleet) — Fleet entity definition
- [Entity Relationships](../entities/entity-relationships.md) — Fleet entity relationships
- [API quick reference](../../reference/api-quick-reference.md) — Fleet query endpoints
