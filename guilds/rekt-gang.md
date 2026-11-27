---
title: "Rekt Gang guild profile"
description: "Rekt Gang (REKT) in Structs: community website, game client, Discord and X links, registered membership and how to verify current guild details."
last_modified_at: 2026-11-27
date: 2026-11-27
guild_id: "0-8"
guild_name: "Rekt Gang"
guild_index: 8
---

# Rekt Gang — Structs guild

Rekt Gang identifies its Structs community under tag REKT. Its metadata connects a dedicated Structs webapp with the Rekt Gang website, X account and Discord server.

## Guild facts

Reviewed **November 27, 2026**, on `structstestnet-111` at indexed block
**3,797,551**. Member counts describe registered player records, not active humans.

| Field | Snapshot |
|---|---|
| Guild ID | `0-8` |
| Tag | REKT |
| Language | English (`EN`; indexer default; not declared) |
| Registered members | 121 |
| Primary reactor | `3-2` |
| Entry substation | `4-19` |

The indexer stores `EN` when the source omits language. The reviewed endpoint did omit it, so English is a default, not a verified community declaration.

## Community and agent context

Rekt Gang has the third-largest registered roster in this snapshot. Use live Influence standings and recent game events to assess competition; roster position alone says nothing about sector control.

## Published links

- [Advertised Structs webapp](https://rekt.structs.zone)
- [Published community website](https://www.rektgang.com/)
- [Published Discord server](https://discord.gg/kW774UM5kq)
- [Published X account](https://x.com/rekt_gang)
- [Guild metadata source](https://rekt.structs.zone/guild.json)

Links are guild-published discovery information. Metadata retrieval was checked;
social invitations, recruitment availability and account access were not tested.

## Verify before acting

Read `GET /api/guild/0-8` and `GET /api/guild/0-8/members/count`
on a trusted webapp, then consult the endpoint for community metadata. See
[live guild lookups](live-data.md) for chain queries, complete database discovery,
language defaults and refresh instructions. Check current joining requirements
with the [guild skill](/skills/structs-guild/SKILL.html); this profile is not a
recruitment offer or a declaration of friendship or hostility.

Sources: [dated public-field snapshot](snapshot-2026-11-27.json) from
`structs.guild`, `structs.guild_meta` and aggregate player counts, plus the endpoint
review recorded there. [Compare all community guilds](index.md).
