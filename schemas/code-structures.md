---
title: "Where each rule lives in the chain's source"
description: "Which file and function in the structsd source decides power, charge, combat, building, mining, refining and raids, for checking a rule yourself."
---

# Where each rule lives in the chain's source

To settle a question for good, read the function that decides it. Paths are under `x/structs/` in [structsd](../develop/repos.md).

| Question | File | Look for |
|---|---|---|
| Is a player online? How much power is free? | `keeper/player_cache.go` | `GetAvailableCapacity`: `(usablePrimaryCapacity + CapacitySecondary) − (Load + StructsLoad)` |
| How much can a player give away? | `keeper/player_cache.go` | `GetAllocatableCapacity`: `Capacity − Load` |
| How much charge is there? | `keeper/player_cache.go` | `GetCharge`: the block height minus the last action |
| What does exploring do? | `keeper/player_cache.go` | `AttemptPlanetExplore` |
| When is a planet finished, and what goes with it? | `keeper/planet_cache.go` | `AttemptComplete` |
| Are the shields down? | `keeper/planet_cache.go` | `IsDefenderCommandStructVulnerable` |
| May a fleet leave? | `keeper/fleet_cache.go` | `PlanetMoveReadinessCheck`: owner online, and an online Command Ship |
| What happens in an attack, in order? | `keeper/attack_context.go` | `ResolveEvasion`, `ResolveDefenders`, `ResolveAttackDamage`, `ResolveTargetCounter`, `ResolveRecoil`, `ResolvePlanetaryDefense` |
| Can this struct shoot back? Did a roll succeed? | `keeper/struct_cache.go` | `CanCounterAttack`, `IsSuccessful` |
| What changes when a struct goes on or off? | `keeper/struct_cache.go` | `GoOnline`, `GoOffline` |
| Building | `keeper/msg_server_struct_build_initiate.go`, `keeper/msg_server_struct_build_complete.go` | |
| When may a build or raid proof be sent? | `keeper/timed_work.go`, `types/timed_work.go` | `WorkView`, `WorkOpening` |
| Mining and refining steps, streaks and days | `keeper/production.go`, `keeper/production_cache.go`, `types/production_rules.go` | `ProductionJob`, `ProductionOwner`, `ProductionClock` |
| Is a mining or refining proof good? | `types/production_work.go` | `CheckWorkProof` |
| What does each struct cost, draw and do? | `types/genesis_struct_type.go` | One block for each type |
| Fixed numbers, such as 5 ore for each planet | `types/keys.go` | `PlanetStartingOre`, `PlayerPassiveDraw` |

The same rules in words: [mechanics](../knowledge/mechanics/index.md). As arithmetic: [formulas](formulas.md).
