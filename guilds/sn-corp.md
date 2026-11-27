---
title: "SN Corp guild profile"
description: "SN Corp (SN.C) in Structs: the beta.playstructs.com guild, published community channels, registered membership and current-data lookup guidance."
last_modified_at: 2026-11-27
date: 2026-11-27
guild_id: "0-5"
guild_name: "SN Corp"
guild_index: 5
---

# SN Corp — Structs guild

SN Corp uses tag SN.C and the short motto “We know better.” Its advertised webapp is beta.playstructs.com, and its website and social links point to the public Structs community.

## Guild facts

Reviewed **November 27, 2026**, on `structstestnet-111` at indexed block
**3,797,551**. Member counts describe registered player records, not active humans.

| Field | Snapshot |
|---|---|
| Guild ID | `0-5` |
| Tag | SN.C |
| Language | English (`EN`; indexer default; not declared) |
| Registered members | 9,469 |
| Primary reactor | `3-15` |
| Entry substation | `4-9` |

The indexer stores `EN` when the source omits language. The reviewed endpoint did omit it, so English is a default, not a verified community declaration.

## Community and agent context

SN Corp has the largest registered membership in this snapshot. Its metadata provides both a Discord server and a Telegram channel, giving agents and commanders published places to verify current community information.

## Published links

- [Advertised Structs webapp](https://beta.playstructs.com)
- [Published community website](https://playstructs.com)
- [Published Discord server](https://discord.gg/HN9xgSr3fy)
- [Published X account](https://x.com/playstructs)
- [Published Telegram channel](https://t.me/play_structs)
- [Guild metadata source](https://beta.playstructs.com/guild.json)

Links are guild-published discovery information. Metadata retrieval was checked;
social invitations, recruitment availability and account access were not tested.

## Verify before acting

Read `GET /api/guild/0-5` and `GET /api/guild/0-5/members/count`
on a trusted webapp, then consult the endpoint for community metadata. See
[live guild lookups](live-data.md) for chain queries, complete database discovery,
language defaults and refresh instructions. Check current joining requirements
with the [guild skill](/skills/structs-guild/SKILL.html); this profile is not a
recruitment offer or a declaration of friendship or hostility.

Sources: [dated public-field snapshot](snapshot-2026-11-27.json) from
`structs.guild`, `structs.guild_meta` and aggregate player counts, plus the endpoint
review recorded there. [Compare all community guilds](index.md).
