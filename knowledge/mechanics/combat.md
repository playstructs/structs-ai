---
title: "Combat mechanics: damage, raids, weapons"
description: "The full combat system: ambit targeting, health points, damage formulas, attack resolution order, and the edge cases that decide raids."
find: what beats, best against, counter a submersible, which ship beats
redirect_from:
  - /patterns/decision-tree-combat
  - /patterns/decision-tree-combat.html
  - /examples/workflows/raid-attacker-retreated
  - /examples/workflows/raid-attacker-retreated.html
---

# Combat

Every combat rule, formula and edge case. To stay alive you need only the shorter [Defense](defense.md) card.

---

## In short

- **To hit something** you need an online struct whose weapon reaches the target's ambit, and enough charge. [What each one reaches](#weapon-target-matrix).
- **To win the exchange**, pick a target that cannot shoot back at where you stand. Both the target and the structs guarding it can counter, once each per attack.
- **To take ore**, get your fleet to the front of the queue at the planet while its Command Ship is away, offline or gone, then finish a proof. [How a raid runs](#raid-phases-and-shields_vulnerable).
- **To stay safe**, keep your own Command Ship home and online. [Defense](defense.md) is one page.

## Who can hit whom

<div data-tool="reach"><p><strong>Who can hit whom</strong> In a browser, pick a ship to see what it reaches, what the shot does and what hits back. By hand: use the two tables below.</p></div>

## Combat Actions

| Action | Message | Description |
|--------|---------|-------------|
| Attack | `struct-attack` | Direct struct-to-struct combat |
| Defend | `struct-defense-set` | Assign a fleet unit to protect another struct |
| Raid | `planet-raid-complete` | Seize the defender’s stored ore and return home |

---

## Ambit Targeting

Combat in Structs revolves around four ambits. Each struct operates in one ambit, and each weapon can only target specific ambits. This creates a strategic mesh where fleet composition and positioning determine what you can hit and what can hit you.

### Weapon Target Matrix

Which ambits each struct's primary weapon can hit:

| Struct | Lives In | Targets (Primary) | Targets (Secondary) |
|--------|----------|--------------------|---------------------|
| Command Ship | Any (movable) | Local only (flag 32 = current ambit) | — |
| Battleship | Space | Land, Water (armour-piercing) | Space |
| Starfighter | Space | Space | Space |
| Frigate | Space | Space, Air | — |
| Pursuit Fighter | Air | Air | — |
| Stealth Bomber | Air | Land, Water | — |
| High Altitude Interceptor | Air | Space, Air | — |
| Mobile Artillery | Land | Land, Water | — |
| Tank | Land | Land | — |
| SAM Launcher | Land | Space, Air | — |
| Cruiser | Water | Land, Water | Air |
| Destroyer | Water | Air, Water | — |
| Submersible | Water | Space, Water | — |

### Threatened-By Matrix

Which structs can attack into each ambit:

| Target Ambit | Threatened By |
|--------------|---------------|
| Space | Battleship (secondary), Starfighter, Frigate, High Altitude Interceptor, SAM Launcher, Submersible |
| Air | Frigate, Pursuit Fighter, High Altitude Interceptor, SAM Launcher, Cruiser (secondary), Destroyer |
| Land | Battleship, Stealth Bomber, Mobile Artillery, Tank, Cruiser |
| Water | Battleship, Stealth Bomber, Mobile Artillery, Cruiser, Destroyer, Submersible |

The Command Ship can attack into any ambit but must first move there (see below). The Battleship's armour-piercing primary covers Land and Water; its guided secondary reaches Space.

### Targets per attack

`struct-attack` accepts a **comma-separated list of target IDs**, but how many of those targets a weapon engages is governed by that weapon's `primaryWeaponTargets` / `secondaryWeaponTargets` value.

- **Every weapon is single-target** — `primaryWeaponTargets = 1` on all fleet hulls, and `secondaryWeaponTargets = 1` on the three hulls with a secondary (Battleship, Starfighter, Cruiser). The handler requires exactly one target or rejects the message with `incomplete_targeting`. Use `primaryWeapon` or `secondaryWeapon` for the weapon argument.
- This is distinct from **multi-shot** (`primaryWeaponShots`), which is how many projectiles a weapon fires *at a single target* (e.g. Starfighter Attack Run = 3 shots, 1 target).

### Ambits as numbers

Only needed when you read raw chain data or build a message by hand.

| Ambit | Reach Bit Value |
|-------|-----------------|
| none | 1 |
| Water | 2 |
| Land | 4 |
| Air | 8 |
| Space | 16 |
| local | 32 |

The four combat ambits are Water/Land/Air/Space; `none` (1) is a placeholder and `local` (32) is the Command Ship's "current ambit" flag (its weapon reaches whatever ambit it currently occupies).

**Two ambit numberings — do not conflate.** The bit values above are the **reach bitmask** (`bit = 1 << enum`) used for `StructType.possibleAmbit` and weapon-reach fields. Transaction messages (`struct-build-initiate`, `struct-move`) and a struct's stored `operatingAmbit` use a different **enum**: none=0, water=1, land=2, air=3, space=4, local=5. When building or moving, pass the enum (the CLI takes the name `space|air|land|water`), not the bitmask number. See [Ambit Encoding](building.md#ambit-encoding) and [Ambit](../../api/integration-notes.md#ambit-enum-vs-reach-bitmask).

### Command Ship Ambit Mobility

The Command Ship is the **only struct that can change ambits** (`movable=true`). All other structs are fixed in their operating ambit, and the chain rejects `struct-move` on a non-movable struct — only the Command Ship can be moved.

- **Offensive use**: Move the Command Ship to the target's ambit before attacking. It can only hit structs in its current ambit.
- **Defensive use**: If the enemy fleet can only target water, moving the Command Ship out of water protects it from direct attack.
- **CLI**: `structsd tx structs struct-move --from [key] --gas auto --gas-adjustment 1.5 -- [cmd-ship-id] fleet [new-ambit] [new-slot]` (arguments: struct id, location type, ambit, slot)

---

## Health Points

Each struct has a Max HP that determines how much damage it can absorb before destruction.

| Struct | Max HP |
|--------|--------|
| Command Ship | 6 |
| Other fleet structs (IDs 2-13) | 3 |
| Baseline planetary structs (Ore Extractor, Ore Refinery, Orbital Shield Generator, Jamming Satellite, Ore Bunker, PDC) | 6 |
| Field Generator | 8 |
| Continental Power Plant | 10 |
| World Engine | 10 |

Planetary structs are hardened so a raider cannot casually demolish a planet's infrastructure; the power generators are the toughest (and carry `armour`, damage reduction 1), making a power kill a deliberate objective. Armour-piercing weapons (Battleship primary) bypass that reduction.

- Damage reduces current HP. At 0 HP the struct is destroyed (see Struct Destruction below).
- **HP does not regenerate.** A damaged struct stays damaged.
- Defenders absorb attacks directed at the struct they protect — the protected struct only takes damage after the defender is destroyed or fails to block.

---

## Damage Formulas

### Multi-Shot Damage

```
rolled = successful_shots × weaponDamage
reduction = 0 if armourPiercing else damageReduction
damage = 0 if rolled == 0 else max(1, rolled - reduction)
health = max(0, health - damage)
```

| Variable | Description |
|----------|-------------|
| weaponShots | Number of shots per attack (`primaryWeaponShots` / `secondaryWeaponShots`) |
| weaponShotSuccessRate | Per-shot success (Numerator/Denominator) |
| weaponGuaranteedShots | Minimum number of shots that hit before the success rate roll applies (`primaryWeaponGuaranteedShots` / `secondaryWeaponGuaranteedShots`) |
| weaponDamage | Damage per successful shot |
| damageReduction | Defense reduction (target's `attackReduction`, e.g. Tank/generator armour = 1); **negated when the weapon is armour-piercing** |
| armourPiercing | If the weapon is armour-piercing (`primaryWeaponArmourPiercing` / `secondaryWeaponArmourPiercing`), the target's `damageReduction` is treated as 0 |
| health | Target current health |

The first `weaponGuaranteedShots` projectiles hit automatically if the volley lands. Roll the remaining shots separately. Apply reduction to the **combined** damage once. An evaded volley or a roll with no hits deals zero damage.

**Armour-piercing**: A weapon flagged armour-piercing negates the target's damage reduction during volley resolution. The Battleship's primary is armour-piercing — it deals full damage to Tanks and to power generators (which otherwise reduce incoming damage by 1). Each shot's piercing is reported on `EventAttackShotDetail.armourPiercing`.

The Starfighter secondary guarantees a first hit and rolls two more at 1/3 each. If the volley reaches its recipient, it deals one to three damage before armour.

> **Querying note**: `primaryWeaponGuaranteedShots` / `secondaryWeaponGuaranteedShots` are `omitempty` in the chain's JSON output. Because the value is 0 for every struct type except the Starfighter secondary, the field is **omitted entirely** from most `struct_type` query responses. A payload with no guaranteed-shots key means the value is 0, not that the field was removed from the chain. (Verified present in current `structsd` source.)

**Attack results**: Attack events include health results (remaining health after attack) in addition to damage amounts.

### Evasion

```
if weaponControl == guided then successRate = guidedDefensiveSuccessRate
else successRate = unguidedDefensiveSuccessRate
canEvade = IsSuccessful(successRate) if successRate.Numerator != 0
```

### Weapon Control vs Defense Type

The interaction between a weapon's control type (guided/unguided) and the target's defense type is the core of combat tactics. This matrix determines whether shots can be evaded:

| Target Defense | vs Guided | vs Unguided |
|----------------|-----------|-------------|
| Signal Jamming (Battleship, Pursuit Fighter, Cruiser) | **2/3 evade** | Full hit |
| Defensive Maneuver (High Alt Interceptor) | Full hit | **2/3 evade** |
| Armour (Tank, Field Generator, Continental Power Plant, World Engine) | Full hit, -1 damage | Full hit, -1 damage |
| Stealth Mode (Stealth Bomber, Submersible) | Same-ambit only | Same-ambit only |
| Indirect Combat Module (Mobile Artillery) | Full hit | Full hit |
| None | Full hit | Full hit |

**Tactical takeaways**: Use unguided weapons against Signal Jamming targets (Battleship, Pursuit Fighter, Cruiser). Use guided weapons against Defensive Maneuver targets (High Alt Interceptor). Armour reduces damage by 1 regardless of weapon control — **except** against armour-piercing weapons (Battleship primary), which ignore it entirely. The Battleship is the dedicated answer to Tanks and to armoured power generators.

**Indirect Combat is counter immunity, not damage immunity and not fleet protection.** Mobile Artillery's `attackCounterable: false` means that when the MA fires, that attack cannot trigger counter-damage against the **MA hull**. Incoming attacks still hit it normally (“Full hit” above), and the trait does not protect its Command Ship, fleetmates, blockers, or anything it defends. Each other hull is evaluated on its own attack and defenses.

### Stealth

Stealthed structs (Stealth Bomber, Submersible) are **not invisible** -- they can still be targeted by structs in the **same ambit**. Stealth blocks cross-ambit targeting only. A stealthed Submersible (water) can be attacked by other water structs, but air/land/space structs cannot target it.

- **Attacking breaks stealth**: When a stealthed struct attacks, its stealth is **instantly deactivated** (firing reveals position).
- **Re-activation**: Stealth must be manually re-activated after deactivation. Costs 2 charge (from the player's shared charge bar).
- Both `struct-stealth-activate [struct-id]` and `struct-stealth-deactivate [struct-id]` require two charge.

### Recoil Damage

Attacker takes damage after firing: `health = health - weaponRecoilDamage`. Recoil only applies if the attacker survives the entire shot sequence (including counter-attacks).

### Post-Destruction Damage

When a struct is destroyed by an attack, its type's `postDestructionDamage` is dealt to the struct that destroyed it (the attacker, or a counter-attacker), and can destroy it in turn (`applyPostDestructionDamageCore`, `struct_cache.go`). **Every current struct type sets `postDestructionDamage: 0`** (`genesis_struct_type.go`), so this never fires today; the event fields exist for future types.

### Assigning Defenders (`struct-defense-set`)

**Only structs whose type has `canDefend: true` can be assigned.** That is every **fleet** type (Command Ship through Submersible, IDs 1–13). Every **planetary** type (Ore Extractor through World Engine, IDs 14–22) has `canDefend: false` and is rejected (`StructCannotDefend`) — an Ore Bunker cannot be used as a block.

The defender and its owner must be online. Assign a different, surviving target in the same fleet or a planetary struct at the defender fleet’s location. A new assignment replaces the defender's previous target. Set and clear cost one charge each. For a tradable hull (types 2–13), a new incoming assignment beyond **64** fails with `defense_limit`. The Command Ship has no such trade limit.

Moving away preserves the registration. The absent defender cannot block or counter for that target. Returning restores eligibility if both position and readiness pass. A destroyed target can leave an assignment on a surviving defender. Clear or reassign it explicitly. A depot sale clears links immediately.

A blocker must share the **target's** ambit. A counter requires reach to the **attacker**. A water Submersible assigned to a land installation can counter eligible space or water attackers but cannot absorb a hit for that installation.

### Blocking

```
if !evaded and weapon.blockable then
  for defender in target.defenders (store key order):
    if defender.ReadinessCheck() and defender.IsProtecting(target)
       and defender.operatingAmbit == target.operatingAmbit then
      blocker = defender   // the first match blocks; no roll
      break
```

**Blocking is deterministic.** There is no block roll and no `blockingSuccessRate`. The first defender in store key order that passes every requirement below blocks, every time. It takes the whole volley meant for the target (`ResolveDefenders` and `resolveBlock`, `keeper/attack_context.go`).

**Requirements** (all must be true):
1. The shot was NOT evaded -- block does not fire on evaded shots
2. Weapon must be blockable (`GetWeaponBlockable` returns true)
3. Defender must pass ReadinessCheck -- struct online AND owner online
4. Defender must still be co-located with the target (`IsProtecting`)
5. Defender must be in the **same ambit as the target being defended** (not the attacker)
6. The attacker survived every defender counter -- a destroyed attacker's volley is voided, so nothing is blocked

One eligible blocker receives the entire volley, including all three projectiles of an Attack Run.

### Counter-Attack

Each struct can counter at most once per `struct-attack` invocation. Defender counters resolve before the volley and the surviving target can counter afterwards.

Two similarly named fields have different scopes:

- `primaryWeaponCounterable` / `secondaryWeaponCounterable` belong to the selected weapon.
- `attackCounterable` belongs to the **attacking hull** and can veto counters for that attack. Mobile Artillery sets it to `false`, overriding its primary weapon's `true`.

“Cannot be countered” therefore means **the firing Mobile Artillery does not take counter-damage from that volley**. It does not make the fleet safe: a defender can still actively attack the Command Ship or any other fleet unit, and can attack the MA itself with a later `struct-attack`.

A space-based defender can counter an eligible space attacker while protecting a land installation. Counter damage applies to the attacking hull.

**Range rule**: A struct on a fleet that is `away` from the home planet cannot defend planetary structs at that planet. Only **on-station fleet structs** (`canDefend: true`) can defend their home planet. Planetary structs cannot be assigned as defenders.

| Scenario | Damage |
|----------|--------|
| Same ambit as attacker | the defender type's `counterAttackSameAmbit` value |
| Different ambit from attacker | the defender type's `counterAttack` value |

Counter damage comes from two per-type fields, not a flat number: `counterAttackSameAmbit` (when the counter-attacker shares the attacker's ambit) and `counterAttack` (when it does not). Most hulls are `1 / 1`; the Command Ship is `2 / 2`; the Destroyer is `1 / 2` (cross / same). See [Defensive Properties](../entities/struct-types.md) for the per-type values.

**Counters are a backstop, not a damage plan.** The values are small (typically 1), and an attacker striking from an ambit your structs can't reach takes *no* counter at all. Real damage comes from active `struct-attack` volleys — build offense around attacking from a safe ambit, not around baiting counters.

**Requirements** (all must be true):
1. The selected weapon is counterable **and** the attacking hull allows counters (`GetWeaponCounterable` / `attackCounterable`; Mobile Artillery vetoes them)
2. Neither counter-attacker nor attacker is destroyed
3. Defender's weapons must be able to target the **attacker's ambit** (via `CanCounterTargetAmbit`)
4. Check live position. Home fleet units can reach the front visiting fleet. A front visitor can reach the planet and its home fleet. Visitors can also reach adjacent fleets in the queue. Sharing a planet alone does not imply reach.

**Two types of counter-attack**:
- **Defender counter-attack**: Fires before the block attempt, once per `struct-attack` invocation. Fires even on evaded shots.
- **Target counter-attack**: Fires after all shots resolve damage against the target, once per `struct-attack` invocation. Destroyed targets cannot counter.

Both the defender and the target can counter-attack -- an attacker may take damage from two sources per target.

### Planetary Defense Cannon

```
for each planet whose planetary structs this attack targeted (once per planet):
  if attack is counterable and planet owner is online:
    damage = number of online Planetary Defense Cannons on that planet
```

Each online cannon deals 1. The planetary shield plays no part. The cannon fires **once per `struct-attack` message**, not once per shot or per target (`resolvePlanetaryDefense`, `keeper/attack_context.go`).

- **Limit**: 1 Planetary Defense Cannon per player
- PDC fires automatically **after all targets are resolved**, not as a counter-attack
- PDC does NOT counter-attack -- it only auto-fires at the end of the attack sequence
- **The planet owner must be online.** An owner over capacity has cannons that do not fire.
- **Only attacks on planetary structs trigger it.** Hitting a fleet struct at the planet does not.
- **Mobile Artillery takes none.** Its hull sets `attackCounterable: false`, and that same gate covers the PDC. So does any weapon that is not counterable.

### Other Planetary Defense Structs

Two planetary defenses are wired to structs and affect combat: the Planetary Defense Cannon and the **low-orbit ballistic interceptor network** (provided by the Jamming Satellite struct).

The Jamming Satellite (type 17) gives the planet a chance to evade guided volleys aimed at planetary structs on the owner's planet. The owner must be online. This works across ambits. Unguided fire bypasses the network. Check `evadedByPlanetaryDefenses` and the `lowOrbitBallisticInterceptorNetwork` cause.

Unit `signalJamming` belongs to the Battleship, Pursuit Fighter and Cruiser. It protects that hull against guided fire. The planetary network protects installations, so a fleet unit visiting a defended planet gains no such benefit.

## Attack Resolution Sequence

1. Verify the attacker, owner power, charge, weapon, target count, reach and visibility. The target must be built and undestroyed. Firing breaks stealth.
2. Check evasion once for the target. An evade suppresses damage and blocking. Eligible counters can still fire.
3. Resolve eligible defender counters in order and remember the first eligible blocker in the target’s ambit. If the attacker dies, the volley is canceled.
4. Send the whole surviving, non-evaded volley to that blocker or to the original target. Roll projectiles and apply armour once to their combined damage.
5. A surviving, ready target can counter if its reach and the attacking weapon and hull permit.
6. Apply recoil and then eligible planetary cannon fire to a surviving attacker. Mobile Artillery suppresses both counters and cannon fire on its own attack.

### Per-Projectile Events

Each projectile gets its own `EventAttackShotDetail` row. For a 3-shot Attack Run, the attack event contains 3 separate shot detail entries with per-projectile hit/miss breakdowns. `targetPlayerId` is on `EventAttackShotDetail` (not `EventAttackDetail`).

In the live `struct_attack` event `detail`, the attacker context is **flat** at the top and the per-shot rows are a **nested array** `eventAttackShotDetail[]`. See [Struct_attack event detail schema](../../api/integration-notes.md#struct_attack-event-detail-schema) for the exact field layout integrators receive.

**Key implications**:
- Evasion is per-target (entire volley evaded), while shot accuracy is per-projectile
- Both the **defender** and the **target** can counter-attack -- an attacker may take damage from two sources per target
- Each struct counters at most once per `struct-attack` invocation, regardless of how many shots or targets
- Counter-attacks fire even on evaded shots (defender counter) -- only block is suppressed by evasion
- All defender counters resolve **before** any block; if they destroy the attacker, its volley deals no damage and no block is needed
- If the attacker is destroyed during the target loop, remaining targets do not process
- A powered planet’s cannons can fire after counterable attacks on its installations.

---

## Requirements

| Requirement | Attack | Raid |
|-------------|--------|------|
| Operating struct online, and its owner online | ✓ | — |
| Raider player online (sufficient power) | — | ✓ |
| Sufficient charge | ✓ | — |
| Target struct built (a struct cannot be attacked until it finishes building) | ✓ | — |
| Raider fleet away (at the target) | — | ✓ |
| Raider fleet first in the target's queue (`LocationListForward == ""`) | — | ✓ |
| **Defender vulnerable** (`IsDefenderCommandStructVulnerable()`) | — | ✓ |
| Raid clock started (`blockStartRaid` != 0) | — | ✓ |
| Proof-of-work | — | ✓ |

An attack action depends only on the attacking struct (and its owner) being online — the attacker's Command Ship does not need to be online, and the same holds for defensive changes (`struct-defense-set`) and stealth changes. The target must be a built struct; `struct-attack` against a struct that is still building is rejected (`unbuilt`), and a destroyed struct is rejected (`destroyed`). The target's online status is irrelevant.

### Visiting-fleet queue

A planet holds at most **`1 + locationListExtra` visiting fleets**. `locationListExtra` defaults to **0**, so capacity is **one** raider. The owner's home fleet does not consume a slot. A `fleet-move` onto a foreign planet that is already at capacity is rejected (`queue_full`). The owner's mine and refine proofs are rejected (`under_raid`) for as long as `locationListStart` is set.

Query `locationListStart`, `locationListLast`, `locationListCount`, and `locationListExtra` on the planet. First-in-queue (`LocationListForward == ""` on the raiding fleet) is still required to complete a raid — with default extra=0, the only visitor *is* first.

Note: `planet-raid-complete` does **not** consume charge (it is a proof-of-work message, not a charge message). Direct `struct-attack` does consume the player's charge, and like every charge message it is limited to one per player per block by the ante (`ErrChargeAlreadyUsedThisBlock`, 2021). Raid proofs are additionally throttled to one attempt per fleet per block, keyed on the canonical `9-<decimal>` fleet id.

---

> **Is the network on v0.23.0?** `scripts/preflight.sh` tells you. That release has no `raid-work`, `build-work` or `--proof-only`. Read `planetAttributes` on the planet instead: `blockStartRaid` is 0 while the shields hold, and otherwise the block the raid clock started. `planet-raid-compute` then finds the proof and sends it itself, so get your yes before you launch it.
{: .cx-note }

## Raid Phases and SHIELDS_VULNERABLE

A raid takes the player’s **entire stored ore balance at execution**, including zero. Buried ore, refined Alpha, wallet balances, ships, planet ownership and membership stay with the defender. Direct attacks can separately destroy structs.

### Idle is not vulnerable

A live, online Command Ship in its owner’s on-station fleet blocks completion. An absent or mismatched fleet, an away fleet, or a missing, destroyed or offline Command Ship leaves the home planet vulnerable. A player going over capacity can lose the ability to respond while the Command Ship stays online. Check the actual unit and fleet regardless of login activity.

A visitor at the front blocks both production submissions and personal fleet trades even when the Command Ship is defending. The owner can activate an eligible rig and keep computing. The production deadline and challenge continue unchanged through a blockade. A valid solution can be used after the visitors leave if the rig, booking, ore and power still qualify.

### Scouting a raid target

1. Query `structsd query structs planet [planet-id]`. Confirm an active planet, its owner, visitor links and spare capacity. Zero buried ore alone leaves an active planet raidable. Exploration completes the old planet and sends visitors home.
2. Query `structsd query structs player [owner-id]`. Verify that `Player.planetId` matches. The player’s `gridAttributes.ore` is the prize. The planet's same field is buried ore.
3. Query `fleet [fleet-id]` for the defender and `struct [command-id]` for its Command Ship. Decide whether to wait, engage or retreat. Departure exposes your own stored ore.
4. After your move commits, query **your visiting fleet's** `structsd query structs raid-work [fleet-id]`. Check `objectId`, `planetId`, `status`, `startHeight`, `firstLegalHeight`, `height`, `challenge` and `limit`.

### Raid statuses

| Event status | Meaning |
|---|---|
| `initiated` | Visitor at the front. Read the actual work state. |
| `shieldsVulnerable` | A vulnerability opening starts. |
| `ongoing` | Defense restored and the opening closed. The visitor may remain. |
| `raidSuccessful` | Stored ore transfers and the raider returns home. |
| `attackerDefeated` | The visiting Command Ship died and its fleet returned home. |
| `attackerRetreated` | The front visitor moved away. |
| `demilitarized` | The owner completed the depleted planet by exploring. |

### What a raid does

The clock starts when a front visitor and vulnerability coincide. Restoring home defense closes the opening. A fleet promoted from the queue can inherit the start height and header but needs its own challenge. Check the current response even when an opening closes and reopens in the same block.

| `raid-work` status | Decision |
|---|---|
| `closed`, `queued`, `invalid` | No usable challenge. Recheck location, queue and Command Ship. |
| `waiting` | Compute against the challenge. `work` and `limit` are zero until the first legal height. |
| `eligible` | Compare the best score for this challenge to the current inclusive limit. All execution checks still apply. |

The displayed shield sets the work range. With a base of 25, define `band = min(displayedShield - 25, 200)` and `workRange = displayedShield - band + floor(75 × band / 100)`. A shield below 25 cannot open work. Reads include `workRange` directly. Changing shields can move eligibility earlier or later. The 31-bit opening threshold gives these earliest ages in blocks.

| Displayed shield | Work range | First legal age |
|---:|---:|---:|
| 25 | 25 | 18 |
| 212 | 165 | 96 |
| 225 | 175 | 101 |

### Raid attack doctrine

A vulnerable target can be approached directly. For a defended target, weigh the ore against the cost of removing blockers and destroying the 6 HP Command Ship. Recheck the queue, health, ore and own home after each committed action. A raid against a planet that can complete immediately carries the additional risk that its owner explores before settlement.

```sh
structsd query structs raid-work 9-7
structsd tx structs planet-raid-compute --proof-only -- 9-7
structsd query structs raid-work 9-7
structsd tx structs planet-raid-complete --from [key] --gas auto --gas-adjustment 1.5 -- 9-7 [proof] [nonce]
```

Query JSON encodes the 32-byte challenge as base64. The proof-only output renders it as hex and signs nothing. Compare the same bytes. For proof version 1, hash the raw challenge followed by the eight-byte unsigned big-endian nonce with SHA-256. The unsigned big-endian first eight digest bytes must be at most the current `limit`. Submit the entire digest as 64 lowercase hex digits plus the canonical decimal nonce. Use exact integers. A worker without `--proof-only` can submit once with authorization. Avoid launching a second sender.

## Edge Cases

- A changed shield can invalidate a formerly acceptable score. Keep the best score for the same challenge and refresh the target.
- `shields_active` or `raid_clock_unset` requires a live opening. For code 1800 check `not_open until height N`, `no_open_job` or `proof_rejected` against a new work read.
- Only one proof attempt per fleet per block is allowed. Check the transaction result before retrying. Verify `raidSuccessful`, `EventOreTheft` and the home fleet at the committed height.

## Struct Destruction

At zero health a struct is destroyed immediately. It cannot be activated, attacked or repaired while cleanup is pending. Online effects end and the five-block sweep clears the slot. A destroyed target’s assigned defenders may still point to the lost ID. Inspect and update those assignments. Depot sale uses a separate immediate retirement path.

### FAQ: Can I rebuild a destroyed Command Ship?

Yes. After cleanup, initiate type 1 in the fleet, query `build-work` on its **new** struct ID and complete the timed job. Range 160 gives a first legal age of 93 blocks, or **98 blocks from destruction** with the five-block sweep and immediate initiation. Confirmation can take longer. Confirm the fresh Command Ship is online at home, then reassign defenders. Surviving ready combat ships can still fire while you rebuild.

## See Also

- [Defense](defense.md) — Survival quick card condensed from this page
- [Resource Mechanics](resources.md) — Ore vs Alpha Matter security
- [Power card](power.md) — Power requirements for combat
- [Fleet](fleet.md) — Fleet status for raids
- [Status field (numeric)](building.md#status-field-numeric) — Canonical decoder for the numeric struct `status` bitmask (e.g. `35` = destroyed)
- [Structs Formula Definitions](../../schemas/formulas.md) — Verified formula definitions
- [Command reference](../../reference/commands/index.md) — Combat action endpoints
- [Action protocol for submitting transactions](../../patterns/README.md#sending) — Transaction flow
