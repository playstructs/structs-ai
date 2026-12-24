---
title: "Read stakes and generator fuel (guild API)"
description: "A player's stake in their guild's reactor, what is on its way back, the power it makes, and lists of every infusion, from a guild's API."
---

# Read stakes and generator fuel

All of these need a [sign-in](auth.md). The [wrapper and paging](README.md) are the same everywhere. Without one, [ask the chain](../queries/infusion.md).

| `GET` | Gives |
|---|---|
| `/api/infusion/player/{player_id}` | [One player's stake](#one-players-stake) in **their guild's own reactor** |
| `/api/infusion/list/all/page/{page}` | Every infusion |
| `/api/infusion/list/destination/{destination_id}/page/{page}` | Everything in one reactor or generator |
| `/api/infusion/list/address/{address}/page/{page}` | One address's |
| `/api/infusion/list/player/{player_id}/page/{page}` | One player's, in every reactor and generator |

What one generator makes: [structs](struct.md#what-a-generator-makes).

## One player's stake

One object, or null.

| Field | Holds |
|---|---|
| `fuel_p` | `ualpha` staked now, or null if unknown |
| `defusing_p` | `ualpha` on its way back, or null if unknown |
| `power_p` | All the power that stake makes, in milliwatts |
| `owner_power_p` | The player's part, after the guild's commission |
| `destination_id`, `validator` | The reactor |
| `preview_commission`, `commission` | What the reactor takes from **new** stake |
| `join_infusion_minimum_p` | `ualpha` the guild asks for before you can join |
| `positions` | The same for each address, the vault first |
| `positions_meta` | Whether it is `complete`, and why not in `reason` |

The names without `_p` are rounded down for display. Never sign with one.

- Require `positions_meta.complete` and `positions_meta.power_ready` before using the totals. The server can check an unprovisioned vault at the snapshot height. If it cannot establish the vault position, `vault_unindexed` or `vault_evidence_unavailable` means power totals are null and `meta.transaction_ready` is false.
- **Do not work out power from the total and today's commission.** Each stake keeps the commission it was made with.
- Stake can sit on old keys as well as the vault. `is_vault` and `address` in each position say which.
- A refund stays in `defusing_p` until the chain pays it, even when its time has passed.
- More than 1,024 addresses gives null totals, not a partial sum.
- This never says you **can** withdraw. `eligibility_checked` is always false. [Stake Alpha](../../examples/workflows/stake-alpha.md) has the checks.

## The lists

One row for each pair of destination and address: `destination_id`, `destination_type`, `address`, `player_id`, `owner_id`, `fuel_p`, `defusing_p`, `power_p`, `ratio_p`, `commission`, `generator_disabled` and times.

- **`_p` means precise, not pending.** Alpha is in `ualpha` and power in milliwatts.
- A reactor has many rows. The first is not its total: add up every page.
- A switched-off generator keeps its fuel and shows no power.
- These lists take [`updated_since`](README.md#paging). Two pages can come from different moments.
