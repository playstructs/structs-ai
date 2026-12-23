---
title: Explore a planet and start production
description: "Establish a home, verify fleet and slot readiness, build an Ore Extractor and activate its first daily job."
---

# Planet Setup Workflow

## 1. Check whether exploration is appropriate

```sh
structsd query structs player [player-id]
```

Check `Player.planetId`, `fleetId`, power and signing authority. Exploration requires an online player and play permission.

- **First home** — a player without a current planet can explore directly.
- **Relocation** — check the current planet's `gridAttributes.ore` for zero buried ore and confirm the fleet is on station. A depleted planet can remain active and raidable. Exploration completes it, destroys its planetary structs, erases their production progress and returns visitors home. Record generator fuel and outstanding bookings. Review this Tier 1 action under [SAFETY](../../SAFETY.md) before proceeding.

## 2. Explore and verify ownership

```sh
structsd tx structs planet-explore --from [key] --gas auto --gas-adjustment 1.5 -- [player-id]
structsd query tx [transaction-hash]
structsd query structs player [player-id]
structsd query structs planet [new-planet-id]
structsd query structs fleet [fleet-id]
```

Use the player’s committed IDs for the last two reads. Exploration creates and assigns the planet. Verify `Planet.owner`, active status, five buried ore, four slots per ambit and the fleet’s home location. The fleet’s Command Ship is in `Fleet.commandStruct`. Look up the unit separately. Its starter grant can be offline if the player lacks the 50 W draw.

## 3. Budget the first build

A player and online Command Ship need 75 W together. A pending Extractor needs another 500 W. If short, [restore capacity](../../knowledge/mechanics/energy.md) first. Activate a built offline Command Ship with two charge and wait for confirmation. Give the player time to regain the one charge required for build initiation.

Choose a free land or water slot and reserve a second for a Refinery. These examples assume land slot zero is free and no Extractor exists.

```sh
structsd tx structs struct-build-initiate --from [key] --gas auto --gas-adjustment 1.5 -- [player-id] 14 land 0
structsd query tx [transaction-hash]
structsd query structs build-work [extractor-id]
structsd tx structs struct-build-compute --proof-only -- [extractor-id]
```

Read the newly assigned struct ID from the committed action. A waiting build can be worked on. Requery `build-work` and verify the same challenge, `eligible` status, current inclusive score limit and owner power before submitting once.

```sh
structsd tx structs struct-build-complete --from [key] --gas auto --gas-adjustment 1.5 -- [extractor-id] [proof] [nonce]
structsd query tx [transaction-hash]
structsd query structs production [extractor-id]
```

## 4. Activate the first daily operation

Construction releases the reservation and leaves the producer offline. Check the active planet, buried ore, available operation, two charge and 500 W of headroom. After the activation commits, read the new job and begin production.

```sh
structsd tx structs struct-activate --from [key] --gas auto --gas-adjustment 1.5 -- [extractor-id]
structsd query tx [transaction-hash]
structsd query structs production [extractor-id]
```

The next block is the earliest possible credit. Under the default rules three consecutive daily mining credits yield one stored ore. Build a type 15 Refinery in another free land or water slot when its 500 W draw fits. Activate it only with stored ore available. Six consecutive refining credits convert one ore into 1,000,000 ualpha in the player vault. See [mine, refine and convert](mine-refine-convert.md).

## 5. Defend the home

Keep the Command Ship online on station. Budget for [defenders](../../knowledge/mechanics/defense.md) and review stored ore exposure. A visitor blocks both production submissions, even behind shields. A live challenge can still be worked on during the blockade. Check the original deadline and all blockers again before submitting.
