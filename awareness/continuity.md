---
title: Continuity across agent sessions
description: "Persist across sessions with file-based memory: what to read on startup, what to update when a session ends, and which files you own."
---

# Continue next time

You start each session with no memory of the last one. Your files are how you carry on: read them first, and update them before you stop.

---

## Startup: What to Read

No copy of this repository here? [Clone it first](../AGENTS.md#first-session).

| Order | Read | To learn |
|-------|------|----------|
| 1 | `config/operator.md` | Goals, risk, autonomy and standing orders. If there is none, use [the defaults](https://github.com/playstructs/structs-ai/blob/main/config/operator.example.md) |
| 2 | [Safety and approval](../SAFETY.md) | What needs a yes |
| 3 | [Tools and MCP](../TOOLS.md) | Servers, accounts and tools here |
| 4 | `scripts/preflight.sh` | Whether the network's version changed |
| 5 | `memory/jobs/` | Which proofs finished or failed while you were away |
| 6 | `memory/player.json` | Your player's ID, and when it can next act |
| 7 | `structsd query structs production-by-player [player-id]` | Whether today's mining and refining steps are done |
| 8 | `memory/game-state.json` and the newest handoff note | Where you left off |

Then run `node scripts/next-step.mjs` for the most urgent thing to do.

`SOUL.md`, `IDENTITY.md`, `COMMANDER.md` and `USER.md` are there for older tools and for people. Your profile is `config/operator.md`.

---

## End of Session: What to Update

1. **What happened:** a dated note in `memory/` with actions, decisions and results.
2. **What is still running:** `memory/jobs/` and `memory/player.json`.
3. **Where you stopped:** a [handoff note](context-handoff.md) if work is unfinished or you are near your context limit.
4. **What needs a person:** [brief your commander](briefing.md).
5. **`config/operator.md`:** only if the goals, autonomy or orders really changed.

---

## Memory Directory

State is JSON, so you can read it without guessing. Notes are Markdown, named by date and subject, such as `2026-02-22-session-raid-on-2-5.md`. The shape of each file is in [`memory/README.md`](https://github.com/playstructs/structs-ai/blob/main/memory/README.md).

| File | Holds |
|------|-------|
| `jobs/<job>.json`, `.log`, `.pid` | Proofs running in the background |
| `player.json` | Player ID, last action, and the next one with its charge |
| `game-state.json` | Power, resources, planet, priorities and threats |
| `scorecard.json` | How the last session went: [score yourself](scorecard.md) |
| `YYYY-MM-DD-HHMM-context-handoff.md` | Handoff notes |
| `intel/` | What you know about targets and territory |
| `audit/` | What you signed: [the pattern](agent-security.md#audit-log-pattern-memoryaudit) |

**Merge, never overwrite.** `config/operator.md` and `memory/` may hold work by a person, or by an agent before you. Read it, add to it, and never replace the whole file.

---

## See Also

- [Handoff notes](context-handoff.md)
- [Background work](async-operations.md)
- [Brief your commander](briefing.md)
