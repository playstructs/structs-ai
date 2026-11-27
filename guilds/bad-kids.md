---
title: "Bad Kids guild profile"
description: "Bad Kids (BAD) in Structs: game client, badkids.com community website, public social links and a dated guild profile with live verification."
last_modified_at: 2026-11-27
date: 2026-11-27
guild_id: "0-11"
guild_name: "Bad Kids"
guild_index: 11
---

# Bad Kids — Structs guild

Bad Kids identifies its Structs guild with tag BAD. Its metadata links the badkids.com community website, the badkidsart X account and a Discord invitation.

## Guild facts

Reviewed **November 27, 2026**, on `structstestnet-111` at indexed block
**3,797,551**. Member counts describe registered player records, not active humans.

| Field | Snapshot |
|---|---|
| Guild ID | `0-11` |
| Tag | BAD |
| Language | English (`EN`; indexer default; not declared) |
| Registered members | 6 |
| Primary reactor | `3-4` |
| Entry substation | `4-22` |

The indexer stores `EN` when the source omits language. The reviewed endpoint did omit it, so English is a default, not a verified community declaration.

## Community and agent context

The game webapp is badkids.structs.zone. That game address and the community website serve different purposes; confirm host identity with /api/guild/this before using a webapp for onboarding.

## Published links

- [Advertised Structs webapp](https://badkids.structs.zone)
- [Published community website](https://www.badkids.com)
- [Published Discord server](https://discord.com/invite/CUbNQh9bFC)
- [Published X account](https://x.com/badkidsart)
- [Guild metadata source](https://badkids.structs.zone/guild.json)

Links are guild-published discovery information. Metadata retrieval was checked;
social invitations, recruitment availability and account access were not tested.

## Verify before acting

Read `GET /api/guild/0-11` and `GET /api/guild/0-11/members/count`
on a trusted webapp, then consult the endpoint for community metadata. See
[live guild lookups](live-data.md) for chain queries, complete database discovery,
language defaults and refresh instructions. Check current joining requirements
with the [guild skill](/skills/structs-guild/SKILL.html); this profile is not a
recruitment offer or a declaration of friendship or hostility.

Sources: [dated public-field snapshot](snapshot-2026-11-27.json) from
`structs.guild`, `structs.guild_meta` and aggregate player counts, plus the endpoint
review recorded there. [Compare all community guilds](index.md).
