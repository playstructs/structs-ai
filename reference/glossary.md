---
title: Glossary of Structs terms and disambiguations
description: "Look up a term when you know the word but not the page. One-line definitions with links, plus the traps: ambit enum vs bitmask, block vs counter."
---

# Glossary of Structs terms and disambiguations

**Purpose**: A lexical index for the whole corpus. Look a term up here when you know *what it's called* but not *which page explains it*. Each entry gives a one-line definition and a link to the canonical page that owns the detail. Where two similar terms are easy to confuse, a **Disambiguation** note separates them.

This page is a **finder, not a source of truth** — when a value or rule matters, follow the link and read the canonical page. Terms are alphabetical.

---

## Quick disambiguations (the traps)

These pairs cause the most integration and tactical errors:

- **Ambit enum (0–5) vs ambit reach bitmask (1/2/4/8/16/32)** — the message/`operatingAmbit` scale vs the `possibleAmbit`/weapon-reach scale. Conflating them throws `invalid int32`. See [Ambit enum](#ambit-enum) and [Ambit reach bitmask](#ambit-reach-bitmask).
- **Block vs counter** — block needs the defender in the *target's* ambit; counter needs the defender's weapon to reach the *attacker's* ambit. See [Block](#block) and [Counter-attack](#counter-attack).
- **Multi-shot vs multi-target** — multiple projectiles at one target vs hitting multiple targets. Every weapon is single-*target*. See [Multi-shot](#multi-shot) and [Multi-target](#multi-target).
- **`capacity_exceeded`: build-limit vs power** — one error string, two causes, told apart by the number magnitude. See [capacity_exceeded](#capacity_exceeded).
- **Charge as a threshold, not a balance** — actions need a minimum charge; they reset the bar to 0, they do not subtract. See [Charge](#charge).
- **`struct_attack` stub vs full detail** — large combat payloads stream without their shot detail. See [Stub](#stub).
- **Chain event vs GRASS event** — Tendermint ABCI vs the NATS projection. See [Chain event](#chain-event) and [GRASS](#grass).
- **Offline vs deactivated** — offline is power loss (load above capacity; name the cause); deactivated is a struct switched off by choice. See [Offline](#offline) and [Deactivated](#deactivated).
- **Raid `attackerDefeated` vs defender loss** — `trigger_raid_defeat_by_destruction` defeats the *attacker*, not the defender. See [trigger_raid_defeat_by_destruction](#trigger_raid_defeat_by_destruction).

---

## A

### Address
A Cosmos `structs1…` signing key bound to a player. The player has one **primary** address; additional addresses can be registered. Permission bits live on the address as well as on objects. → [permissions.md](../knowledge/mechanics/permissions.md), [address queries](../api/queries/address.md)

### Agreement
A paid energy subscription between a [provider](#provider) and a consumer: contracted `capacity` for a block window, backed by an allocation. → [energy-market.md](../knowledge/economy/energy-market.md), [agreement schema](../schemas/entities/agreement.md)

### Allocation
A routing of power capacity from a source (player, reactor, struct, or substation) to a destination, adding to the destination's `capacity` and the source's `load`. Types: `static` (fixed), `dynamic` (updatable), `automated` (one per source, auto-resizes to the source's full capacity), `provider-agreement` (system). Connecting one to a substation needs permission only on **your own** allocation. → [energy.md — Allocations](../knowledge/mechanics/energy.md#allocations)

### Alpha Base
*(Codex term)* The human Codex's name for a player's planetary mining operation — the planet plus its base structs (Extractor, Refinery, defenses). → [planet.md](../knowledge/mechanics/planet.md), [codex-crosswalk.md](codex-crosswalk.md)

### Alpha Drift
*(Codex term)* The Codex's lore name for using the Command Ship's Alpha Drive to redeploy between battlegrounds — i.e. moving the only movable struct across ambits (`struct-move`). → [combat.md — Command Ship Ambit Mobility](../knowledge/mechanics/combat.md#command-ship-ambit-mobility)

### Alpha Matter
The refined, secure resource. Cannot be stolen by a raid (unlike ore). Produced by refining ore into the owner's **vault**; used for infusion, staking, agreements, guild founding and guild tokens. The human Codex calls raw, stealable ore "Alpha Ore." → [resources.md](../knowledge/mechanics/resources.md)

### Alpha Ore
*(Codex term)* The human Codex's name for raw, unrefined, **stealable** ore — our [Ore](#ore-storedore--planet-ore) (player `storedOre` / `StoredOreAttributeId`; unmined ore is the planet's `buriedOre` / `BuriedOreAttributeId`). Refine it to secure it as Alpha Matter. → [resources.md](../knowledge/mechanics/resources.md)

### Ambit
One of four combat layers — **Water, Land, Air, Space** — plus two special values (`none`, `local`). A struct operates in one ambit; weapons reach specific ambits. → [combat.md — Ambit Targeting](../knowledge/mechanics/combat.md#ambit-targeting)

### Ambit enum
The ambit numbering used by transaction messages and a struct's stored `operatingAmbit`: `none=0, water=1, land=2, air=3, space=4, local=5`. Pass this (or the CLI name `space|air|land|water`) when building or moving. → [building.md — Ambit Encoding](../knowledge/mechanics/building.md#ambit-encoding)

### Ambit reach bitmask
The ambit numbering used by `possibleAmbit` and weapon-reach fields, where `bit = 1 << enum`: `none=1, water=2, land=4, air=8, space=16, local=32`. Combined with OR (e.g. `6` = land+water). **Not** the enum. → [api/integration-notes.md — Ambit](../api/integration-notes.md#ambit-enum-vs-reach-bitmask)

### Ante
The Cosmos ante handler that classifies a tx as free (Structs gameplay / selected staking) or paid. Free msgs still need sequence, signatures, and charge. → [transactions.md](../knowledge/mechanics/transactions.md)

### Armour
A unit defense (Tank, and the power generators) that reduces incoming damage by 1. Negated by armour-piercing weapons. → [combat.md — Weapon Control vs Defense Type](../knowledge/mechanics/combat.md#weapon-control-vs-defense-type)

### Armour-piercing
A weapon property (Battleship primary) that ignores the target's damage reduction. → [combat.md — Multi-Shot Damage](../knowledge/mechanics/combat.md#multi-shot-damage)

### attackerDefeated
A raid status: the raiding fleet's own Command Ship was destroyed while away, so the fleet is defeated and sent home. The result of [trigger_raid_defeat_by_destruction](#trigger_raid_defeat_by_destruction). → [combat.md — Raid statuses](../knowledge/mechanics/combat.md#raid-statuses)

### autoraid
The Structs Desktop Raid Order (native loop `auto_raid`, configured with the `structs_players` command): it scores reachable players and dispatches a `raider` [Replicant](#replicant) to raid them. `w_grudge` is the [Rival](#rival) weight; the `hunt_*` fields are the [Patrol](#patrol) settings. Off until enabled; defaults to `autonomy: advise`. Arming `autonomy: auto` is a Tier-2 standing grant — see [Standing Automation Grants](#standing-automation-grants). → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md), [SAFETY.md](../SAFETY.md)

### autoresponse
The Structs Desktop Response Order (native loop `auto_response`, configured with the `structs_players` command) that reacts to a raid alarm: identifies the attacker, adds them to the [Rival](#rival) list (`kind: grudge`), restores the Command Ship and recalls an away fleet, and can fire co-located shooters at the raider's Command Ship. Off until enabled; defaults to `autonomy: advise`. Even in advise mode it accumulates Rivals that later feed `autoraid`. → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md), [SAFETY.md](../SAFETY.md)

### away
A fleet state: the fleet (and its Command Ship) has left its home planet. While away, you cannot build/mine at home, **and your home planet's shields are vulnerable**. Required to raid. → [fleet.md](../knowledge/mechanics/fleet.md)

## B

### bait
*(retired)* → see **[Decoy](#decoy)**. The MCP role id `bait` is unchanged.

### Ballistic weapon
*(Codex term)* The human Codex's weapon class for mass-accelerator/kinetic munitions — our **unguided** weapons. Evaded by Defensive Maneuver. → [Guided / Unguided](#guided--unguided)

### Bank convert
Open-market `guild-bank-convert` (ualpha → existing `uguild.{id}` at the live collateral ratio, convert-in fee stays in collateral) and `guild-bank-convert-token` (atomic token → alpha → other token). Distinct from privileged mint/redeem. `minAmountToken` is the slippage floor. → [guild-banking.md](../knowledge/economy/guild-banking.md)

### Battery
*(Codex/UI term)* The human Codex's name for what powers player actions — our **[Charge](#charge)** (a per-player, per-block threshold that resets to 0 on use). **Caveat:** the on-screen "Battery Level" *bars* are a UI display scale, **not** the raw charge value — do not equate a bar number with a charge cost. → [building.md — Charge Accumulation](../knowledge/mechanics/building.md#charge-accumulation), [codex-crosswalk.md](codex-crosswalk.md)

### Battlegrounds
*(Codex term)* The human Codex's name for the four combat layers (Land/Water/Air/Space) — our **[Ambit](#ambit)**. → [combat.md — Ambit Targeting](../knowledge/mechanics/combat.md#ambit-targeting)

### Behaviour
A [Replicant](#replicant)'s profile in Structs Desktop: loadout, capabilities, temperament and replication weight. Built-in Behaviours include [Decoy](#decoy) (role `bait`), `productive` and `raider`; the MCP calls them profiles (`structs_players` `profile`). → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md)

### Block
A defender soaking the volley meant for the struct it protects. Deterministic, no roll: the first defender in store key order that is ready (struct and owner online), still co-located, and in the **target's** ambit blocks, if the weapon is blockable and the shot was not evaded. Attempted every shot. → [combat.md — Blocking](../knowledge/mechanics/combat.md#blocking)

### block_raid_start
A GRASS category fired when a planet's raid vulnerability clock (`blockStartRaid`) is armed. → [api/streaming/event-types.md](../api/streaming/event-types.md#planet-events)

### blockStartBuild / blockStartOreMine / blockStartOreRefine / blockStartRaid
The clocks that drive proof-of-work difficulty. Build's clock is per-struct (`blockStartBuild`). Mine and refine clocks live on the **planet** (`planetBlockStartOreMine` / `planetBlockStartOreRefine`); completing any extractor/refinery resets the shared planet clock. Deactivate decrements quantity; the clock stays until quantity returns to 0. Raid pause **shifts** planet clocks so pre-raid age is preserved (`under_raid` while a visitor heads the queue). Raid's own clock arms when the defender becomes vulnerable (`0` = not raidable). → [hashing.md](../knowledge/mechanics/hashing.md)

### Breach
*(Codex term)* The human Codex's name for a raid's completion phase — the countdown that runs once a defender's planet is vulnerable (no on-station Command Ship), ending in ore seizure. Our raid PoW while [shieldsVulnerable](#shieldsvulnerable). → [combat.md — What a raid does](../knowledge/mechanics/combat.md#what-a-raid-does)

### Briefing
How an agent reports Structs state to a human who does not speak the jargon: lead with the decision, translate vocabulary, date the claim. Distinct from a [context handoff](../awareness/context-handoff.md) (which briefs your future self). → [briefing.md](../awareness/briefing.md)

### brownout
*(retired)* → see **[Offline](#offline)**; the cascade is **[GridCascade](#gridcascade)** (the offline cascade).

### Build
Constructing a struct: `struct-build-initiate` starts the clock, then a proof-of-work `struct-build-compute` completes and auto-activates it. → [building.md](../knowledge/mechanics/building.md)

### BuildDraw / PassiveDraw
A struct's power draw while building (`BuildDraw`) vs while online (`PassiveDraw`). Stated in watts; the chain stores milliwatts (×1,000). **Sequential, not summed:** initiate needs BuildDraw headroom only; complete then applies PassiveDraw. Peak for equal draws is one draw, not 2×. → [building.md](../knowledge/mechanics/building.md), [power.md](../knowledge/mechanics/power.md), [struct-types.md](../knowledge/entities/struct-types.md#complete-struct-type-table)

### Build limit
The per-player cap on how many of a struct type you can own. Most planet structs and the Command Ship are 1; Orbital Shield Generator, Ore Bunker, and fleet combat structs are unlimited. Exceeding it raises [capacity_exceeded](#capacity_exceeded). → [building.md — Struct Limits](../knowledge/mechanics/building.md#struct-limits-per-player)

## C

### canDefend
Struct-type flag. Fleet types (Command Ship through type 13) are `true` and may be assigned with `struct-defense-set`. Planetary types (Ore Extractor onward, including Ore Bunker) are `false` and raise `StructCannotDefend`. → [combat.md — Assigning Defenders](../knowledge/mechanics/combat.md#assigning-defenders-struct-defense-set), [struct-types.md](../knowledge/entities/struct-types.md)

### capacity / capacitySecondary
Your power capacity: `capacity` is your own generation (the only part you can allocate out); `capacitySecondary` is what a connected substation supplies (its `connectionCapacity`, not re-allocatable). Available power = `(capacity + capacitySecondary) − (load + structsLoad)`. → [energy.md — The online equation](../knowledge/mechanics/energy.md#the-online-equation)

### capacity_exceeded
The structured error key behind `cannot handle new load requirements (required: X, available: Y)`. **Two causes, told apart by magnitude**: tiny equal integers = build-limit hit; large values = power-capacity shortage (milliwatts). → [building.md — Build Validation Order](../knowledge/mechanics/building.md#build-validation-order), [troubleshooting](../troubleshooting/common-issues.md#building-fails-cannot-handle-new-load-requirements)

### Chain event
An ABCI event structsd emits onto Tendermint `tx.events` / `block_events` (`structs.structs.EventAttack`, `ugc_moderated`, …). Not a GRASS NATS message. → [chain-events.md](../api/chain-events.md)

### Charge
A **per-player** resource = `currentBlock − lastActionBlock`. Each action's "cost" is a **minimum threshold** the bar must reach (build-initiate 1, trash 1, defense change 1, activate 2); acting resets the bar to 0. The bar grows by 1 per block with no cap, but every action resets it to 0 whatever its cost, so saving up buys nothing. Separately, the ante accepts only one charge-consuming message per player per block (`2021`). → [building.md — Charge Accumulation](../knowledge/mechanics/building.md#charge-accumulation)

### classAbbreviation
The chain's short label for a struct type (`CMD Ship`, `PDC`, `Orb. Shield`, …). The webapp and the Desktop Command window render these, so use them when naming a struct to a human. Distinct from `class`, which is identical to the type name for every current type. → [struct-types.md](../knowledge/entities/struct-types.md)

### Cluster
Structs Desktop's shared proof-of-work: players and devices contribute hashing to each other's proofs (Contribute, In sync), and it is also a Command window section and a Ping kind (Cluster call). Formerly "crew"; unrelated to the `crew.oh.energy` hostname. → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md), [hashing.md](../knowledge/mechanics/hashing.md)

### CMD Ship / Spearpoint
*(Codex term)* The human Codex's names — "CMD Ship" and the ST-21 "Spearpoint" — for the [Command Ship](#command-ship). → [combat.md — Struct Destruction](../knowledge/mechanics/combat.md#struct-destruction)

### Command Ship
The single movable struct (type 1, 1 per player, 6 HP). Required for planet ops; defends the home planet while the fleet is on station. Destroyable but rebuildable. → [struct-types.md](../knowledge/entities/struct-types.md), [combat.md — Struct Destruction](../knowledge/mechanics/combat.md#struct-destruction)

### Command window
The Structs Desktop commander window (MCP `structs_board`), called Team Ops while the command layer is off. Its sections are Sitrep, War, Armada, Orders, Power, Cluster, Ledger, Guild, Galaxy and System; it can also be served to a browser under `/board/`. → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md)

### Commission
The reactor's cut of an infusion (default 4%). The infuser keeps `1 − commission` on their own `capacity`. → [energy.md — Infusion](../knowledge/mechanics/energy.md#creating-capacity-infusion-splits-964)

### connectionCapacity
The share a substation gives each connected player (its `capacitySecondary`): `floor(max(floor(capacity × 9/10) − load, 0) / max(connectionCount, 1))`, capped by nonzero `connectionCapacityMaximum`. Zero maximum means unlimited. Recomputed when inputs, load, connections, or the maximum change. → [energy.md — Substations](../knowledge/mechanics/energy.md#substations-connectioncapacity-dilutes)

### connectionCapacityMaximum
The optional substation cap on each player’s share, in mW; 0 means unlimited. It guarantees no minimum and does not cap outgoing allocations. → [energy.md — Substations](../knowledge/mechanics/energy.md#substations-connectioncapacity-dilutes)

### Counter-attack
Return damage from a defender or the target, fired at most once per `struct-attack` invocation. Requires the counter-attacker's weapon to reach the **attacker's** ambit (ambit-independent of what it defends). Defenders take no counter damage. → [combat.md — Counter-Attack](../knowledge/mechanics/combat.md#counter-attack)

### crew
*(retired, as shared proof-of-work)* → see **[Cluster](#cluster)**. The guild host `crew.oh.energy` keeps its name.

### Diversity bonus
Extra reactor capacity for spreading stake across many reactors: `Σp × 50% × min(1, (Σp²/Σp_i² − 1)/9)` — none for one reactor, ≈5.6% at two evenly funded, 50% at ten or more. Recomputed on every infuse/defuse/migration; read it with `owner-reactor-diversity`. → [energy.md — The owner diversity bonus](../knowledge/mechanics/energy.md#the-owner-diversity-bonus)

## D

### -D flag
The difficulty target on `*-compute` commands: meant to make the CLI wait until difficulty decays to `D` before hashing. `-D 3` is the default. In the structsd v0.23.0 CLI the gate is inverted and does not wait: hashing starts at launch. → [building.md — The -D Flag](../knowledge/mechanics/building.md#the--d-flag)

### Deactivated
A struct switched off by choice (`struct-deactivate`); it stops drawing power and stays off until reactivated. Distinct from [Offline](#offline), which is power loss. → [building.md — Struct State Machine](../knowledge/mechanics/building.md#struct-state-machine)

### Decoy
A built-in Structs Desktop [Behaviour](#behaviour) (MCP role `bait`): a [Replicant](#replicant) that mines so ore piles up where raiders will see it. Formerly Bait. → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md)

### Defender
A struct assigned via `struct-defense-set` to protect another. The defender's type must have `canDefend: true` (fleet types; planetary types cannot defend). Assignment also requires co-located, built, and online. Ambit only governs whether it blocks (same ambit) or merely counters (cross ambit). → [combat.md — Assigning Defenders](../knowledge/mechanics/combat.md#assigning-defenders-struct-defense-set)

### Defensive Maneuver
A unit defense (High Altitude Interceptor) that evades **unguided** weapons 66% of the time. Beaten by guided weapons. → [combat.md — Weapon Control vs Defense Type](../knowledge/mechanics/combat.md#weapon-control-vs-defense-type)

### demilitarized
A raid status: the planet was completed (its owner explored away once buried ore reached 0) and each visiting fleet was sent home. It does not mean "no defenders". → [combat.md — Raid statuses](../knowledge/mechanics/combat.md#raid-statuses)

### Defusion
Withdrawing infused Alpha from a reactor (`reactor-defuse`). Fuel stays until the unbonding cooldown finishes; then Alpha returns. Not the unused chain event `EventAlphaDefuse`. → [energy.md — Infusion](../knowledge/mechanics/energy.md#creating-capacity-infusion-splits-964)

### Difficulty
The proof-of-work target = number of leading hex zeros required. Decays with the operation's age from 64 (fresh, impossible) toward 1 (aged, instant). The D=8→D=9 jump is the "cliff". → [hashing.md — Difficulty and Decay](../knowledge/mechanics/hashing.md#difficulty-and-decay)

## E

### Evasion
A per-target roll where the target's defense type may dodge an entire volley. Guided vs Signal Jamming, or unguided vs Defensive Maneuver, miss 66% of the time. Planetary interceptors can also evade. → [combat.md — Evasion](../knowledge/mechanics/combat.md#evasion)

## F

### Fleet
Your mobile group of structs, including the Command Ship. States: `onStation` (home) or `away`. → [fleet.md](../knowledge/mechanics/fleet.md)

### fleet_advance
A category present in the enum but **not emitted** by the current indexer; fleet movement surfaces as `fleet_depart` then `fleet_arrive`. → [api/streaming/event-types.md](../api/streaming/event-types.md#planet-events)

## G

### Generators (Field / Continental Power Plant / World Engine)
Planet power structs (types 20/21/22). Hardened HP and carry `armour` (damage reduction 1). They raise capacity, not neighbours' HP. → [struct-types.md](../knowledge/entities/struct-types.md)

### Guild founding
`guild-create [reactor id] [endpoint] [substation id]` — a paid transaction, not a puzzle: 2,000,000 ualpha leaves the founder's vault, 1,000,000 is burned and 1,000,000 becomes Central Bank collateral minting 1,000,000 `uguild.<id>` into the guild vault. The reactor's validator must be bonded and not jailed. Legacy `proof`/`nonce` fields are rejected. → [structs-guild](/skills/structs-guild/SKILL.html), [guild-banking.md](../knowledge/economy/guild-banking.md)

### Guild vault
The guild's own protocol account (`0-N` owner). Holds founding tokens, mint output and rank-sale revenue; spent with `vault-send` by a key holding `PermTokenTransfer` on the guild. The guild's Alpha here is what the app calls the **treasury**. → [Vault](#vault)

### GRASS
Game Real-time Application Streaming Service — real-time game events over NATS WebSocket, hosted per guild. Indexer projection of chain events, not a 1:1 mirror. → [structs-streaming SKILL](/skills/structs-streaming/SKILL.html), [chain-events.md](../api/chain-events.md)

### GRASS subject
The NATS subject a GRASS event is published on. Grid and planet subjects end with the owning `player_id` (`structs.grid.{object_type}.{object_id}.{player_id}`, `structs.planet.{planet_id}.{player_id}`; `noPlayer` when unresolved) and their payloads carry a `player_id` field. NATS `*` matches one token and `>` matches the rest, so match a planet with `structs.planet.{id}.*`, not `structs.planet.*`. → [subscription-patterns.md](../api/streaming/subscription-patterns.md)

### GridCascade
The offline cascade: when an object's `load` exceeds its `capacity`, the keeper destroys that object's outgoing allocations in creation order until load fits — cascading downstream and knocking dependents [offline](#offline). → [energy.md — Offline cascade](../knowledge/mechanics/energy.md#offline-cascade-gridcascade-destroys-allocations)

### grudge
*(retired as a UI word)* → see **[Rival](#rival)**. The MCP list kind `grudge` and the `w_grudge` weight keep their names.

### Guaranteed shots
The minimum auto-hit shots before the success-rate roll applies. Only the Starfighter Attack Run secondary has one (`= 1`); the field is `omitempty` so it's absent (=0) on every other type. → [combat.md — Multi-Shot Damage](../knowledge/mechanics/combat.md#multi-shot-damage)

### Guard / Clear guard
The Structs Desktop verbs for assigning a [defender](#defender) to a struct and removing it (chain `struct-defense-set` / `struct-defense-clear`; the MCP action stays `defend`). Defend is only the name of the Order that does this automatically. → [combat.md — Assigning Defenders](../knowledge/mechanics/combat.md#assigning-defenders-struct-defense-set), [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md)

### Guided / Unguided
A weapon's control type. Guided weapons are evaded by Signal Jamming (66%); unguided weapons are evaded by Defensive Maneuver (66%). → [combat.md — Weapon Control vs Defense Type](../knowledge/mechanics/combat.md#weapon-control-vs-defense-type)

## H

### Hash types
Four struct-bound proof-of-work operations (build, mine, refine, raid), each gated by its own `PermHash*` bit. Guild founding is a payment, not a hash. → [hashing.md](../knowledge/mechanics/hashing.md)

### HP (Health)
A struct's hit points; reaches 0 → destroyed, no regeneration. Lives in `struct_attribute`, not the base struct row. → [combat.md — Health Points](../knowledge/mechanics/combat.md#health-points), [integration-notes.md](../api/integration-notes.md#where-struct-hp-and-status-live)

### hunt
*(retired)* → see **[Patrol](#patrol)**. The `autoraid` fields `hunt_guilds`, `hunt_bots_only` and `hunt_skips_rest` keep their names.

## I

### idle vs vulnerable
A **dormant** owner (no recent transactions) is not a **vulnerable** one: online status is pure power math, not activity, so a powered Command Ship keeps defending indefinitely with no player action. Never infer raidability from an inactivity signal or a UI "inactive"/"vulnerable" badge; gate on the live predicate (Command Ship online + fleet on station). A dormant owner who holds ore is a prime [siege](#siege-raid) target, not an opportunistic one. → [combat.md — Idle is not vulnerable](../knowledge/mechanics/combat.md#idle-is-not-vulnerable)

### Indirect Combat Module
Mobile Artillery's counter trait. Its own attack cannot trigger counter-damage against the **firing MA hull** (`attackCounterable: false`), but ordinary active attacks can still hit it and the trait does not protect its Command Ship or fleetmates. Separately, its zero counter values mean it cannot counter-attack when attacked. → [combat.md — Counter-Attack](../knowledge/mechanics/combat.md#counter-attack), [struct-types.md — Defensive Properties](../knowledge/entities/struct-types.md)

### Infusion
Converting Alpha Matter into power capacity at ratio 1 (1 ualpha = 1 mW; 1 gram = 1 kW). A reactor infusion splits ~96/4: the infuser keeps `1 − commission` (default 4%) on their **own** capacity, the reactor keeps the commission. It does **not** raise any substation's capacity. → [energy.md — Infusion](../knowledge/mechanics/energy.md#creating-capacity-infusion-splits-964)

### is_owner
Error when a player who **already owns a guild** tries to found another. Transfer the existing guild first. → [play/errors.md](../play/errors.md)

## J

### Jail
A jailed or missing validator zeros that reactor's infusion **ratio** (fuel stays). Unjail/rebond restores from live staking; `reactor-restart` resyncs if hooks cannot. → [energy.md](../knowledge/mechanics/energy.md#creating-capacity-infusion-splits-964)

### Jamming Satellite
Planet struct (type 17, 1 per player, `noUnitDefenses`, built in the space ambit) that provides the planet's [low-orbit ballistic interceptor network](#low-orbit-ballistic-interceptor-network), which evades incoming **guided** ordnance aimed at planetary structs on their own planet (ambit-irrelevant; unguided passes through). → [struct-types.md](../knowledge/entities/struct-types.md), [combat.md — Other Planetary Defense Structs](../knowledge/mechanics/combat.md#other-planetary-defense-structs)

## L

### locationListExtra
Planet parameter that adds visiting-fleet slots beyond the base of one. Capacity is `1 + locationListExtra` (default extra `0` → **one** visitor). The home fleet does not consume a slot. Overflow rejects with `queue_full`. → [fleet.md](../knowledge/mechanics/fleet.md)

### Load
Power you've allocated **out** to others (distinct from `structsLoad`, the draw of your own structs). Online requires `load + structsLoad ≤ capacity + capacitySecondary`. → [energy.md — The online equation](../knowledge/mechanics/energy.md#the-online-equation)

### local (ambit)
Enum 5 / bitmask 32. The Command Ship's "current ambit" weapon flag — it attacks whatever ambit it currently occupies. → [combat.md — Ambit Targeting](../knowledge/mechanics/combat.md#ambit-targeting)

### Low-orbit ballistic interceptor network
A planetary defense (from the Jamming Satellite) that evades incoming **guided** ordnance aimed at a planetary struct on its own planet, **regardless of attacker/target ambit**, flagged `evadedByPlanetaryDefenses`. Unguided ordnance passes through untouched. → [combat.md — Other Planetary Defense Structs](../knowledge/mechanics/combat.md#other-planetary-defense-structs)

## M

### Materialized / Built / Online
Struct lifecycle bits: Materialized (slot reserved, awaiting PoW) → Built (complete, not yet online) → Online (active). → [building.md — Struct State Machine](../knowledge/mechanics/building.md#struct-state-machine)

### Multi-shot
Multiple projectiles fired at **one** target in a single volley (`primaryWeaponShots`). Distinct from multi-target. → [combat.md — Targets per attack](../knowledge/mechanics/combat.md#targets-per-attack)

### Multi-target
Hitting more than one target per volley (`primaryWeaponTargets`). **No weapon does this** — every type is `targets = 1`. → [combat.md — Targets per attack](../knowledge/mechanics/combat.md#targets-per-attack)

## N

### NATS
The messaging system GRASS rides on; agents subscribe over WebSocket. → [structs-streaming SKILL](/skills/structs-streaming/SKILL.html)

### Net α
What a raid is worth in Structs Desktop: expected ore minus priced losses. "Expected ore" is its subtitle, not the headline. → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md), [combat.md](../knowledge/mechanics/combat.md)

### Nonce / Proof
The two PoW fields on a `*-complete` message: `nonce` (the value found by brute force) and `proof` (the lowercase-hex SHA-256 digest that clears difficulty). → [hashing.md — Universal Input Format](../knowledge/mechanics/hashing.md#universal-input-format)

## O

### Object type code
The first number in a `type-index` ID: `0` guild, `1` player, `2` planet, `3` reactor, `4` substation, `5` struct, `6` allocation, `7` infusion, `8` address, `9` fleet, `10` provider, `11` agreement. StructType uses integer IDs only. → [entity-relationships.md — ID Format](../knowledge/entities/entity-relationships.md#id-format)

### Offline
Power loss: when `load + structsLoad` exceeds `capacity + capacitySecondary`, the player is offline and its build, attack, move and mine messages reject until capacity returns; recovery actions are not gated. Name the cause (a jailed validator, an expired agreement, a lost allocation). The [offline cascade](#gridcascade) can spread it downstream. Distinct from [Deactivated](#deactivated). → [power.md](../knowledge/mechanics/power.md), [offline.md](../playbooks/situations/offline.md)

### onStation
A fleet state: the fleet is at its home planet, so the Command Ship defends it (shields up). → [fleet.md](../knowledge/mechanics/fleet.md)

### Orders
Structs Desktop's standing automations: native loops (`auto_harvest`, `auto_raid`, …) and policy-engine policies (`structs_policy`) are all Orders in the app, grouped Combat · Economy · Armada · Cluster · Upkeep. An Order is running, holding or blocked by ‹X›; **Hold** offers [Stand down](#stand-down), Hold all Orders and Pause signer, and **Resume** releases them. Arming one is a [Standing Automation Grant](#standing-automation-grants). → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md)

### Ore (storedOre / planet ore)
`storedOre` (`StoredOreAttributeId`) is mined, stealable ore held by a **player** (the only raid loot). `buriedOre` (`BuriedOreAttributeId`) is unmined ore on the **planet**. LCD payloads often expose **both** as `gridAttributes.ore` — they are different attribute ids on different objects; a raider must read the **player** field. There is no `remainingOre` field on either. Refine `storedOre` to secure it as Alpha. → [resources.md](../knowledge/mechanics/resources.md)

### Ore Bunker
Planet struct (type 16). It does **not** vault or hide ore. Planetary types have `canDefend: false`. → [struct-types.md](../knowledge/entities/struct-types.md)

## P

### Pagination (chain)
List queries take `pagination.limit` (default 100, silently clamped to 1000) and `pagination.key`. `count_total` is forced off (`total` is 0) and an `offset` above 1000 is refused. Walk with `next_key`. → [api/queries/README.md](../api/queries/README.md#pagination)

### PassiveDraw
See [BuildDraw / PassiveDraw](#builddraw--passivedraw).

### Patrol
The Structs Desktop Order that looks for raid targets on its own; its settings are the `autoraid` fields `hunt_guilds`, `hunt_bots_only` and `hunt_skips_rest`. Formerly Hunt. → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md)

### Pay
*(retired)* → see **[Send](#send)**.

### PermAll
The 25-bit mask of every permission (`33554431`). `player-update-primary-address` must be signed by an address that holds `PermAll`. → [permissions.md](../knowledge/mechanics/permissions.md), [play/errors.md](../play/errors.md)

### Permission
A 25-bit flag set stored on an address or on an object (plus guild-rank worst-allowed ranks). `PermissionCheck` is the gate for every state-changing tx. → [permissions.md](../knowledge/mechanics/permissions.md)

### planet_activity
The PostgreSQL table whose inserts fire the GRASS stream; the source of full `struct_attack` shot detail when the live payload is [stubbed](#stub). → [structs-streaming SKILL](/skills/structs-streaming/SKILL.html), [database-schema.md](../schemas/database-schema.md)

### Planetary Defense Cannon (PDC)
Planet struct (type 19, 1 per player). After all targets resolve, it deals 1 damage per online cannon on the planet to any attacker of its planetary structs, once per attack message, only while the planet owner is online. Mobile Artillery and non-counterable weapons take none. Multiple players' PDCs stack. → [combat.md — Planetary Defense Cannon](../knowledge/mechanics/combat.md#planetary-defense-cannon)

### Planetary Defenses (Secure / Vulnerable)
*(Codex term)* The human Codex's framing of raid defense: an on-station Command Ship keeps a planet's defenses "Secure" (unbreachable); when it is away or destroyed they become "Vulnerable." Maps to our [Planetary shield](#planetary-shield) plus the [shieldsVulnerable](#shieldsvulnerable) predicate. → [combat.md — Raid Phases and SHIELDS_VULNERABLE](../knowledge/mechanics/combat.md#raid-phases-and-shields_vulnerable)

### Planetary shield
A planet's raid-difficulty value = base 25 + online defense-struct contributions. Higher shield = harder raid PoW (a **timer**). It is **not** the raidability gate — that is fleet/CMD state (`IsDefenderCommandStructVulnerable()`). Only matters while the planet is raidable. → [struct-types.md — Planetary Shield Contributions](../knowledge/entities/struct-types.md#planetary-shield-contributions)

### proofNonce
Per-address counter served by `query structs address`; the next nonce an `address-register` proof must carry (`CHAIN<chain-id>|REGISTERADDRESSPLAYER<id>ADDRESS<addr>NONCE<n>`). Burned on success, survives revoke. → [structs-permissions](/skills/structs-permissions/SKILL.html), [integration-notes.md](../api/integration-notes.md#address-register-proof-string-is-chain-bound)

### Proof-of-work (PoW)
The SHA-256 puzzle that finalizes build/mine/refine/raid. Difficulty decays with age. → [hashing.md](../knowledge/mechanics/hashing.md)

### Protected
A Structs Desktop standing (`structs_doctrine` list kind `protected`): a hard veto, so Desktop automation never targets that player. Formerly "Never attack". → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md)

### Proxy signup
Guild-fronted player creation (`MsgGuildMembershipJoinProxy`): sign a payload, POST to the guild, poll for your player id. Idempotent — a repeat returns `resource_already_exists` (treat as success). → [integration-notes.md — Proxy signup](../api/integration-notes.md#proxy-signup-is-idempotent)

### Provider
An energy seller attached to a substation: pricing, access policy, capacity/duration bounds. Opens [agreements](#agreement). → [energy-market.md](../knowledge/economy/energy-market.md)

## Q

### queue_full
Visiting-fleet slot full (`1 + locationListExtra`, default one visitor). Wait for a departure or send a fleet home. → [fleet.md](../knowledge/mechanics/fleet.md), [play/errors.md](../play/errors.md)

## R

### Rank purchase
Guild-configured sale of ranks for the guild's own token (`guild-update-rank-purchase`): step *n* above the entry rank costs `basePrice + (n−1)×stepIncrease`, paid from the buyer's vault into the guild vault (`guild-rank-purchase`, `guild-membership-join-by-rank-purchase`). `minimumRank = 0` disables. → [structs-guild](/skills/structs-guild/SKILL.html)

### Raid
`planet-raid-complete` — a proof-of-work assault that seizes **all** of a vulnerable defender's `storedOre`. Does not destroy the player or their structs. → [combat.md — What a raid does](../knowledge/mechanics/combat.md#what-a-raid-does)

### Raid statuses
The `RaidStatus_*` lifecycle: `initiated` → `shieldsVulnerable` → (`raidSuccessful` | `attackerRetreated` | `attackerDefeated` | `ongoing` | `demilitarized`). → [combat.md — Raid statuses](../knowledge/mechanics/combat.md#raid-statuses)

### Reactor
A chain energy source — Alpha staked into a validator from the infuser's vault. Infusing it grants the funding owner the power minus the commission (default 4%), plus any diversity bonus; the commission is the reactor's. Reversible via `reactor-defuse` (cooldown).

### Reactor stake cap
Once `reactorStakeCapMinValidators` (10) validators are bonded, a reactor at ≥ `reactorStakeCapBps` (3000 = 30%) of bonded stake refuses further `reactor-infuse` / inbound migration (`reactor stake cap exceeded`, 1613). Sticky once active. Headroom: `reactor-stake-share`. → [energy.md — The reactor stake cap](../knowledge/mechanics/energy.md#the-reactor-stake-cap)

### rocks
`playerInventory.rocks` — the spendable `ualpha` in the player's vault, and the only key `playerInventory` has. Stored ore is the grid attribute `ore`. → [Vault](#vault) → [energy.md — Infusion](../knowledge/mechanics/energy.md#creating-capacity-infusion-splits-964)

### Recoil damage
Self-damage the attacker takes after firing, applied only if it survives the whole sequence (including counters). → [combat.md — Recoil Damage](../knowledge/mechanics/combat.md#recoil-damage)

### recipient_not_eligible
`uguild.*` send rejected: destination is IBC, escrow, or an unregistered address. Send only to a registered player, a player/guild vault, the structs module, or a provider pool. → [guild-banking.md](../knowledge/economy/guild-banking.md), [play/errors.md](../play/errors.md)

### Replicant
A player Structs Desktop runs alongside the primary (MCP `structs_players`; formerly virtual player or vplayer). Each has a [Behaviour](#behaviour); growing the roster is Replicate. → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md), [team-operations.md](../playbooks/meta/team-operations.md)

### Rival
A player on the Structs Desktop Rival list (`structs_doctrine` list kind `grudge`). A Rival raises that player's target score in the Raid Order (`w_grudge`); the Response Order adds attackers automatically (those expire after 30 days, hand-added ones do not). Formerly Grudge. → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md)

## S

### Send
The Structs Desktop Ticket for giving Alpha or tokens to another owner (chain `player-send` / `vault-send`). The guild's Alpha is the **treasury**, held in the [guild vault](#guild-vault). Formerly Pay / Transport Goods. → [structs-commerce](/skills/structs-commerce/SKILL.html)

### Sequence mismatch
`account sequence mismatch` — two txs from the same key before the first landed. One tx per key; wait ~6s. → [play/errors.md](../play/errors.md)

### shieldsVulnerable
The raid-winnable state: the defender's fleet is off-station, or their Command Ship is offline/destroyed/absent (`IsDefenderCommandStructVulnerable()`). **Not** the displayed planetary shield number (that number is PoW difficulty only). A state you can **create** (see [siege raid](#siege-raid)), not only wait for. Distinct from an owner being merely [idle](#idle-vs-vulnerable). → [combat.md — Raid Phases and SHIELDS_VULNERABLE](../knowledge/mechanics/combat.md#raid-phases-and-shields_vulnerable)

### siege raid
Forcing shieldsVulnerable open on a shielded defender: with your fleet present at the target, strip same-ambit blockers and destroy the defender's Command Ship (pushing them over capacity does not switch it off), then complete the raid before they rebuild it. The active counterpart to an **opportunistic raid** (catching a defender already vulnerable). Most reliable against a dormant defender who won't rebuild. → [combat.md — Raid attack doctrine](../knowledge/mechanics/combat.md#raid-attack-doctrine)

### shield_change
A GRASS category fired when a planet's shield value changes. → [api/streaming/event-types.md](../api/streaming/event-types.md#planet-events)

### Signal Jamming
A **unit-level** defense (Battleship, Pursuit Fighter, Cruiser) that evades **guided** weapons 66% of the time. It is a per-struct field, distinct from the planet-wide [low-orbit ballistic interceptor network](#low-orbit-ballistic-interceptor-network) — both can cause guided fire to miss, and both stack against guided attacks on a defended planet. Beaten by unguided weapons. → [combat.md — Weapon Control vs Defense Type](../knowledge/mechanics/combat.md#weapon-control-vs-defense-type)

### Slots
Build positions: **4 per ambit** (space/air/land/water) on **both** the planet and the fleet. A build reserves its slot immediately at initiate; counts are fixed (ore/power capacity scale separately). Fleet-category structs use fleet slots, planet-category use planet slots. → [building.md — Slots](../knowledge/mechanics/building.md#slots)

### Smart weapon
*(Codex term)* The human Codex's weapon class for self-guided munitions — our **guided** weapons. Evaded by Signal Jamming. → [Guided / Unguided](#guided--unguided)

### Stand down
The Structs Desktop **Hold** option that holds the six [Orders](#orders) that spend charge (Defend, Response, Raid, Patrol, Build, Rebuild losses) and leaves the rest running; **Resume** releases them. MCP: `structs_policy` `hold {scope: stand_down}`. → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md)

### Standing Automation Grants
Enabling a Structs Desktop [Order](#orders) (native loop) is not a single transaction — it is a standing grant to sign an open-ended series. Economic Orders (`harvest`, `autobuild`, `autodefend`, `infuse`) are Tier 1; Sweep, Replicate and Cluster sign too and are standing grants as well; a `structs_doctrine` preset arms several at once; combat Orders (`autoresponse`, `autoraid`) are Tier 2 and must not run under full autonomy without an explicit commander decision. → [SAFETY.md — Standing Automation Grants](../SAFETY.md)

### Stealth Mode
A unit defense (Stealth Bomber, Submersible) that blocks cross-ambit targeting only; same-ambit structs can still hit. Attacking breaks stealth. → [combat.md — Stealth](../knowledge/mechanics/combat.md#stealth)

### Status (numeric)
A struct's `status` is a `StructState` **bit-flag**, not an enum: Materialized 1, Built 2, Online 4, Stored 8, Hidden 16, Destroyed 32, Locked 64. E.g. `7` = online, `35` = destroyed. → [building.md — Status field (numeric)](../knowledge/mechanics/building.md#status-field-numeric)

### Stub
The reduced envelope the GRASS stream sends in place of a `planet_activity` payload (e.g. a large `struct_attack`) that exceeds ~7995 bytes. It keeps `{subject, planet_id, player_id, seq, category, time, stub:'true'}` (note `stub` is the string `'true'`) and drops the heavy `detail`. Pull the full shot detail from `planet_activity` by `seq`/`planet_id`. → [structs-streaming SKILL — Combat Event Payloads](/skills/structs-streaming/SKILL.html#combat-event-payloads)

### StructCannotDefend
Error assigning a planetary type (`canDefend: false`, including Ore Bunker) as a defender. Only fleet types work. → [combat.md](../knowledge/mechanics/combat.md#assigning-defenders-struct-defense-set), [play/errors.md](../play/errors.md)

### struct_attack
The GRASS category for an attack, carrying per-shot `eventAttackShotDetail[]` — unless [stubbed](#stub). → [integration-notes.md — struct_attack event detail schema](../api/integration-notes.md#struct_attack-event-detail-schema)

### struct_health
The GRASS effect category for an HP change; always streams in full (use it to detect combat when `struct_attack` is stubbed). → [api/streaming/event-types.md](../api/streaming/event-types.md#struct-events)

### structsLoad
The power drawn by a player's own online structs: `PlayerPassiveDraw` (25 W) + the sum of each online struct's `passiveDraw`. Distinct from `load` (power allocated out). A non-zero `structsLoad` — not `capacity > 0` — is the real "this player is functioning" signal. → [energy.md — The online equation](../knowledge/mechanics/energy.md#the-online-equation)

### StructSweepDelay
The ~5-block window after destruction where a slot may still reference the dead struct ID. `destroyed_block` records the exact height. → [building.md — Struct State Machine](../knowledge/mechanics/building.md#struct-state-machine)

### Substation
Infrastructure that pools power capacity and shares it evenly across connected players (each gets `connectionCapacity`). Fed by allocations; shares depend on the 10% loss, outgoing load, connection count, and optional per-player maximum. → [energy.md — Substations](../knowledge/mechanics/energy.md#substations-connectioncapacity-dilutes)

## T

### Team Ops
*(retired)* → see **[Command window](#command-window)**. It is still the window's name while the Desktop command layer is off.

### trigger_raid_defeat_by_destruction
A Command Ship property: when a Command Ship is destroyed **while away from home**, its fleet is defeated (`attackerDefeated`) and sent home. It defeats the **attacking** fleet — not the defender. → [combat.md — What a raid does](../knowledge/mechanics/combat.md#what-a-raid-does)

## U

### under_raid
Mine/refine compute and complete reject while a visitor heads the planet's fleet queue (`locationListStart != ""`). Hashing does not keep decaying; when the queue empties, `PauseOreClocksForRaid` shifts planet clocks so pre-raid age is preserved. Do not retry compute. → [hashing.md](../knowledge/mechanics/hashing.md), [under-attack.md](../playbooks/situations/under-attack.md)

### Unguard
*(retired)* → see **[Guard / Clear guard](#guard--clear-guard)**.

### Unguided
See [Guided / Unguided](#guided--unguided).

### Vault
The deterministic protocol account every player (`1-N`) and guild (`0-N`) owns; `structsd query structs vault [owner-id]`. Refined Alpha is minted into it; reactor stake, generator fuel, agreement collateral, Central Bank operations and rank purchases are all debited from it. Spending rights are the key's token bits (`PermTokenTransfer`, `PermTokenInfuse`, …) on the owner. Move value with `vault-send` or `player-send` from the vault address. → [energy.md — Vaults](../knowledge/mechanics/energy.md#vaults-where-game-alpha-lives)

### vault_owner_mismatch
Both `--owner-id` and `--delegator-address` were given and the address is not that owner's vault. Drop one of the two flags; `--delegator-address` alone stakes from a registered key's own balance. → [structs-energy](/skills/structs-energy/SKILL.html)

### virtual player / vplayer
*(retired)* → see **[Replicant](#replicant)**. Code names such as `vplayer_bridge.rs` and the `structs_players` tool keep theirs.

## W

### warfighter
A `structs_doctrine` preset that bundles max defense with both combat Orders enabled but advising (`autonomy: advise`); the doctrine itself is set to `autonomy: auto`, so `tick` tells the agent to carry out defensive steps without asking. Explicit fields override the preset. → [structs-desktop.md](../knowledge/infrastructure/structs-desktop.md), [SAFETY.md](../SAFETY.md)

### work-failure
A `*-compute` job's hash was rejected at submit: the object's age clock moved (planet raid pause, struct rebuilt) or another completion landed first. Check the object state and relaunch compute. → [failed-compute.md](../playbooks/situations/failed-compute.md), [play/errors.md](../play/errors.md)

---

## See Also

- [SITEMAP.md](../SITEMAP.md) — full file map of the repository
- [codex-crosswalk.md](codex-crosswalk.md) — maps human **Codex** terms (Battlegrounds, Battery, Alpha Ore, …) to these canonical pages
- [reference/gameplay-index.md](gameplay-index.md) — gameplay documentation index
- [reference/action-quick-reference.md](action-quick-reference.md) — every game action at a glance
- [knowledge/mechanics/combat.md](../knowledge/mechanics/combat.md) — the densest source of glossary terms
- [knowledge/mechanics/hashing.md](../knowledge/mechanics/hashing.md) — proof-of-work canonical reference
- [api/integration-notes.md](../api/integration-notes.md) — data-shape gotchas for integrators
