---
title: Context handoff when memory runs low
description: "How to save game state before your context window runs out: when to warn, what the handoff file holds, and how a fresh session resumes cleanly."
---

# Context handoff when memory runs low

**Version**: 1.0.0  
**Purpose**: Protocol for managing context window limits during game sessions. When to warn, when to save, how to resume.

---

## When to Hand Off

| Context Usage | Action |
|---------------|--------|
| < 80% | Continue normally |
| ≥ 80% | **Warn**. Prepare handoff. |
| ≥ 90% | **Save handoff state immediately.** Reduce new context. |
| Near limit | **Save and stop.** Resume in fresh session. |

---

## Handoff File Template

Save to: `memory/YYYY-MM-DD-HHMM-context-handoff.md`

```markdown
# Context Handoff — YYYY-MM-DD HH:MM

## Objective
[Primary goal for this session. What were you trying to achieve?]

## Completed
[What you finished. Actions taken, structs built, raids done, etc.]

## Pending
[What remains. Next build, next raid, next exploration, etc.]

## Resume Command
[Exact instruction for fresh session to continue]
Example: "Resume Structs session. Read memory/2026-02-22-1430-context-handoff.md. Continue with: build Ore Refinery on planet 2-1, then refine stored ore."

## Blockers
[What's blocking progress. Waiting for build? Need resources? Under attack?]

## Current Game State Snapshot
- Player ID: 
- Planet ID: 
- Power: capacity / load / available
- Alpha Matter: 
- Stored Ore: 
- Fleet: onStation / away
- Guild: 
- Next planned action:

## Active PoW Jobs
[Summarize memory/jobs/*.json — which jobs are running, their PIDs/terminals, estimated completion block]

## Pending Initiations
[For each pending action record job identity, eligibility, current blocker, deadline and any outstanding transaction.]

## Charge Status
[Per-player charge bar: `charge = blockHeight − lastAction`; a **missing** `lastAction` means 0 → full charge. Note charge needed for the next planned action and ready block.]
```

---

## Saving Handoff State

1. Create `memory/` directory if it doesn't exist
2. Fill template with current state (use `structs_dashboard` for your snapshot, `structs_intel` for specific entities, etc.)
3. **Update `memory/jobs/<job>.json`** for all running PoW jobs (PID, status, expected ready block)
4. Write clear resume command
5. Optionally: append to session log in `memory/`

---

## Resume Instructions (Fresh Session)

When resuming:

1. Read `memory/YYYY-MM-DD-HHMM-context-handoff.md`
2. Read [Continuity](continuity.md) startup files: `config/operator.md`, `SAFETY.md`, `TOOLS.md`
3. **Verify long-running compute jobs first.** Before assessing strategy, run the four-state flow in [Async Operations § Reconnecting to a Long Job](async-operations.md#reconnecting-to-a-long-job) on every entry in `memory/jobs/`. A job marked "running" in the handoff may have died, completed, or silently failed in the gap between sessions.
4. Run [State Assessment](state-assessment.md) to refresh game state (handoff may be stale)
5. Execute resume command or adapt if state changed
6. Continue [Game Loop](game-loop.md)

---

## Stale Handoff

Handoff files are snapshots. Game state may have changed. Always re-query before acting on old data.

---

## See Also

- [Continuity](continuity.md) — What to read on startup, memory directory
- [Async Operations](async-operations.md) — Job tracker, charge tracker templates
- [Game Loop](game-loop.md) — Loop that may trigger handoff
- [State Assessment](state-assessment.md) — Refresh state on resume
