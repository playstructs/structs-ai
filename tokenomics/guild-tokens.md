---
title: "Guild tokens: collateral, minting, redeeming"
description: "How a guild's own currency works: what backs it, why backing differs so much between guilds, how to convert and redeem, and what the guild can do to it."
find: guild token, uguild, central bank, collateral, backing, ratio, redeem, convert, mint, dilution, confiscate, stablecoin
---

# Guild tokens

**Every guild has its own currency, and a pot of Alpha behind it.** The currency is `uguild.` followed by the guild's ID, such as `uguild.0-5`. The pot is the guild's **collateral**. Your token is a claim on a share of that pot.

```
backing = Alpha in the pot ÷ tokens
```

Backing is the Alpha behind one token. That is the whole idea. Everything below is about what changes the top or the bottom of that fraction.

## A guild starts at one for one

Founding a guild costs 2 Alpha from the founder's vault. One is burned. The other goes into the pot, and 1,000,000 base units of the token, one whole token, go into the guild's [vault](vaults.md). On that day each token has one Alpha behind it.

## Backing now, guild by guild

<div data-tool="bank"><p><strong>Guild tokens, now</strong> In a browser, this shows the Alpha behind each guild's token, live, and works out what a conversion or a redemption would pay.</p></div>

By hand, or for an agent, with guild `0-5`:

```bash
API=https://public.testnet.structs.network
curl -s $API/structs/guild_bank_collateral_address/0-5                          # the pot's address
curl -s $API/cosmos/bank/v1beta1/balances/[that-address]/by_denom?denom=ualpha  # the Alpha in it
curl -s $API/cosmos/bank/v1beta1/supply/by_denom?denom=uguild.0-5               # the tokens in existence
```

Divide the second by the third: Alpha per token.

The spread is enormous. On 22 December 2026 the most heavily backed token had 6,101 Alpha behind it and the least had 0.00002. **A token's name tells you nothing about what it is worth. Check the pot.**

## What moves the backing

| What happens | Pot | Tokens | Backing |
|---|---|---|---|
| Someone **converts** Alpha into tokens | Up | Up | Same, or slightly up |
| Someone **redeems** tokens for Alpha | Down | Down | Same, or slightly up |
| Someone sends Alpha to the pot | Up | Same | Up |
| The guild **mints** | Up by any amount it likes | Up by any amount it likes | **Whatever the guild chooses** |
| The guild **confiscates and burns** | Same | Down | Up, for everyone who still holds some |

Converting and redeeming use the ratio at that moment, always round in the pot's favour, and can carry a fee the guild sets. The fee stays in the pot. So ordinary trading never makes other holders poorer.

**Minting can.** The guild picks both numbers: how much Alpha to add, and how many tokens to print. It must add some Alpha, but it can be a single `ualpha`.

### Example

A guild has 100 Alpha in the pot and 100 tokens out. You hold 10 of them, worth 10 Alpha.

| Then the guild mints | Pot | Tokens | Your 10 tokens redeem for |
|---|---:|---:|---:|
| 100 tokens, adding 100 Alpha | 200 | 200 | 10 Alpha |
| 100 tokens, adding 10 Alpha | 110 | 200 | 5.5 Alpha |
| 900 tokens, adding 1 Alpha | 101 | 1,000 | 1.01 Alpha |

## Turning Alpha into tokens and back

| Action | Who can | Command |
|---|---|---|
| Convert Alpha to tokens | Any player | `guild-bank-convert` |
| Redeem tokens for Alpha | Any holder | `guild-bank-redeem` |
| Swap one guild's token for another's | Any holder | `guild-bank-convert-token` |
| Mint | Only people with both minting and token rights on the guild | `guild-bank-mint` |

Each of the first three takes a minimum you will accept. If the ratio moves against you before your transaction lands, it fails instead of paying less.

## A guild can take its tokens back

The guild that issued a token can confiscate it from any account and burn it. It needs no reason, and the holder gets nothing. Money that buyers have paid in advance to a [provider](providers.md) is out of reach. On v0.24.0 the provider's earnings are too. On v0.23.0, earnings nobody has collected yet can still be taken. No guild can touch another guild's token, or anybody's Alpha.

Holding a guild's token means trusting that guild. Large holders should know who has minting and burning rights, which anyone can [look up](../knowledge/mechanics/permissions.md).

## Where they can go

A guild token can be held only by players, by player and guild vaults, and by the chain's own pools. Sending one to an address that belongs to no player fails. They cannot be moved to another chain, and that stays true [when IBC opens](ibc.md).

## What they are for

- **Buying power** from [providers](providers.md) that price in them
- **Buying a rank** in the guild, if it sells ranks
- **Buying ships** from the guild's [Fleet Depot](../knowledge/mechanics/fleet-depot.md) (v0.24.0)
- Paying members, mercenaries and allies

[Central Banks](../knowledge/economy/guild-banking.md) has every rule. To do it: [Sell, buy, stake](/skills/structs-commerce/SKILL.html).
