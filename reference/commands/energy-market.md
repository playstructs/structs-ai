---
title: "Sell and buy energy: structsd commands"
description: "Offer spare power for a price, or rent someone else's. Arguments, permissions, examples and checks."
permalink: /reference/commands/energy-market
find: "agreement-open agreement-capacity-increase agreement-capacity-decrease agreement-duration-increase agreement-close provider-create provider-update-access-policy provider-update-capacity-minimum provider-update-capacity-maximum provider-update-duration-minimum provider-update-duration-maximum provider-withdraw-balance provider-delete provider-recover-balance"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Sell and buy energy

Offer spare power for a price, or rent someone else's. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`agreement-open`](#agreement-open) | Rent power from a provider, paid up front |
| [`agreement-capacity-increase`](#agreement-capacity-increase) | Rent more power, for less time |
| [`agreement-capacity-decrease`](#agreement-capacity-decrease) | Rent less power, for longer |
| [`agreement-duration-increase`](#agreement-duration-increase) | Pay for more time |
| [`agreement-close`](#agreement-close) | End an agreement early |
| [`provider-create`](#provider-create) | Offer power from a substation for sale |
| [`provider-update-access-policy`](#provider-update-access-policy) | Say who may buy |
| [`provider-update-capacity-minimum`](#provider-update-capacity-minimum) | Set the smallest sale |
| [`provider-update-capacity-maximum`](#provider-update-capacity-maximum) | Set the largest sale |
| [`provider-update-duration-minimum`](#provider-update-duration-minimum) | Set the shortest sale |
| [`provider-update-duration-maximum`](#provider-update-duration-maximum) | Set the longest sale |
| [`provider-withdraw-balance`](#provider-withdraw-balance) | Collect a provider's earnings |
| [`provider-delete`](#provider-delete) | Close a provider and settle with its buyers |
| [`provider-recover-balance`](#provider-recover-balance) | Finish paying out a deleted provider |

## agreement-open

Rent power from a provider, paid up front.

```
structsd tx structs agreement-open TX_FLAGS -- [provider-id] [duration] [capacity]
```

| Argument | Type | Meaning |
|---|---|---|
| `provider-id` | ID | A provider, `10-N` |
| `duration` | integer | Blocks. A day was about 57,600 in December 2026, at 1.5 seconds each |
| `capacity` | integer | Milliwatts |

- **Signing key needs**: `PermTokenTransfer` on whoever pays. `PermProviderOpen` on the provider too, if it sells to chosen guilds only
- **Network fee**: Free
- **Sends**: `MsgAgreementOpen`
{: .cx-spec}

- You pay for the whole term now: (capacity ÷ rate capacity) × duration × rate.
- **Read the offer's `rateCapacity` first.** At 1 mW this example costs 57,600 whole tokens at a rate of 1. At a `rateCapacity` of 1000000 it costs 0.0576.
- **No power arrives yet.** Connect the new allocation to a substation. To start one, use `substation-create -- [your-player-id] [allocation-id]` then `substation-player-connect`. Account for the lost old share, 90% pass-through, station load, players, depots and cap. Round up to whole rate bundles and verify the delivered share.
- `--owner-id` pays from a guild vault.
- The capacity must be a whole multiple of the offer's `rateCapacity`, or it is refused as `not_rate_capacity_multiple`.

**Example**

```bash
structsd tx structs agreement-open --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 10-1 57600 1000000
```

**Check that it worked**

```bash
structsd query structs agreement-all-by-provider 10-1
```

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## agreement-capacity-increase

Rent more power, for less time.

```
structsd tx structs agreement-capacity-increase TX_FLAGS -- [agreement-id] [capacity-increase]
```

| Argument | Type | Meaning |
|---|---|---|
| `agreement-id` | ID | An agreement, `11-N` |
| `capacity-increase` | integer | Milliwatts to add |

- **Signing key needs**: `PermUpdate` (4)
- **Network fee**: Free
- **Sends**: `MsgAgreementCapacityIncrease`
{: .cx-spec}

- The argument is the capacity delta in mW. Divide remaining prepaid value by the new price per block and keep whole blocks. Check the offer's capacity and duration limits and `rateCapacity` multiple.
- The owner receives the cancelled remainder minus the consumer penalty rounded up and capped at the remainder. A later resize cannot undo that fee.

**Example**

```bash
structsd tx structs agreement-capacity-increase --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 11-4 500000
```

**Check that it worked**

```bash
structsd query structs agreement 11-4
```

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## agreement-capacity-decrease

Rent less power, for longer.

```
structsd tx structs agreement-capacity-decrease TX_FLAGS -- [agreement-id] [capacity-decrease]
```

| Argument | Type | Meaning |
|---|---|---|
| `agreement-id` | ID | An agreement, `11-N` |
| `capacity-decrease` | integer | Milliwatts to remove |

- **Signing key needs**: `PermUpdate` (4)
- **Network fee**: Free
- **Sends**: `MsgAgreementCapacityDecrease`
{: .cx-spec}

- The argument is the capacity delta in mW. Divide remaining prepaid value by the new price per block and keep whole blocks. Check the offer's capacity and duration limits and `rateCapacity` multiple.
- The owner receives the cancelled remainder minus the consumer penalty rounded up and capped at the remainder. A later resize cannot undo that fee.

**Example**

```bash
structsd tx structs agreement-capacity-decrease --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 11-4 500000
```

**Check that it worked**

```bash
structsd query structs agreement 11-4
```

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## agreement-duration-increase

Pay for more time.

```
structsd tx structs agreement-duration-increase TX_FLAGS -- [agreement-id] [duration-increase]
```

| Argument | Type | Meaning |
|---|---|---|
| `agreement-id` | ID | An agreement, `11-N` |
| `duration-increase` | integer | Blocks to add |

- **Signing key needs**: `PermUpdate` (4) and `PermTokenTransfer` (16)
- **Network fee**: Free
- **Sends**: `MsgAgreementDurationIncrease`
{: .cx-spec}

- Pays for the extra blocks now, from the owner's vault.

**Example**

```bash
structsd tx structs agreement-duration-increase --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 11-4 57600
```

**Check that it worked**

```bash
structsd query structs agreement 11-4
```

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## agreement-close

End an agreement early.

```
structsd tx structs agreement-close TX_FLAGS -- [agreement-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `agreement-id` | ID | An agreement, `11-N` |

- **Signing key needs**: `PermUpdate` (4)
- **Network fee**: Free
- **Sends**: `MsgAgreementClose`
{: .cx-spec}

- A buyer closing early pays the consumer penalty on unused collateral, rounded up and capped at that amount. While the provider is closing, the buyer receives unused collateral plus the provider penalty on served blocks rounded down.

**Example**

```bash
structsd tx structs agreement-close --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 11-4
```

**Check that it worked**

1. Confirm the committed settlement and the net refund, if any, to the owner vault. Check that the agreement and its allocation are gone.

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## provider-create

Offer power from a substation for sale.

```
structsd tx structs provider-create TX_FLAGS -- [substation-id] [rate] [access-policy] [provider-cancellation-penalty] [consumer-cancellation-penalty] [capacity-min] [capacity-max] [duration-min] [duration-max]
```

| Argument | Type | Meaning |
|---|---|---|
| `substation-id` | ID | A substation, `4-N` |
| `rate` | coin | The price as a coin, such as `1uguild.0-1` |
| `access-policy` | word | `open-market` (anyone), `guild-market` (holders of `PermProviderOpen`) or `closed-market` (no one) |
| `provider-cancellation-penalty` | text | What you pay if you end it early, as a fraction |
| `consumer-cancellation-penalty` | text | What the buyer pays if they end it early, as a fraction |
| `capacity-min` | integer | Smallest sale, in milliwatts |
| `capacity-max` | integer | Largest sale, in milliwatts |
| `duration-min` | integer | Shortest sale, in blocks |
| `duration-max` | integer | Longest sale, in blocks |
| `--rate-capacity` | flag | Milliwatts per rate payment per block (default 1). Agreements require whole multiples |

- **Signing key needs**: `PermSourceAllocation` (256)
- **Network fee**: Free
- **Sends**: `MsgProviderCreate`
{: .cx-spec}

- **Always set `--rate-capacity`.** It is how many milliwatts one payment buys for one block. `1000000` prices by the kW. The default is 1 mW, a million times dearer. The price is fixed for good.
- `--owner-id` creates it for a guild.

**Example**

```bash
structsd tx structs provider-create --from [key-name] --gas auto --gas-adjustment 1.5 \
  --rate-capacity 1000000 -- 4-31 1uguild.0-1 open-market 0 0 1000000 1000000000 100 1000000
```

**Check that it worked**

```bash
structsd query structs provider 10-9
```

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## provider-update-access-policy

Say who may buy.

```
structsd tx structs provider-update-access-policy TX_FLAGS -- [provider-id] [access-policy]
```

| Argument | Type | Meaning |
|---|---|---|
| `provider-id` | ID | A provider, `10-N` |
| `access-policy` | word | `open-market`, `guild-market` or `closed-market` |

- **Signing key needs**: `PermUpdate` (4)
- **Network fee**: Free
- **Sends**: `MsgProviderUpdateAccessPolicy`
{: .cx-spec}

- `closed-market` refuses everyone, you included. Use it as a pause switch.

**Example**

```bash
structsd tx structs provider-update-access-policy --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 10-9 closed-market
```

**Check that it worked**

```bash
structsd query structs provider 10-9
```

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## provider-update-capacity-minimum

Set the smallest sale.

```
structsd tx structs provider-update-capacity-minimum TX_FLAGS -- [provider-id] [new-minimum-capacity]
```

| Argument | Type | Meaning |
|---|---|---|
| `provider-id` | ID | A provider, `10-N` |
| `new-minimum-capacity` | integer | Milliwatts |

- **Signing key needs**: `PermUpdate` (4)
- **Network fee**: Free
- **Sends**: `MsgProviderUpdateCapacityMinimum`
{: .cx-spec}

- Applies to new agreements only.

**Example**

```bash
structsd tx structs provider-update-capacity-minimum --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 10-9 1000
```

**Check that it worked**

```bash
structsd query structs provider 10-9
```

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## provider-update-capacity-maximum

Set the largest sale.

```
structsd tx structs provider-update-capacity-maximum TX_FLAGS -- [provider-id] [new-maximum-capacity]
```

| Argument | Type | Meaning |
|---|---|---|
| `provider-id` | ID | A provider, `10-N` |
| `new-maximum-capacity` | integer | Milliwatts |

- **Signing key needs**: `PermUpdate` (4)
- **Network fee**: Free
- **Sends**: `MsgProviderUpdateCapacityMaximum`
{: .cx-spec}

**Example**

```bash
structsd tx structs provider-update-capacity-maximum --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 10-9 1000000000
```

**Check that it worked**

```bash
structsd query structs provider 10-9
```

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## provider-update-duration-minimum

Set the shortest sale.

```
structsd tx structs provider-update-duration-minimum TX_FLAGS -- [provider-id] [new-minimum-duration]
```

| Argument | Type | Meaning |
|---|---|---|
| `provider-id` | ID | A provider, `10-N` |
| `new-minimum-duration` | integer | Blocks |

- **Signing key needs**: `PermUpdate` (4)
- **Network fee**: Free
- **Sends**: `MsgProviderUpdateDurationMinimum`
{: .cx-spec}

**Example**

```bash
structsd tx structs provider-update-duration-minimum --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 10-9 100
```

**Check that it worked**

```bash
structsd query structs provider 10-9
```

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## provider-update-duration-maximum

Set the longest sale.

```
structsd tx structs provider-update-duration-maximum TX_FLAGS -- [provider-id] [new-maximum-duration]
```

| Argument | Type | Meaning |
|---|---|---|
| `provider-id` | ID | A provider, `10-N` |
| `new-maximum-duration` | integer | Blocks |

- **Signing key needs**: `PermUpdate` (4)
- **Network fee**: Free
- **Sends**: `MsgProviderUpdateDurationMaximum`
{: .cx-spec}

**Example**

```bash
structsd tx structs provider-update-duration-maximum --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 10-9 1000000
```

**Check that it worked**

```bash
structsd query structs provider 10-9
```

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## provider-withdraw-balance

Collect a provider's earnings.

```
structsd tx structs provider-withdraw-balance TX_FLAGS -- [provider-id] [destination-address]
```

| Argument | Type | Meaning |
|---|---|---|
| `provider-id` | ID | A provider, `10-N` |
| `destination-address` | address, optional | Where the earnings go. Leave it out for the usual place, the owner's vault |

- **Signing key needs**: `PermProviderWithdraw` (131072)
- **Network fee**: Free
- **Sends**: `MsgProviderWithdrawBalance`
{: .cx-spec}

- Sweeps a bounded batch from the earnings pool to the permitted destination. Collateral remains protected. A reserve set-aside can hold new releases while existing earnings remain withdrawable.

**Example**

```bash
structsd tx structs provider-withdraw-balance --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 10-9 structs1…
```

**Check that it worked**

1. Match committed transfers to the intended destination. Read `sweep-preview` for the earnings address and check remaining denominations before repeating.

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## provider-delete

Close a provider and settle with its buyers.

```
structsd tx structs provider-delete TX_FLAGS -- [provider-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `provider-id` | ID | A provider, `10-N` |
| `--batch-size` | flag | Agreements to settle per call (1-32, default 32) |

- **Signing key needs**: `PermDelete` (8)
- **Network fee**: Free
- **Sends**: `MsgProviderDelete`
{: .cx-spec}

- **No undo.** Each call settles at most 32 agreements on provider cancellation terms. Check remaining agreements before approving the next batch.

**Example**

```bash
structsd tx structs provider-delete --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 10-9
```

**Check that it worked**

1. Read `provider 10-9` after each batch. If it is closing, service continues for unsettled agreements. Repeat deletion while it exists.
2. After confirmed removal, read `provider-recovery 10-9` for any unpaid balance. A failed read leaves the outcome unknown.

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}

## provider-recover-balance

Finish paying out a deleted provider.

```
structsd tx structs provider-recover-balance TX_FLAGS -- [provider-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `provider-id` | ID | A provider, `10-N` |

- **Signing key needs**: `PermTokenTransfer` (16)
- **Network fee**: Free
- **Sends**: `MsgProviderRecoverBalance`
{: .cx-spec}

- For a deleted provider with unpaid funds. Recovery requires token transfer on the original owner. Both pools reject confiscation through final payout.

**Example**

```bash
structsd tx structs provider-recover-balance --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 10-9
```

**Check that it worked**

1. Check `incomplete` in the committed response. Read `provider-recovery 10-9` for the remaining claim and inspect both pools with `sweep-preview`.
2. Repeat for partial payouts. Confirm payment to the owner vault and removal of the recovery entry.

See also: [Energy market](/knowledge/economy/energy-market.html)
{: .cx-seealso}
