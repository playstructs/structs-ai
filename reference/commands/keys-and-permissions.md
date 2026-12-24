---
title: "Keys and permissions: structsd commands"
description: "Add keys to a player, and say who may do what. Arguments, permissions, examples and checks."
permalink: /reference/commands/keys-and-permissions
find: "address-register address-revoke player-update-primary-address permission-grant-on-object permission-revoke-on-object permission-set-on-object permission-guild-rank-set permission-guild-rank-revoke permission-grant-on-address permission-revoke-on-address permission-set-on-address"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Keys and permissions

Add keys to a player, and say who may do what. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`address-register`](#address-register) | Add a key to a player |
| [`address-revoke`](#address-revoke) | Remove a key from a player |
| [`player-update-primary-address`](#player-update-primary-address) | Make another key the main one |
| [`permission-grant-on-object`](#permission-grant-on-object) | Let a player do more with an object |
| [`permission-revoke-on-object`](#permission-revoke-on-object) | Take away what a player may do with an object |
| [`permission-set-on-object`](#permission-set-on-object) | Replace what a player may do with an object |
| [`permission-guild-rank-set`](#permission-guild-rank-set) | Give a permission to everyone at a rank or better |
| [`permission-guild-rank-revoke`](#permission-guild-rank-revoke) | Take a permission back from a rank |
| [`permission-grant-on-address`](#permission-grant-on-address) | Let a key do more |
| [`permission-revoke-on-address`](#permission-revoke-on-address) | Take away what a key may do |
| [`permission-set-on-address`](#permission-set-on-address) | Replace what a key may do |

## address-register

Add a key to a player.

```
structsd tx structs address-register TX_FLAGS -- [player-id] [address] [proof-pubkey] [proof-signature] [permissions]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |
| `address` | address | The new key's address |
| `proof-pubkey` | text | Its public key, in hexadecimal |
| `proof-signature` | text | Its signature over the registration message, in hexadecimal |
| `permissions` | integer | The sum of the [permission values](/knowledge/mechanics/permissions.html#permission-flags) to apply |

- **Signing key needs**: On the player: every permission being given
- **Network fee**: Free
- **Limit**: One a block for each player
- **Sends**: `MsgAddressRegister`
{: .cx-spec}

- Adds a second key to a player. Give it only what it needs: `1` is `PermPlay`, which covers every fleet, planet and struct action, trashing included.
- `scripts/delegate-key.sh --player-id 1-100` makes the key, signs the proof and prints this command filled in. It sends nothing.
- The new key signs the registration proof for this player, chain and address nonce.
- Run `sweep-preview` on the incoming address. Transferable stake and selected coins move to the player vault. Blocked delegations can prevent registration.

**Example**

```bash
structsd tx structs address-register --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100 structs1… [proof-pubkey] [proof-signature] 1
```

**Check that it worked**

```bash
structsd query structs address-all-by-player 1-100
```

See also: [Delegate permissions](/skills/structs-permissions/SKILL.html)
{: .cx-seealso}

## address-revoke

Remove a key from a player.

```
structsd tx structs address-revoke TX_FLAGS -- [address]
```

| Argument | Type | Meaning |
|---|---|---|
| `address` | address | A `structs1…` address |
| `--priority-denoms` | flag | Up to 100 distinct denominations to rescue after ualpha |

- **Signing key needs**: `PermDelete` (8)
- **Network fee**: Free
- **Sends**: `MsgAddressRevoke`
{: .cx-spec}

- Run `sweep-preview` on the secondary key. Transferable stake and selected coins move to the player vault. Blocked stake stays at the address and stops supplying this player.
- Use `--priority-denoms` to select up to 100 denominations in addition to Alpha. Check the source and vault after settlement. Whoever controls the revoked key retains control of any residual funds.

**Example**

```bash
structsd tx structs address-revoke --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structs1…
```

**Check that it worked**

```bash
structsd query structs address-all-by-player 1-100
```

See also: [Delegate permissions](/skills/structs-permissions/SKILL.html)
{: .cx-seealso}

## player-update-primary-address

Make another key the main one.

```
structsd tx structs player-update-primary-address TX_FLAGS -- [address]
```

| Argument | Type | Meaning |
|---|---|---|
| `address` | address | A registered address of this player |

- **Signing key needs**: `PermAll` (33554431)
- **Network fee**: Free
- **Sends**: `MsgPlayerUpdatePrimaryAddress`
{: .cx-spec}

- Run `sweep-preview` on the current primary. Transferable stake and selected coins move from that address into the player vault. Blocked delegations can prevent rotation.
- The replacement gets full permissions. The former primary stays registered until separately revoked. Check both keys and the vault before proceeding.

**Example**

```bash
structsd tx structs player-update-primary-address --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structs1…
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Delegate permissions](/skills/structs-permissions/SKILL.html)
{: .cx-seealso}

## permission-grant-on-object

Let a player do more with an object.

```
structsd tx structs permission-grant-on-object TX_FLAGS -- [object-id] [player-id] [permissions]
```

| Argument | Type | Meaning |
|---|---|---|
| `object-id` | ID | The object the permission is on |
| `player-id` | ID | A player, `1-N` |
| `permissions` | integer | The sum of the [permission values](/knowledge/mechanics/permissions.html#permission-flags) to apply |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgPermissionGrantOnObject`
{: .cx-spec}

- Adds to what the player already has.

**Example**

```bash
structsd tx structs permission-grant-on-object --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 4-1 1-100 1024
```

**Check that it worked**

```bash
structsd query structs permission-by-object 4-1
```

See also: [Delegate permissions](/skills/structs-permissions/SKILL.html)
{: .cx-seealso}

## permission-revoke-on-object

Take away what a player may do with an object.

```
structsd tx structs permission-revoke-on-object TX_FLAGS -- [object-id] [player-id] [permissions]
```

| Argument | Type | Meaning |
|---|---|---|
| `object-id` | ID | The object the permission is on |
| `player-id` | ID | A player, `1-N` |
| `permissions` | integer | The sum of the [permission values](/knowledge/mechanics/permissions.html#permission-flags) to apply |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgPermissionRevokeOnObject`
{: .cx-spec}

- Takes away only what you name.

**Example**

```bash
structsd tx structs permission-revoke-on-object --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 4-1 1-100 1024
```

**Check that it worked**

```bash
structsd query structs permission-by-object 4-1
```

See also: [Delegate permissions](/skills/structs-permissions/SKILL.html)
{: .cx-seealso}

## permission-set-on-object

Replace what a player may do with an object.

```
structsd tx structs permission-set-on-object TX_FLAGS -- [object-id] [player-id] [permissions]
```

| Argument | Type | Meaning |
|---|---|---|
| `object-id` | ID | The object the permission is on |
| `player-id` | ID | A player, `1-N` |
| `permissions` | integer | The sum of the [permission values](/knowledge/mechanics/permissions.html#permission-flags) to apply |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgPermissionSetOnObject`
{: .cx-spec}

- Replaces everything the player had on this object.

**Example**

```bash
structsd tx structs permission-set-on-object --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 4-1 1-100 1024
```

**Check that it worked**

```bash
structsd query structs permission-by-object 4-1
```

See also: [Delegate permissions](/skills/structs-permissions/SKILL.html)
{: .cx-seealso}

## permission-guild-rank-set

Give a permission to everyone at a rank or better.

```
structsd tx structs permission-guild-rank-set TX_FLAGS -- [object-id] [guild-id] [permission] [rank]
```

| Argument | Type | Meaning |
|---|---|---|
| `object-id` | ID | The object the permission is on |
| `guild-id` | ID | A guild, `0-N` |
| `permission` | integer | One [permission value](/knowledge/mechanics/permissions.html#permission-flags) |
| `rank` | integer | Members at this rank or better get the permission |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgPermissionGuildRankSet`
{: .cx-spec}

- Everyone in the guild at that rank or better gets it. One rule instead of one grant each.
- A rank never counts for administration. Setting ranks, granting permissions and handing over ownership need the owner, or a direct grant of `PermAdmin`.

**Example**

```bash
structsd tx structs permission-guild-rank-set --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 4-1 0-1 1024 50
```

**Check that it worked**

```bash
structsd query structs guild-rank-permission-by-object 4-1
```

See also: [Delegate permissions](/skills/structs-permissions/SKILL.html)
{: .cx-seealso}

## permission-guild-rank-revoke

Take a permission back from a rank.

```
structsd tx structs permission-guild-rank-revoke TX_FLAGS -- [object-id] [guild-id] [permission]
```

| Argument | Type | Meaning |
|---|---|---|
| `object-id` | ID | The object the permission is on |
| `guild-id` | ID | A guild, `0-N` |
| `permission` | integer | One [permission value](/knowledge/mechanics/permissions.html#permission-flags) |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgPermissionGuildRankRevoke`
{: .cx-spec}

**Example**

```bash
structsd tx structs permission-guild-rank-revoke --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 4-1 0-1 1024
```

**Check that it worked**

```bash
structsd query structs guild-rank-permission-by-object 4-1
```

See also: [Delegate permissions](/skills/structs-permissions/SKILL.html)
{: .cx-seealso}

## permission-grant-on-address

Let a key do more.

```
structsd tx structs permission-grant-on-address TX_FLAGS -- [address] [permissions]
```

| Argument | Type | Meaning |
|---|---|---|
| `address` | address | A `structs1…` address |
| `permissions` | integer | The sum of the [permission values](/knowledge/mechanics/permissions.html#permission-flags) to apply |

- **Signing key needs**: On the address's player: every permission being changed
- **Network fee**: Free
- **Sends**: `MsgPermissionGrantOnAddress`
{: .cx-spec}

- Adds to what the key already has.

**Example**

```bash
structsd tx structs permission-grant-on-address --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structs1… 1
```

**Check that it worked**

```bash
structsd query structs address structs1…
```

See also: [Delegate permissions](/skills/structs-permissions/SKILL.html)
{: .cx-seealso}

## permission-revoke-on-address

Take away what a key may do.

```
structsd tx structs permission-revoke-on-address TX_FLAGS -- [address] [permissions]
```

| Argument | Type | Meaning |
|---|---|---|
| `address` | address | A `structs1…` address |
| `permissions` | integer | The sum of the [permission values](/knowledge/mechanics/permissions.html#permission-flags) to apply |

- **Signing key needs**: On the address's player: every permission being changed
- **Network fee**: Free
- **Sends**: `MsgPermissionRevokeOnAddress`
{: .cx-spec}

- Takes away only what you name.
- Your primary address must keep every permission (`primary_full_access_required`).

**Example**

```bash
structsd tx structs permission-revoke-on-address --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structs1… 1
```

**Check that it worked**

```bash
structsd query structs address structs1…
```

See also: [Delegate permissions](/skills/structs-permissions/SKILL.html)
{: .cx-seealso}

## permission-set-on-address

Replace what a key may do.

```
structsd tx structs permission-set-on-address TX_FLAGS -- [address] [permissions]
```

| Argument | Type | Meaning |
|---|---|---|
| `address` | address | A `structs1…` address |
| `permissions` | integer | The sum of the [permission values](/knowledge/mechanics/permissions.html#permission-flags) to apply |

- **Signing key needs**: On the address's player: every permission being changed
- **Network fee**: Free
- **Sends**: `MsgPermissionSetOnAddress`
{: .cx-spec}

- Replaces everything the key had.
- Your primary address must keep every permission (`primary_full_access_required`).

**Example**

```bash
structsd tx structs permission-set-on-address --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structs1… 1
```

**Check that it worked**

```bash
structsd query structs address structs1…
```

See also: [Delegate permissions](/skills/structs-permissions/SKILL.html)
{: .cx-seealso}
