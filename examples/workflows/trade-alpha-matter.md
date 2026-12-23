---
title: Convert Alpha Matter and redeem guild tokens
description: "Read live collateral, token supply and fees, set a minimum output and verify a guild bank conversion from a player vault."
find: send alpha, give alpha, alpha to a friend, transfer alpha
---

# Trade Alpha Matter Workflow

A player can exchange Alpha for guild tokens through a guild bank, redeem those tokens for Alpha, or send Alpha to a known recipient. These actions have different settlement rules. Choose the intended outcome before asking for approval.

## 1. Check the player and guild

Use the same committed height for all price inputs. This example uses guild `0-42` and its token `uguild.0-42`. Replace both with a verified pair.

```sh
structsd query structs vault [player-id]
structsd query bank spendable-balances [player-vault-address]
structsd query structs guild 0-42
structsd query structs guild-bank-collateral-address 0-42
structsd query bank spendable-balances [collateral-address]
structsd query bank total-supply-of uguild.0-42
```

The player vault pays and receives the converted funds. Confirm the key has `PermTokenTransfer`. Read the collateral pool’s spendable ualpha, total guild token supply, and `Guild.bankConvertInFee` and `Guild.bankConvertOutFee`. Pause if the ratio is undefined or the inputs are incomplete. Review the issuer’s mint and confiscation powers before accepting guild tokens.

## 2. Calculate the minimum output

Calculate in integer base units with exact decimal fee rates. For conversion into guild tokens, use the pool balances **before** the transaction.

```text
feeAlpha = ceil(inputAlpha × bankConvertInFee)
tokensOut = floor((inputAlpha − feeAlpha) × tokenSupply / collateralAlpha)
```

For example, 100,000 ualpha with a 1% fee, token supply of 2,000,000 and collateral of 1,000,000 ualpha gives 198,000 token units. A minimum of 197,000 would allow a further drop of 1,000 units. Choose a **positive** floor within the commander’s actual limits. Recheck the quote before signing.

## 3. Choose one authorized operation

**Convert Alpha to guild tokens.** Both amount arguments are raw integers, in ualpha and token base units respectively. This example uses the illustrative quote above.

```sh
structsd tx structs guild-bank-convert --from [key] --gas auto --gas-adjustment 1.5 -- 0-42 100000 197000
```

**Redeem tokens for Alpha.** Compute `gross = floor(tokensIn × collateralAlpha / tokenSupply)`, then subtract `ceil(gross × bankConvertOutFee)`. Pass the input as a coin and the approved minimum net ualpha as a positive integer.

```sh
structsd tx structs guild-bank-redeem --from [key] --gas auto --gas-adjustment 1.5 -- [amount]uguild.0-42 [minimum-ualpha]
```

**Pay another player or guild.** A direct payment provides no exchange guarantee. Confirm the recipient owner ID, vault address, amount and authorization under [SAFETY](../../SAFETY.md). A Fleet Depot accepts only restricted funding from its parent guild. Native Alpha and guild tokens have no outbound IBC route.

```sh
structsd tx structs vault-send --from [key] --gas auto --gas-adjustment 1.5 -- [player-id] [recipient-owner-id] [amount]ualpha
```

## 4. Verify settlement

```sh
structsd query tx [transaction-hash]
structsd query bank spendable-balances [player-vault-address]
```

Verify the committed execution code and compare input and output deltas against the approved terms. For a direct payment, verify the recipient vault too. If a conversion fails on slippage, refresh the ratio and fees. Keep the approved minimum unless the commander revises it. Resolve any pending transaction by hash before another attempt.

See [guild token lifecycle](guild-token-lifecycle.md), [guild banking](../../knowledge/economy/guild-banking.md) and [transfers](../../knowledge/economy/trading.md).
