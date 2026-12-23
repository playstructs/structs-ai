---
title: "Proofs waiting to be done (guild API)"
description: "Builds, mining and refining steps and raids that need a proof, from a guild's API: by player or guild, what each field means and when to trust it."
---

# Proofs waiting to be done

One list of every build, mining step, refining step and raid that still needs a proof. All of these need a [sign-in](auth.md).

| `GET` | Gives |
|---|---|
| `/api/work/player/{player_id}` | All of one player's, oldest first, no pages |
| `/api/work/guild/{guild_id}/page/{page}` | A guild's members, 100 a page |
| `/api/work/all/page/{page}` | Everyone's, 100 a page |
| `/api/work/count` | `count` |

`?limit=` does nothing here. A program can do the proof itself: [how](../../knowledge/mechanics/hashing.md).

## What a row holds

| Field | Holds |
|---|---|
| `category` | `BUILD`, `MINE`, `REFINE` or `RAID` |
| `object_id` | The struct. For a raid, the visiting fleet at the front |
| `target_id` | The same struct. For a raid, the planet |
| `player_id` | Who can submit it |
| `block_start` | The block the clock started. `"0"` means there is nothing to prove yet |
| `difficulty_target` | The struct type's difficulty. For a raid, the planet's shield |
| `location_type`, `location_id`, `planet_id` | Where it is. **Only in the one-player list** |

On v0.23.0, mining and refining clocks belong to the planet, so two rigs there share one. `block_start` and `difficulty_target` are text and can be larger than a JavaScript number holds.

## Before you act on it

- Check that [`meta`](README.md#snapshot-metadata) has `data_ready` true and the `work` model at the same height. **An answer that is not ready does not mean the work is gone.**
- On v0.24.0, take the challenge and first legal height from the chain's own [work queries](../../knowledge/mechanics/hashing.md).
- If you already sent a proof and do not know what became of it, [look up its hash](../../patterns/README.md#sending) before you send another.

## If you run the server

`view.work` reads `structs.api_work`, which is refreshed after every block. `structs.api_refresh_state` with `model = 'work'` says when. `structs.api_work_reconcile(false)` compares it with a full recount, and an hourly job repairs differences and logs them in `structs.api_work_drift`. A row that keeps coming back there means a refresh is being missed. Do not serve requests from `view.work_live`: it recounts everything.
