---
title: "Guild tokens: collateral, minting, redeeming"
description: "How a guild's own currency works: what backs it, why backing differs so much between guilds, how to convert and redeem, and what the guild can do to it."
find: guild token, uguild, central bank, collateral, backing, ratio, redeem, convert, mint, dilution, confiscate, stablecoin, print money, issue tokens
---

# Guild tokens

**Guilds choose how many tokens to issue and how much Alpha to put behind them.** The currency is `uguild.` followed by the guild’s ID, such as `uguild.0-5`. The pot of Alpha is the guild’s **collateral**.

```
backing = Alpha in the pot ÷ tokens
```

Backing measures Alpha per token before fees. Use the same scale for both quantities. If supply is zero, the ratio is undefined, even when the pot contains Alpha.

## A guild starts at one for one

Successful founding costs 2 Alpha from the founder’s player vault. One Alpha burns. The other backs one whole token (1,000,000 base units) issued to the guild’s [vault](vaults.md). The starting ratio is one for one unless the collateral address already holds Alpha. Budget a separate network fee. The fee payer or authorized fee granter can still pay it if execution fails.

**The guild chooses its own backing after founding.** It can issue many tokens against a little Alpha, or keep the supply small and back each token with more Alpha. Players who convert Alpha get tokens at the current ratio, after fees.

## Backing now, guild by guild

<div data-tool="bank"><p><strong>Guild tokens, now</strong> In a browser, this shows the Alpha behind each guild's token, live, and works out what a conversion or a redemption would pay.</p></div>

By hand, or for an agent, with guild `0-5`:

```bash
API=https://public.testnet.structs.network
curl -s $API/structs/guild_bank_collateral_address/0-5                          # the pot's address
curl -s $API/cosmos/bank/v1beta1/balances/[that-address]/by_denom?denom=ualpha  # the Alpha in it
curl -s $API/cosmos/bank/v1beta1/supply/by_denom?denom=uguild.0-5               # the tokens in existence
```

Read both at one block height. Divide `ualpha` in the pot by outstanding token base units. **Conversion and redemption require positive supply and collateral.** At zero supply, an authorized guild mint can start circulation. Sending Alpha straight to the pot issues nothing.

Check the pot and total supply together. The guild's name and the number of tokens in your wallet tell you little about how much Alpha you could redeem.

## What moves the backing

| What happens | Pot | Tokens | Backing |
|---|---|---|---|
| Someone **converts** Alpha into tokens | Up | Up | Same or higher |
| Someone **redeems** tokens for Alpha | Down | Down | Same or higher if tokens remain |
| Someone sends Alpha to the pot | Up | Same | Higher if tokens exist |
| The guild **mints** | Up by the Alpha it chooses | Up by the tokens it chooses | Can rise, fall or stay the same |
| The guild **confiscates and burns** | Same | Down | Up, for everyone who still holds some |

Suppose the pot holds 100 Alpha behind 50 tokens. With no fees, converting 10 Alpha gives you 5 tokens and leaves 110 Alpha behind 55 tokens. **Sending the same 10 Alpha directly to the pot gives you no tokens.** The existing 50 tokens now have 2.2 Alpha each behind them.

When the guild mints, it picks both amounts. It must put in some Alpha from the guild vault, even if it is only a single `ualpha`. Issuing tokens faster than it adds backing dilutes existing holders.

### Example

A guild has 100 Alpha in the pot and 100 tokens outstanding. You hold 10. Each row starts from that same position.

| Then the guild mints | Pot | Tokens | Your 10 tokens redeem for before fees |
|---|---:|---:|---:|
| 100 tokens, adding 100 Alpha | 200 | 200 | 10 Alpha |
| 100 tokens, adding 10 Alpha | 110 | 200 | 5.5 Alpha |
| 900 tokens, adding 1 Alpha | 101 | 1,000 | 1.01 Alpha |

## Turning Alpha into tokens and back

| Action | Who can | Command |
|---|---|---|
| Convert Alpha to tokens | A player spending Alpha from their player vault | `guild-bank-convert` |
| Redeem tokens for Alpha | A player holding the tokens in their player vault | `guild-bank-redeem` |
| Swap one guild's token for another's | A player holding the source tokens in their player vault | `guild-bank-convert-token` |
| Mint | Only people with both minting and token rights on the guild | `guild-bank-mint` |

The first three actions use your player vault and require permission to transfer its tokens. You can use another guild's bank without joining it. A swap redeems through Alpha and converts into the second token in one transaction. Both guilds' fees can apply.

Both fees stay in their respective collateral pools. Each fee rate can range from zero to just under 100%. Fees round up and payouts round down to whole base units. Set a positive minimum for the final amount after fees. If the result falls short, the whole transaction fails.

**Fees can change the backing sharply.** Redeem 90 of 100 tokens backed by 100 Alpha at a 50% exit fee. The gross claim is 90 Alpha, but you receive 45. The other 55 Alpha back just 10 tokens, or 5.5 Alpha each before fees. If the last token goes, any remaining Alpha stays in the pot.

## A guild can take its tokens back

The issuing guild can confiscate and burn its tokens from player accounts, guild vaults and Fleet Depots. The holder receives nothing. Both [provider pools](providers.md) protect every balance, including collateral and earnings, until final payout. A guild cannot confiscate another guild's token or anyone's Alpha.

Holding a guild's token means trusting that guild. Large holders should know who has minting and burning rights, which anyone can [look up](../knowledge/mechanics/permissions.md).

## Where they can go

Players, player and guild vaults, Fleet Depots and designated pools can hold guild tokens. Fund a depot through its parent guild vault. Ordinary bank transfers to a depot fail. Guild tokens cannot cross [IBC](ibc.md).

## What they are for

- **Buying power** from [providers](providers.md) that price in them
- **Buying a rank** in the guild, if it sells ranks
- **Buying ships** from the guild's [Fleet Depot](../knowledge/mechanics/fleet-depot.md)
- Paying members, mercenaries and allies

[Central Banks](../knowledge/economy/guild-banking.md) has every rule. To do it: [Sell, buy, stake](/skills/structs-commerce/SKILL.html).
