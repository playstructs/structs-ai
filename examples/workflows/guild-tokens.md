---
title: "Buy, redeem and send guild tokens"
description: "Work out what a guild token costs, then buy, swap, redeem or send it, with a minimum that protects you. Sending Alpha to a player works the same way."
find: send alpha, give alpha, alpha to a friend, transfer alpha, buy guild tokens, redeem guild tokens, swap tokens
redirect_from:
  - /examples/workflows/guild-token-lifecycle
  - /examples/workflows/guild-token-lifecycle.html
  - /examples/workflows/trade-alpha-matter
  - /examples/workflows/trade-alpha-matter.html
---

# Buy, redeem and send guild tokens

A guild token is worth a share of the Alpha its guild holds behind it. Anyone can buy one with Alpha or turn it back into Alpha. Everything here is paid from your **vault**, not your key, and the key needs `PermTokenTransfer`.

Before you buy: the guild can mint more tokens, or take yours away. [How a Central Bank works](../../knowledge/economy/guild-banking.md)

## 1. Read the price

```sh
structsd query structs guild [guild-id]                              # bankConvertInFee, bankConvertOutFee
structsd query structs guild-bank-collateral-address [guild-id]
structsd query bank spendable-balances [collateral-address]          # the Alpha behind the token
structsd query bank total-supply-of uguild.[guild-id]
```

In a browser, [Guild tokens](../../tokenomics/guild-tokens.md) works this out for you.

## 2. Set your minimum

Work in whole base units. Both fees round up, and the payout rounds down. `feeIn` and `feeOut` are the guild's `bankConvertInFee` and `bankConvertOutFee`.

```text
Buying
fee    = ceil(alpha × feeIn)
tokens = floor((alpha − fee)
               × supply ÷ collateral)

Redeeming
gross  = floor(tokens
               × collateral ÷ supply)
alpha  = gross − ceil(gross × feeOut)
```

With 1,000,000 ualpha behind 2,000,000 tokens and a 1% fee, 100,000 ualpha buys 198,000. A minimum of 197,000 lets the price slip a little; if it slips more, nothing happens and you keep your Alpha. Never pass 0.

## 3. Send one of these

| To | Command |
|---|---|
| Buy tokens with Alpha | `structsd tx structs guild-bank-convert --from [key] --gas auto --gas-adjustment 1.5 -- [guild-id] [ualpha] [min-tokens]` |
| Swap one guild's token for another's | `structsd tx structs guild-bank-convert-token --from [key] --gas auto --gas-adjustment 1.5 -- [amount]uguild.[from-guild] [to-guild-id] [min-tokens]` |
| Redeem tokens for Alpha | `structsd tx structs guild-bank-redeem --from [key] --gas auto --gas-adjustment 1.5 -- [amount]uguild.[guild-id] [min-ualpha]` |
| Send Alpha or tokens to a player or guild | `structsd tx structs vault-send --from [key] --gas auto --gas-adjustment 1.5 -- [your-id] [their-id] [amount]ualpha` |

A swap pays both guilds' fees. Sending is final, and nothing comes back in return, so check the ID and the amount against [Safety](../../SAFETY.md) first. Guild tokens can go only to a registered player, a player's or guild's vault, or a provider; anywhere else is refused with `recipient_not_eligible`.

## 4. Check it landed

```sh
structsd query tx [transaction-hash]
structsd query bank spendable-balances [your-vault-address]
```

If the minimum was missed, read the price again and choose a new minimum. If you never heard back, look the hash up before you send it a second time.

## Running the guild's side

Minting tokens, setting the fees and taking tokens back need a guild right: [bank commands](/reference/commands/bank) · [Central Banks](../../knowledge/economy/guild-banking.md).
