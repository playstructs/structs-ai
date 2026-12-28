---
title: "Vaults: whose account holds what"
description: "Player vaults, guild vaults, bank collateral, provider pools and your own key: which account holds what, what each one pays for, and who can spend it."
find: vault, send alpha to a friend, give alpha to someone, transfer alpha to another player, pay another player, wallet, account, treasury, balance, insufficient funds, where is my alpha, key, address, rocks, where did my alpha go, missing alpha, alpha gone, alpha disappeared, lost my alpha, balance is zero, can my guild take my alpha, guild leader steal, who can take my alpha
---

# Vaults

**Refining pays your player vault.** Your signing address and your vault hold separate balances. A player or guild vault belongs to its owner on the chain and has no private key of its own.

**Before you register another key, check its permissions.** A registered key with `PermTokenTransfer` can use `player-send` to spend from another registered address of the same player, including the primary address. A key with only `PermPlay` cannot do that or transfer money out of the vault. The private key for a signing address can still sign ordinary bank sends from that address.

## Every kind of account

| Account | Holds | Who can spend it |
|---|---|---|
| **Signing address** `structs1…` | Coins sent to it | Its private key holder. A registered key with transfer authority can also use `player-send` within the same player's accounts |
| **Player vault** `1-N` | Refined Alpha, guild tokens, refunds | A signer with the address and owner permissions required for the action |
| **Guild vault** `0-N` | New guild tokens, rank sales, guild revenue | Authorized signers acting for the guild. Transfers require token transfer on the guild |
| **Bank collateral** | The Alpha behind a [guild's token](guild-tokens.md) | Nobody directly. It pays out when tokens are redeemed |
| **Provider pools** | Payments for [power](providers.md): one pool for unused time, one for earnings | The chain, as time passes. The seller withdraws earnings |
| **Depot vault** `12-N` | Guild tokens used for ship trading | The depot pays for sales and imports. Treasury transfers run only between it and its parent guild vault |
| **Staking pool** | Everything staked in reactors | The chain. Withdrawals go back where the stake came from |

## Why vaults exist

A vault has no key of its own. You can replace the key you play with without moving your money, let an agent play without letting it spend, and give several people rights over a guild's treasury without sharing a password.

An address for a vault is worked out from the ID, so vault `1-1` has the same address for everyone who asks. You can send Alpha to a vault before its owner has ever used it.

## What is paid from where

| Action | Paid from |
|---|---|
| Stake in a reactor | Your vault, unless you name another account |
| Fuel a generator | Your vault. The Alpha is burned |
| Rent power | The player or guild vault that owns the agreement |
| Buy a rank, convert or redeem guild tokens | Your player vault |
| Found a guild | 2 Alpha from the founder's vault, plus a separate network fee |
| Mint guild tokens | The guild's vault, never the person who signs |
| Buy a ship | Your vault pays the depot's ask in the issuing guild's token |
| Sell a ship | The depot vault pays your vault the bid |
| Import stock | The receiving depot pays the source depot in the source guild's token |
| A network fee | The transaction fee payer, or an authorized fee granter |

**The usual mistake:** a transaction fails with `insufficient funds` while your wallet looks full. The Alpha is on your key and the game is looking in your vault. Send it across with `player-send`.

## Send Alpha to another player

Name the two players, not their addresses. A million `ualpha` is one Alpha, and sending is free:

```bash
structsd tx structs vault-send --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- [your-player-id] [their-player-id] 1000000ualpha
```

It leaves your vault at once and cannot be undone, so read their ID back first: `structsd query structs player [their-player-id]`. A guild's ID works too, and so does a guild token in place of `ualpha`. More: [`vault-send`](../reference/commands/player-and-vault.md#vault-send).

## Who can spend your balance

A raid takes ore, never a vault. The risks are different ones:

- **A compromised key.** The holder can spend from its own address and exercise the permissions you granted it. Check transfer, infusion and admin rights separately. [What to do](../playbooks/situations/suspected-compromise.md).
- **Someone with rights over it.** A key or player you gave token rights can spend it too. [Permissions](../knowledge/mechanics/permissions.md) shows how to check and revoke.
- **The guild that issued a token.** It can [take its own tokens back](guild-tokens.md#a-guild-can-take-its-tokens-back), out of your vault too. It cannot touch your Alpha.

## Read it yourself

The address of a vault, then everything in it:

```bash
structsd query structs vault [player-id]
```

```bash
structsd query bank balances [vault-address]
```

[Money and keys, in full](../knowledge/mechanics/energy.md#vaults-where-game-alpha-lives) lists every flow. Next: [guild tokens](guild-tokens.md).
