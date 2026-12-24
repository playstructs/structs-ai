---
title: "Work and daily production (guild API)"
description: "Find active jobs, read daily mining and refining progress, and check a challenge, deadline and first legal height before submitting a proof."
find: production, work, mining, refining, progress_reset, run_complete, proof, deadline
---

# Work and daily production

Use the production list to decide **whether a rig needs a step**. Use the work list to find **an open challenge**. Both require [sign-in](auth.md). Check [snapshot metadata](README.md#snapshot-metadata) and the `work` model. If `data_ready` is false, an empty list cannot tell you whether a job has ended.

| `GET` | What comes back in `data` |
|---|---|
| `/api/production/player/{player_id}` | One row per surviving Extractor or Refinery, including idle rigs |
| `/api/work/player/{player_id}` | Jobs with a challenge, ordered by start block and object ID |
| `/api/work/guild/{guild_id}/page/{page}` | Summary rows for guild members |
| `/api/work/all/page/{page}` | Summary rows across the network |
| `/api/work/count` | Count from the summary view |

The player routes have no pages. The summary pages hold 100 rows and ignore `?limit=`. They expose `object_id`, `player_id`, `target_id`, `category`, `block_start` and `difficulty_target`. Their count can differ from the number of challenges a worker can use.

## Daily production

Each row names the `struct_id`, `player_id`, `planet_id` and `category` (`MINE` or `REFINE`). The chain's [player slots](../queries/production.md#player-slots-and-rig-view) can be unbound. The guild list omits unbound slots and destroyed rigs.

| Field | How to read it |
|---|---|
| `solved_today`, `online` | Check today's credit before activating. A credited rig can be offline |
| `required`, `progress`, `next_step` | Length of the run, credited steps and next step |
| `activation_blocker`, `submission_blocker` | Why the rig cannot start or its proof cannot land |
| `deadline`, `work` | End of the window in Unix seconds and work required, both decimal strings |
| `run_complete` | This rig owns the slot, solved today and finished the run with progress back at zero |
| `progress_reset` | The run lapsed. The server checks the rig's status in the lifecycle log and the absence of a payout credit on the last solved day |

**Zero progress alone is ambiguous.** A replacement rig can inherit the player's solved day without inheriting the streak. Check the two flags and the [ledger](ledger.md) before announcing a payout or a missed day.

## Player work

A row names `object_id`, `player_id`, `target_id`, `location_type`, `location_id` and `planet_id`. For a raid the object is the fleet and the target is the planet. Builds and production target the struct itself. Queued or closed raids without a challenge are absent.

- Read `category`, `proof_version`, `challenge` (hex), `status`, `block_start`, `score_limit` and `first_legal_height`. Preserve numeric strings exactly. A challenge can exist before submission is legal.
- `BUILD` and `RAID` use `work_range`. For `MINE` and `REFINE`, read `step`, `deadline` and `submission_blocker`. An active job can be blocked even after the first legal height.
- Read the [chain work or production query](../queries/production.md) for the current attempt, challenge and eligibility. Confirm the job still matches before signing. If you sent a result, [check its hash](../../patterns/README.md#sending) before retrying.

## If you run the server

The player routes read `view.production` and `view.work_v024`. The summary routes read `view.work`. Check the indexed height, production clock and work refresh height together. See [database queries](../../examples/database/query-examples.md).
