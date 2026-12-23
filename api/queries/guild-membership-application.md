---
title: "Read requests to join a guild (chain API)"
description: "Query guild membership applications on the consensus network: invite and request rows by guild and player."
sitemap: false
robots: noindex
---

# Read requests to join a guild

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address.

Created by invite/request msgs (`MsgGuildMembershipInvite`, `MsgGuildMembershipRequest`, …). Webapp catalog: [Webapp Guild Membership Applications](../webapp/lists.md#requests-to-join-a-guild). Chain event: [EventGuildMembershipApplication](../chain-events.md).

| `GET` | Gives |
|---|---|
| `/structs/guild_membership_application/{guildId}/{playerId}` | One application |
| `/structs/guild_membership_application` | Every application, in pages |

**CLI**: `guild-membership-application` · `guild-membership-application-all`

## Get Application

`GET /structs/guild_membership_application/{guildId}/{playerId}`

| Name | Type | Required | Description |
|-------|------|----------|-------------|
| guildId | string | Yes | Guild id (`0-n`) |
| playerId | string | Yes | Player id (`1-n`) |
