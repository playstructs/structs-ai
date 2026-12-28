---
title: Glossary of Structs terms and disambiguations
description: "Look up a term when you know the word but not the page. One-line definitions with links, plus the traps: ambit enum vs bitmask, block vs counter."
---

# Glossary

One line for each word, and a link to the page that explains it.

---

## Easy to mix up

[Ambit enum](#ambit-enum) and [ambit bitmask](#ambit-reach-bitmask) · [Block](#block) and [counter](#counter-attack) · [Multi-shot](#multi-shot) and [multi-target](#multi-target) · [Offline](#offline) and [deactivated](#deactivated) · [Chain event](#chain-event) and [GRASS](#grass) · [Planetary shield](#planetary-shield) and [shieldsVulnerable](#shieldsvulnerable) · the two causes of [capacity_exceeded](#capacity_exceeded)

---

## A

### Address
A Cosmos `structs1…` signing key bound to a player. The player has one **primary** address; additional addresses can be registered. Permission bits live on the address as well as on objects. → [Permission System](../knowledge/mechanics/permissions.md), [address queries](../api/queries/address.md)

### Agreement
A paid energy subscription between a [provider](#provider) and a consumer: contracted `capacity` for a block window, backed by an allocation. → [Energy market](../knowledge/economy/energy-market.md), [agreement schema](../schemas/records.md#agreement)

### Allocation
Power sent from a guild, player, reactor or substation to a substation. Use `dynamic`: it is the only type you can change. → [Allocations](../knowledge/mechanics/energy.md#allocations)

### Alpha Matter
The refined, secure resource. Cannot be stolen by a raid (unlike ore). Produced by refining ore into the owner's **vault**; used for infusion, staking, agreements, guild founding and guild tokens. The human Codex calls raw, stealable ore "Alpha Ore." → [Resource Mechanics](../knowledge/mechanics/resources.md)

### Ambit
One of four combat layers — **Water, Land, Air, Space** — plus two special values (`none`, `local`). A struct operates in one ambit; weapons reach specific ambits. → [Ambit Targeting](../knowledge/mechanics/combat.md#ambit-targeting)

### Ambit enum
The ambit numbering used by transaction messages and a struct's stored `operatingAmbit`: `none=0, water=1, land=2, air=3, space=4, local=5`. In a message pass the number; on the CLI pass the name, `space|air|land|water`. → [Ambit Encoding](../knowledge/mechanics/building.md#ambit-encoding)

### Ambit reach bitmask
The ambit numbering used by `possibleAmbit` and weapon-reach fields, where `bit = 1 << enum`: `none=1, water=2, land=4, air=8, space=16, local=32`. Combined with OR (e.g. `6` = land+water). **Not** the enum. → [Ambit](../api/integration-notes.md#ambit-enum-vs-reach-bitmask)

### Ante
The Cosmos ante handler that classifies a tx as free (Structs gameplay / selected staking) or paid. Free msgs still need sequence, signatures, and charge. → [Transactions and gas](../knowledge/mechanics/transactions.md)

### Armour
A unit defense (Tank, and the power generators) that reduces incoming damage by 1. Negated by armour-piercing weapons. → [Weapon Control vs Defense Type](../knowledge/mechanics/combat.md#weapon-control-vs-defense-type)

### Armour-piercing
A weapon property (Battleship primary) that ignores the target's damage reduction. → [Multi-Shot Damage](../knowledge/mechanics/combat.md#multi-shot-damage)

### attackerDefeated
A raid status: the raiding fleet's own Command Ship was destroyed while away, so the fleet is defeated and sent home. The result of [trigger_raid_defeat_by_destruction](#trigger_raid_defeat_by_destruction). → [Raid statuses](../knowledge/mechanics/combat.md#raid-statuses)

### autoraid
The Raid Order: picks targets and sends raiders. Off until enabled; defaults to `autonomy: advise`. Arming `autonomy: auto` is a Tier-2 standing grant — see [Standing Automation Grants](#standing-automation-grants). → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md), [Safety and approval](../SAFETY.md)

### autoresponse
The Response Order: fights back when you are raided. Off until enabled; defaults to `autonomy: advise`. Even in advise mode it accumulates Rivals that later feed `autoraid`. → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md), [Safety and approval](../SAFETY.md)

### away
A fleet away from home leaves the planet vulnerable and blocks planet construction. Check each producer’s activation and submission blockers separately.

## B

### Bank convert
Open-market `guild-bank-convert` (ualpha → existing `uguild.{id}` at the live collateral ratio, convert-in fee stays in collateral) and `guild-bank-convert-token` (atomic token → alpha → other token). Distinct from privileged mint/redeem. `minAmountToken` is the slippage floor. → [Central Banks](../knowledge/economy/guild-banking.md)

### Behaviour
A Replicant's profile: what it builds and how it acts. The MCP calls it a profile. → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md)

### Block
A defender takes the whole volley meant for the struct it guards. It must be online, in the same place, and in the **target's** ambit. The first ready one blocks. No dice. → [Blocking](../knowledge/mechanics/combat.md#blocking)

### block_raid_start
A GRASS event reporting the raid clock’s start height (`blockStartRaid`). Zero means no active raid clock. → [GRASS Event Types](../api/streaming/event-types.md#planet-events)

### Briefing
How an agent reports Structs state to a human who does not speak the jargon: lead with the decision, translate vocabulary, date the claim. Distinct from a [context handoff](../awareness/context-handoff.md) (which briefs your future self). → [Brief your commander](../awareness/briefing.md)

### Build
`struct-build-initiate` starts it, and a proof finishes it. The struct then switches on, except an Extractor or Refinery, which you activate. → [Building Mechanics](../knowledge/mechanics/building.md)

### BuildDraw / PassiveDraw
What a struct draws while building, and while online. You need room for one at a time, not both. → [Building Mechanics](../knowledge/mechanics/building.md), [Energy and load](../knowledge/mechanics/energy.md), [Struct types](../knowledge/entities/struct-types.md#complete-struct-type-table)

### Build limit
The per-player cap on how many of a struct type you can own. Most planet structs and the Command Ship are 1; Orbital Shield Generator, Ore Bunker, and fleet combat structs are unlimited. Exceeding it raises [capacity_exceeded](#capacity_exceeded). → [Struct Limits](../knowledge/mechanics/building.md#struct-limits-per-player)

## C

### canDefend
Struct-type flag. Fleet types (Command Ship through type 13) are `true` and may be assigned with `struct-defense-set`. Planetary types (Ore Extractor onward, including Ore Bunker) are `false` and raise `StructCannotDefend`. → [Assigning Defenders](../knowledge/mechanics/combat.md#assigning-defenders-struct-defense-set), [Struct types](../knowledge/entities/struct-types.md)

### capacity / capacitySecondary
`capacity` is stored primary generation. Read `usablePrimaryCapacity` from `owner-reactor-diversity` for online checks. `capacitySecondary` is your share from a substation. → [The online equation](../knowledge/mechanics/energy.md#the-online-equation)

### capacity_exceeded
The structured error key behind `cannot handle new load requirements (required: X, available: Y)`. **Two causes, told apart by magnitude**: tiny equal integers = build-limit hit; large values = power-capacity shortage (milliwatts). → [Build Validation Order](../knowledge/mechanics/building.md#build-validation-order), [troubleshooting](../troubleshooting/common-issues.md#building-fails-cannot-handle-new-load-requirements)

### Chain event
An ABCI event structsd emits onto Tendermint `tx.events` / `block_events` (`structs.structs.EventAttack`, `ugc_moderated`, …). Not a GRASS NATS message. → [Chain events (Cosmos / Tendermint)](../api/chain-events.md)

### Charge
Blocks since your last action, one bar for the whole player. An action needs a minimum and resets it to 0. You cannot save it up. → [Charge Accumulation](../knowledge/mechanics/building.md#charge-accumulation)

### classAbbreviation
The chain's short label for a struct type (`CMD Ship`, `PDC`, `Orb. Shield`, …). The webapp and the Desktop Console render these, so use them when naming a struct to a human. Distinct from `class`, which is identical to the type name for every current type. → [Struct types](../knowledge/entities/struct-types.md)

### Cluster
Players and devices hashing each other's proofs. Also a kind of Ping. → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md), [Proof-of-work](../knowledge/mechanics/hashing.md)

### Codex words: Alpha Base, Alpha Drift, Alpha Ore, Ballistic, Battery, Battlegrounds, Breach, CMD Ship, Smart weapon, Spearpoint
Names the human Codex uses for things these pages call something else. → [Codex crosswalk](codex-crosswalk.md)

### Command Ship
The single movable struct (type 1, 1 per player, 6 HP). Required for planet ops; defends the home planet while the fleet is on station. Destroyable but rebuildable. → [Struct types](../knowledge/entities/struct-types.md), [Struct Destruction](../knowledge/mechanics/combat.md#struct-destruction)

### Command window
The **Console**, Desktop's operations window (`structs_board`). Areas: Armada, Energy, Assets, Guild, Work, Intel, Sim, System and Messages. → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md)

### Commission
The reactor's cut of an infusion (default 4%). The infuser keeps `1 − commission` on their own `capacity`. → [Infusion](../knowledge/mechanics/energy.md#creating-capacity-infusion-splits-964)

### connectionCapacity
Each player's equal share of a substation: 90% of its capacity, less its load, divided by its connections. → [Substations](../knowledge/mechanics/energy.md#substations-connectioncapacity-dilutes)

### connectionCapacityMaximum
The optional substation cap on each player’s share, in mW; 0 means unlimited. It guarantees no minimum and does not cap outgoing allocations. → [Substations](../knowledge/mechanics/energy.md#substations-connectioncapacity-dilutes)

### Counter-attack
Return damage from a defender or the target, fired at most once per `struct-attack` invocation. Requires the counter-attacker's weapon to reach the **attacker's** ambit (ambit-independent of what it defends). Defenders take no counter damage. → [Counter-Attack](../knowledge/mechanics/combat.md#counter-attack)

## D

### Deactivated
A struct switched off by choice (`struct-deactivate`); it stops drawing power and stays off until reactivated. Distinct from [Offline](#offline), which is power loss. → [Struct State Machine](../knowledge/mechanics/building.md#struct-state-machine)

### Decoy
A Replicant whose ore piles up as a lure (role `bait`). → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md)

### Defender
A fleet struct set to guard another with `struct-defense-set`. Same ambit: it can block. Other ambits: it only counters. → [Assigning Defenders](../knowledge/mechanics/combat.md#assigning-defenders-struct-defense-set)

### Defensive Maneuver
A unit defense (High Altitude Interceptor) that evades **unguided** weapons 2 times in 3. Beaten by guided weapons. → [Weapon Control vs Defense Type](../knowledge/mechanics/combat.md#weapon-control-vs-defense-type)

### demilitarized
A raid status: the planet was completed (its owner explored away once buried ore reached 0) and each visiting fleet was sent home. It does not mean "no defenders". → [Raid statuses](../knowledge/mechanics/combat.md#raid-statuses)

### Defusion
Withdrawing infused Alpha from a reactor (`reactor-defuse`). Fuel stays until the unbonding cooldown finishes; then Alpha returns. Not the unused chain event `EventAlphaDefuse`. → [Infusion](../knowledge/mechanics/energy.md#creating-capacity-infusion-splits-964)

### Diversity bonus
Extra power for spreading stake: 5.6% for two equal reactors, 50% for ten. Read it with `owner-reactor-diversity`. → [The owner diversity bonus](../knowledge/mechanics/energy.md#the-owner-diversity-bonus)

## E

### Evasion
A per-target roll where the target's defense type may dodge an entire volley. Guided vs Signal Jamming, or unguided vs Defensive Maneuver, miss 2 times in 3. Planetary interceptors can also evade. → [Evasion](../knowledge/mechanics/combat.md#evasion)

## F

### Fleet
Your mobile group of structs, including the Command Ship. States: `onStation` (home) or `away`. → [Fleet](../knowledge/mechanics/fleet.md)

### fleet_advance
A category present in the enum but **not emitted** by the current indexer; fleet movement surfaces as `fleet_depart` then `fleet_arrive`. → [GRASS Event Types](../api/streaming/event-types.md#planet-events)

## G

### Generators (Field / Continental Power Plant / World Engine)
Planet power structs (types 20/21/22). Hardened HP and carry `armour` (damage reduction 1). They raise capacity, not neighbours' HP. → [Struct types](../knowledge/entities/struct-types.md)

### GRASS
Guild Rapid Alert System Stream: game events, live over NATS. Each guild runs its own. → [structs-streaming SKILL](/skills/structs-streaming/SKILL.html), [Chain events (Cosmos / Tendermint)](../api/chain-events.md)

### Guild founding
`guild-create` costs 2,000,000 ualpha from your vault. Half is burned and half backs the guild's first 1,000,000 tokens. → [structs-guild](/skills/structs-guild/SKILL.html), [Central Banks](../knowledge/economy/guild-banking.md)

### Guild vault
The guild's own protocol account (`0-N` owner). Holds founding tokens, mint output and rank-sale revenue; spent with `vault-send` by a key holding `PermTokenTransfer` on the guild. The guild's Alpha here is what the app calls the **treasury**. → [Vault](#vault)

### GRASS subject
Where an event is published. Planet and grid subjects end with the owner's ID, so use `structs.planet.{id}.*`, never `structs.planet.*`. → [Subscription Patterns](../api/streaming/README.md)

### GridCascade
The offline cascade: when an object's `load` exceeds its `capacity`, the keeper destroys that object's outgoing allocations one at a time until load fits — cascading downstream and knocking dependents [offline](#offline). → [Offline cascade](../knowledge/mechanics/energy.md#when-load-is-too-high)

### Guaranteed shots
The minimum auto-hit shots before the success-rate roll applies. Only the Starfighter Attack Run secondary has one (`= 1`); the field is `omitempty` so it's absent (=0) on every other type. → [Multi-Shot Damage](../knowledge/mechanics/combat.md#multi-shot-damage)

### Guard / Clear guard
Set or remove a [defender](#defender). The MCP action is `defend`. → [Assigning Defenders](../knowledge/mechanics/combat.md#assigning-defenders-struct-defense-set), [Structs Desktop](../knowledge/infrastructure/structs-desktop.md)

### Guided / Unguided
A weapon's control type. Guided weapons are evaded by Signal Jamming, and unguided weapons by Defensive Maneuver, 2 times in 3. → [Weapon Control vs Defense Type](../knowledge/mechanics/combat.md#weapon-control-vs-defense-type)

## H

### HP (Health)
A struct's hit points; reaches 0 → destroyed, no regeneration. Lives in `struct_attribute`, not the base struct row. → [Health Points](../knowledge/mechanics/combat.md#health-points), [Integration notes](../api/integration-notes.md#where-struct-hp-and-status-live)

## I

### idle vs vulnerable
A player who stopped playing is not an open target. A powered Command Ship at home keeps the shields up for ever. → [Idle is not vulnerable](../knowledge/mechanics/combat.md#idle-does-not-mean-shields-down)

### Indirect Combat Module
Mobile Artillery's trait: its shots draw no counter, and it never counters. It can still be attacked, and it protects nobody else. → [Counter-Attack](../knowledge/mechanics/combat.md#counter-attack), [Defensive Properties](../knowledge/entities/struct-types.md)

### Infusion
Turning Alpha into power: 1 gram makes 1 kW. A reactor gives you 96% and keeps 4%. → [Infusion](../knowledge/mechanics/energy.md#creating-capacity-infusion-splits-964)

### is_owner
Error when a player who **already owns a guild** tries to found another. Transfer the existing guild first. → [Look up an error](../play/errors.md)

## J

### Jail
A jailed or missing validator zeros that reactor's infusion **ratio** (fuel stays). Unjail/rebond restores from live staking; `reactor-restart` resyncs if hooks cannot. → [Energy and load](../knowledge/mechanics/energy.md#creating-capacity-infusion-splits-964)

### Jamming Satellite
Planet struct (type 17, one per player). It gives the planet its [interceptor network](#low-orbit-ballistic-interceptor-network). → [Struct types](../knowledge/entities/struct-types.md), [Other Planetary Defense Structs](../knowledge/mechanics/combat.md#other-planetary-defense-structs)

## L

### locationListExtra
Planet parameter that adds visiting-fleet slots beyond the base of one. Capacity is `1 + locationListExtra` (default extra `0` → **one** visitor). The home fleet does not consume a slot. Overflow rejects with `queue_full`. → [Fleet](../knowledge/mechanics/fleet.md)

### Load
Power you've allocated **out** to others (distinct from `structsLoad`, the draw of your own structs). Online requires `load + structsLoad ≤ usablePrimaryCapacity + capacitySecondary`. → [The online equation](../knowledge/mechanics/energy.md#the-online-equation)

### local (ambit)
Enum 5 / bitmask 32. The Command Ship's "current ambit" weapon flag — it attacks whatever ambit it currently occupies. → [Ambit Targeting](../knowledge/mechanics/combat.md#ambit-targeting)

### Low-orbit ballistic interceptor network
Gives the owner’s planetary structs a one-in-three chance to evade **guided** fire across ambits while the satellite and owner are online. Unguided shots pass. → [Other Planetary Defense Structs](../knowledge/mechanics/combat.md#other-planetary-defense-structs)

## M

### Materialized / Built / Online
Struct lifecycle bits: Materialized (slot reserved, awaiting PoW) → Built (complete, not yet online) → Online (active). → [Struct State Machine](../knowledge/mechanics/building.md#struct-state-machine)

### Multi-shot
Multiple projectiles fired at **one** target in a single volley (`primaryWeaponShots`). Distinct from multi-target. → [Targets per attack](../knowledge/mechanics/combat.md#targets-per-attack)

### Multi-target
Hitting more than one target per volley (`primaryWeaponTargets`). **No weapon does this** — every type is `targets = 1`. → [Targets per attack](../knowledge/mechanics/combat.md#targets-per-attack)

## N

### NATS
The messaging system GRASS rides on; agents subscribe over WebSocket. → [structs-streaming SKILL](/skills/structs-streaming/SKILL.html)

### Net α
What a raid is worth: expected ore minus the price of losses. → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md), [Combat](../knowledge/mechanics/combat.md)

## O

### Object type code
The first number in a `type-index` ID: `0` guild, `1` player, `2` planet, `3` reactor, `4` substation, `5` struct, `6` allocation, `7` infusion, `8` address, `9` fleet, `10` provider, `11` agreement, `12` Fleet Depot. StructType uses integer IDs only. → [ID Format](../knowledge/entities/entity-relationships.md#id-format)

### Offline
You draw more than you have, so you cannot build, attack, move or mine. Recovery actions still work. Name the cause when you report it. A struct you switched off yourself is [deactivated](#deactivated), not offline. → [Energy and load](../knowledge/mechanics/energy.md), [Offline](../playbooks/situations/offline.md)

### onStation
A fleet state: the fleet is at its home planet, so the Command Ship defends it (shields up). → [Fleet](../knowledge/mechanics/fleet.md)

### Orders
Desktop's standing automations, each running, holding or blocked. Arming one is a [Standing Automation Grant](#standing-automation-grants). → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md)

### Ore (storedOre / planet ore)
`storedOre` belongs to the **player** and can be stolen. `buriedOre` is still in the **planet** and cannot. The LCD calls both `ore`, so check whose object you read. → [Resource Mechanics](../knowledge/mechanics/resources.md)

### Ore Bunker
Planet struct (type 18). It adds 50 to the shield. It does **not** vault or hide ore. Planetary types have `canDefend: false`. → [Struct types](../knowledge/entities/struct-types.md)

## P

### Pagination (chain)
List queries take `pagination.limit` (default 100, silently clamped to 1000) and `pagination.key`. `count_total` is forced off (`total` is 0) and an `offset` above 1000 is refused. Walk with `next_key`. → [Chain queries](../patterns/README.md#lists)

### PassiveDraw
See [BuildDraw / PassiveDraw](#builddraw--passivedraw).

### Patrol
The Order that looks for raid targets by itself (`hunt_*` settings). → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md)

### PermAll
The 25-bit mask of every permission (`33554431`). `player-update-primary-address` must be signed by an address that holds `PermAll`. → [Permission System](../knowledge/mechanics/permissions.md), [Look up an error](../play/errors.md)

### Permission
A 25-bit flag set stored on an address or on an object (plus guild-rank worst-allowed ranks). `PermissionCheck` is the gate for every state-changing tx. → [Permission System](../knowledge/mechanics/permissions.md)

### planet_activity
The PostgreSQL table whose inserts fire the GRASS stream; the source of full `struct_attack` shot detail when the live payload is [stubbed](#stub). → [structs-streaming SKILL](/skills/structs-streaming/SKILL.html), [Structs Database Schema](../schemas/database-schema.md)

### Planetary Defense Cannon (PDC)
Planet struct (type 19, one per player). Deals 1 damage to a surviving attacker once per counterable attack on a planetary struct, even after an evade or block. The cannon and its owner must be online. → [Planetary Defense Cannon](../knowledge/mechanics/combat.md#planetary-defense-cannon)

### Planetary shield
The base shield of 25 plus contributions from defenses. This number sets the raid work range when [shieldsVulnerable](#shieldsvulnerable) applies. → [Planetary Shield Contributions](../knowledge/entities/struct-types.md#planetary-shield-contributions)

### proofNonce
Per-address counter served by `query structs address`; the next nonce an `address-register` proof must carry (`CHAIN<chain-id>|REGISTERADDRESSPLAYER<id>ADDRESS<addr>NONCE<n>`). Burned on success, survives revoke. → [structs-permissions](/skills/structs-permissions/SKILL.html), [Integration notes](../api/integration-notes.md#address-register-proof-string-is-chain-bound)

### Proof-of-work (PoW), nonce, difficulty
The work behind a build, raid, mining step, refining step or ship sale. Also look here for: hash type, opening, production window, `-D`, `work-failure`. → [Proof-of-work](../knowledge/mechanics/hashing.md)

### Protected
A player that Desktop automation never targets. → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md)

### Proxy signup
Guild-fronted player creation (`MsgGuildMembershipJoinProxy`): sign a payload, POST to the guild, poll for your player id. Idempotent — a repeat returns `resource_already_exists` (treat as success). → [Proxy signup](../api/integration-notes.md#proxy-signup-is-idempotent)

### Provider
An energy seller attached to a substation: pricing, access policy, capacity/duration bounds. Opens [agreements](#agreement). → [Energy market](../knowledge/economy/energy-market.md)

## Q

### queue_full
Visiting-fleet slot full (`1 + locationListExtra`, default one visitor). Wait for a departure or send a fleet home. → [Fleet](../knowledge/mechanics/fleet.md), [Look up an error](../play/errors.md)

## R

### Rank purchase
A guild sells ranks for its own token. A `minimumRank` of 0 turns sales off. → [structs-guild](/skills/structs-guild/SKILL.html)

### Raid
`planet-raid-complete` — a proof-of-work assault that seizes **all** of a vulnerable defender's `storedOre`. Does not destroy the player or their structs. → [What a raid does](../knowledge/mechanics/combat.md#what-a-raid-does)

### Raid statuses
The `RaidStatus_*` lifecycle: `initiated` → `shieldsVulnerable` → (`raidSuccessful` | `attackerRetreated` | `attackerDefeated` | `ongoing` | `demilitarized`). → [Raid statuses](../knowledge/mechanics/combat.md#raid-statuses)

### Reactor
A validator that turns staked Alpha into power. You can take the Alpha back after a wait. → [Infusion](../knowledge/mechanics/energy.md#creating-capacity-infusion-splits-964)

### Reactor stake cap
After ten validators bond simultaneously, the 30% limit on incoming stake stays active. An inflow that would exceed it fails with `1613`. See [the reactor stake cap](../knowledge/mechanics/energy.md#the-reactor-stake-cap).

### rocks
`playerInventory.rocks` — the spendable `ualpha` in the player's vault, and the only key `playerInventory` has. Stored ore is the grid attribute `ore`. → [Vault](#vault)

### Recoil damage
Self-damage the attacker takes after firing, applied only if it survives the whole sequence (including counters). → [Recoil Damage](../knowledge/mechanics/combat.md#recoil-damage)

### recipient_not_eligible
`uguild.*` send rejected: destination is IBC, escrow, or an unregistered address. Send only to a registered player, a player/guild vault, the structs module, or a provider pool. → [Central Banks](../knowledge/economy/guild-banking.md), [Look up an error](../play/errors.md)

### Replicant
A player account run by an operator's software. Its operator chooses the behaviour and the same game rules apply. Desktop manages Replicants through `structs_players`. See [Agentic gaming](../agentic-gaming.md#how-is-this-different-from-a-bot-or-an-npc), [Structs Desktop](../knowledge/infrastructure/structs-desktop.md) and [Several players as one](../playbooks/meta/team-operations.md).

### Rival
A player with a higher target score. Response adds attackers by itself, for 30 days. MCP kind `grudge`. → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md)

## S

### Send
Give Alpha or tokens to another owner. A guild's Alpha is its **treasury**. → [structs-commerce](/skills/structs-commerce/SKILL.html)

### Sequence mismatch
`account sequence mismatch` — two txs from the same key before the first landed. One tx per key; wait until it is included. → [Look up an error](../play/errors.md)

### shieldsVulnerable
The front visitor has a running raid clock because the defending fleet is away or its Command Ship is off, destroyed or missing. Check `raid-work` for eligibility. See [siege raid](#siege-raid). → [Raid Phases and SHIELDS_VULNERABLE](../knowledge/mechanics/combat.md#raid-phases-and-shields_vulnerable)

### siege raid
Breaking the shields yourself: destroy the defender's Command Ship at home, then finish the raid before they rebuild it. → [Raid attack doctrine](../knowledge/mechanics/combat.md#raid-attack-doctrine)

### shield_change
A GRASS category fired when a planet's shield value changes. → [GRASS Event Types](../api/streaming/event-types.md#planet-events)

### Signal Jamming
A **ship's own** defense (Battleship, Pursuit Fighter, Cruiser): guided shots miss 2 times in 3. → [Weapon Control vs Defense Type](../knowledge/mechanics/combat.md#weapon-control-vs-defense-type)

### Slots
Build positions: **4 per ambit** (space/air/land/water) on **both** the planet and the fleet. A build reserves its slot immediately at initiate; counts are fixed (ore/power capacity scale separately). Fleet-category structs use fleet slots, planet-category use planet slots. → [Slots](../knowledge/mechanics/building.md#slots)

### Stand down
Holds the six Orders that spend charge. Resume releases them. → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md)

### Standing Automation Grants
Enabling a Structs Desktop [Order](#orders) (native loop) is not a single transaction — it is a standing grant to sign an open-ended series. Economic Orders (`harvest`, `autobuild`, `autodefend`, `infuse`) are Tier 1; Sweep, Replicate and Cluster sign too and are standing grants as well; a `structs_doctrine` preset arms several at once; combat Orders (`autoresponse`, `autoraid`) are Tier 2 and must not run under full autonomy without an explicit commander decision. → [Standing Automation Grants](../SAFETY.md)

### Stealth Mode
A unit defense (Stealth Bomber, Submersible) that blocks cross-ambit targeting only; same-ambit structs can still hit. Attacking breaks stealth. → [Stealth](../knowledge/mechanics/combat.md#stealth)

### Status (numeric)
A struct's `status` is a `StructState` **bit-flag**, not an enum: Materialized 1, Built 2, Online 4, Stored 8, Hidden 16, Destroyed 32, Locked 64. E.g. `7` = online, `35` = destroyed. → [Status field (numeric)](../knowledge/mechanics/building.md#status-field-numeric)

### Stub
An event over about 8,000 bytes arrives without `detail`, with `stub: 'true'`. Fetch the full one. → [structs-streaming SKILL — Combat Event Payloads](/skills/structs-streaming/SKILL.html#combat-event-payloads)

### StructCannotDefend
Error assigning a planetary type (`canDefend: false`, including Ore Bunker) as a defender. Only fleet types work. → [Combat](../knowledge/mechanics/combat.md#assigning-defenders-struct-defense-set), [Look up an error](../play/errors.md)

### struct_attack
The GRASS category for an attack, carrying per-shot `eventAttackShotDetail[]` — unless [stubbed](#stub). → [Struct_attack event detail schema](../api/integration-notes.md#struct_attack-event-detail-schema)

### struct_health
The GRASS effect category for an HP change; always streams in full (use it to detect combat when `struct_attack` is stubbed). → [GRASS Event Types](../api/streaming/event-types.md#struct-events)

### structsLoad
What your own online structs draw, plus 25 W for you. Not `load`, which is power you send out. → [The online equation](../knowledge/mechanics/energy.md#the-online-equation)

### StructSweepDelay
The ~5-block window after destruction where a slot may still reference the dead struct ID. `destroyed_block` records the exact height. → [Struct State Machine](../knowledge/mechanics/building.md#struct-state-machine)

### Substation
Infrastructure that pools power capacity and shares it evenly across connected players (each gets `connectionCapacity`). Fed by allocations; shares depend on the 10% loss, outgoing load, connection count, and optional per-player maximum. → [Substations](../knowledge/mechanics/energy.md#substations-connectioncapacity-dilutes)

## T

### trigger_raid_defeat_by_destruction
A Command Ship property: when a Command Ship is destroyed **while away from home**, its fleet is defeated (`attackerDefeated`) and sent home. It defeats the **attacking** fleet — not the defender. → [What a raid does](../knowledge/mechanics/combat.md#what-a-raid-does)

## U

### under_raid
A visiting fleet blocks mining and refining submissions even while shields are raised. Local preparation may continue. Recheck the original attempt, deadline and Ore before sending.

### Unguided
See [Guided / Unguided](#guided--unguided).

### Vault
The account the chain holds for each player and guild. Refined Alpha arrives there, and game spending leaves from it. Your key only signs. → [Vaults](../knowledge/mechanics/energy.md#vaults-where-game-alpha-lives)

### vault_owner_mismatch
Both `--owner-id` and `--delegator-address` were given and the address is not that owner's vault. Drop one of the two flags; `--delegator-address` alone stakes from a registered key's own balance. → [structs-energy](/skills/structs-energy/SKILL.html)

## W

### warfighter
A doctrine preset: strong defense, with both combat Orders advising. The doctrine itself is set to `autonomy: auto`, so `tick` tells the agent to carry out defensive steps without asking. Explicit fields override the preset. → [Structs Desktop](../knowledge/infrastructure/structs-desktop.md), [Safety and approval](../SAFETY.md)

---

## Terms in code and MCP tools

bait: [Decoy](#decoy) · brownout: [Offline](#offline) · crew: [Cluster](#cluster) · grudge: [Rival](#rival) · hunt: [Patrol](#patrol) · Pay: [Send](#send) · Team Ops: [Console](#command-window) · Unguard: [Guard / Clear guard](#guard--clear-guard) · virtual player, vplayer: [Replicant](#replicant).

## See Also

[Sitemap](../SITEMAP.md) · [Command reference](commands/index.md)
