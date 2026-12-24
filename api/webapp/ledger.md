---
title: "Read transfers and movements (guild API)"
description: "Alpha, ore, tokens and Fleet Depot trades a guild's API has kept: one player's transfers, one address, one row, and how to match a payment you sent."
---

# Read transfers and movements

All of these need a [sign-in](auth.md). The [wrapper and paging](README.md) are the same everywhere.

| `GET` | Gives |
|---|---|
| `/api/ledger/player/{player_id}/page/{page}` | One player's Alpha sent and received, newest first |
| `/api/ledger/player/{player_id}/count` | `count` of those |
| `/api/ledger/list/player/{player_id}/page/{page}` | **Every** kind of movement, in every token, for one player |
| `/api/ledger/list/address/{address}/page/{page}` | The same for one address |
| `/api/ledger/list/all/page/{page}` | The same for everyone |
| `/api/ledger/{tx_id}` | One row, or null. **`tx_id` is the row's own `id`, not a transaction hash** |
| `/api/ledger/player/{player_id}/transfer-source` | [The row for a payment you sent](#find-a-payment-you-sent) |
| `/api/ledger/stats` | Volume by action, last 30 days. `?bucket=`, `?denom=` |

## A row

| Field | Holds |
|---|---|
| `amount_p` | The exact amount, as text. `amount` is for display |
| `denom` | Asset or ship type. Keep the exact denomination. Units depend on the asset |
| `action`, `direction` | [What happened](../../knowledge/infrastructure/database-schema.md#ledger-action-types), and `debit` or `credit` |
| `address`, `counterparty` | Whose account moved, and the other side |
| `counterparty_player_id`, `counterparty_username` | Who that is now. Only on a single row |
| `time`, `block_height`, `chain_id`, `tx_index`, `msg_index`, `event_index` | Where on the chain it came from |

- A movement belongs to whoever owns the address **now**, not whoever owned it then.
- One transaction can make several rows. To store them without doubles, use `time`, `chain_id`, `tx_index`, `msg_index`, `event_index` and `denom` together. Old rows can lack some.
- **Do not add up rows to get a balance.** Slashing, staking and refunds make the sum wrong. Read the [vault](player.md#exact-funds-and-raw-values), or [stakes](infusion.md).

## Fleet Depot trades

Use the full ledger lists. A purchase of two ships of type 7 for 22 base units of the guild token gives four rows.

| Account | Guild token | `struct-7` |
|---|---|---|
| Buyer | `purchase` debit 22 | `purchase` credit 2 |
| Seller | `sale` credit 22 | `sale` debit 2 |

The ship label uses the **type ID**. Each unit is one ship. Never include it in bank balances. For an import the receiving depot buys from the supplying depot using the supplying guild's token. Treasury funding and withdrawals are ordinary transfers.

Payment rows use the bank event. Ship rows use the trade receipt. They can have different message and event indexes. Use the [database receipt and ledger](../../knowledge/infrastructure/database-schema.md#ledger-action-types) for exact attribution when several trades share a transaction.

## IBC transfers

A matched local debit is `ibc_sent`. A successful incoming transfer credits `ibc_received`. A confirmed refund credits `ibc_refunded`. An acknowledgement of success adds no payment. Keep the local denomination, including any `ibc/` trace hash.

A bank row can lack packet attribution. Check `view.ibc_ledger` on the Guild Stack for packet evidence before inferring delivery or a refund. See [IBC](../../tokenomics/ibc.md).

## Find a payment you sent

First see the transaction committed with code 0. Then:

```text
GET /api/ledger/player/{player_id}/transfer-source
```

All of these are required, and nothing else is accepted:

| Parameter | Holds |
|---|---|
| `chain_id` | `structstestnet-111` |
| `block_height`, `tx_index` | Where the transaction landed |
| `block_time` | That block's time, UTC, ending in `Z` |
| `address`, `counterparty` | From and to, exactly as in the message |
| `denom` | `ualpha` |
| `amount_p` | The amount in `ualpha` |

`msg_index` and `event_index` are optional, for a transaction with several payments.

Look at `meta.transfer_source`. When `ready` is true, exactly one row matched. If not, `reason` is `indexed_state_unavailable`, `not_indexed`, `not_found` or `ambiguous`, and `required_height` is the block the server must reach. **None of these means the payment failed, so do not send it again.**
