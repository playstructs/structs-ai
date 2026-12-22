# Memory

Your persistent state across sessions: operational state (machine-readable JSON), background-job tracking, intelligence, and narrative handoffs.

This directory is yours. Files here persist across sessions. See [`awareness/continuity.md`](../awareness/continuity.md) for the startup/shutdown protocol and [`awareness/context-handoff.md`](../awareness/context-handoff.md) for the handoff template.

---

## Why some files are JSON

Operational state that scripts and agents read every tick is stored as **JSON** so it can be parsed without guessing. Narrative (session logs, intel dossiers, handoffs) stays **Markdown**. The charge model is baked into the shapes below: charge is a **per-player** bar (`CurrentBlockHeight - lastActionBlock`), never per-struct — see [`conventions.md`](/skills/conventions.html#charge-is-per-player-not-per-struct).

---

## Files and shapes

### `player.json` — who you are and your charge plan

```json
{
  "playerId": "1-42",
  "primaryAddress": "structs1...",
  "keyName": "main",
  "guildId": "0-3",
  "lastActionBlock": 1284530,
  "chargePlan": {
    "nextAction": "battleship primary attack",
    "chargeCost": 5,
    "readyBlock": 1284535
  },
  "updatedBlock": 1284530
}
```

`charge` is not stored (it is always `currentBlock - lastActionBlock`); store `lastActionBlock` and the planned next action's cost instead. `readyBlock = lastActionBlock + chargeCost`.

### `game-state.json` — strategic snapshot

```json
{
  "asOfBlock": 1284530,
  "planetId": "2-117",
  "fleetId": "9-42",
  "power": { "capacity": 250000, "load": 180000, "online": true },
  "resources": { "alphaMatter": 14, "storedOre": 0 },
  "planet": { "currentOre": 3, "shield": 125, "blockStartRaid": 0, "raidInProgress": false },
  "priorities": ["refine ore 9-12", "build 2nd OSG", "scout 1-90"],
  "threats": ["1-90 fleet seen adjacent"]
}
```

### `jobs/` — background proof-of-work jobs

Use separate `.pid`, `.log` and `.json` files per attempt. The [job tracker](../awareness/async-operations.md#job-tracker) separates local work, uncertain submission, committed credit and payout. Example local record before broadcast:

```json
{
  "job": "mine-5-31-4",
  "type": "mine",
  "playerId": "1-7",
  "structId": "5-31",
  "attempt": "4",
  "status": "proof-only",
  "txhash": null,
  "creditedStep": null,
  "payout": null
}
```

Save the exact window, challenge and deadline from the query alongside this record. Keep uint64 values exact. On reconnect check the original attempt before authorizing a broadcast.

### `scorecard.json` — self-review (see [`awareness/scorecard.md`](../awareness/scorecard.md))

Written at session end to measure whether you are excelling. Template lives in the scorecard awareness doc.

### Narrative (Markdown, not JSON)

- `YYYY-MM-DD-HHMM-context-handoff.md` — handoff snapshots (template in context-handoff.md)
- `YYYY-MM-DD-*.md` — session logs: key actions, decisions, outcomes
- `intel/` — target dossiers and territory notes (see [`structs-intel`](/skills/structs-intel/SKILL.html) and `intel/README.md`)
- `charge-tracker.md` — optional human-readable view of `player.json`'s charge plan (per-player)

---

## On resume, read in this order

1. `jobs/` — **first.** PoW may have completed (or failed) while you were away.
2. `player.json` and `game-state.json` — your operational state.
3. Latest `*-context-handoff.md` — where you left off.
4. `intel/` — standing intelligence.
