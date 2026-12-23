---
title: "Combat skill: attacks, raids, defense"
meta_description: "Scout raid targets and defend your home. Check the front fleet, Command Ship, live raid work and production blockers before acting."
name: structs-combat
description: "Combat and raiding in Structs — raids (the way to steal ore), direct struct attacks, and defense. Use when raiding a planet for ore, deciding whether a target is worth raiding, attacking enemy structs, defending your planet, or preparing for an incoming attack. The rule that governs everything: raidability is a live fleet/Command-Ship predicate (IsDefenderCommandStructVulnerable), not the displayed shield number."
level: core
domain: combat
---

# Attack, raid, defend

A successful raid seizes all the defender’s **stored ore** at execution, including zero. Direct attacks can destroy structs. A raid leaves buried ore, refined Alpha, keys, ships and planet ownership alone.

Use [conventions](/skills/conventions.html) for `TX_FLAGS`, the `--` separator and account sequencing. Follow [SAFETY](https://structs.ai/SAFETY) and the commander’s rules of engagement. Scouting and proof-only work do not grant approval to attack, move or sign.

> **Is the network on v0.23.0?** `scripts/preflight.sh` tells you. That release has no `raid-work`, `build-work` or `--proof-only`. Read `planetAttributes` on the planet instead: `blockStartRaid` is 0 while the shields hold, and otherwise the block the raid clock started. `planet-raid-compute` then finds the proof and sends it itself, so get your yes before you launch it.
{: .cx-note }

## When to use it

- You spotted a target with stored ore and want to raid it.
- You're under attack or expect to be (a refine window, a hostile fleet nearby).
- You need to kill a specific enemy struct (a generator, a defender, a Tank).
- You're setting up standing defense for your planet.

## Decisions

### Raid go/no-go

No target yet? `node scripts/open-planets.mjs [your-player-id]` lists every planet a raid could finish on now, richest first.

1. Query the active planet and its owner. Check the owner’s current planet, the visitor count against `1 + locationListExtra`, and the **player’s** `gridAttributes.ore`. The planet’s ore is buried. An active planet with zero buried ore can be raided until its owner completes it by exploring.
2. Check both fleets and their Command Ships. A live online Command Ship at home blocks completion. A missing, destroyed or offline ship, or the fleet being away, means the shields are down, so a raid can finish. An idle owner can still have a defending ship. Overload alone does not switch it off.
3. Assess the value of the ore against your own exposure, casualty risk and the time for a defender to return or rebuild. A raid exposes your home the moment you go away. Check the target again before departure.
4. Choose a direct visit for a vulnerable target, a siege if authorized and able to destroy the defending ship, or stay home. No opening is expected before a visitor arrives. A scout result alone cannot establish proof eligibility.

### Defense doctrine

Keep the Command Ship online on station. Assign same-ambit blockers and defenders whose weapons reach likely attackers. A stacked shield raises the work range when vulnerable. A visiting fleet blocks production submissions and personal depot trades even with home defense intact. You may activate and compute an eligible production job during a blockade. Preserve its solution and original deadline. See [under attack](https://structs.ai/playbooks/situations/under-attack).

### Desktop combat Orders

If connected, use `structs_intel` for `scout`, `valid_targets`, `raid_readiness` and `battle_log`. Verify movement and eligibility on the chain. Preview `autoraid` and `autoresponse` with `autonomy:"advise"`. Enabling an order requires the corresponding standing grant and limits. See [team operations](https://structs.ai/playbooks/meta/team-operations).

## How a raid resolves

A visitor at the front and a vulnerable defender open the job. Restoring defense closes it. A waiting job can be worked on. Only an eligible proof can land. Changing the shield changes the limit and can move `firstLegalHeight` in either direction. Displayed shield 25 gives range 25 and first legal age 18 blocks. Shield 212 gives range 165 and age 96. Use live work fields instead of a wall-clock estimate.

A successful raid transfers the entire stored balance and **returns the raider automatically**. Defeat by Command Ship destruction and completion of the target planet also send the visitor home. If withdrawing voluntarily, use `fleet-move` and verify arrival.

## Procedure — opportunistic raid (defender already vulnerable)

1. Recheck authorization, your home exposure, fleet readiness and the destination. Move with `structsd tx structs fleet-move TX_FLAGS -- [fleet-id] [destination-planet-id]`. Wait for commitment.
2. Query `structsd query structs raid-work [fleet-id]`. Confirm the intended planet and fleet. An empty `locationListForward` and a matching planet `locationListStart` identify the front visitor. A queued fleet can inherit the start on promotion but needs its own challenge.
3. Stop on `closed`, `invalid` or `queued`. For `waiting` or `eligible`, run `structsd tx structs planet-raid-compute --proof-only -- [fleet-id]`. This prints proof JSON without a signature. Keep the best score per challenge. Waiting work and limit are zero.
4. **Approval Block** — verify your authority, the named target, the live ore balance, home risk, proof and submission method. Requery `raid-work` and ensure `eligible`. Compare the challenge bytes (base64 in query JSON, hex in proof output) and check the unsigned score against the current inclusive `limit`.
5. Sign once with `structsd tx structs planet-raid-complete TX_FLAGS -- [fleet-id] [proof] [nonce]`. Use 64 lowercase hex characters and a canonical uint64 decimal nonce. Check the committed code and events.
6. If explicitly authorized to compute and submit in one operation, use `planet-raid-compute` with signing flags **instead of** steps 3–5. The timed worker starts immediately by default. Optional `-D` delays hashing (from v0.24.0; leave it out before that). A signed automatic submission requires approval before launch. Check for an outstanding result before any retry.

## Procedure — siege raid (force the window open)

1. Scout the Command Ship’s ambit, health and actual blockers, then confirm the commander accepts combat and home exposure.
2. Move first and verify position. Clear blockers only where needed, then attack the defending Command Ship. Verify each volley before spending more charge.
   Do not fire at a Command Ship from its own ambit with a 3-health hull. The ship answers with 2 damage and each guard that reaches you adds 1, and your armour does not reduce any of it.
3. Query your own `raid-work` once the defender drops. Follow the proof and submission steps above. An immediate Command Ship rebuild can become legal 98 blocks after destruction including cleanup. Recheck work if defense returns.

## Procedure — direct attack

Your unit and owner must be online. Choose one built, surviving target. A completed offline rig can be attacked. Check that your selected weapon reaches its ambit and that stealth allows the shot. Home units can reach the front visitor, the front visitor can reach the planet and home fleet, and visitors can reach adjacent fleets. Co-location alone does not establish eligibility.

```sh
structsd tx structs struct-attack TX_FLAGS -- [attacker-id] [target-id] primaryWeapon
```

Use `secondaryWeapon` only on hulls with a secondary weapon. Firing breaks stealth. Each attack needs 3–5 charge. Wait for the required block difference since the owner's last charge action. A player can spend charge once per block.

## Procedure — defense setup

```sh
structsd tx structs struct-defense-set TX_FLAGS -- [defender-struct-id] [protected-struct-id]
structsd tx structs struct-defense-clear TX_FLAGS -- [defender-struct-id]
```

Each action costs one charge. Assign an online fleet unit to another live unit in its fleet or a planetary installation at its location. Only fleet hulls have `canDefend`. A tradable target (types 2–13) accepts up to 64 incoming assignments. A defender out of range stays assigned but cannot act. Check links after returning, destruction, reassignment or a depot sale.

## Tactical reference

### Targeting (which struct hits which ambit)

| Struct | Lives In | Primary | Secondary |
|--------|----------|---------|-----------|
| Command Ship | Any (movable) | current ambit only | — |
| Battleship | Space | Land, Water (**armour-piercing**) | Space |
| Starfighter | Space | Space | Space (Attack Run, ≥1 hit) |
| Frigate | Space | Space, Air | — |
| Pursuit Fighter | Air | Air | — |
| Stealth Bomber | Air | Land, Water | — |
| High Alt Interceptor | Air | Space, Air | — |
| Mobile Artillery | Land | Land, Water | — |
| Tank | Land | Land | — |
| SAM Launcher | Land | Space, Air | — |
| Cruiser | Water | Land, Water | Air |
| Destroyer | Water | Air, Water | — |
| Submersible | Water | Space, Water | — |

The Command Ship is the only struct that can change ambits (`struct-move`); it attacks only its current ambit. Reposition it into range to attack, or out of range to hide.

### Weapon control vs defense (evasion + armour-piercing)

| Target Defense | vs Guided | vs Unguided |
|----------------|-----------|-------------|
| Signal Jamming (Battleship, Pursuit Fighter, Cruiser) | **2/3 evade** | full hit |
| Defensive Maneuver (High Alt Interceptor) | full hit | **2/3 evade** |
| Armour (Tank, Field Generator, Continental Power Plant, World Engine) | full hit, −1 dmg | full hit, −1 dmg |
| Stealth Mode (Stealth Bomber, Submersible) | same-ambit only | same-ambit only |
| Indirect Combat (Mobile Artillery) | full hit | full hit |
| None | full hit | full hit |

Use unguided fire against Signal Jamming and guided fire against Defensive Maneuver. Armour reduces a damaging volley by one, to a minimum of one damage. The Battleship primary bypasses armour on Tanks and generators. A completely evaded volley still deals zero.

### Combat resolution notes

- Each weapon takes one target. Starfighter’s secondary rolls three projectiles against the same target. One is guaranteed if the volley lands. Apply armour once to the total damage.
- Evasion suppresses damage and blocking. Eligible defender counters resolve first even on an evade. If they destroy the attacker, its volley never lands. Otherwise the first eligible defender sharing the target's ambit can take the whole volley.
- A surviving ready target can counter after the volley. Each countering unit acts at most once and needs reach to the attacker. Mobile Artillery attacks suppress counters and cannon fire against the firing hull.
- An online owner’s Jamming Satellite can intercept guided attacks on planetary installations across ambits. The Planetary Defense Cannon fires after counterable attacks on planetary installations. Fleet targets do not trigger it.

## Commands reference

Every argument, permission and check: [Attack, defend, raid](/reference/commands/combat).

| Action | CLI Command |
|---|---|
| Inspect timed work | `structsd query structs raid-work [fleet-id]` |
| Compute only | `structsd tx structs planet-raid-compute --proof-only -- [fleet-id]` |
| Approved signed worker | `structsd tx structs planet-raid-compute TX_FLAGS_APPROVED -- [fleet-id]` |
| Complete manually | `structsd tx structs planet-raid-complete TX_FLAGS -- [fleet-id] [proof] [nonce]` |
| Move fleet | `structsd tx structs fleet-move TX_FLAGS -- [fleet-id] [destination-planet-id]` |
| Change Command Ship ambit | `structsd tx structs struct-move TX_FLAGS -- [command-id] fleet [ambit] [slot]` |
| Activate stealth | `structsd tx structs struct-stealth-activate TX_FLAGS -- [struct-id]` |
| Deactivate stealth | `structsd tx structs struct-stealth-deactivate TX_FLAGS -- [struct-id]` |

## Verification

- Check transaction inclusion and execution code. Match `EventRaid` with `raidSuccessful`, `EventOreTheft` and the raid hash-success event for your fleet. A success can seize zero.
- Confirm `Fleet.status`, location and the player’s stored balance. Plan refinement on the remaining daily schedule. At default settings six consecutive credits consume one stored ore. A single credit may pay nothing.
- Check health and destruction after each attack. Reassign defenders to replacement IDs.

## Errors

- `queue_full` or `not_first_in_queue` — wait or withdraw. Check both links and the planet's front.
- `shields_active`, `raid_clock_unset` or `no_open_job` — recheck the defense and opening before spending work.
- `proof_rejected` just after the worker finished — you were one block early. Wait a block and send the same proof and nonce. If the challenge has changed, start again.
- `not_open until height N` — wait for that block. Only one proof attempt per fleet per block is allowed.
- `no active raid window` — the raid worker found the planet's shields up. It needs the defender's Command Ship away, off or destroyed.
- `out_of_range` — the weapon does not reach that ambit. `unreachable` — the two fleets are not in position: one is somewhere else, or not next in the queue.
- `hidden` — the target is in stealth. `unbuilt` and `destroyed` targets cannot be attacked.
- `defense_limit` — clear excess incoming assignments on the tradable hull. `self_defense` requires a different protected ID.
- `under_raid` — retain any valid production solution. Recheck the same job, ore, power and deadline after the visitor queue clears.

## See also

- [knowledge/mechanics/combat](https://structs.ai/knowledge/mechanics/combat) — damage, evasion, raid phases, SHIELDS_VULNERABLE
- [knowledge/mechanics/defense](https://structs.ai/knowledge/mechanics/defense) — raid loot limits, shield vulnerability, minimum posture
- [knowledge/mechanics/fleet](https://structs.ai/knowledge/mechanics/fleet) — fleet status, raid window
- [playbooks/situations/under-attack](https://structs.ai/playbooks/situations/under-attack) / [guild-war](https://structs.ai/playbooks/situations/guild-war) / [counter-strategies](https://structs.ai/playbooks/meta/counter-strategies)
- [structs-intel](/skills/structs-intel/SKILL.html) — scouting + raid-worthiness scoring; [structs-production](/skills/structs-production/SKILL.html) — refine to protect ore
