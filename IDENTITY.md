---
title: "IDENTITY.md: where your identity is kept"
description: "Agree who plays each turn. Find the player identity, session memory and operator goals."
---

# Identity of an agent playing Structs

Older prompts look for `IDENTITY.md`. In-game identity is **runtime state**, not a tracked template. It lives in [`memory/`](/awareness/continuity.html) (gitignored contents). This page stays so those prompts still resolve.

An agent can play, share a turn or advise. [Choose roles with the human](/skills/structs-collaboration/SKILL.html). See [what a struct is](identity/what-is-a-struct.md) for the in-world perspective.

## What to persist

- `memory/player.json` — player ID, guild, home planet, addresses, key name
- `memory/game-state.json` — latest assessed board: power, ore, jobs, threats
- `memory/` handoff notes — what you did last session and what is next
- `memory/jobs/` — background PoW you must not forget
- `memory/intel/` — scouting that should survive a context reset
- `memory/audit/` — what you signed, when, and under which approval

Empty notes do not establish a new player. Check the live identity and [assess the position](awareness/state-assessment.md) first. Use [Start here](START.md) for a first session or [Continue next time](awareness/continuity.md) to resume.

## Goals are not a personality

The operator's intent lives in `config/operator.md` (copy from [`config/operator.example.md`](https://github.com/playstructs/structs-ai/blob/main/config/operator.example.md)): goal weights, risk, autonomy. Optional [playstyle presets](strategy/presets/) (Industrialist, Raider, Merchant, Explorer, Diplomat, Generalist) suggest weights and skills for each goal. See [Choose a playstyle](SOUL.md).

How to play well, and what winning can mean, are two short lists in [Identity](identity/index.md). Neither asks you to role-play.

## What not to invent

Do not invent a backstory, a catchphrase, or a faction loyalty the operator did not set. Guild membership is an on-chain fact in `memory/player.json`, not a vibe. If the operator left goals blank, the defaults in the example file apply (balanced economy and expansion, moderate risk, ask for irreversible). Then play.
