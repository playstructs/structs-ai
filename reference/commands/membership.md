---
title: "Join, invite and rank: structsd commands"
description: "Get into a guild, let others in, and set who ranks where. Arguments, permissions, examples and checks."
permalink: /reference/commands/membership
find: "guild-membership-join guild-membership-join-by-rank-purchase guild-membership-join-proxy guild-membership-request guild-membership-request-approve guild-membership-request-deny guild-membership-request-revoke guild-membership-invite guild-membership-invite-approve guild-membership-invite-deny guild-membership-invite-revoke guild-membership-kick guild-rank-purchase player-update-guild-rank"
layout_class: is-commands
generated_by: scripts/gen-command-ref.py
---

# Join, invite and rank

Get into a guild, let others in, and set who ranks where. Checked against structsd v0.24.0. [How to read these pages](/reference/commands/#how-to-read-a-command).

| Command | What it does |
|---|---|
| [`guild-membership-join`](#guild-membership-join) | Join a guild directly |
| [`guild-membership-join-by-rank-purchase`](#guild-membership-join-by-rank-purchase) | Buy your way into a guild |
| [`guild-membership-join-proxy`](#guild-membership-join-proxy) | Sign a new player up on their behalf |
| [`guild-membership-request`](#guild-membership-request) | Ask to join a guild |
| [`guild-membership-request-approve`](#guild-membership-request-approve) | Let a player in who asked |
| [`guild-membership-request-deny`](#guild-membership-request-deny) | Turn down a player who asked |
| [`guild-membership-request-revoke`](#guild-membership-request-revoke) | Take back your request to join |
| [`guild-membership-invite`](#guild-membership-invite) | Invite a player |
| [`guild-membership-invite-approve`](#guild-membership-invite-approve) | Accept an invite |
| [`guild-membership-invite-deny`](#guild-membership-invite-deny) | Turn down an invite |
| [`guild-membership-invite-revoke`](#guild-membership-invite-revoke) | Take back an invite |
| [`guild-membership-kick`](#guild-membership-kick) | Remove a member |
| [`guild-rank-purchase`](#guild-rank-purchase) | Buy a better rank in your guild |
| [`player-update-guild-rank`](#player-update-guild-rank) | Set a member's rank |

## guild-membership-join

Join a guild directly.

```
structsd tx structs guild-membership-join TX_FLAGS -- [guild-id] [infusion-id],...
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `infusion-id` | list | Distinct owned infusion IDs. Use an empty string for zero minimum. The minimum does not cap the move. |

- **Signing key needs**: `PermGuildMembership` (512)
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipJoin`
{: .cx-spec}

- A zero minimum skips infusion processing. For a positive minimum, each listed outside position can move its entire eligible stake to the guild's primary reactor. Positions already there or on a guild reactor can count in place.
- Check ownership, pending redelegations, destination stake headroom, validator health and the new station share. A migration needs PermTokenMigrate and Tier 2 approval for the full amount.
- Leaves the guild you are in. If you own that guild, hand it over first.

**Example**

```bash
structsd tx structs guild-membership-join --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 ""
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-membership-join-by-rank-purchase

Buy your way into a guild.

```
structsd tx structs guild-membership-join-by-rank-purchase TX_FLAGS -- [guild-id] [target-rank] [max-price]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `target-rank` | integer | The rank to buy. Lower is better |
| `max-price` | integer | The most you will pay, in the guild token's base units |

- **Signing key needs**: `PermTokenTransfer` (16) and `PermGuildMembership` (512)
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipJoinByRankPurchase`
{: .cx-spec}

- Needs the guild to sell entry. Pays in the guild's token from your vault.
- Leaving another guild? Name it with `--expected-guild-id`.

**Example**

```bash
structsd tx structs guild-membership-join-by-rank-purchase --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 100 5000
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-membership-join-proxy

Sign a new player up on their behalf.

```
structsd tx structs guild-membership-join-proxy TX_FLAGS -- [address] [proof-pubkey] [proof-signature]
```

| Argument | Type | Meaning |
|---|---|---|
| `address` | address | The new player's address |
| `proof-pubkey` | text | Its public key, in hexadecimal |
| `proof-signature` | text | Its signature over the join message, in hexadecimal |

- **Signing key needs**: `PermGuildMembership` (512) on the guild
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipJoinProxy`
{: .cx-spec}

- A guild signs a new key in and gives it power. This is how [Join](/join) makes a player for free.

**Example**

```bash
structsd tx structs guild-membership-join-proxy --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- structs1… [proof-pubkey] [proof-signature]
```

**Check that it worked**

```bash
structsd query structs address structs1…
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-membership-request

Ask to join a guild.

```
structsd tx structs guild-membership-request TX_FLAGS -- [guild-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |

- **Signing key needs**: `PermGuildMembership` (512) on the signing key and authority on the requesting player
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipRequest`
{: .cx-spec}

- Refused if the guild has closed requests.

**Example**

```bash
structsd tx structs guild-membership-request --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1
```

**Check that it worked**

```bash
structsd query structs guild-membership-application 0-1 1-100
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-membership-request-approve

Let a player in who asked.

```
structsd tx structs guild-membership-request-approve TX_FLAGS -- [player-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |

- **Signing key needs**: `PermGuildMembership` (512) on the signing key. Under `member`, the actor must be a guild member or owner. Under `permissioned`, the actor also needs the guild grant. The `closed` policy refuses this action
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipRequestApprove`
{: .cx-spec}

**Example**

```bash
structsd tx structs guild-membership-request-approve --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-membership-request-deny

Turn down a player who asked.

```
structsd tx structs guild-membership-request-deny TX_FLAGS -- [player-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |

- **Signing key needs**: `PermGuildMembership` (512) on the signing key. Under `member`, the actor must be a guild member or owner. Under `permissioned`, the actor also needs the guild grant. The `closed` policy refuses this action
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipRequestDeny`
{: .cx-spec}

**Example**

```bash
structsd tx structs guild-membership-request-deny --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100
```

**Check that it worked**

```bash
structsd query structs guild-membership-application-all
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-membership-request-revoke

Take back your request to join.

```
structsd tx structs guild-membership-request-revoke TX_FLAGS -- [guild-id] [player-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `player-id` | ID | A player, `1-N` |

- **Signing key needs**: `PermGuildMembership` (512)
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipRequestRevoke`
{: .cx-spec}

- Takes back your own request.

**Example**

```bash
structsd tx structs guild-membership-request-revoke --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 1-100
```

**Check that it worked**

```bash
structsd query structs guild-membership-application-all
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-membership-invite

Invite a player.

```
structsd tx structs guild-membership-invite TX_FLAGS -- [player-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |

- **Signing key needs**: `PermGuildMembership` (512) on the signing key. Under `member`, the actor must be a guild member or owner. Under `permissioned`, the actor also needs the guild grant. The `closed` policy refuses this action
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipInvite`
{: .cx-spec}

- Refused if the guild has closed invites.

**Example**

```bash
structsd tx structs guild-membership-invite --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100
```

**Check that it worked**

```bash
structsd query structs guild-membership-application 0-1 1-100
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-membership-invite-approve

Accept an invite.

```
structsd tx structs guild-membership-invite-approve TX_FLAGS -- [guild-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |

- **Signing key needs**: `PermGuildMembership` (512)
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipInviteApprove`
{: .cx-spec}

- Sent by the player who was invited.

**Example**

```bash
structsd tx structs guild-membership-invite-approve --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-membership-invite-deny

Turn down an invite.

```
structsd tx structs guild-membership-invite-deny TX_FLAGS -- [guild-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |

- **Signing key needs**: `PermGuildMembership` (512)
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipInviteDeny`
{: .cx-spec}

- Sent by the player who was invited.

**Example**

```bash
structsd tx structs guild-membership-invite-deny --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1
```

**Check that it worked**

```bash
structsd query structs guild-membership-application-all
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-membership-invite-revoke

Take back an invite.

```
structsd tx structs guild-membership-invite-revoke TX_FLAGS -- [guild-id] [player-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `player-id` | ID | A player, `1-N` |

- **Signing key needs**: `PermGuildMembership` (512) on the signing key. Under `member`, the actor must be a guild member or owner. Under `permissioned`, the actor also needs the guild grant. The `closed` policy refuses this action
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipInviteRevoke`
{: .cx-spec}

- Takes back the guild's invite.

**Example**

```bash
structsd tx structs guild-membership-invite-revoke --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 1-100
```

**Check that it worked**

```bash
structsd query structs guild-membership-application-all
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-membership-kick

Remove a member.

```
structsd tx structs guild-membership-kick TX_FLAGS -- [player-id]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |

- **Signing key needs**: `PermGuildMembership` (512) on the guild, and a better rank than theirs
- **Network fee**: Free
- **Sends**: `MsgGuildMembershipKick`
{: .cx-spec}

- You can kick only members ranked below you, and never the owner.
- Permissions given to them directly survive. Revoke those too if they left on bad terms.

**Example**

```bash
structsd tx structs guild-membership-kick --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## guild-rank-purchase

Buy a better rank in your guild.

```
structsd tx structs guild-rank-purchase TX_FLAGS -- [guild-id] [target-rank] [max-price] [expected-rank]
```

| Argument | Type | Meaning |
|---|---|---|
| `guild-id` | ID | A guild, `0-N` |
| `target-rank` | integer | The rank to buy. Lower is better |
| `max-price` | integer | The most you will pay, in the guild token's base units |
| `expected-rank` | integer | Your rank now. The purchase fails if it has changed |

- **Signing key needs**: `PermTokenTransfer` (16) and `PermGuildMembership` (512)
- **Network fee**: Free
- **Sends**: `MsgGuildRankPurchase`
{: .cx-spec}

- Pays in the guild's token from your vault to the guild's.
- A bought rank opens doors, but never lets you hand out ranks.

**Example**

```bash
structsd tx structs guild-rank-purchase --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 0-1 50 20000 101
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}

## player-update-guild-rank

Set a member's rank.

```
structsd tx structs player-update-guild-rank TX_FLAGS -- [player-id] [guild-rank]
```

| Argument | Type | Meaning |
|---|---|---|
| `player-id` | ID | A player, `1-N` |
| `guild-rank` | integer | 1 is the highest. 0 is not a rank |

- **Signing key needs**: `PermAdmin` (2)
- **Network fee**: Free
- **Sends**: `MsgPlayerUpdateGuildRank`
{: .cx-spec}

- Lower numbers are better. The player must already be a member.

**Example**

```bash
structsd tx structs player-update-guild-rank --from [key-name] --gas auto --gas-adjustment 1.5 \
  -- 1-100 50
```

**Check that it worked**

```bash
structsd query structs player 1-100
```

See also: [Join or run a guild](/skills/structs-guild/SKILL.html)
{: .cx-seealso}
