---
title: "Found and run a guild: structsd commands"
description: "Create a guild and change its settings. Arguments, permissions, examples and checks."
permalink: /reference/commands/guild
find: "guild-create guild-update-name guild-update-pfp guild-update-endpoint guild-update-entry-substation-id guild-update-entry-rank guild-update-primary-reactor guild-update-join-infusion-minimum guild-update-join-infusion-minimum-by-invite guild-update-join-infusion-minimum-by-request guild-update-rank-purchase guild-update-bank-convert-in-fee guild-update-bank-convert-out-fee guild-update-owner-id"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Found and run a guild

Create a guild and change its settings. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`guild-create`](#guild-create) | Found a guild for two grams of Alpha |
| [`guild-update-name`](#guild-update-name) | Rename a guild |
| [`guild-update-pfp`](#guild-update-pfp) | Change a guild's picture |
| [`guild-update-endpoint`](#guild-update-endpoint) | Say where the guild's public profile lives |
| [`guild-update-entry-substation-id`](#guild-update-entry-substation-id) | Choose where new members get their power |
| [`guild-update-entry-rank`](#guild-update-entry-rank) | Set the rank new members start at |
| [`guild-update-primary-reactor`](#guild-update-primary-reactor) | Point the guild at another reactor |
| [`guild-update-join-infusion-minimum`](#guild-update-join-infusion-minimum) | Set the stake a player needs to join directly |
| [`guild-update-join-infusion-minimum-by-invite`](#guild-update-join-infusion-minimum-by-invite) | Open, limit or close invites |
| [`guild-update-join-infusion-minimum-by-request`](#guild-update-join-infusion-minimum-by-request) | Open, limit or close requests to join |
| [`guild-update-rank-purchase`](#guild-update-rank-purchase) | Put ranks up for sale |
| [`guild-update-bank-convert-in-fee`](#guild-update-bank-convert-in-fee) | Set the fee for buying the guild's token |
| [`guild-update-bank-convert-out-fee`](#guild-update-bank-convert-out-fee) | Set the fee for cashing the guild's token in |
| [`guild-update-owner-id`](#guild-update-owner-id) | Hand the guild to another player |

## guild-create

Found a guild for two grams of Alpha.

```
structsd tx structs guild-create TX_FLAGS -- [reactor-id] [endpoint] [substation-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `reactor-id` | ID | A reactor, `3-N` |
| `endpoint` | text | The URL of the guild's public `guild.json` |
| `substation-id` | ID | Where new members get power, `4-N`. Pass `""` to set it later |

- **Signing key needs**: `PermPlay` (1) and `PermTokenTransfer` (16)
- **Network fee**: Paid
- **Limit**: One a block for each struct or fleet
- **Sends**: `MsgGuildCreate`
{: .cx-spec}

- Success takes 2,000,000 `ualpha` from your player vault. Half burns. Half backs 1,000,000 token base units issued to the guild vault. The separate network fee can be charged even if execution fails.
- The reactor's validator must not be jailed. You do not have to own it.
- If you own a guild, hand it over first (`is_owner`).
- Disconnects you from your old guild's entry substation. Stake enough for your own load first.

**Example**

```bash
structsd tx structs guild-create --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 3-1 https://example.com/guild.json 4-31
```

**Check that it worked**

```bash
structsd query structs guild-all
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-update-name

Rename a guild.

```
structsd tx structs guild-update-name TX_FLAGS -- [guild-id] [name]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `name` | text | The new name. Guilds can moderate it |

- **Signing key needs**: `PermUpdate` (4) on the guild
- **Network fee**: Free
- **Sends**: `MsgGuildUpdateName`
{: .cx-spec}

**Example**

```bash
structsd tx structs guild-update-name --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 "Orbital Hydro"
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Names and moderation](/knowledge/mechanics/ugc-moderation.html)
{: .cx-seealso}

## guild-update-pfp

Change a guild's picture.

```
structsd tx structs guild-update-pfp TX_FLAGS -- [guild-id] [pfp]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `pfp` | text | The picture's reference |

- **Signing key needs**: `PermUpdate` (4) on the guild
- **Network fee**: Free
- **Sends**: `MsgGuildUpdatePfp`
{: .cx-spec}

**Example**

```bash
structsd tx structs guild-update-pfp --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 [pfp]
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Names and moderation](/knowledge/mechanics/ugc-moderation.html)
{: .cx-seealso}

## guild-update-endpoint

Say where the guild's public profile lives.

```
structsd tx structs guild-update-endpoint TX_FLAGS -- [guild-id] [endpoint]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `endpoint` | text | The URL of the guild's public `guild.json` |

- **Signing key needs**: `PermGuildEndpointUpdate` (16384)
- **Network fee**: Free
- **Sends**: `MsgGuildUpdateEndpoint`
{: .cx-spec}

**Example**

```bash
structsd tx structs guild-update-endpoint --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 https://example.com/guild.json
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-update-entry-substation-id

Choose where new members get their power.

```
structsd tx structs guild-update-entry-substation-id TX_FLAGS -- [guild-id] [entry-substation-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `entry-substation-id` | ID | A substation you can connect players to, `4-N` |

- **Signing key needs**: `PermGuildSubstationUpdate` (65536)
- **Network fee**: Free
- **Sends**: `MsgGuildUpdateEntrySubstationId`
{: .cx-spec}

- Changes where new members go. Existing members stay where they are.

**Example**

```bash
structsd tx structs guild-update-entry-substation-id --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 4-2
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-update-entry-rank

Set the rank new members start at.

```
structsd tx structs guild-update-entry-rank TX_FLAGS -- [new-entry-rank]
```

| Argument | Type | Meaning |
|---|---|---|
| `new-entry-rank` | integer | The rank new members get. The default is 101 |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgGuildUpdateEntryRank`
{: .cx-spec}

- A member cannot set this better than their own rank. `--guild-id` names a guild you own but are not in.

**Example**

```bash
structsd tx structs guild-update-entry-rank --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 101
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-update-primary-reactor

Point the guild at another reactor.

```
structsd tx structs guild-update-primary-reactor TX_FLAGS -- [guild-id] [reactor-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `reactor-id` | ID | A reactor, `3-N` |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgGuildUpdatePrimaryReactor`
{: .cx-spec}

- For when the old reactor's validator is jailed or retired.

**Example**

```bash
structsd tx structs guild-update-primary-reactor --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 3-4
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-update-join-infusion-minimum

Set the stake a player needs to join directly.

```
structsd tx structs guild-update-join-infusion-minimum TX_FLAGS -- [guild-id] [join-infusion-minimum]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `join-infusion-minimum` | integer | `ualpha` a player must have staked. `0` lets anyone join |

- **Signing key needs**: `PermGuildJoinConstraintsUpdate` (32768)
- **Network fee**: Free
- **Sends**: `MsgGuildUpdateJoinInfusionMinimum`
{: .cx-spec}

- Gates only the direct way in. Invites and requests never check it.

**Example**

```bash
structsd tx structs guild-update-join-infusion-minimum --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 1000000
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-update-join-infusion-minimum-by-invite

Open, limit or close invites.

```
structsd tx structs guild-update-join-infusion-minimum-by-invite TX_FLAGS -- [guild-id] [join-bypass-level]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `join-bypass-level` | word | `closed`, `permissioned` or `member`: who may handle this way in |

- **Signing key needs**: `PermGuildJoinConstraintsUpdate` (32768)
- **Network fee**: Free
- **Sends**: `MsgGuildUpdateJoinInfusionMinimumBypassByInvite`
{: .cx-spec}

- Despite the name, this decides whether invites exist and who may send them. The default is `closed`.

**Example**

```bash
structsd tx structs guild-update-join-infusion-minimum-by-invite --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 permissioned
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-update-join-infusion-minimum-by-request

Open, limit or close requests to join.

```
structsd tx structs guild-update-join-infusion-minimum-by-request TX_FLAGS -- [guild-id] [join-bypass-level]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `join-bypass-level` | word | `closed`, `permissioned` or `member`: who may handle this way in |

- **Signing key needs**: `PermGuildJoinConstraintsUpdate` (32768)
- **Network fee**: Free
- **Sends**: `MsgGuildUpdateJoinInfusionMinimumBypassByRequest`
{: .cx-spec}

- Despite the name, this decides whether requests exist and who may approve them. The default is `closed`.

**Example**

```bash
structsd tx structs guild-update-join-infusion-minimum-by-request --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 member
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-update-rank-purchase

Put ranks up for sale.

```
structsd tx structs guild-update-rank-purchase TX_FLAGS -- [guild-id] [base-price] [step-increase] [minimum-rank] [join-by-rank-purchase-enabled]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `base-price` | integer | Price of the first step, in base units |
| `step-increase` | integer | How much each further step adds |
| `minimum-rank` | integer | The best rank money can buy. `0` turns sales off |
| `join-by-rank-purchase-enabled` | true or false | `true` lets outsiders buy their way in |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgGuildUpdateRankPurchase`
{: .cx-spec}

- Step *n* above the entry rank costs base price + (*n* − 1) × step increase, in the guild's own token.

**Example**

```bash
structsd tx structs guild-update-rank-purchase --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 1000 100 50 true
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-update-bank-convert-in-fee

Set the fee for buying the guild's token.

```
structsd tx structs guild-update-bank-convert-in-fee TX_FLAGS -- [guild-id] [fee]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `fee` | text | A fraction from 0 up to, not including, 1. `0.01` is 1% |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgGuildUpdateBankConvertInFee`
{: .cx-spec}

- The fee stays in the bank, so it backs every token.

**Example**

```bash
structsd tx structs guild-update-bank-convert-in-fee --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 0.01
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Central Banks](/knowledge/economy/guild-banking.html)
{: .cx-seealso}

## guild-update-bank-convert-out-fee

Set the fee for cashing the guild's token in.

```
structsd tx structs guild-update-bank-convert-out-fee TX_FLAGS -- [guild-id] [fee]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `fee` | text | A fraction from 0 up to, not including, 1. `0.01` is 1% |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgGuildUpdateBankConvertOutFee`
{: .cx-spec}

- The fee stays in the bank, so it backs every token.

**Example**

```bash
structsd tx structs guild-update-bank-convert-out-fee --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 0.01
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Central Banks](/knowledge/economy/guild-banking.html)
{: .cx-seealso}

## guild-update-owner-id

Hand the guild to another player.

```
structsd tx structs guild-update-owner-id TX_FLAGS -- [guild-id] [owner-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `owner-id` | ID | The new owner, a player `1-N` |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgGuildUpdateOwnerId`
{: .cx-spec}

- **No undo.** The guild, its vault and its bank go to the new owner. You stay a member at your rank.

**Example**

```bash
structsd tx structs guild-update-owner-id --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 1-271
```

**Check that it worked**

```bash
structsd query structs guild 0-1
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}
