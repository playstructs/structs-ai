---
title: Async operations and background PoW
description: "Prepare work in the background, track job identity, serialize signing and resume safely after a disconnect."
---

# Async operations and background PoW

**Purpose**: How to manage proof-of-work as background operations. The pipeline pattern. Job tracking. Multi-player orchestration.

---

## The Pipeline Pattern

Separate computation, signing, inclusion and payout. A local result can survive an interruption if the chain still reports the same job. Use the [work queries](../api/queries/production.md) at a committed height.

| Task | Start here | Recheck before submission |
|---|---|---|
| Construction | `build-work` for the pending struct | Current challenge, first legal height, eligible status and limit |
| Raid | `raid-work` for the visiting fleet | Front position, vulnerability, live shield and challenge |
| Extraction or refining | `production-window` and `production-by-player`, then `production` for the rig | Activation confirmed, same job and attempt, first legal height reached, deadline ahead, Ore and power available, no visiting fleet |
| Sale | `fleet-depot-sell-work` for the hull | Reference window, condition, ownership, price floor and current quote |

A completed Extractor or Refinery starts offline. Activate each when supplied. A successful step takes it offline again. Check `solvedToday` before dispatching. A player can earn one credit per operation per window. Rebuilding cannot bypass this limit.

## Transaction Sequencing

Use `--proof-only` for a local worker. No signing flags are needed. For a worker that can submit, get approval for the eventual transaction before starting it. Keep one broadcast outstanding per signing account. Confirm the committed transaction and result before obtaining the next sequence.

## Background PoW Management

After a confirmed activation, capture a local mining result in a private directory. Use a distinct job name per rig and attempt. This example uses rig `5-31` and attempt 4.

```sh
mkdir -p memory/jobs
nohup structsd tx structs struct-ore-mine-compute --proof-only -- 5-31 > memory/jobs/mine-5-31-4.log 2>&1 &
echo $! > memory/jobs/mine-5-31-4.pid
```

## Job Tracker

Keep the chain ID, player, operation, target, opening or attempt, challenge, eligibility, deadline and expected effect with each job. For a broadcast, add its hash. For a confirmed receipt, record the height, result, credited step and payout. Keep signed payloads and proof output private.

## Reconnecting to a Long Job

1. **Process running.** Confirm the process identity and compare the saved job with current state. Avoid launching a second worker for that attempt.
2. **Local result.** Confirm the challenge and limits. A visiting fleet blocks both production submissions. Keep valid work while blocked and check the deadline again when clear.
3. **Broadcast observed or uncertain.** Reconcile the original hash and committed state before considering any retry. A stopped process cannot cancel a send.
4. **Committed.** Check the result and resulting state. A mining or refining credit can have `payout=false`. Record progress and the next window. On failure, read the [error](../play/errors.md) and the live job before deciding whether a proof remains useful.

See [approval rules](../SAFETY.md) before changing a price bound, destination or signing policy.

## Charge Tracker

Charge is a single **per-player** bar (`charge = CurrentBlockHeight − lastAction`), shared across all your structs — not a per-struct value. Live JSON usually exposes `gridAttributes.lastAction`; **if the key is missing, treat it as 0 (full charge)** (`omitempty`). Track the player's last action block and the cost of the next planned action to know when it can fire:

```markdown
# Player Charge Status

Player: 1-1
Last action block: 23000   (charge = currentBlock - 23000, regenerates 1/block; missing lastAction ⇒ 0)

| Next planned action | Charge Needed | Ready Block |
|---------------------|---------------|-------------|
| activate struct     | 2             | 23002 |
| build initiate      | 1             | 23001 |
| Battleship primary  | 5             | 23005 |
```

At ~6 sec/block, most charge costs are trivial (build-initiate and trash cost 1, activate 2). The real constraint is the ante: **one charge-consuming message per player per block** (`2021`), so a batch of initiates lands one per block — about 6 seconds apart — however much charge you hold. Each action also resets the shared bar, so space activates by their cost.

---

## The Async Game Loop

Modified from the standard [game loop](game-loop.md):

```
Check Jobs → Assess → Plan → Initiate → Dispatch → Verify → Update Memory → Repeat
```

### 0. Check Jobs

Before anything else, check all background terminals for completed PoW. Mark completions in job tracker. Proceed with post-completion actions (activate struct, start next operation).

### 1. Assess

Standard state assessment. Power, resources, threats, opportunities.

### 2. Plan

Decide actions. **Think in pipelines**: what should I initiate now so it's ready later?

### 3. Initiate

Check the live job before dispatch. Allow one charge action per player per block. Confirm activation before starting a production worker.

### 4. Dispatch

Prepare local work, record job identity and check the current submission gate. Keep signed submissions in sequence.

### 5. Verify

Query game state for completed actions. Confirm structs built, ore mined, etc.

### 6. Update Memory

Write job tracker, charge tracker, game state. This is what your next session (or next loop tick) will read first.

---

## Multi-Player Orchestration

An agent can control multiple players simultaneously, dramatically increasing throughput.

### Workspace Structure

```
workspace/
├── SOUL.md                    # Shared identity framework
├── AGENTS.md                  # Shared reference
├── players/
│   ├── alpha/
│   │   ├── IDENTITY.md        # Player-specific identity
│   │   ├── TOOLS.md           # Player-specific config (address, servers)
│   │   └── memory/
│   │       ├── jobs/          # Player-specific job records (.json/.log/.pid)
│   │       ├── player.json    # lastActionBlock + per-player charge plan
│   │       └── game-state.json
│   ├── beta/
│   │   ├── IDENTITY.md
│   │   ├── TOOLS.md
│   │   └── memory/
│   └── gamma/
│       └── ...
├── shared/
│   ├── intel/                 # Shared reconnaissance
│   ├── strategy.md            # Coordinated strategy
│   └── comms.md               # Inter-player coordination log
└── knowledge/                 # Shared game knowledge
```

### Coordination Patterns

**Coordinated production**. Keep each player’s production slots, Ore and streaks separate. A second player can cover defense while the first completes work.

**Shared defense**: Players in the same guild share power infrastructure. One player builds PDC while another builds Ore Bunker. Cover each other's weaknesses.

**Scouting rotation**: One player scouts while others execute. Rotate the scout role each cycle.

**Raid coordination**: One player moves fleet for raid, another defends home. Time raid compute to complete when defense is strongest.

### Per-Player Loop

When controlling multiple players, run the game loop for each player in round-robin:

1. Check all players' job statuses
2. For each player: assess, plan, initiate, dispatch
3. Update all memory files
4. Move to next loop tick

Prioritize the player with the most urgent pending action (completed PoW, exposed ore, incoming threat).

---

## Strategic Timing Insight

Begin a Refinery streak as soon as there is stored Ore and the current slot is eligible. Keep the fleet home and the Command Ship online. A missed window breaks the streak. If Ore is stolen, recheck the original attempt when Ore becomes available before the deadline.

## See Also

- [Game Loop](game-loop.md) — The standard loop this extends
- [Context Handoff](context-handoff.md) — Persisting job state across sessions
- [Continuity](continuity.md) — Memory file management
- [Hashing](../knowledge/mechanics/hashing.md) — Canonical proof-of-work reference: hash types, input format, algorithm, difficulty decay, hash permissions
- [Building Mechanics](../knowledge/mechanics/building.md) — PoW formula, difficulty table
- [Resources](../knowledge/mechanics/resources.md) — Ore vulnerability window
- [Tempo](../playbooks/meta/tempo.md) — Strategic timing
