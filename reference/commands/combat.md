---
title: "Attack, defend, raid: structsd commands"
description: "Fire, guard, hide, and take another player's stored ore. Arguments, permissions, examples and checks."
permalink: /reference/commands/combat
find: "struct-attack struct-defense-set struct-defense-clear struct-stealth-activate struct-stealth-deactivate planet-raid-compute planet-raid-complete"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Attack, defend, raid

Fire, guard, hide, and take another player's stored ore. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`struct-attack`](#struct-attack) | Fire one weapon at one enemy struct |
| [`struct-defense-set`](#struct-defense-set) | Assign a fleet struct to guard another struct |
| [`struct-defense-clear`](#struct-defense-clear) | Stop a struct guarding |
| [`struct-stealth-activate`](#struct-stealth-activate) | Hide a struct from every ambit but its own |
| [`struct-stealth-deactivate`](#struct-stealth-deactivate) | Bring a hidden struct back into view |
| [`planet-raid-compute`](#planet-raid-compute) | Find a raid proof, and submit it as soon as the chain allows |
| [`planet-raid-complete`](#planet-raid-complete) | Submit a raid proof you already have, and take the ore |

## struct-attack

Fire one weapon at one enemy struct.

```
structsd tx structs struct-attack TX_FLAGS -- [operating-struct-id] [target-struct-id] [weapon-system]
```

| Argument | Type | Meaning |
|---|---|---|
| `operating-struct-id` | ID | Your attacker, `5-N` |
| `target-struct-id` | list | One target, `5-N` |
| `weapon-system` | text | `primaryWeapon`, or `secondaryWeapon` on a Battleship, Starfighter or Cruiser |

- **Signing key needs**: `PermPlay` (1)
- **Charge**: 3 to 5, by weapon, then your bar starts again from 0
- **Network fee**: Free
- **Sends**: `MsgStructAttack`
{: .cx-spec}

- The command's own help shows a list, but every weapon takes exactly one target. More than one is refused as `incomplete_targeting`.
- The weapon must reach the target's ambit. [The reach table](/knowledge/mechanics/combat.html#weapon-target-matrix) shows which do.
- Defenders counter first, and can destroy you before your shot lands.
- Firing ends stealth.
- If the check says `object not found`, the target was destroyed and has already been swept away.

**Example**

```bash
structsd tx structs struct-attack --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-33 5-90 primaryWeapon
```

**Check that it worked**

```bash
structsd query structs struct 5-90
```

See also: [Attack, raid, defend](/skills/structs-combat/SKILL.html)
{: .cx-seealso}

## struct-defense-set

Assign a fleet struct to guard another struct.

```
structsd tx structs struct-defense-set TX_FLAGS -- [defender-struct-id] [protected-struct-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `defender-struct-id` | ID | The fleet struct doing the guarding, `5-N` |
| `protected-struct-id` | ID | What it guards, `5-N`. Not itself |

- **Signing key needs**: `PermPlay` (1)
- **Charge**: 1, then your bar starts again from 0
- **Network fee**: Free
- **Sends**: `MsgStructDefenseSet`
{: .cx-spec}

- The defender must be a fleet struct, online and in the same place as what it protects.
- It blocks only shots into its own ambit. It can counter from any ambit its weapon reaches.

**Example**

```bash
structsd tx structs struct-defense-set --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-33 5-30
```

**Check that it worked**

```bash
structsd query structs struct 5-33
```

See also: [Attack, raid, defend](/skills/structs-combat/SKILL.html)
{: .cx-seealso}

## struct-defense-clear

Stop a struct guarding.

```
structsd tx structs struct-defense-clear TX_FLAGS -- [defender-struct-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `defender-struct-id` | ID | The struct to release, `5-N` |

- **Signing key needs**: `PermPlay` (1)
- **Charge**: 1, then your bar starts again from 0
- **Network fee**: Free
- **Sends**: `MsgStructDefenseClear`
{: .cx-spec}

- Assigning the defender to something else does the same in one step.

**Example**

```bash
structsd tx structs struct-defense-clear --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-33
```

**Check that it worked**

```bash
structsd query structs struct 5-33
```

See also: [Attack, raid, defend](/skills/structs-combat/SKILL.html)
{: .cx-seealso}

## struct-stealth-activate

Hide a struct from every ambit but its own.

```
structsd tx structs struct-stealth-activate TX_FLAGS -- [struct-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |

- **Signing key needs**: `PermPlay` (1)
- **Charge**: 2, then your bar starts again from 0
- **Network fee**: Free
- **Sends**: `MsgStructStealthActivate`
{: .cx-spec}

- Only a Stealth Bomber or a Submersible has it. Only attackers in the same ambit can then target it.

**Example**

```bash
structsd tx structs struct-stealth-activate --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-34
```

**Check that it worked**

```bash
structsd query structs struct 5-34
```

See also: [Combat](/knowledge/mechanics/combat.html)
{: .cx-seealso}

## struct-stealth-deactivate

Bring a hidden struct back into view.

```
structsd tx structs struct-stealth-deactivate TX_FLAGS -- [struct-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |

- **Signing key needs**: `PermPlay` (1)
- **Charge**: 2, then your bar starts again from 0
- **Network fee**: Free
- **Sends**: `MsgStructStealthDeactivate`
{: .cx-spec}

- Attacking also ends stealth, and costs only the attack's charge.

**Example**

```bash
structsd tx structs struct-stealth-deactivate --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-34
```

**Check that it worked**

```bash
structsd query structs struct 5-34
```

See also: [Combat](/knowledge/mechanics/combat.html)
{: .cx-seealso}

## planet-raid-compute

Find a raid proof, and submit it as soon as the chain allows.

```
structsd tx structs planet-raid-compute TX_FLAGS -- [fleet-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `fleet-id` | ID | Your raiding fleet, `9-N` |

- **Changed in**: v0.24.0. On v0.23.0 `--proof-only` and `raid-work` do not exist. Read `blockStartRaid` and `planetaryShield` on the planet instead. [Which does the network run?](/reference/commands/#versions)
- **Signing key needs**: `PermHashRaid` (8388608)
- **Network fee**: Free
- **Limit**: One a block for each struct or fleet
- **Sends**: `MsgPlanetRaidComplete` through [planet-raid-complete](#planet-raid-complete)
{: .cx-spec}

- Your fleet must be first in line at the planet, and the defender's shields must be open.
- Tracks the opening and keeps its best proof until the chain will accept it, then submits. With `--proof-only` it prints the proof and signs nothing.

**Example**

```bash
structsd tx structs planet-raid-compute --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 9-100
```

**Check that it worked**

```bash
structsd query structs raid-work 9-100
```

See also: [Attack, raid, defend](/skills/structs-combat/SKILL.html)
{: .cx-seealso}

## planet-raid-complete

Submit a raid proof you already have, and take the ore.

```
structsd tx structs planet-raid-complete TX_FLAGS -- [fleet-id] [proof] [nonce]
```

| Argument | Type | Meaning |
|---|---|---|
| `fleet-id` | ID | A fleet, `9-N` |
| `proof` | text | The winning hash: 64 lowercase hexadecimal characters |
| `nonce` | text | The winning nonce, in plain decimal |

- **Changed in**: v0.24.0. On v0.23.0 `raid-work` does not exist. Read `blockStartRaid` and `planetaryShield` on the planet instead. [Which does the network run?](/reference/commands/#versions)
- **Signing key needs**: `PermHashRaid` (8388608)
- **Network fee**: Free
- **Limit**: One a block for each struct or fleet
- **Sends**: `MsgPlanetRaidComplete`
{: .cx-spec}

- Takes all of the defender's stored ore, and nothing else. Your fleet then goes home.
- A raid on a player with no stored ore still succeeds, and takes nothing.

**Example**

```bash
structsd tx structs planet-raid-complete --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 9-100 [proof] [nonce]
```

**Check that it worked**

```bash
structsd query structs fleet 9-100
```

See also: [Raid](/raid/)
{: .cx-seealso}
