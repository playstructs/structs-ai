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
- Check positive collateral and supply at one height. Set a positive minimum for the final output in base units after fees and rounding.

**Example**

```bash
structsd tx structs guild-bank-convert --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 1000000 450000
```

**Check that it worked**

1. Require code 0 on the committed transaction. Match the message and its `EventGuildBankConvert` to `guildId`, `playerId`, gross `amountAlpha`, `fee` and `amountToken`.
2. Check the player vault for the full Alpha debit and token credit at or above the minimum. Collateral rises by the gross input and supply by the issued units.
3. Read the affected balances with `structsd query bank balances [address]`. Account for other activity at the same height before retrying.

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
- Check positive collateral and supply at one height. Set a positive minimum for the final output in base units after fees and rounding.

**Example**

```bash
structsd tx structs guild-bank-redeem --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 500000uguild.0-1 900000
```

**Check that it worked**

1. Require code 0 on the committed transaction. Match the message and its `EventGuildBankRedeem` to `guildId`, `playerId`, `amountToken`, `fee` and net `amountAlpha`.
2. Check the player vault for the token debit and net Alpha credit at or above the minimum. Supply falls by the burn. Collateral falls by the net payout. The fee stays in the pool.
3. Read the affected balances with `structsd query bank balances [address]`. Account for other activity at the same height before retrying.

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
- Check positive collateral and supply at one height. Set a positive minimum for the final output in base units after fees and rounding.

**Example**

```bash
structsd tx structs guild-bank-convert-token --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 500000uguild.0-1 0-2 300000
```

**Check that it worked**

1. Require code 0 on the committed transaction. Match the message and its `EventGuildBankConvertToken` to `sourceGuildId`, `targetGuildId`, `playerId`, `amountTokenIn`, `bridgeAlpha` and `amountTokenOut`.
2. Reconcile both supply and collateral changes with the redeem and convert events. Count the swap once. The net bridge funds the target leg. Verify the player vault spent source tokens and received at least the minimum target tokens.
3. Read the affected balances with `structsd query bank balances [address]`. Account for other activity at the same height before retrying.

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

1. Require code 0 on the committed transaction. Match the message and its `EventGuildBankMint` to `guildId`, `playerId`, `amountAlpha` and `amountToken`.
2. Verify the guild vault spent the Alpha and received the tokens. Collateral and token supply rise by those amounts.
3. Read the affected balances with `structsd query bank balances [address]`. Account for other activity at the same height before retrying.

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

- The issuer can burn its own tokens outside protected provider pools. The holder receives nothing. With zero tokens left the backing ratio is undefined.

**Example**

```bash
structsd tx structs guild-bank-confiscate-and-burn --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 100000 structs1…
```

**Check that it worked**

1. Require code 0 on the committed transaction. Match the message and its `EventGuildBankConfiscateAndBurn` to `guildId`, affected `address` and `amountToken`.
2. Verify the affected address balance and token supply fell by the same amount. Collateral stays unchanged. The holder receives no Alpha.
3. Read the affected balances with `structsd query bank balances [address]`. Account for other activity at the same height before retrying.

See also: [Guild war](/playbooks/situations/guild-war.html)
{: .cx-seealso}
