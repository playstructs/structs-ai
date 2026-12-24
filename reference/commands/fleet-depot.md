---
title: "Fleet Depot: structsd commands"
description: "Buy and sell ships through a guild's depot. Arguments, permissions, examples and checks."
permalink: /reference/commands/fleet-depot
find: "fleet-depot-buy fleet-depot-sell-compute fleet-depot-sell fleet-depot-import fleet-depot-update-listing fleet-depot-sabotage substation-fleet-depot-connect substation-fleet-depot-disconnect"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Fleet Depot

Buy and sell ships through a guild's depot. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`fleet-depot-buy`](#fleet-depot-buy) | Buy a finished ship |
| [`fleet-depot-sell-compute`](#fleet-depot-sell-compute) | Find the proof a sale needs, and sell |
| [`fleet-depot-sell`](#fleet-depot-sell) | Sell a ship with a proof you already have |
| [`fleet-depot-import`](#fleet-depot-import) | Buy stock from another guild's depot |
| [`fleet-depot-update-listing`](#fleet-depot-update-listing) | Set what a depot pays, charges and holds |
| [`fleet-depot-sabotage`](#fleet-depot-sabotage) | Destroy the stock of a depot without power |
| [`substation-fleet-depot-connect`](#substation-fleet-depot-connect) | Give a depot power |
| [`substation-fleet-depot-disconnect`](#substation-fleet-depot-disconnect) | Cut a depot off |

## fleet-depot-buy

Buy a finished ship.

```
structsd tx structs fleet-depot-buy TX_FLAGS -- [depot-id] [type-id] [denom] [maximum-total] [ambit] [slot]
```

| Argument | Type | Meaning |
|---|---|---|
| `depot-id` | ID | A Fleet Depot, `12-N` |
| `type-id` | ID | A struct type, 2 to 13. [All types](/knowledge/entities/struct-types.html) |
| `denom` | text | The token the depot trades in, such as `uguild.0-1` |
| `maximum-total` | text | The most you will pay, in base units, for the whole trade |
| `ambit` | text | `space`, `air`, `land` or `water`, where the type allows it |
| `slot` | text | An empty slot, 0 to 3 |

- **Signing key needs**: `PermTokenTransfer` (16), and `PermPlay` (1) on the player whose fleet receives the ship
- **Network fee**: Free
- **Sends**: `MsgFleetDepotBuy`
{: .cx-spec}

- Quote it first with `fleet-depot-quote`. A quote holds nothing for you.
- The ship arrives built and online, so it needs power at once.

**Example**

```bash
structsd tx structs fleet-depot-buy --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 12-1 9 uguild.0-1 500000 land 1
```

**Check that it worked**

```bash
structsd query structs fleet 9-100
```

See also: [Fleet Depot](/knowledge/mechanics/fleet-depot.html)
{: .cx-seealso}

## fleet-depot-sell-compute

Find the proof a sale needs, and sell.

```
structsd tx structs fleet-depot-sell-compute TX_FLAGS -- [struct-id] [depot-id] [denom] [minimum-total]
```

| Argument | Type | Meaning |
|---|---|---|
| `struct-id` | ID | A struct, `5-N` |
| `depot-id` | ID | The depot to sell to, `12-N` |
| `denom` | text | The token the depot trades in, such as `uguild.0-1` |
| `minimum-total` | text | The least you will accept, in base units |

- **Signing key needs**: `PermPlay` (1) and `PermTokenTransfer` (16)
- **Network fee**: Free
- **Limit**: One a block for each struct or fleet
- **Sends**: `MsgFleetDepotSell` through [fleet-depot-sell](#fleet-depot-sell)
{: .cx-spec}

- With `--proof-only` supply just the struct ID. A proof for reference height R is eligible at R+1 through R+3600 inclusive. Recheck price, stock, power and funds before selling.
- Use `--reference-height` for a specific committed block. The default is the latest. Parallel workers can set distinct `--nonce-start` values and the same positive `--nonce-stride`.

**Example**

```bash
structsd tx structs fleet-depot-sell-compute --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 5-33 12-1 uguild.0-1 400000
```

**Check that it worked**

1. With `--proof-only`, verify the challenge, reference height and expiry locally. There is no sale or reservation.
2. Require code 0 and match `EventFleetDepotShipOut` to the player, hull and depot. Check the bank payment to the player vault against the agreed denomination and minimum payout.
3. Read the fleet and depot inventory. The sold ship leaves its slot and the depot gains one unit of its type.

See also: [Fleet Depot](/knowledge/mechanics/fleet-depot.html)
{: .cx-seealso}

## fleet-depot-sell

Sell a ship with a proof you already have.

```
structsd tx structs fleet-depot-sell TX_FLAGS -- [depot-id] [struct-id] [denom] [minimum-total] [reference-height] [proof] [nonce]
```

| Argument | Type | Meaning |
|---|---|---|
| `depot-id` | ID | A Fleet Depot, `12-N` |
| `struct-id` | ID | A struct, `5-N` |
| `denom` | text | The token the depot trades in, such as `uguild.0-1` |
| `minimum-total` | integer | The least you will accept, in base units |
| `reference-height` | integer | The block the proof was made against |
| `proof` | text | The winning hash: 64 lowercase hexadecimal characters |
| `nonce` | text | The winning nonce, in plain decimal |

- **Signing key needs**: `PermPlay` (1) and `PermTokenTransfer` (16)
- **Network fee**: Free
- **Limit**: One a block for each struct or fleet
- **Sends**: `MsgFleetDepotSell`
{: .cx-spec}

- The ship must be undamaged and online, with your fleet home and no visitors.
- The struct is retired. You get a price, not a swap.

**Example**

```bash
structsd tx structs fleet-depot-sell --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 12-1 5-33 uguild.0-1 400000 [reference-height] [proof] [nonce]
```

**Check that it worked**

1. Require code 0 and match `EventFleetDepotShipOut` to the player, hull and depot. Check the bank payment to the player vault against the agreed denomination and minimum payout.
2. Read the fleet and depot inventory. The sold ship leaves its slot and the depot gains one unit of its type.

See also: [Fleet Depot](/knowledge/mechanics/fleet-depot.html)
{: .cx-seealso}

## fleet-depot-import

Buy stock from another guild's depot.

```
structsd tx structs fleet-depot-import TX_FLAGS -- [source-depot-id] [type-id] [denom] [maximum-total] [recipient-depot-id] [quantity]
```

| Argument | Type | Meaning |
|---|---|---|
| `source-depot-id` | ID | The depot selling, `12-N` |
| `type-id` | ID | A struct type, 2 to 13. [All types](/knowledge/entities/struct-types.html) |
| `denom` | text | The token the depot trades in, such as `uguild.0-1` |
| `maximum-total` | text | The most you will pay, in base units, for the whole trade |
| `recipient-depot-id` | ID | The depot buying, `12-N` |
| `quantity` | text | How many |

- **Signing key needs**: `PermTokenTransfer` (16) on the player signing and on the depot that buys
- **Network fee**: Free
- **Sends**: `MsgFleetDepotBuy`
{: .cx-spec}

- Moves stock between depots. The receiving depot's vault pays.

**Example**

```bash
structsd tx structs fleet-depot-import --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 12-2 9 uguild.0-2 900000 12-1 2
```

**Check that it worked**

```bash
structsd query structs fleet-depot 12-1
```

See also: [Fleet Depot](/knowledge/mechanics/fleet-depot.html)
{: .cx-seealso}

## fleet-depot-update-listing

Set what a depot pays, charges and holds.

```
structsd tx structs fleet-depot-update-listing TX_FLAGS -- [depot-id] [type-id] [bid] [ask] [maximum]
```

| Argument | Type | Meaning |
|---|---|---|
| `depot-id` | ID | A Fleet Depot, `12-N` |
| `type-id` | integer | A struct type, 2 to 13. [All types](/knowledge/entities/struct-types.html) |
| `bid` | integer | What the depot pays for one, in base units. `0` stops buying |
| `ask` | integer | What it charges for one. `0` stops selling |
| `maximum` | integer | The most it will hold |

- **Signing key needs**: `PermTokenTransfer` (16)
- **Network fee**: Free
- **Sends**: `MsgFleetDepotUpdateListing`
{: .cx-spec}

- Sets all three at once, so repeat the ones you want to keep.

**Example**

```bash
structsd tx structs fleet-depot-update-listing --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 12-1 9 400000 500000 10
```

**Check that it worked**

```bash
structsd query structs fleet-depot 12-1
```

See also: [Fleet Depot](/knowledge/mechanics/fleet-depot.html)
{: .cx-seealso}

## fleet-depot-sabotage

Destroy the stock of a depot without power.

```
structsd tx structs fleet-depot-sabotage TX_FLAGS -- [depot-id] [type-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `depot-id` | ID | A Fleet Depot, `12-N` |
| `type-id` | integer | A struct type, 2 to 13. [All types](/knowledge/entities/struct-types.html) |

- **Signing key needs**: `PermPlay` (1)
- **Network fee**: Free
- **Sends**: `MsgFleetDepotSabotage`
{: .cx-spec}

- Works only on a depot that is short of power.

**Example**

```bash
structsd tx structs fleet-depot-sabotage --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 12-2 9
```

**Check that it worked**

```bash
structsd query structs fleet-depot 12-2
```

See also: [Fleet Depot](/knowledge/mechanics/fleet-depot.html)
{: .cx-seealso}

## substation-fleet-depot-connect

Give a depot power.

```
structsd tx structs substation-fleet-depot-connect TX_FLAGS -- [depot-id] [substation-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `depot-id` | ID | A Fleet Depot, `12-N` |
| `substation-id` | ID | A substation, `4-N` |

- **Signing key needs**: `PermSubstationConnection` (1024) on the depot and on the substation
- **Network fee**: Free
- **Sends**: `MsgSubstationFleetDepotConnect`
{: .cx-spec}

- Counts as one connection, even when empty. Stock draws four times what the ships would.

**Example**

```bash
structsd tx structs substation-fleet-depot-connect --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 12-1 4-1
```

**Check that it worked**

```bash
structsd query structs fleet-depot 12-1
```

See also: [Fleet Depot](/knowledge/mechanics/fleet-depot.html)
{: .cx-seealso}

## substation-fleet-depot-disconnect

Cut a depot off.

```
structsd tx structs substation-fleet-depot-disconnect TX_FLAGS -- [depot-id] [substation-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `depot-id` | ID | A Fleet Depot, `12-N` |
| `substation-id` | ID | A substation, `4-N` |

- **Signing key needs**: `PermSubstationConnection` (1024) on the depot, or `PermAdmin` (2) on the substation
- **Network fee**: Free
- **Sends**: `MsgSubstationFleetDepotDisconnect`
{: .cx-spec}

- A depot without power cannot trade, and its stock can be sabotaged.

**Example**

```bash
structsd tx structs substation-fleet-depot-disconnect --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 12-1 4-1
```

**Check that it worked**

```bash
structsd query structs fleet-depot 12-1
```

See also: [Fleet Depot](/knowledge/mechanics/fleet-depot.html)
{: .cx-seealso}
