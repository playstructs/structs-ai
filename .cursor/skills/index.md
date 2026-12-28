---
title: "Skills: procedures for playing"
description: Decision-first, CLI-grounded procedures for playing Structs. Each skill states when to use it, what it decides, and the exact commands to run.
permalink: /skills/
redirect_from:
  - /.cursor/skills
  - /.cursor/skills/
---

# Skills: procedures for playing

**Choose one decision for this turn.** Check the player, live state and authority first. Give the human a meaningful choice. After either partner acts, verify the result and say who moves next.

| What the player wants | Start here | Stop when |
|---|---|---|
| “Teach me, I'll sign.” | [Play together](/skills/structs-collaboration/SKILL.html) → [first session](/skills/play-structs/SKILL.html) | A human choice or signature is due |
| “I'm back. Save my streak.” | [Resume](https://structs.ai/back/) → [production](/skills/structs-production/SKILL.html) | A receipt, job or player ID is uncertain |
| “Keep us online.” | [Energy](/skills/structs-energy/SKILL.html) → [market](/skills/structs-commerce/SKILL.html) | The fix would sacrifice work or exceed the budget |
| “Should we join?” | [Guild](/skills/structs-guild/SKILL.html) → [power](/skills/structs-energy/SKILL.html) | Stake, rank access or a station share would change unexpectedly |
| “Watch for an attack.” | [Intel](/skills/structs-intel/SKILL.html) → [combat](/skills/structs-combat/SKILL.html) | Evidence is stale or action needs approval |
| “Run a team.” | [Replicants](/skills/structs-replicants/SKILL.html) → [permissions](/skills/structs-permissions/SKILL.html) | A player or Order could act outside the agreement |

Read [conventions](/skills/conventions.html) and [Safety](https://structs.ai/SAFETY) before signing. For longer plans see [Playbooks](https://structs.ai/playbooks/).

## Core loop

The skills you use every session. Master these first.

| Skill | Level | What It Does |
|-------|-------|--------------|
| [structs-collaboration](/skills/structs-collaboration/SKILL.html) | entry | Human and agent roles, one shared turn, stop and handback |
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
| [structs-commerce](/skills/structs-commerce/SKILL.html) | advanced | Providers, agreements, reactor staking, guild Central Bank, transfers |
| [structs-guild](/skills/structs-guild/SKILL.html) | core | Choosing/joining a guild, ranks, membership, UGC moderation, banking |
| [structs-replicants](/skills/structs-replicants/SKILL.html) | advanced | Team exercise, player scope and Desktop Orders |
| [structs-permissions](/skills/structs-permissions/SKILL.html) | advanced | Permissions, multi-address management, delegate agents |
| [structs-intel](/skills/structs-intel/SKILL.html) | advanced | Scouting players/planets/guilds; persisting intel to memory |

## Advanced infrastructure

| Skill | Level | What It Does |
|-------|-------|--------------|
| [structsd-install](/skills/structsd-install/SKILL.html) | entry | Install/update the `structsd` binary |
| [structs-streaming](/skills/structs-streaming/SKILL.html) | advanced | Real-time GRASS/NATS events for automation |
| [structs-ui](/skills/structs-ui/SKILL.html) | advanced | Building interfaces and clients: SUI design system, signing, proof-of-work, GRASS |
| [structs-guild-stack](/skills/structs-guild-stack/SKILL.html) | advanced | Local node + PostgreSQL for sub-second game-state reads |

## Read or install

Published Markdown is for reading. In a checkout, `skills/` mirrors `.cursor/skills/` as ordinary files. For loaders that require minimal frontmatter, [export a portable copy](https://structs.ai/OPENCLAW#portable-skills).

## Tooling

Read-only helper scripts that turn multi-step queries into one-line decisions live in [`scripts/`](https://github.com/playstructs/structs-ai/tree/main/scripts) (`assess`, `power-budget`, `scout`, `job-status`, `watch-defense`, `check-drift`).
