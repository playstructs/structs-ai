---
title: "Reactors: structsd commands"
description: "Stake Alpha for power, take it back, or move it. Arguments, permissions, examples and checks."
permalink: /reference/commands/reactor
find: "reactor-infuse reactor-defuse reactor-cancel-defusion reactor-begin-migration reactor-restart"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Reactors

Stake Alpha for power, take it back, or move it. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`reactor-infuse`](#reactor-infuse) | Stake Alpha in a reactor for power |
| [`reactor-defuse`](#reactor-defuse) | Take Alpha back out of a reactor |
| [`reactor-cancel-defusion`](#reactor-cancel-defusion) | Put Alpha back before its cooldown ends |
| [`reactor-begin-migration`](#reactor-begin-migration) | Move stake straight from one reactor to another |
| [`reactor-restart`](#reactor-restart) | Re-read a reactor's validator after an unjail |

## reactor-infuse

Stake Alpha in a reactor for power.

```
structsd tx structs reactor-infuse TX_FLAGS -- [reactor-address] [amount]
```

| Argument | Type | Meaning |
|---|---|---|
| `reactor-address` | address | The reactor's validator, `structsvaloper1…`. Not the `3-N` ID |
| `amount` | coin | A coin with its denomination, such as `1000000ualpha` (one gram) |

- **Signing key needs**: `PermTokenInfuse` (32)
- **Network fee**: Free
- **Sends**: `MsgReactorInfuse`
{: .cx-spec}

- You get 96% as your own capacity. The reactor keeps 4%.
- A jailed or inactive validator makes no power, and the chain takes your stake anyway. First run `structsd query staking validator [validator-address]`: it must say `BOND_STATUS_BONDED` with no `jailed: true`.
- Pays from your player vault. `--owner-id` picks a guild vault instead. `--delegator-address` picks one of your registered addresses. Use one of them, not both.
- Once ten validators are bonded simultaneously, the 30% cap on inflows stays active. Check `externalDepositHeadroom` in `reactor-stake-share` before adding stake. An oversized deposit fails with `1613`.
- Spreading stake over several reactors earns a [bonus of up to 50%](/knowledge/mechanics/energy.html#the-owner-diversity-bonus).

**Example**

```bash
structsd tx structs reactor-infuse --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structsvaloper1… 1000000ualpha
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Get more power](/skills/structs-energy/SKILL.html)
{: .cx-seealso}

## reactor-defuse

Take Alpha back out of a reactor.

```
structsd tx structs reactor-defuse TX_FLAGS -- [reactor-address] [amount]
```

| Argument | Type | Meaning |
|---|---|---|
| `reactor-address` | address | The reactor's validator, `structsvaloper1…`. Not the `3-N` ID |
| `amount` | coin | A coin with its denomination, such as `1000000ualpha` (one gram) |

- **Signing key needs**: `PermTokenDefuse` (128)
- **Network fee**: Free
- **Sends**: `MsgReactorDefuse`
{: .cx-spec}

- Your capacity falls now. The Alpha comes back after a cooldown.
- If the drop leaves you short of power you go offline. Shed load first.
- Pays from your player vault. `--owner-id` picks a guild vault instead. `--delegator-address` picks one of your registered addresses. Use one of them, not both.

**Example**

```bash
structsd tx structs reactor-defuse --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structsvaloper1… 1000000ualpha
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Get more power](/skills/structs-energy/SKILL.html)
{: .cx-seealso}

## reactor-cancel-defusion

Put Alpha back before its cooldown ends.

```
structsd tx structs reactor-cancel-defusion TX_FLAGS -- [reactor-address] [amount] [creation-height]
```

| Argument | Type | Meaning |
|---|---|---|
| `reactor-address` | address | The reactor's validator, `structsvaloper1…`. Not the `3-N` ID |
| `amount` | coin | A coin with its denomination, such as `1000000ualpha` (one gram) |
| `creation-height` | integer | The block in which the defusion was made |

- **Signing key needs**: `PermTokenInfuse` (32)
- **Network fee**: Free
- **Sends**: `MsgReactorCancelDefusion`
{: .cx-spec}

- Match the unexpired entry by delegator, validator and creation height. Choose a positive amount within its remaining balance. A jailed validator cannot accept cancellation.
- Check `externalDepositHeadroom` when the stake cap is active. A successful cancellation produces power only with an active validator.

**Example**

```bash
structsd tx structs reactor-cancel-defusion --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structsvaloper1… 1000000ualpha 4726199
```

**Check that it worked**

1. Require committed code 0 and a matching `cancel_unbonding_delegation` event for the delegator, validator, creation height and amount.
2. Read the delegation and unbonding entries again. A missing entry by itself can also mean the withdrawal matured.

See also: [Get more power](/skills/structs-energy/SKILL.html)
{: .cx-seealso}

## reactor-begin-migration

Move stake straight from one reactor to another.

```
structsd tx structs reactor-begin-migration TX_FLAGS -- [source-reactor-address] [destination-reactor-address] [amount]
```

| Argument | Type | Meaning |
|---|---|---|
| `source-reactor-address` | address | The validator the stake leaves, `structsvaloper1…` |
| `destination-reactor-address` | address | The validator it goes to, `structsvaloper1…` |
| `amount` | coin | A coin with its denomination, such as `1000000ualpha` (one gram) |

- **Signing key needs**: `PermTokenMigrate` (64)
- **Network fee**: Free
- **Sends**: `MsgReactorBeginMigration`
{: .cx-spec}

- Check the destination first with `structsd query staking validator [validator-address]`. The chain does not refuse a jailed one, and your stake would make no power there.
- For a move from a bonded validator, check the destination’s `bondedRedelegationHeadroom` when the cap is active. The stake can remain liable for earlier faults at the source.

**Example**

```bash
structsd tx structs reactor-begin-migration --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structsvaloper1… structsvaloper1… 1000000ualpha
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Get more power](/skills/structs-energy/SKILL.html)
{: .cx-seealso}

## reactor-restart

Re-read a reactor's validator after an unjail.

```
structsd tx structs reactor-restart TX_FLAGS -- [reactor-address]
```

| Argument | Type | Meaning |
|---|---|---|
| `reactor-address` | address | The reactor's validator, `structsvaloper1…`. Not the `3-N` ID |

- **Signing key needs**: None: anyone may send it, because it only re-reads the chain
- **Network fee**: Paid
- **Sends**: `MsgReactorRestart`
{: .cx-spec}

- Re-reads the validator's state when the game and the chain disagree. It cannot make a jailed validator produce power.

**Example**

```bash
structsd tx structs reactor-restart --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structsvaloper1…
```

**Check that it worked**

```bash
structsd query structs reactor 3-1
```

See also: [Get more power](/skills/structs-energy/SKILL.html)
{: .cx-seealso}
