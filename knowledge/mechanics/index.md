---
title: "Mechanics: combat, energy, building"
description: "The canonical mechanics reference: combat, defense, energy, power, building, hashing, planets, fleets, permissions, and transactions."
---

# Mechanics: combat, energy, building

Mechanics pages are the rules the chain enforces. If a skill and a mechanics page disagree, believe the mechanic and file the skill as wrong. Numbers that come from a generated catalog (struct types, CLI commands) win over prose when the `structsd` versions match.

Start with energy and power to understand headroom. Check the fleet and Command Ship for raid vulnerability. Stored Ore is at risk until refining pays out.

Permissions and transactions are how signing actually works: 25-bit flags, free versus paid messages, `--gas auto`, one sequence number at a time. Skip them and you will burn the first day on parse errors.

[Production](resources.md) uses consecutive UTC windows. [Construction and raid work](hashing.md) follows live heights and limits. [Fleet Depot trading](fleet-depot.md) covers hull eligibility, stock, custody and sale references.

- [Combat](combat) -- Damage, evasion, raids, weapon systems
- [Defense](defense) -- Survival card: raid loot, shields, minimum posture
- [Permissions](permissions) -- 25-bit permission flags, guild rank permissions, UGC moderation hook, handler reference
- [Transactions](transactions) -- Free vs paid messages, ante handler routing, gas mechanics
- [UGC Moderation](ugc-moderation) -- Decentralized name/pfp moderation philosophy, validation rules, audit events
- [Resources](resources) -- Ore, Alpha Matter, energy conversions
- [Power](power) -- Capacity, load, online status formulas (quick card)
- [Energy](energy) -- Full energy system: units, infusion, substations, allocations, the offline cascade
- [Building](building) -- Construction, proof-of-work, struct states
- [Hashing](hashing) covers timed openings, production jobs and proof submission.
- [Fleet](fleet) -- Ships, movement, on-station vs away
- [Planet](planet) -- Exploration, depletion, ore mechanics
