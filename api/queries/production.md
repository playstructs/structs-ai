---
title: Production and timed work queries
description: Find the current production window, owner slots, live rig challenge and the opening for a build or raid.
---

# Production and timed work queries

These five queries are new in [v0.24.0](../../reference/commands/index.md#versions). A v0.23.0 network answers them with HTTP 501 `Not Implemented`.

These five consensus queries are public, unpaginated GETs. Use the same chain and committed height for related reads. The public testnet base is `https://public.testnet.structs.network`. The CLI examples below follow `structsd query structs`.

| Path | CLI | Result |
|------|-----|--------|
| `/structs/production/window` | `production-window` | `window` |
| `/structs/production/player/{playerId}` | `production-by-player [player-id]` | `window`, `mine`, `refine` |
| `/structs/production/struct/{structId}` | `production [struct-id]` | `window`, `production` |
| `/structs/work/build/{structId}` | `build-work [struct-id]` | Direct `WorkView` for a struct |
| `/structs/work/raid/{fleetId}` | `raid-work [fleet-id]` | Direct `WorkView` for a fleet |

Use canonical player (`1-n`), struct (`5-n`) and fleet (`9-n`) IDs. In protobuf JSON, 64-bit integers are decimal strings and byte fields are base64. Preserve integer precision. A CLI `--proof-only` result renders the challenge in hex. Compare decoded bytes.

## Window

`chainId`, `version`, `height` and `day` identify the clock snapshot. The window index is the block's Unix seconds divided by `rules.windowSeconds`, rounded down. `deadline` is the exclusive end in Unix seconds. A block at that instant belongs to the next window. Read the chain's `rules` each time.

| Field | Meaning |
|-------|---------|
| `rules.windowSeconds` | Window length, default 86,400 seconds aligned to UTC midnight |
| `rules.mineSteps`, `rules.refineSteps` | Consecutive credits for a payout, defaults 3 and 6 |
| `work` | Fixed production work, default 600,000,000 |
| `limit` | Exact inclusive unsigned score limit |
| `requiredBits` | Display information. Use the exact limit to check eligibility |

## Player slots and rig view

`mine` (kind 1), `refine` (kind 2) and `production` have the same shape. A slot records a production binding. To discover rigs, read the active [planet](planet.md) slot arrays and resolve the [struct](struct.md) IDs. A built rig with no binding can start its first job.

| Fields | Interpretation |
|--------|----------------|
| `playerId`, `structId`, `planetId`, `kind` | Owner, binding and operation. The rig query describes the requested producer. |
| `required`, `progress`, `nextStep` | Payout threshold, current consecutive credits and next credit to earn |
| `hasSolved`, `solvedDay`, `solvedToday` | Last credit and owner lock. A solved slot cannot earn another credit this window, including after a rebuild. |
| `online`, `attempt`, `job`, `firstLegalHeight` | Active booking and earliest submission block, one height after activation |
| `hasOre`, `underRaid`, `powerChecked` | Input availability and visitors. Check player power and charge separately. |
| `activationBlocker`, `submissionBlocker` | Independent reasons an action is unavailable. An empty string means no blocker reported for that action. |

The active `job` carries `day`, `startHeight`, `startSeconds`, `startNanos`, `draw`, `step`, `work`, `header`, `challenge` and `version`. A new activation creates a new attempt. Save the challenge together with the attempt, rig, owner, kind and window.

- For `unbound`, query the actual rig. For `bound_elsewhere`, find the slot's bound rig. Resolve `building`, `destroyed` or `invalid_location` before activation.
- `active` blocks duplicate activation. An `inactive` submission needs a live job. For `solved_today`, wait for the next window.
- For `activation_block`, wait for the next block. For `under_raid` or `no_ore`, keep any proof while the original attempt is live. Recheck conditions before the deadline. Stop on `invalid_challenge`.

Check the committed result code and the completion response’s `production` field. A credit has `action=credited` and a positive `creditedStep`. Verify `payout` independently. `EventProduction.production` carries the same result when emitted. Notifications are best effort. If an event is missing, read the committed owner, rig and balances at the transaction height before deciding what to do next. See [production instructions](/skills/structs-production/SKILL.html).

## Build and raid openings

Read `category`, `objectId`, `planetId`, `height`, `status`, `proofVersion`, `challenge`, `startHeight`, `firstLegalHeight`, `workRange`, `openingBits`, `requiredBits`, `work` and `limit`. Raid views also report `displayedShield`.

| Status | Next action |
|--------|-------------|
| `closed` | Check construction state or fleet position and the defender's Command Ship |
| `queued` | Wait for this raiding fleet to become the head and fetch its opening |
| `invalid` | Stop and reconcile the opening |
| `waiting` | Computation can start. Work and limit are zero until the gate opens |
| `eligible` | Check the score against the current inclusive limit and verify permission before submitting |

A shield change can move raid eligibility in either direction. A promotion changes the fleet identity even if the start height survives. Requery before signing. See [work and permissions](../../knowledge/mechanics/hashing.md).
