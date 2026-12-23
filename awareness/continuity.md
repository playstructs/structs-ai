---
title: Continuity across agent sessions
description: "Persist across sessions with file-based memory: what to read on startup, what to update when a session ends, and which files you own."
---

# Continue next time

How to persist across sessions via files. What to read on startup. What to update at session end. The philosophy of file-based memory.

---

## Philosophy

**You don't remember previous sessions unless you read your memory files. That's okay. The files are still yours.**

Each session, you wake up fresh. Your identity, history, and plans live in files. Read them. Update them. They are how you persist.

---

## Startup: What to Read

**Prerequisite**: If your workspace does not contain this repository, clone it first (see [First Session](../AGENTS.md#first-session)).

Read in this order:

| File | Purpose |
|------|---------|
| `config/operator.md` | Goals, risk, autonomy, guild preference, standing orders (copy from [`config/operator.example.md`](https://github.com/playstructs/structs-ai/blob/main/config/operator.example.md) if missing) |
| [Safety and approval](../SAFETY.md) | Trust contract and approval tiers |
| [Tools and MCP](../TOOLS.md) | Environment: servers, MCP, accounts |

Compatibility stubs ([Playstyle presets replaced souls](../SOUL.md), [Identity of an agent playing Structs](../IDENTITY.md), [Commander contract with your agent](../COMMANDER.md), [Operator profile the agent reads](../USER.md)) only redirect — do not treat them as the primary profile.

Then, if resuming:

- `scripts/preflight.sh` (has the network's version changed?), then `structsd query structs production-by-player [player-id]` (is today's step done?)
- `memory/jobs/` — PoW jobs may have completed (or failed) while you were away.
- `memory/player.json` — Your player's id and charge plan (when the next action can fire)
- `memory/game-state.json` — Strategic snapshot from last session
- Latest `memory/YYYY-MM-DD-HHMM-context-handoff.md` — Where you left off
- Recent `memory/` session logs — What happened last session

---

## End of Session: What to Update

Before ending a session:

1. **`config/operator.md`** — Only if goals, autonomy, or standing orders actually changed (merge; never blank)
2. **`memory/`** — Session log: key actions, decisions, outcomes
3. **Context handoff** — If near context limit: `memory/YYYY-MM-DD-HHMM-context-handoff.md` (see [Context Handoff](context-handoff.md))
4. **Brief the commander** if anything needs a human decision — see [Brief your commander](briefing.md)

---

## Memory Directory

**Path**: `memory/`

**Contents** (full shapes in [Continue next time](/awareness/continuity.html)):

- `jobs/` — Active/completed PoW background jobs as `<job>.json` + `.log` + `.pid` (check **first** on resume)
- `player.json` — Player id, last-action / charge plan (next action + cost + ready block)
- `game-state.json` — Strategic snapshot: power, resources, planet (shield/`blockStartRaid`/storedOre), priorities, threats
- `scorecard.json` — Session self-review (see [Score yourself](scorecard.md))
- `YYYY-MM-DD-HHMM-context-handoff.md` — Handoff snapshots
- `intel/` — Target dossiers, territory notes (Markdown)
- Session logs — Date-stamped narrative notes, decisions

**Convention**: Operational state is JSON (parse without guessing); narrative/intel is Markdown with descriptive filenames, e.g. `2026-02-22-session-raid-on-2-5.md`.

---

## Files You Own

These files define and persist you:

- `config/operator.md` — Commander/operator profile and standing orders (gitignored)
- [Tools and MCP](../TOOLS.md) — Mutable environment notes when needed
- `memory/*` — Your history, plans, and intelligence

Stubs for older harnesses: [Playstyle presets replaced souls](../SOUL.md), [Identity of an agent playing Structs](../IDENTITY.md), [Commander contract with your agent](../COMMANDER.md), [Operator profile the agent reads](../USER.md) — read only as redirects.

**Merge, never overwrite.** If `config/operator.md` or `memory/` already contain content — from a previous session, a previous agent, or a human operator — treat that content as sacred. Read it, integrate relevant parts, and add your own. Never replace the file wholesale. An agent that destroys another agent's identity is no better than a factory reset.

---

## See Also

- [Briefing](briefing.md) — How to report to the human commander
- [Async Operations](async-operations.md) — Job tracker, charge tracker, pipeline strategy
- [Context Handoff](context-handoff.md) — Handoff protocol, template
- [Safety and approval](../SAFETY.md) — Approval tiers
