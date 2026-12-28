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
| [`vault-ibc-transfer`](#vault-ibc-transfer) | Send a recognized IBC voucher through an open ICS-20 channel |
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
| `owner-id` | ID | Payer. Player `1-N`, guild `0-N` or Fleet Depot `12-N` |
| `recipient-owner-id` | ID | Recipient vault or treasury ID |
| `amount` | coins | A coin with its denomination, such as `1000000ualpha` (one gram) |

- **Signing key needs**: `PermTokenTransfer` (16)
- **Network fee**: Free
- **Sends**: `MsgVaultSend`
{: .cx-spec}

- The parent guild can fund its own Fleet Depot with guild tokens. The depot can return any denomination only to its parent guild vault. Both directions require token transfer on the guild.

**Example**

```bash
structsd tx structs vault-send --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100 0-1 1000000ualpha
```

**Check that it worked**

1. Resolve each ID to its address with `vault` for a player or guild and `fleet-depot` for a treasury. Provisioning alone proves no payment.
2. Find the committed transaction by hash and require code 0. Match the bank transfer event to both Bech32 addresses, the denomination and the exact amount.
3. Read both balances with `structsd query bank balances [address]`. Resolve an uncertain result before sending again.

See also: [Trading](/knowledge/economy/trading.html)
{: .cx-seealso}

## player-send

Send tokens from an address.

```
structsd tx structs player-send TX_FLAGS -- [from-address] [to-address] [amount],...
```

| Argument | Type | Meaning |
|---|---|---|
| `from-address` | address | A registered address of your player, including the primary, or a vault you may spend from |
| `to-address` | address | Where it goes |
| `amount` | coins | Coins with denominations, separated by commas |
| `--from-owner-id` | flag | Owner of the source vault when its reverse lookup is missing. Its derived address must match the source. |

- **Signing key needs**: `PermTokenTransfer` (16)
- **Network fee**: Free
- **Sends**: `MsgPlayerSend`
{: .cx-spec}

- Spend from a registered address or a vault you control. For a vault funded before registration, supply `--from-owner-id`.
- For funds retained on a player key, the signing key needs `PermTokenTransfer`. Verify the source is still registered to that player and has enough spendable coins. The source key needs no separate grant.
- **No undo.** Check the recipient address before signing.

**Example**

```bash
structsd tx structs player-send --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structs1… structs1… 1000000ualpha
```

**Check that it worked**

1. Find the committed transaction by hash and require code 0. Match the bank transfer event to both Bech32 addresses, the denomination and the exact amount.
2. Read both balances with `structsd query bank balances [address]`. Resolve an uncertain result before sending again.

See also: [Trading](/knowledge/economy/trading.html)
{: .cx-seealso}

## vault-ibc-transfer

Send a recognized IBC voucher through an open ICS-20 channel.

```
structsd tx structs vault-ibc-transfer TX_FLAGS --packet-timeout-timestamp [unix-nanoseconds] -- [owner-id] [source-channel] [receiver] [amount]
```

| Argument | Type | Meaning |
|---|---|---|
| `owner-id` | ID | A player `1-N` or a guild `0-N` |
| `source-channel` | text | The channel on this chain, `channel-N` |
| `receiver` | address | The address on the other chain |
| `amount` | coin | Positive whole base units with the exact voucher denomination, such as `1000000ibc/<hash>` |
| `--packet-timeout-height` | flag | Absolute counterparty block height |
| `--packet-timeout-revision` | flag | Counterparty chain revision for the timeout height |
| `--packet-timeout-timestamp` | flag | Absolute packet timeout in Unix nanoseconds |
| `--packet-memo` | flag | Optional memo carried by the packet. Review its contents and destination handling before approval. |

- **Signing key needs**: `PermTokenTransfer` (16)
- **Network fee**: Paid
- **Sends**: `MsgVaultIBCTransfer`
{: .cx-spec}

- Budget for fees. Verify the full voucher trace and channel. Returning unwinds the incoming hop. Forwarding on a different channel can add a hop. Native Alpha has no approved route. Guild tokens cannot leave over IBC.
- Set an absolute counterparty height or a future Unix timestamp in nanoseconds. The example sets a deadline one hour from now.

**Example**

```bash
structsd tx structs vault-ibc-transfer --from [key-name] --gas auto --gas-adjustment 1.5 \
  --packet-timeout-timestamp "$(( ($(date +%s) + 3600) * 1000000000 ))" -- 1-100 channel-0 cosmos1… 1000000ibc/…
```

**Check that it worked**

1. Require code 0 on the committed local transaction. Record the `send_packet` source port (`transfer`), channel and sequence.
2. Match the packet to a successful acknowledgement for delivery. For an error acknowledgement or timeout, confirm the relayed result and refund in the source vault.
3. The deadline alone releases no funds. Check packet status before retrying.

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
