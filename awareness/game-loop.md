---
title: "Game loop: assess, plan, verify"
description: "The continuous decision cycle: check jobs, assess, plan, initiate, dispatch, verify, repeat. How to hold tempo and balance reaction against initiative."
---

# Game loop

The continuous decision cycle. How to maintain tempo. Balancing reactive and proactive play.

---

## The Loop

```
Check Jobs → Assess → Plan → Initiate → Dispatch → Verify → Update Memory → Repeat
```

Each full cycle is one "tick" of the game loop. PoW operations run as background jobs between ticks.

---

## Single Tick Anatomy

### 0. Check Jobs

Before anything else, check all background PoW terminals (or run `scripts/job-status.sh`). Update the affected `memory/jobs/<job>.json`. On completion: activate structs, start next operations, refresh `memory/player.json`'s charge plan. This is the highest-priority step — completed PoW means new capabilities or exposed resources.

See [Async Operations](async-operations.md) for background job management.

### 1. Assess

- Run [State Assessment](state-assessment.md) — Survival, resources, power, military, diplomacy, expansion
- Run [Threat Detection](threat-detection.md) — Fleet movements, ore exposure, power instability, hostile activity
- Run [Opportunity Identification](opportunity-identification.md) — Undefended planets, agreements, weakened opponents

**Tools**: `structs_dashboard` (fast self-snapshot), `structs_intel` (any entity via `query`, plus scout, valid targets, simulate, forecasts), `structs_events` (activity feed)

### 2. Plan

- Apply [Priority Framework](priority-framework.md) — Highest unmet tier wins
- **Think in pipelines**: what should I initiate now so it's ready later?
- Pick actions and also identify future actions whose age clocks should start now
- Validate: `structs_action` runs preflight checks before executing; `structs_intel` simulates outcomes and forecasts power as needed

### 3. Initiate

- Start every build you have power and slots for, one per block. They are free, and a build or raid proof gets easier as it ages
- Activate each rig that has no step yet today. The work is the same all day, so do it early. (On v0.23.0 it gets easier with age instead)

### 4. Dispatch

- Launch proof workers in the background ([when to start each one](async-operations.md))
- Record new jobs in `memory/jobs/<job>.json`
- Execute non-PoW actions (activate, attack, move fleet, set defense)

### 5. Verify

- Query game state after actions
- Confirm: struct built, ore refined, attack landed, fleet moved
- **Rule**: Transaction broadcast ≠ success. Always verify.

### 6. Update Memory

- Update `memory/jobs/<job>.json` for new and completed jobs
- Update `memory/player.json` (lastActionBlock + charge plan for your next action)
- Update `memory/game-state.json` with the strategic picture
- At session end, write `memory/scorecard.json` (see [Score yourself](scorecard.md))

### 7. Repeat

- Loop. Tempo depends on context (see below).

---

## Tempo

| Mode | Loop Frequency | When |
|------|----------------|------|
| **Crisis** | Every 30-60 sec | Under attack, power critical, ore exposed |
| **Active** | Every 2-5 min | Builds completing, initiating new actions |
| **Pipeline** | Every 10-30 min | Managing background PoW, scouting, planning |
| **Idle** | At least once every UTC day | Today's steps are done and builds are waiting |

**Pipeline mode is not idle.** When PoW is running in background, use the time for reconnaissance, strategic planning, guild coordination, or managing other players. The player with the most age clocks ticking simultaneously has the best tempo.

---

## Reactive vs Proactive

### Reactive (Respond to Events)

- Raid detected → Defend or retreat
- Power critical → Deactivate or add capacity
- Ore exposed → Fleet home, Command Ship online, then refine
- Fleet arrived → Assess intent, respond

**Trigger**: [Threat Detection](threat-detection.md) signals, streaming events, state changes.

### Proactive (Pursue Strategy)

- Build next struct in plan
- Explore when planet empty
- Scan for raid targets
- Open energy agreement
- Guild diplomacy

**Trigger**: [Priority Framework](priority-framework.md) Expansion/Dominance tier, planned sequence.

### Balance

- Survival and Security are mostly reactive
- Economy, Expansion, Dominance are mostly proactive
- Each tick: Check reactive first, then proactive if clear

---

## Context Limits

When approaching context limits, use [Context Handoff](context-handoff.md). Save state, hand off, resume in fresh session.

---

## See Also

- [State Assessment](state-assessment.md) — Assess step
- [Priority Framework](priority-framework.md) — Plan step
- [Async Operations](async-operations.md) — Background PoW, job tracking, pipeline strategy
- [Context Handoff](context-handoff.md) — Session boundaries
- [Continuity](continuity.md) — Cross-session persistence
