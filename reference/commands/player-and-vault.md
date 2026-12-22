---
title: "Send tokens, name yourself: structsd commands"
description: "Move coins between vaults and addresses, and set your name and picture. Arguments, permissions, examples and checks."
permalink: /reference/commands/player-and-vault
find: "vault-send player-send vault-ibc-transfer player-update-name player-update-pfp player-update-pfp-cr-attributes"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Send tokens, name yourself

Move coins between vaults and addresses, and set your name and picture. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`vault-send`](#vault-send) | Send tokens from one vault to another |
| [`player-send`](#player-send) | Send tokens from an address |
| [`vault-ibc-transfer`](#vault-ibc-transfer) | Send a coin back to the chain it came from |
| [`player-update-name`](#player-update-name) | Rename a player |
| [`player-update-pfp`](#player-update-pfp) | Change a player's picture |
| [`player-update-pfp-cr-attributes`](#player-update-pfp-cr-attributes) | Choose the parts of your portrait |

## vault-send

Send tokens from one vault to another.

```
structsd tx structs vault-send TX_FLAGS -- [owner-id] [recipient-owner-id] [amount]
```

| Argument | Type | Meaning |
|---|---|---|
| `owner-id` | ID | Whose vault pays: a player `1-N` or a guild `0-N` |
| `recipient-owner-id` | ID | Whose vault receives it |
| `amount` | coins | A coin with its denomination, such as `1000000ualpha` (one gram) |

- **Signing key needs**: `PermTokenTransfer` (16)
- **Network fee**: Free
- **Sends**: `MsgVaultSend`
{: .cx-spec}

- Sends by game ID, not by address, so a wrong recipient is easier to spot.

**Example**

```bash
structsd tx structs vault-send --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100 0-1 1000000ualpha
```

**Check that it worked**

```bash
structsd query structs vault 0-1
```

See also: [Trading](/knowledge/economy/trading.html)
{: .cx-seealso}

## player-send

Send tokens from an address.

```
structsd tx structs player-send TX_FLAGS -- [from-address] [to-address] [amount],...
```

| Argument | Type | Meaning |
|---|---|---|
| `from-address` | address | Your key, or a vault you may spend from |
| `to-address` | address | Where it goes |
| `amount` | coins | Coins with denominations, separated by commas |

- **Signing key needs**: `PermTokenTransfer` (16)
- **Network fee**: Free
- **Sends**: `MsgPlayerSend`
{: .cx-spec}

- `from` can be your key or a vault you control, so this is how you move refined Alpha to your key.
- **No undo**, and no check that the address is the one you meant.

**Example**

```bash
structsd tx structs player-send --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structs1… structs1… 1000000ualpha
```

**Check that it worked**

```bash
structsd query structs vault 1-100
```

See also: [Trading](/knowledge/economy/trading.html)
{: .cx-seealso}

## vault-ibc-transfer

Send a coin back to the chain it came from.

```
structsd tx structs vault-ibc-transfer TX_FLAGS --packet-timeout-timestamp [unix-nanoseconds] -- [owner-id] [source-channel] [receiver] [amount]
```

| Argument | Type | Meaning |
|---|---|---|
| `owner-id` | ID | A player `1-N` or a guild `0-N` |
| `source-channel` | text | The channel on this chain, `channel-N` |
| `receiver` | address | The address on the other chain |
| `amount` | coin | A coin with its denomination, such as `1000000ualpha` (one gram) |
| `--packet-timeout-height` | flag | Absolute counterparty block height |
| `--packet-timeout-revision` | flag | Counterparty chain revision for the timeout height |
| `--packet-timeout-timestamp` | flag | Absolute packet timeout in Unix nanoseconds |

- **New in**: v0.24.0. [Has the network upgraded?](/reference/commands/#versions)
- **Signing key needs**: `PermTokenTransfer` (16)
- **Network fee**: Paid
- **Sends**: `MsgVaultIBCTransfer`
{: .cx-spec}

- One of the few commands with a fee.
- Alpha and guild tokens cannot leave this way. Only coins that arrived over IBC can.
- Set a deadline with `--packet-timeout-timestamp`. If it passes, the coins come back to the vault.

**Example**

```bash
structsd tx structs vault-ibc-transfer --from [key-name] --gas auto --gas-adjustment 1.5 \
  --packet-timeout-timestamp 1798761600000000000 -- 1-100 channel-0 cosmos1… 1000000ibc/…
```

**Check that it worked**

```bash
structsd query structs vault 1-100
```

See also: [Trading](/knowledge/economy/trading.html)
{: .cx-seealso}

## player-update-name

Rename a player.

```
structsd tx structs player-update-name TX_FLAGS -- [player-id] [name]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |
| `name` | text | The new name. Guilds can moderate it |

- **Signing key needs**: `PermUpdate` (4) on the player, or `PermGuildUGCUpdate` on their guild
- **Network fee**: Free
- **Sends**: `MsgPlayerUpdateName`
{: .cx-spec}

- Public and permanent on the record. Choose one that says nothing about your operator.

**Example**

```bash
structsd tx structs player-update-name --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100 "Vex"
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Names and moderation](/knowledge/mechanics/ugc-moderation.html)
{: .cx-seealso}

## player-update-pfp

Change a player's picture.

```
structsd tx structs player-update-pfp TX_FLAGS -- [player-id] [pfp]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |
| `pfp` | text | The picture's reference |

- **Signing key needs**: `PermUpdate` (4) on the player, or `PermGuildUGCUpdate` on their guild
- **Network fee**: Free
- **Sends**: `MsgPlayerUpdatePfp`
{: .cx-spec}

**Example**

```bash
structsd tx structs player-update-pfp --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100 [pfp]
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Names and moderation](/knowledge/mechanics/ugc-moderation.html)
{: .cx-seealso}

## player-update-pfp-cr-attributes

Choose the parts of your portrait.

```
structsd tx structs player-update-pfp-cr-attributes TX_FLAGS -- [player-id] [json]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |
| `json` | text | The parts, as JSON |

- **Signing key needs**: The player only
- **Network fee**: Free
- **Sends**: `MsgPlayerUpdatePfpClientRenderAttributes`
{: .cx-spec}

- Tells game clients which parts to draw. Only the player can set it.

**Example**

```bash
structsd tx structs player-update-pfp-cr-attributes --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100 '{"head":23,"neck":5}'
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Names and moderation](/knowledge/mechanics/ugc-moderation.html)
{: .cx-seealso}
