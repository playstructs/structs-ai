---
title: "Central Bank: structsd commands"
description: "Mint, buy, sell and burn guild tokens. Arguments, permissions, examples and checks."
permalink: /reference/commands/bank
find: "guild-bank-convert guild-bank-redeem guild-bank-convert-token guild-bank-mint guild-bank-confiscate-and-burn"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Central Bank

Mint, buy, sell and burn guild tokens. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`guild-bank-convert`](#guild-bank-convert) | Buy guild tokens with Alpha |
| [`guild-bank-redeem`](#guild-bank-redeem) | Cash guild tokens in for Alpha |
| [`guild-bank-convert-token`](#guild-bank-convert-token) | Swap one guild's token for another's |
| [`guild-bank-mint`](#guild-bank-mint) | Issue new guild tokens against Alpha |
| [`guild-bank-confiscate-and-burn`](#guild-bank-confiscate-and-burn) | Seize and destroy someone's guild tokens |

## guild-bank-convert

Buy guild tokens with Alpha.

```
structsd tx structs guild-bank-convert TX_FLAGS -- [guild-id] [alpha-amount] [min-amount-token]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `alpha-amount` | integer | Alpha in `ualpha`. One gram is `1000000` |
| `min-amount-token` | integer | The least you will accept, in the target token's base units |

- **Signing key needs**: `PermTokenTransfer` (16)
- **Network fee**: Free
- **Sends**: `MsgGuildBankConvert`
{: .cx-spec}

- Buys the token at today's backing, less the convert-in fee.

**Example**

```bash
structsd tx structs guild-bank-convert --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 1000000 450000
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Central Banks](/knowledge/economy/guild-banking.html)
{: .cx-seealso}

## guild-bank-redeem

Cash guild tokens in for Alpha.

```
structsd tx structs guild-bank-redeem TX_FLAGS -- [token] [min-amount-alpha]
```

| Argument | Type | Meaning |
|---|---|---|
| `token` | coin | A coin with its denomination, such as `500000uguild.0-1` |
| `min-amount-alpha` | integer | The least you will accept, in `ualpha` |

- **Signing key needs**: `PermTokenTransfer` (16)
- **Network fee**: Free
- **Sends**: `MsgGuildBankRedeem`
{: .cx-spec}

- Pays your share of the collateral, less the convert-out fee. The tokens are burned.

**Example**

```bash
structsd tx structs guild-bank-redeem --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 500000uguild.0-1 900000
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Central Banks](/knowledge/economy/guild-banking.html)
{: .cx-seealso}

## guild-bank-convert-token

Swap one guild's token for another's.

```
structsd tx structs guild-bank-convert-token TX_FLAGS -- [source-token] [target-guild-id] [min-amount-token]
```

| Argument | Type | Meaning |
|---|---|---|
| `source-token` | coin | What you are selling, such as `500000uguild.0-1` |
| `target-guild-id` | ID | The guild whose token you want, `0-N` |
| `min-amount-token` | integer | The least you will accept, in the target token's base units |

- **Signing key needs**: `PermTokenTransfer` (16)
- **Network fee**: Free
- **Sends**: `MsgGuildBankConvertToken`
{: .cx-spec}

- Redeems one token and buys the other in one step. Both guilds keep their fee.

**Example**

```bash
structsd tx structs guild-bank-convert-token --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 500000uguild.0-1 0-2 300000
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Central Banks](/knowledge/economy/guild-banking.html)
{: .cx-seealso}

## guild-bank-mint

Issue new guild tokens against Alpha.

```
structsd tx structs guild-bank-mint TX_FLAGS -- [alpha-amount] [token-amount]
```

| Argument | Type | Meaning |
|---|---|---|
| `alpha-amount` | integer | Alpha in `ualpha`. One gram is `1000000` |
| `token-amount` | integer | Guild tokens in base units, with no denomination |

- **Signing key needs**: `PermGuildTokenMint` (8192) and `PermTokenTransfer` (16)
- **Network fee**: Free
- **Sends**: `MsgGuildBankMint`
{: .cx-spec}

- The collateral leaves the guild vault, and the new tokens land there. Send them on with `vault-send`.
- You choose both amounts, so a mint can thin what backs every token already out there.

**Example**

```bash
structsd tx structs guild-bank-mint --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1000000 500000
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Central Banks](/knowledge/economy/guild-banking.html)
{: .cx-seealso}

## guild-bank-confiscate-and-burn

Seize and destroy someone's guild tokens.

```
structsd tx structs guild-bank-confiscate-and-burn TX_FLAGS -- [token-amount] [address]
```

| Argument | Type | Meaning |
|---|---|---|
| `token-amount` | integer | Guild tokens in base units, with no denomination |
| `address` | address | Who loses the tokens |

- **Signing key needs**: `PermGuildTokenBurn` (4096)
- **Network fee**: Free
- **Sends**: `MsgGuildBankConfiscateAndBurn`
{: .cx-spec}

- **An act of war, on the record for good.** Every token left is backed by more.

**Example**

```bash
structsd tx structs guild-bank-confiscate-and-burn --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 100000 structs1…
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Guild war](/playbooks/situations/guild-war.html)
{: .cx-seealso}
