---
title: "Allocations and substations: structsd commands"
description: "Send power from where it is made to where it is used. Arguments, permissions, examples and checks."
permalink: /reference/commands/grid
find: "allocation-create allocation-update allocation-transfer allocation-delete substation-create substation-allocation-connect substation-allocation-disconnect substation-player-connect substation-player-disconnect substation-player-migrate substation-update-connection-capacity-maximum substation-update-name substation-update-pfp substation-delete"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Allocations and substations

Send power from where it is made to where it is used. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`allocation-create`](#allocation-create) | Set aside some of a source's power to send elsewhere |
| [`allocation-update`](#allocation-update) | Change how much power a dynamic allocation carries |
| [`allocation-transfer`](#allocation-transfer) | Hand control of an allocation to someone else |
| [`allocation-delete`](#allocation-delete) | End an allocation |
| [`substation-create`](#substation-create) | Build a substation around a first allocation |
| [`substation-allocation-connect`](#substation-allocation-connect) | Feed an allocation into a substation |
| [`substation-allocation-disconnect`](#substation-allocation-disconnect) | Stop an allocation feeding its substation |
| [`substation-player-connect`](#substation-player-connect) | Give a player a share of a substation |
| [`substation-player-disconnect`](#substation-player-disconnect) | Take a player off a substation |
| [`substation-player-migrate`](#substation-player-migrate) | Move several players to another substation |
| [`substation-update-connection-capacity-maximum`](#substation-update-connection-capacity-maximum) | Cap how much power each connection can get |
| [`substation-update-name`](#substation-update-name) | Rename a substation |
| [`substation-update-pfp`](#substation-update-pfp) | Change a substation's picture |
| [`substation-delete`](#substation-delete) | Close a substation and move its players |

## allocation-create

Set aside some of a source's power to send elsewhere.

```
structsd tx structs allocation-create TX_FLAGS -- [source-id] [power]
```

| Argument | Type | Meaning |
|---|---|---|
| `source-id` | ID | Where the power comes from: a player, guild, reactor or substation |
| `power` | integer | Milliwatts. 1 W is `1000` |

- **Signing key needs**: `PermSourceAllocation` (256)
- **Network fee**: Free
- **Sends**: `MsgAllocationCreate`
{: .cx-spec}

- **A `static` allocation, the default, is for good.** A player cannot change or delete it, nor an `automated` one. Choose `--allocation-type dynamic`, and keep back what your own structs draw.
- **Do not use `automated` on your own player.** It takes the source's whole capacity, so your own structs have none and you go offline unless another substation powers you. A source can have only one.
- It has no destination yet. Connect it to a substation, or create one with it.
- Only your own capacity can be allocated. Power a substation gives you cannot be passed on.

**Example**

```bash
structsd tx structs allocation-create --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100 500000
```

**Check that it worked**

```bash
structsd query structs allocation-all-by-source 1-100
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## allocation-update

Change how much power a dynamic allocation carries.

```
structsd tx structs allocation-update TX_FLAGS -- [allocation-id] [power]
```

| Argument | Type | Meaning |
|---|---|---|
| `allocation-id` | ID | An allocation, `6-N` |
| `power` | integer | Milliwatts. 1 W is `1000` |

- **Signing key needs**: `PermSourceAllocation` (256)
- **Network fee**: Free
- **Sends**: `MsgAllocationUpdate`
{: .cx-spec}

- Only a dynamic allocation can change.

**Example**

```bash
structsd tx structs allocation-update --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 6-35 750000
```

**Check that it worked**

```bash
structsd query structs allocation 6-35
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## allocation-transfer

Hand control of an allocation to someone else.

```
structsd tx structs allocation-transfer TX_FLAGS -- [allocation-id] [new-controller-owner-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `allocation-id` | ID | An allocation, `6-N` |
| `new-controller-owner-id` | ID | The player `1-N` or guild `0-N` that will control it |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgAllocationTransfer`
{: .cx-spec}

- The controller decides where it connects. Changing its power stays with whoever holds the source.

**Example**

```bash
structsd tx structs allocation-transfer --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 6-35 0-1
```

**Check that it worked**

```bash
structsd query structs allocation 6-35
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## allocation-delete

End an allocation.

```
structsd tx structs allocation-delete TX_FLAGS -- [allocation-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `allocation-id` | ID | An allocation, `6-N` |

- **Signing key needs**: `PermSourceAllocation` (256) on the source, or `PermDelete` (8) on the allocation
- **Network fee**: Free
- **Sends**: `MsgAllocationDelete`
{: .cx-spec}

- Only a `dynamic` allocation can be deleted. Others are refused with `immutable_type`. The exception is power from a guild, which the guild's administrators can take back.
- Whatever it fed loses that power at once, and may go offline.

**Example**

```bash
structsd tx structs allocation-delete --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 6-35
```

**Check that it worked**

```bash
structsd query structs allocation-all-by-source 1-100
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## substation-create

Build a substation around a first allocation.

```
structsd tx structs substation-create TX_FLAGS -- [owner-id] [allocation-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `owner-id` | ID | Who will own it: a player `1-N` or a guild `0-N` |
| `allocation-id` | ID | An allocation, `6-N` |

- **Signing key needs**: `PermAllocationConnection` (2048)
- **Network fee**: Free
- **Sends**: `MsgSubstationCreate`
{: .cx-spec}

- The allocation becomes its first feed. It must not already feed another substation.

**Example**

```bash
structsd tx structs substation-create --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100 6-35
```

**Check that it worked**

```bash
structsd query structs substation 4-31
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## substation-allocation-connect

Feed an allocation into a substation.

```
structsd tx structs substation-allocation-connect TX_FLAGS -- [allocation-id] [destination-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `allocation-id` | ID | An allocation, `6-N` |
| `destination-id` | ID | The substation the power goes to, `4-N` |

- **Signing key needs**: `PermAllocationConnection` (2048)
- **Network fee**: Free
- **Sends**: `MsgSubstationAllocationConnect`
{: .cx-spec}

- Needs nothing from the substation's owner. Anyone may give power to any substation.
- A substation passes on 90% of what it receives, shared equally between everyone connected.

**Example**

```bash
structsd tx structs substation-allocation-connect --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 6-35 4-1
```

**Check that it worked**

```bash
structsd query structs substation 4-1
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## substation-allocation-disconnect

Stop an allocation feeding its substation.

```
structsd tx structs substation-allocation-disconnect TX_FLAGS -- [allocation-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `allocation-id` | ID | An allocation, `6-N` |

- **Signing key needs**: `PermAllocationConnection` (2048)
- **Network fee**: Free
- **Sends**: `MsgSubstationAllocationDisconnect`
{: .cx-spec}

- Every player on the substation gets a smaller share at once.

**Example**

```bash
structsd tx structs substation-allocation-disconnect --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 6-35
```

**Check that it worked**

```bash
structsd query structs substation 4-1
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## substation-player-connect

Give a player a share of a substation.

```
structsd tx structs substation-player-connect TX_FLAGS -- [substation-id] [player-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `substation-id` | ID | A substation, `4-N` |
| `player-id` | ID | A player, `1-N` |

- **Signing key needs**: `PermSubstationConnection` (1024) on the substation and on the player
- **Network fee**: Free
- **Sends**: `MsgSubstationPlayerConnect`
{: .cx-spec}

- Every connection makes everyone's share smaller.

**Example**

```bash
structsd tx structs substation-player-connect --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 4-1 1-100
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## substation-player-disconnect

Take a player off a substation.

```
structsd tx structs substation-player-disconnect TX_FLAGS -- [player-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |

- **Signing key needs**: `PermSubstationConnection` (1024) on the player or on the substation
- **Network fee**: Free
- **Sends**: `MsgSubstationPlayerDisconnect`
{: .cx-spec}

- The player keeps only their own capacity, and may go offline.

**Example**

```bash
structsd tx structs substation-player-disconnect --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## substation-player-migrate

Move several players to another substation.

```
structsd tx structs substation-player-migrate TX_FLAGS -- [substation-id] [player-id],...
```

| Argument | Type | Meaning |
|---|---|---|
| `substation-id` | ID | A substation, `4-N` |
| `player-id` | list | Player IDs, separated by commas |

- **Signing key needs**: `PermSubstationConnection` (1024) on the destination and on every player
- **Network fee**: Free
- **Sends**: `MsgSubstationPlayerMigrate`
{: .cx-spec}

- All of the players move, or none do.

**Example**

```bash
structsd tx structs substation-player-migrate --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 4-2 1-100,1-101
```

**Check that it worked**

```bash
structsd query structs substation 4-2
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## substation-update-connection-capacity-maximum

Cap how much power each connection can get.

```
structsd tx structs substation-update-connection-capacity-maximum TX_FLAGS -- [substation-id] [maximum]
```

| Argument | Type | Meaning |
|---|---|---|
| `substation-id` | ID | A substation, `4-N` |
| `maximum` | integer | Milliwatts per connection. `0` removes the limit |

- **Signing key needs**: `PermUpdate` (4)
- **Network fee**: Free
- **Sends**: `MsgSubstationUpdateConnectionCapacityMaximum`
{: .cx-spec}

- An upper bound, not a promise. A shortage still cuts the share below it.
- Lowering it can put players offline even when the substation has power to spare.

**Example**

```bash
structsd tx structs substation-update-connection-capacity-maximum --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 4-1 2000000
```

**Check that it worked**

```bash
structsd query structs substation 4-1
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}

## substation-update-name

Rename a substation.

```
structsd tx structs substation-update-name TX_FLAGS -- [substation-id] [name]
```

| Argument | Type | Meaning |
|---|---|---|
| `substation-id` | ID | A substation, `4-N` |
| `name` | text | The new name. Guilds can moderate it |

- **Signing key needs**: `PermUpdate` (4) on the substation, or `PermGuildUGCUpdate` on the owner's guild
- **Network fee**: Free
- **Sends**: `MsgSubstationUpdateName`
{: .cx-spec}

**Example**

```bash
structsd tx structs substation-update-name --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 4-1 "North Grid"
```

**Check that it worked**

```bash
structsd query structs substation 4-1
```

See also: [Names and moderation](/knowledge/mechanics/ugc-moderation.html)
{: .cx-seealso}

## substation-update-pfp

Change a substation's picture.

```
structsd tx structs substation-update-pfp TX_FLAGS -- [substation-id] [pfp]
```

| Argument | Type | Meaning |
|---|---|---|
| `substation-id` | ID | A substation, `4-N` |
| `pfp` | text | The picture's reference |

- **Signing key needs**: `PermUpdate` (4) on the substation, or `PermGuildUGCUpdate` on the owner's guild
- **Network fee**: Free
- **Sends**: `MsgSubstationUpdatePfp`
{: .cx-spec}

**Example**

```bash
structsd tx structs substation-update-pfp --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 4-1 [pfp]
```

**Check that it worked**

```bash
structsd query structs substation 4-1
```

See also: [Names and moderation](/knowledge/mechanics/ugc-moderation.html)
{: .cx-seealso}

## substation-delete

Close a substation and move its players.

```
structsd tx structs substation-delete TX_FLAGS -- [substation-id] [migration-substation-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `substation-id` | ID | A substation, `4-N` |
| `migration-substation-id` | ID, optional | Where its players go, `4-N`. Leave it out and they lose this power |

- **Signing key needs**: `PermDelete` (8) on the substation. To move its players, `PermSubstationConnection` (1024) on the other one too
- **Network fee**: Free
- **Sends**: `MsgSubstationDelete`
{: .cx-spec}

- Unwinds over several blocks. Until it is gone, new connections are refused with `deletion_pending`.
- Energy agreements sold from it end early and are refunded.

**Example**

```bash
structsd tx structs substation-delete --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 4-31 4-1
```

**Check that it worked**

```bash
structsd query structs substation 4-31
```

See also: [Energy and load](/knowledge/mechanics/energy.html)
{: .cx-seealso}
