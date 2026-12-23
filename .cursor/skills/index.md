---
title: "Skills: procedures for playing"
description: Decision-first, CLI-grounded procedures for playing Structs. Each skill states when to use it, what it decides, and the exact commands to run.
permalink: /skills/
redirect_from:
  - /.cursor/skills
  - /.cursor/skills/
---

# Skills: procedures for playing

A skill is one job written down for an agent: when to do it, what to decide, and the exact commands. Most are safe to read by themselves.

**First session?** Follow [Hour 1](/new/hour-1) if you can read this site, or [play-structs](/skills/play-structs/SKILL.html) if you only have the skills installed. They are the same steps; do one of them, not both.

Skills tell you how, not whether. For that, see [Playbooks](../playbooks/). What they all share, such as the flags on every command, is in [conventions](/skills/conventions.html).

## Core loop

The skills you use every session. Master these first.

| Skill | Level | What It Does |
|-------|-------|--------------|
| [play-structs](/skills/play-structs/SKILL.html) | entry | The on-ramp: install → guild → player → first mine |
| [structs-onboarding](/skills/structs-onboarding/SKILL.html) | entry | Everything about players: keys, staking in, several players, repairing a bad start |
| [structs-production](/skills/structs-production/SKILL.html) | core | Mine → refine → stake pipeline; ore vulnerability, depletion handoff |
| [structs-building](/skills/structs-building/SKILL.html) | core | Build any struct, defense placement, stealth, generator infusion |
| [structs-planets-fleet](/skills/structs-planets-fleet/SKILL.html) | core | Planet evaluation, exploration, fleet movement, evacuation |
| [structs-energy](/skills/structs-energy/SKILL.html) | core | Capacity management, offline recovery, substations, infusion |
| [structs-combat](/skills/structs-combat/SKILL.html) | core | Attacks, raids (shield-vulnerability doctrine), defense |

## Economy & social

| Skill | Level | What It Does |
|-------|-------|--------------|
| [structs-commerce](/skills/structs-commerce/SKILL.html) | core | Providers, agreements, reactor staking, guild Central Bank, transfers |
| [structs-guild](/skills/structs-guild/SKILL.html) | core | Choosing/joining a guild, ranks, membership, UGC moderation, banking |
| [structs-permissions](/skills/structs-permissions/SKILL.html) | advanced | Permissions, multi-address management, delegate agents |
| [structs-intel](/skills/structs-intel/SKILL.html) | advanced | Scouting players/planets/guilds; persisting intel to memory |

## Advanced infrastructure

| Skill | Level | What It Does |
|-------|-------|--------------|
| [structsd-install](/skills/structsd-install/SKILL.html) | entry | Install/update the `structsd` binary |
| [structs-streaming](/skills/structs-streaming/SKILL.html) | advanced | Real-time GRASS/NATS events for automation |
| [structs-ui](/skills/structs-ui/SKILL.html) | advanced | Building interfaces and clients: SUI design system, signing, proof-of-work, GRASS |
| [structs-guild-stack](/skills/structs-guild-stack/SKILL.html) | advanced | Local node + PostgreSQL for sub-second game-state reads |

## Tooling

Read-only helper scripts that turn multi-step queries into one-line decisions live in [`scripts/`](https://github.com/playstructs/structs-ai/tree/main/scripts) (`assess`, `power-budget`, `scout`, `job-status`, `watch-defense`, `check-drift`).
