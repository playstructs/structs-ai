---
title: "Stake Alpha: put it in, move it, take it out"
description: "Stake Alpha in a reactor for power, move it to another reactor, withdraw it or cancel a withdrawal: each command, how to check it, and every error."
redirect_from:
  - /examples/workflows/reactor-staking-infuse
  - /examples/workflows/reactor-staking-infuse.html
  - /examples/workflows/reactor-staking-defuse
  - /examples/workflows/reactor-staking-defuse.html
  - /examples/workflows/reactor-staking-begin-migration
  - /examples/workflows/reactor-staking-begin-migration.html
  - /examples/workflows/reactor-staking-cancel-defusion
  - /examples/workflows/reactor-staking-cancel-defusion.html
find: stake, unstake, how do i unstake, get my alpha back from the reactor, withdraw stake, undelegate, move stake, cancel unstaking, defuse
---

# Stake Alpha: put it in, move it, take it out

Staked Alpha gives you power and stays yours. One Alpha gives 960 W: a reactor makes 1 kW from it and keeps 4%.

| You want to | Command | What happens |
|---|---|---|
| [Put it in](#put-it-in) | `reactor-infuse` | Power rises at once |
| [Move it](#move-it-to-another-reactor) | `reactor-begin-migration` | Power stays, with no wait |
| [Take it out](#take-it-out) | `reactor-defuse` | Power falls at once. The Alpha arrives days later |
| [Cancel a withdrawal](#cancel-a-withdrawal) | `reactor-cancel-defusion` | Power returns at once |

Staking and moving are Tier 1. Withdrawing is Tier 2: for days, the Alpha is neither staked nor in your vault. See [Safety and approval](../../SAFETY.md).

## Choose a reactor

**The chain accepts stake on a reactor that makes no power.** It answers with code 0 and you get nothing. Check first:

<div data-tool="reactors"><p><strong>Reactors, now.</strong> In a browser, this lists every reactor on the live network, whether it makes power, and the room it has left. By command: see below.</p></div>

```bash
structsd query structs reactor [reactor-id]                  # validator: the address every command below needs
structsd query staking validator [validator-address]         # BOND_STATUS_BONDED, and no "jailed: true"
structsd query structs reactor-stake-share [reactor-id]      # externalDepositHeadroom: the room left
```

- **The room is limited.** Once ten validators are bonded, a reactor above 30% of all stake takes no more (`1613`). The command leaves out fields that are zero or false, so no `capActive` means there is no limit yet.
- **Spread it.** Two equal stakes in two reactors give 5.6% more, five give 22%, ten give 50%. Read yours with `structsd query structs owner-reactor-diversity [player-id]`. A missing `usableBonus` means 0. [The formula](../../knowledge/mechanics/energy.md#the-owner-diversity-bonus).

## Put it in

The Alpha comes from your **vault**, not from your key. This works while you are offline, and it is one way back.

```bash
structsd tx structs reactor-infuse --from [key] --gas auto --gas-adjustment 1.5 -- [validator-address] [amount]ualpha
```

1 Alpha is `1000000ualpha`. To stake a guild's Alpha, add `--owner-id=[guild-id]`: then the guild pays and the guild gets the power.

**Check it.**

```bash
structsd query structs player [player-id]                    # gridAttributes.capacity went up
structsd query structs infusion [reactor-id] [vault-address] # fuel: your stake here
```

Your vault's address is in `structsd query structs vault [player-id]`.

## Move it to another reactor

Check the destination as above. A jailed one is accepted too, and you could not move that stake on until this move finishes.

```bash
structsd tx structs reactor-begin-migration --from [key] --gas auto --gas-adjustment 1.5 -- [from-validator] [to-validator] [amount]ualpha
```

**Check it** with `infusion` on both reactors. If you moved everything, the old one answers `object not found`: that is success. `structsd query staking redelegation [vault-address] [from-validator] [to-validator]` shows when you can move the same Alpha again.

The room that counts here is `bondedRedelegationHeadroom` of the destination.

## Take it out

**Will you still be online?** Check the stake contribution and the resulting diversity bonus. Compare `load + structsLoad` with `usablePrimaryCapacity` from `owner-reactor-diversity` plus your substation's `gridAttributes.connectionCapacity`. Short? [Switch something off](../../playbooks/situations/offline.md) first.

```bash
structsd tx structs reactor-defuse --from [key] --gas auto --gas-adjustment 1.5 -- [validator-address] [amount]ualpha
```

**Check it, and write down `creation_height`.** You need it to cancel.

```bash
structsd query staking unbonding-delegation [vault-address] [validator-address]   # balance, creation_height, completion_time
```

The Alpha lands in your vault at `completion_time`, and you send nothing. The wait is `unbonding_time` in `structsd query staking params`: 4 days on the test network on 23 December 2026.

## Cancel a withdrawal

Only while it is still waiting. `[amount]` can be part of it.

```bash
structsd tx structs reactor-cancel-defusion --from [key] --gas auto --gas-adjustment 1.5 -- [validator-address] [amount]ualpha [creation-height]
```

**Check it** with the same `unbonding-delegation` query. If you cancelled everything, it answers `not found`: that is success.

## When it does not work

| The chain says | Why | Do this |
|---|---|---|
| Code 0, but no more power | The validator is jailed or inactive | [Move the stake](#move-it-to-another-reactor), or wait until it is back |
| `failed to delegate` … `insufficient funds` | Your vault holds less than `amount` | Compare `playerInventory.rocks`. Alpha on your key does not count: send it to the vault with `player-send` |
| `reactor stake cap exceeded` (`1613`) | The reactor is near 30% of all stake | Choose one with room |
| `validator does not exist` | Wrong `structsvaloper…` address | Read `validator` on the reactor again |
| `invalid shares amount` | You asked for more than you have there | Read `fuel` on your infusion |
| `no delegation for (address, validator) tuple` | You have nothing in that reactor | Check the validator, and whose vault staked |
| `redelegation to this validator already in progress` | You moved this Alpha a short time ago | Wait for `completion_time` |
| `too many unbonding delegation entries` or `too many redelegation entries` | Seven are waiting for this pair | Wait for one to finish |
| `unbonding delegation entry not found at block height` | Wrong `creation-height` | Read it again from the query |
| `amount is greater than the unbonding delegation entry balance` | You asked for more than is waiting | Lower the amount |
| `address is not registered as a player` (`2010`) | This key has no player | [Join](../../join.md) first |
| `vault_owner_mismatch` | `--owner-id` and `--delegator-address` name different owners | Leave one out |
| A permission is missing | Someone else's vault, or a limited key | See below |

## Permissions

You hold all of these on yourself, if your key does. For a guild's vault you need them on the guild, directly or by rank.

| To | You need |
|---|---|
| Put in, or cancel a withdrawal | token infuse (32) |
| Move | token migrate (64) |
| Take out | token defuse (128) |

From your own program: message types and fields are in [Messages and commands](../../api/transactions/messages.md), and signing is in [Sign and send](../auth/consensus-transaction-signing.md). A successful transaction carries `structs.structs.EventInfusion`, `EventOwnerReactorDiversity` and `EventGrid`.

Related: [Alpha and energy](../../tokenomics/energy.md) · [Reactors](../../reactor/index.md) · [Every command here](/reference/commands/reactor)
