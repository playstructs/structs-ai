---
title: "Situation: Failed or stalled compute"
description: A build, mine, refine or raid job errored or stalled. Sixty-second diagnosis, common causes and fixes, and when to stop and escalate.
---

# Failed compute

Use this when a build, raid, mining, refining or ship sale job stalls, exits or leaves an unexpected result.

## 60-second diagnosis

```sh
scripts/job-status.sh
```

1. Inspect the worker's log and recorded job identity. An exited process could have written a proof, broadcast a transaction or failed. A `--proof-only` job ends without signing.
2. If broadcast was possible, look up the original hash and committed code. Resolve an unknown result before sending a replacement. A transaction hash alone cannot establish inclusion.
3. Query the job again. Compare chain, owner, object, attempt, version and challenge. If the challenge changed or expired, discard the stale solution.

| Job | Check before resuming |
| --- | --- |
| Construction | `build-work [struct-id]`. Check `firstLegalHeight`, the live target and the current structure. A completed producer is offline until explicitly activated. |
| Raid | `raid-work [fleet-id]`. Confirm a live challenge, front position and that the target's shields are down. A queued fleet or raised shields can prevent submission. |
| Mining or refining | `production [struct-id]` and `production-by-player [player-id]`. Confirm the current booking, first legal height, window deadline and `solvedToday`. Check `activationBlocker` before switching on and `submissionBlocker` before submitting. |
| Selling a hull | `fleet-depot-sell-work [struct-id]` at the original `--reference-height`. Execution must fall in R+1 through R+3,600. Recheck sale eligibility and the current price. |

## Common causes and fixes

| Symptom | Response |
| --- | --- |
| Account sequence mismatch | Resolve previous submissions, refresh sequence and serialize the key's next transaction. |
| Out of gas | Simulate again, check the gas allowance and split heavy messages. Submit mining and refining separately. |
| `not_open until height N` | A build or raid is waiting. Check the current opening and limit at N. Submit only when `eligible`. |
| `no_open_job` | No usable build or raid opening. Check the struct or fleet ID, build state, visitor order and shields as appropriate. |
| `proof_rejected` | Verification failed. Recheck the job challenge, lowercase hex proof, decimal nonce and current work target. Correct or recompute an invalid solution. |
| `activation_block` | Wait for the block after production activation and recheck the live job. |
| No live production attempt | Check for an existing credit, cancellation or rollover. Only activate an eligible idle producer. A new attempt has a fresh challenge. |
| `under_raid` or `no_ore` | A visitor blocks submission even with shields up. Keep the rig active and save the proof and nonce. Once the queue is clear and Ore available, recheck the same attempt and challenge, owner power, an empty `submissionBlocker` and the original deadline. |
| Successful submission with unchanged balance | Inspect the production result’s `action`, `creditedStep` and `payout`. Default mining credits one ore on step 3, refining credits 1,000,000 ualpha on step 6. |
| Production rig offline | A credited rig releases its draw and locks the operation for that player until the next window. Rebuilding cannot bypass the lock. |

## Stop / escalate

Pause if the production clock is unavailable, job identity conflicts with committed state or a broadcast cannot be resolved. Save the hash, height, codespace, code and message. Do not cancel a valid booking just because the worker stopped. Deactivation invalidates its proof.

## See also

- [async operations](../../awareness/async-operations.md) · [hashing](../../knowledge/mechanics/hashing.md)
- Skills: [production](/skills/structs-production/SKILL.html) · [building](/skills/structs-building/SKILL.html) · [combat](/skills/structs-combat/SKILL.html)
