---
title: "Mine and refine: structsd commands"
description: "Earn the daily steps that turn buried ore into Alpha. Arguments, permissions, examples and checks."
permalink: /reference/commands/mine-and-refine
find: "struct-ore-mine-compute struct-ore-mine-complete struct-ore-refine-compute struct-ore-refine-complete"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Mine and refine

Earn the daily steps that turn buried ore into Alpha. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`struct-ore-mine-compute`](#struct-ore-mine-compute) | Find today's mining proof and submit it |
| [`struct-ore-mine-complete`](#struct-ore-mine-complete) | Submit a mining proof you already have |
| [`struct-ore-refine-compute`](#struct-ore-refine-compute) | Find today's refining proof and submit it |
| [`struct-ore-refine-complete`](#struct-ore-refine-complete) | Submit a refining proof you already have |

## struct-ore-mine-compute

Find today's mining proof and submit it.

```
structsd tx structs struct-ore-mine-compute TX_FLAGS -- [struct-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |

- **Changed in**: v0.24.0. On v0.23.0 there is no daily window: it finds one proof, sends it and moves one ore. The proof gets easier as the job ages. `--proof-only` does not exist. [Which does the network run?](/reference/commands/#versions)
- **Signing key needs**: `PermHashMine` (2097152)
- **Network fee**: Free
- **Limit**: One a block for each struct or fleet
- **Sends**: `MsgStructOreMinerComplete` through [struct-ore-mine-complete](#struct-ore-mine-complete)
{: .cx-spec}

- Activate the Extractor first. This solves the one job that activation opened.
- The work is fixed at 600,000,000 for every step, so starting early or late costs the same. `-D` is rejected.
- With `--proof-only` it prints the proof. A saved proof stays good for the same job until the window closes.

**Example**

```bash
structsd tx structs struct-ore-mine-compute --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-31
```

**Check that it worked**

```bash
structsd query structs production 5-31
```

See also: [Mine and refine](/skills/structs-production/SKILL.html)
{: .cx-seealso}

## struct-ore-mine-complete

Submit a mining proof you already have.

```
structsd tx structs struct-ore-mine-complete TX_FLAGS -- [struct-id] [proof] [nonce]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |
| `proof` | text | The winning hash: 64 lowercase hexadecimal characters |
| `nonce` | text | The winning nonce, in plain decimal |

- **Changed in**: v0.24.0. On v0.23.0 one accepted proof moves one ore, and the Extractor stays online. [Which does the network run?](/reference/commands/#versions)
- **Signing key needs**: `PermHashMine` (2097152)
- **Network fee**: Free
- **Limit**: One a block for each struct or fleet
- **Sends**: `MsgStructOreMinerComplete`
{: .cx-spec}

- Credits one step. Three windows in a row move one ore from the planet to your stores.
- Refused while a visiting fleet is at your planet. Keep the proof and send it when they leave, before the window closes.
- A credited rig goes offline. Activate it again in the next window.

**Example**

```bash
structsd tx structs struct-ore-mine-complete --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-31 [proof] [nonce]
```

**Check that it worked**

```bash
structsd query structs production-by-player 1-100
```

See also: [Mine and refine](/skills/structs-production/SKILL.html)
{: .cx-seealso}

## struct-ore-refine-compute

Find today's refining proof and submit it.

```
structsd tx structs struct-ore-refine-compute TX_FLAGS -- [struct-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |

- **Changed in**: v0.24.0. On v0.23.0 there is no daily window: it finds one proof, sends it and makes one gram. The proof gets easier as the job ages. `--proof-only` does not exist. [Which does the network run?](/reference/commands/#versions)
- **Signing key needs**: `PermHashRefine` (4194304)
- **Network fee**: Free
- **Limit**: One a block for each struct or fleet
- **Sends**: `MsgStructOreRefineryComplete` through [struct-ore-refine-complete](#struct-ore-refine-complete)
{: .cx-spec}

- Activate the Refinery first, with ore in your stores.
- The work is fixed at 600,000,000 for every step, so starting early or late costs the same. `-D` is rejected.
- With `--proof-only` it prints the proof. A saved proof stays good for the same job until the window closes.

**Example**

```bash
structsd tx structs struct-ore-refine-compute --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-32
```

**Check that it worked**

```bash
structsd query structs production 5-32
```

See also: [Mine and refine](/skills/structs-production/SKILL.html)
{: .cx-seealso}

## struct-ore-refine-complete

Submit a refining proof you already have.

```
structsd tx structs struct-ore-refine-complete TX_FLAGS -- [struct-id] [proof] [nonce]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |
| `proof` | text | The winning hash: 64 lowercase hexadecimal characters |
| `nonce` | text | The winning nonce, in plain decimal |

- **Changed in**: v0.24.0. On v0.23.0 one accepted proof makes one gram, and the Refinery stays online. [Which does the network run?](/reference/commands/#versions)
- **Signing key needs**: `PermHashRefine` (4194304)
- **Network fee**: Free
- **Limit**: One a block for each struct or fleet
- **Sends**: `MsgStructOreRefineryComplete`
{: .cx-spec}

- Credits one step. Six windows in a row turn one stored ore into one gram of Alpha in your vault.
- The ore can be taken by a raid until the sixth step pays out.
- Refused while a visiting fleet is at your planet.

**Example**

```bash
structsd tx structs struct-ore-refine-complete --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-32 [proof] [nonce]
```

**Check that it worked**

```bash
structsd query structs production-by-player 1-100
```

See also: [Mine and refine](/skills/structs-production/SKILL.html)
{: .cx-seealso}
