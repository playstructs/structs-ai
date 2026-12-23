---
title: Client work and proof-of-work
description: Use consensus work queries to track build, raid and production jobs and reconcile their signed completions.
---

# Work and proof-of-work

A worker prepares a proof for one live job. A signer authorizes one transaction. A committed receipt establishes the outcome. Keep those three records separate so a restart cannot turn a completed job into a duplicate submission.

## Discover work

Read [production and timed work queries](../../api/queries/production.md) from a synchronized node. Tag each read with its chain and height. A stale response must never overwrite a newer one.

These queries exist from v0.24.0. A v0.23.0 network answers `501`: there, read the start block from the struct or planet and [work out the difficulty yourself](../../knowledge/mechanics/hashing.md).

| Job | Source | Required identity |
|-----|--------|-------------------|
| Build | `build-work` | Chain, struct, start height, version, challenge |
| Raid | `raid-work` | Chain, fleet, planet, start height, version, challenge |
| Production | `production` for the actual rig | Chain, player, kind, rig, planet, day, attempt, step, version, challenge |

Discover rigs through the active planet's slot arrays. The player's `mine` and `refine` bindings can be empty even when both rigs exist. Compare the requested identity with the answer before starting work.

## The hash

Use the chain-supplied version 1 challenge. Decode the protobuf JSON bytes from base64, preserve 64-bit quantities as exact integers and use the inclusive unsigned limit. The [work contract](../../knowledge/mechanics/hashing.md#the-algorithm) documents the proof and nonce encodings. CLI `--proof-only` returns a hex challenge, proof and decimal nonce without signing a completion. Decode both representations before comparing challenges.

## The worker loop

### Build and raid

1. For `waiting`, save the opening and its first legal height. The challenge can be used for computation while the work and limit are zero.
2. Refresh on committed heights, including quiet blocks. Age alone can open the gate. Check both `eligible` and the current limit before submitting.
3. Keep a candidate across a target change if it belongs to the same opening. A shield change can tighten or loosen the limit. A fleet promotion changes the identity even when the clock survives.
4. Stop on `closed`, `invalid` or `queued`. Invalidate the candidate if its challenge or binding changes.

The optional timed helper flag `-D` controls when computation begins. It has no effect on consensus eligibility.

### Production

Check available power and charge separately. Activate the producer only if its slot allows it and it has input Ore. Wait for the committed job and record `window.deadline`. The work stays fixed. A submission may land from `firstLegalHeight` until immediately before the exclusive deadline. A visiting fleet blocks submission and leaves computation available. Keep a saved proof through a temporary blockade or loss of Ore only for the same live attempt.

Recheck the owner lock, job and input before sending. A credit takes the rig offline. On the next window, check the streak and activate again. Deactivation, destruction, expiry and replacement can end the job while a worker is still running. Discard late replies whose identity differs from the current job.

## Restoring after a reload

| Last durable state | Resume action |
|--------------------|---------------|
| Computing | Reload live work, compare identities and resume only a matching job |
| Proof prepared | Check the current blocker, limit and height or deadline before requesting approval |
| Broadcast or uncertain result | Reconcile the transaction hash, account sequence and current state before any retry |
| Committed failure | Inspect the reason and refresh the job before choosing whether to retry |
| Committed success | Confirm the expected effect, including any production credit and payout |

## Completion

Serialize broadcasts per signing account. For a completed build, verify Built, health and effective power. A producer finishes offline. For a raid, inspect the outcome and seized Ore. For production, read the response’s `production` field or `EventProduction.production` for action, `creditedStep` and `payout`. A zero-credit repair is distinct from a credited step. A payout also changes inventory. Verify the player's stored Ore or vault balance.

## Verification

Use the v0.24.0 chain fixtures in `x/structs/types/timed_work_test.go` and `production_work_test.go` to check interoperability. Exercise score equality at the limit, maximum unsigned values, a quiet block crossing eligibility, a shield change, queue promotion, a new attempt on the same rig, deadline rollover and an interrupted broadcast. Test paid and unpaid credits separately. See [the production example](../../examples/daily-bot.md).
