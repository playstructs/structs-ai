---
title: Client work and proof-of-work
description: Use consensus work queries to track build, raid and production jobs and reconcile their signed completions.
---

# Work and proof-of-work

A worker prepares a proof for one live job. A signer authorizes one transaction. A committed receipt establishes the outcome. Keep those three records separate so a restart cannot turn a completed job into a duplicate submission.

## Discover work

Read [production and timed work queries](../../api/queries/production.md) from a synchronized node. Tag each read with its chain and height. A stale response must never overwrite a newer one.

| Job | Source | Required identity |
|-----|--------|-------------------|
| Build | `build-work` | Chain, struct, start height, version, challenge |
| Raid | `raid-work` | Chain, fleet, planet, start height, version, challenge |
| Production | `production` for the actual rig | Chain, player, kind, rig, planet, day, attempt, step, version, challenge |

Discover rigs through the active planet's slot arrays. The player's `mine` and `refine` bindings can be empty even when both rigs exist. Compare the requested identity with the answer before starting work.

## Reading work in the browser

The Guild API exposes two views. Both require a ready `work` model and the requested
player in every row. Queued and closed raids have no challenge and are omitted from the player work list. Keep each list's own [snapshot metadata](state-and-data.md#snapshot-metadata-and-readiness).

| Read | What to use it for |
|---|---|
| `GET /api/work/player/{player_id}` | Live `BUILD`, `RAID`, `MINE` and `REFINE` jobs. Check `object_id`, the raid's `target_id`, `proof_version` (1), `challenge`, `block_start` and `first_legal_height`. Timed jobs supply `work_range`. Daily jobs supply `score_limit`, `deadline` and any `submission_blocker`. |
| `GET /api/production/player/{player_id}` | Daily progress for a rig even when it has no active work. Check `online`, `solved_today`, `progress`, `required`, `activation_blocker`, `submission_blocker` and `deadline`. |

`progress` returns to zero on payout. When `run_complete` is true, show all
`required` steps through the reset. `progress_reset` identifies a lapsed run.
These flags belong to the rig that earned the progress. A replacement can share
the day's lock without earning the retired rig's credit.

## The hash

Use the chain-supplied version 1 challenge. Decode the protobuf JSON bytes from base64, preserve 64-bit quantities as exact integers and use the inclusive unsigned limit. The [work contract](../../knowledge/mechanics/hashing.md#the-algorithm) documents the proof and nonce encodings. CLI `--proof-only` returns a hex challenge, proof and decimal nonce without signing a completion. The Guild API work row already has a 64-character lowercase hex challenge. Compare decoded bytes across clients.

The browser's `TaskManager` runs at most five tasks concurrently. Its worker
uses protocol `work-v024-1`, hashes in batches of 65,536 and reports checkpoints
every 1,048,576 iterations. It keeps the best nonce for the same challenge as
the rules change. A worker message must match the current version and revision.
Spectating a raid never starts work for its participants.

## The worker loop

### Build and raid

1. For `waiting`, save the opening and its first legal height. The challenge can be used for computation while the work and limit are zero.
2. Refresh on committed heights, including quiet blocks. Age alone can open the gate. Check both `eligible` and the current limit before submitting.
3. Keep a candidate across a target change if it belongs to the same opening. A shield change can tighten or loosen the limit. A fleet promotion changes the identity even when the clock survives.
4. Stop on `closed`, `invalid` or `queued`. Invalidate the candidate if its challenge or binding changes.

The browser begins searching at 40 required bits or fewer. The submission
gate opens at 31 or fewer. The CLI's optional timed helper flag `-D` controls
when computation begins. Neither choice changes consensus eligibility.

### Production

Check available power and charge separately. Activate the producer only if its slot allows it and it has input Ore. Wait for the committed job and record `window.deadline`. The work stays fixed. A submission may land from `firstLegalHeight` until immediately before the exclusive deadline. A visiting fleet blocks submission and leaves computation available. Keep a saved proof through a temporary blockade or loss of Ore only for the same live attempt.

Recheck the owner lock, job and input before sending. A credit takes the rig offline. On the next window, check the streak and activate again. Deactivation, destruction, expiry and replacement can end the job while a worker is still running. Discard late replies whose identity differs from the current job.

The client uses `consensus.updated_at` for the block clock. Compare its Unix
milliseconds with `deadline` in seconds multiplied by 1,000. The display uses
`getChainTime()` to estimate elapsed time between blocks. Only
`currentBlockTime` establishes that a deadline has passed. At the UTC day boundary
`ProductionManager` refreshes rigs and player load even when no status event
arrives. It also checks progress every 40 blocks, on reconnect, focus, online
and when tasks need reconciliation.

### Fleet Depot sales

`SigningClientManager.proveFleetDepotSale(structId, signal)` reads native
`FleetDepotSellWork`, checks the seller, ship and reference block, and runs a
dedicated worker. There is no indexed sale job to restore. Signing out stops it.
Keep `referenceHeight`, `expiresAt`, `proof` and `nonce`. Execution must land from
the block after the reference through `expiresAt` inclusive. The proof binds
the hull and seller. Approve the depot, denom and minimum total separately
when [selling the ship](../../knowledge/mechanics/fleet-depot.md#sell-one-ship).

## Restoring after a reload

| Last durable state | Resume action |
|--------------------|---------------|
| Computing | Reload live work, compare identities and resume only a matching job |
| Proof prepared | Check the current blocker, limit and height or deadline before requesting approval |
| Broadcast or uncertain result | Reconcile the transaction hash, account sequence and current state before any retry |
| Committed failure | Inspect the reason and refresh the job before choosing whether to retry |
| Committed success | Confirm the expected effect, including any production credit and payout |

A refused completion can leave a useful proof. `TaskManager` requires a work
snapshot **newer than the last attempt**, including a refusal before broadcast.
It checks the challenge, current score limit and submission blockers again.
The retry delay doubles from one block to a maximum of 20, measured from the
attempt and reconstructed from saved transactions. A matching pending or
uncertain submission keeps its observer. It must settle before another send.

## Completion

Serialize broadcasts per signing account. For a completed build, verify Built, health and effective power. A producer finishes offline. For a raid, inspect the outcome and seized Ore. For production, read the response’s `production` field or `EventProduction.production` for action, `creditedStep` and `payout`. A zero-credit repair is distinct from a credited step. A payout also changes inventory. Verify the player's stored Ore or vault balance.

## Verification

Use the v0.24.0 chain fixtures in `x/structs/types/timed_work_test.go` and `production_work_test.go` to check interoperability. Exercise score equality at the limit, maximum unsigned values, a quiet block crossing eligibility, a shield change, queue promotion, a new attempt on the same rig, deadline rollover and an interrupted broadcast. Test paid and unpaid credits separately. See [the production example](../../examples/daily-bot.md).

*Browser behavior verified against structs-webapp `b7ef5c5d` in WorkFactory, ProductionManager, TaskManager, TaskState, TaskWorker, WorkSubmission and FleetDepotSaleProof.*
