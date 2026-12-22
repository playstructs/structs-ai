---
title: "Build and run structs: structsd commands"
description: "Start a build, prove it, switch it on and off, and scrap it. Arguments, permissions, examples and checks."
permalink: /reference/commands/build
find: "struct-build-initiate struct-build-compute struct-build-complete struct-build-cancel struct-activate struct-deactivate struct-deactivate-batch struct-move struct-generator-infuse struct-trash"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Build and run structs

Start a build, prove it, switch it on and off, and scrap it. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`struct-build-initiate`](#struct-build-initiate) | Reserve a slot and start building |
| [`struct-build-compute`](#struct-build-compute) | Find a build proof, and submit it as soon as the chain allows |
| [`struct-build-complete`](#struct-build-complete) | Submit a build proof you already have |
| [`struct-build-cancel`](#struct-build-cancel) | Give up an unfinished build |
| [`struct-activate`](#struct-activate) | Switch a struct on, or start a rig's job for today |
| [`struct-deactivate`](#struct-deactivate) | Switch a struct off |
| [`struct-deactivate-batch`](#struct-deactivate-batch) | Switch several structs off at once |
| [`struct-move`](#struct-move) | Move your Command Ship to another ambit |
| [`struct-generator-infuse`](#struct-generator-infuse) | Burn Alpha in a generator for power, for good |
| [`struct-trash`](#struct-trash) | Destroy one of your own structs |

## struct-build-initiate

Reserve a slot and start building.

```
structsd tx structs struct-build-initiate TX_FLAGS -- [player-id] [struct-type-id] [operating-ambit] [slot]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |
| `struct-type-id` | integer | 1 to 22. [All types](/knowledge/entities/struct-types.html) |
| `operating-ambit` | word | `space`, `air`, `land` or `water`, where the type allows it |
| `slot` | integer, optional | 0 to 3. Left out, it is 0 |

- **Signing key needs**: `PermPlay` (1)
- **Charge**: 1, then your bar starts again from 0
- **Network fee**: Free
- **Sends**: `MsgStructBuildInitiate`
{: .cx-spec}

- Reserves the slot and the type's build draw at once. The draw stays reserved until you complete or cancel.
- A planet build needs your fleet home and your Command Ship online. A fleet build needs your fleet home and a Command Ship on it, online, unless the Command Ship is what you are building.
- Send one per block. The [charge rule](/knowledge/mechanics/building.html#charge-accumulation) allows no more.
- The new struct's ID is in the committed event, not in the broadcast reply.

**Example**

```bash
structsd tx structs struct-build-initiate --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100 14 land 0
```

**Check that it worked**

```bash
structsd query structs struct 5-31
```

See also: [Build and activate](/skills/structs-building/SKILL.html)
{: .cx-seealso}

## struct-build-compute

Find a build proof, and submit it as soon as the chain allows.

```
structsd tx structs struct-build-compute TX_FLAGS -- [struct-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |

- **Changed in**: v0.24.0. On v0.23.0 it starts hashing at once, whatever `-D` says, so wait first. `--proof-only` and `build-work` do not exist. [Which does the network run?](/reference/commands/#versions)
- **Signing key needs**: `PermHashBuild` (1048576)
- **Network fee**: Free
- **Limit**: One a block for each struct or fleet
- **Sends**: `MsgStructBuildComplete` through [struct-build-complete](#struct-build-complete)
{: .cx-spec}

- Tracks the opening and keeps its best proof until the chain will accept it, then submits. With `--proof-only` it prints the proof and signs nothing.
- `-D` delays the start to save hashes. `-D 3` waits until at most 12 bits are needed. Zero starts now.

**Example**

```bash
structsd tx structs struct-build-compute --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-31
```

**Check that it worked**

```bash
structsd query structs build-work 5-31
```

See also: [Proof-of-work](/knowledge/mechanics/hashing.html)
{: .cx-seealso}

## struct-build-complete

Submit a build proof you already have.

```
structsd tx structs struct-build-complete TX_FLAGS -- [struct-id] [proof] [nonce]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |
| `proof` | text | The winning hash: 64 lowercase hexadecimal characters |
| `nonce` | text | The winning nonce, in plain decimal |

- **Changed in**: v0.24.0. On v0.23.0 there is no `build-work`, and an Extractor or Refinery goes online when it completes. [Which does the network run?](/reference/commands/#versions)
- **Signing key needs**: `PermHashBuild` (1048576)
- **Network fee**: Free
- **Limit**: One a block for each struct or fleet
- **Sends**: `MsgStructBuildComplete`
{: .cx-spec}

- Most types go online as they complete and take their passive draw. **An Ore Extractor or Ore Refinery finishes offline**: activate it to start a production job.
- Check `build-work` first. It says whether a proof is allowed yet and what the limit is.

**Example**

```bash
structsd tx structs struct-build-complete --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-31 [proof] [nonce]
```

**Check that it worked**

```bash
structsd query structs struct 5-31
```

See also: [Proof-of-work](/knowledge/mechanics/hashing.html)
{: .cx-seealso}

## struct-build-cancel

Give up an unfinished build.

```
structsd tx structs struct-build-cancel TX_FLAGS -- [struct-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |

- **Signing key needs**: `PermPlay` (1)
- **Network fee**: Free
- **Sends**: `MsgStructBuildCancel`
{: .cx-spec}

- Frees the slot and the reserved build draw. Work already done on the proof is lost.

**Example**

```bash
structsd tx structs struct-build-cancel --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-31
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Build and activate](/skills/structs-building/SKILL.html)
{: .cx-seealso}

## struct-activate

Switch a struct on, or start a rig's job for today.

```
structsd tx structs struct-activate TX_FLAGS -- [struct-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |

- **Changed in**: v0.24.0. On v0.23.0 switching a rig on starts no daily job. It mines or refines until you switch it off. [Which does the network run?](/reference/commands/#versions)
- **Signing key needs**: `PermPlay` (1)
- **Charge**: 2, then your bar starts again from 0
- **Network fee**: Free
- **Sends**: `MsgStructActivate`
{: .cx-spec}

- Needs room for the type's passive draw.
- On an Extractor or Refinery this starts one production job, so it also needs ore: buried ore to mine, stored ore to refine. The job lasts until it is credited or the window closes at midnight UTC.

**Example**

```bash
structsd tx structs struct-activate --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-31
```

**Check that it worked**

```bash
structsd query structs struct 5-31
```

See also: [Mine and refine](/skills/structs-production/SKILL.html)
{: .cx-seealso}

## struct-deactivate

Switch a struct off.

```
structsd tx structs struct-deactivate TX_FLAGS -- [struct-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |

- **Signing key needs**: `PermPlay` (1)
- **Network fee**: Free
- **Sends**: `MsgStructDeactivate`
{: .cx-spec}

- Costs no charge and works while you are offline, so it is the first way back from a power shortage.
- Cancels a production job in progress. Steps already credited are kept.

**Example**

```bash
structsd tx structs struct-deactivate --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-31
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Offline](/playbooks/situations/offline.html)
{: .cx-seealso}

## struct-deactivate-batch

Switch several structs off at once.

```
structsd tx structs struct-deactivate-batch TX_FLAGS -- [struct-id],...
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | list | Struct IDs, separated by commas |

- **Signing key needs**: `PermPlay` (1)
- **Network fee**: Free
- **Sends**: `MsgStructDeactivateBatch`
{: .cx-spec}

- Up to 65 structs in one message. Separate the IDs with commas and no spaces.

**Example**

```bash
structsd tx structs struct-deactivate-batch --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-31,5-32
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Offline](/playbooks/situations/offline.html)
{: .cx-seealso}

## struct-move

Move your Command Ship to another ambit.

```
structsd tx structs struct-move TX_FLAGS -- [struct-id] [location-type] [ambit] [slot]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |
| `location-type` | word | `fleet` for the Command Ship |
| `ambit` | word | `space`, `air`, `land` or `water` |
| `slot` | integer, optional | 0 to 3. Ignored for the Command Ship, which has a place of its own in every ambit |

- **Signing key needs**: `PermPlay` (1)
- **Charge**: 3, then your bar starts again from 0
- **Network fee**: Free
- **Sends**: `MsgStructMove`
{: .cx-spec}

- Only the Command Ship can move. It attacks only the ambit it is in, so this is how it picks its targets, and how it hides.

**Example**

```bash
structsd tx structs struct-move --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-30 fleet water 0
```

**Check that it worked**

```bash
structsd query structs struct 5-30
```

See also: [Combat](/knowledge/mechanics/combat.html)
{: .cx-seealso}

## struct-generator-infuse

Burn Alpha in a generator for power, for good.

```
structsd tx structs struct-generator-infuse TX_FLAGS -- [struct-id] [infusion-amount]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |
| `infusion-amount` | text | A coin in `ualpha`, such as `1000000ualpha` |

- **Signing key needs**: `PermTokenInfuse` (32)
- **Network fee**: Free
- **Sends**: `MsgStructGeneratorInfuse`
{: .cx-spec}

- **No undo.** The Alpha is burned from your vault. A reactor gives less power per gram but gives the Alpha back.
- If the generator is destroyed, the fuel goes with it.

**Example**

```bash
structsd tx structs struct-generator-infuse --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-40 1000000ualpha
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## struct-trash

Destroy one of your own structs.

```
structsd tx structs struct-trash TX_FLAGS -- [struct-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |

- **Signing key needs**: `PermPlay` (1)
- **Charge**: 1, then your bar starts again from 0
- **Network fee**: Free
- **Sends**: `MsgStructTrash`
{: .cx-spec}

- **No undo.** The struct is destroyed, a generator loses its fuel and a rig loses its streak.

**Example**

```bash
structsd tx structs struct-trash --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-31
```

**Check that it worked**

```bash
structsd query structs struct 5-31
```

See also: [Build and activate](/skills/structs-building/SKILL.html)
{: .cx-seealso}
