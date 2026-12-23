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

> **Is the network on v0.23.0?** `scripts/preflight.sh` tells you. That release has none of the queries in this table and no `--proof-only`. The worker finds the proof and sends it, and a proof only gets easier with age. So check that the struct still exists and is online, check that no visitor is on the planet for mining or refining, then start the same `*-compute` command again. No daily window can expire.

| Job | Check before resuming |
| --- | --- |
| Construction | `build-work [struct-id]`. Check `firstLegalHeight`, the live target and the current structure. A completed producer is offline until explicitly activated. |
| Raid | `raid-work [fleet-id]`. Confirm a live challenge, front position and that the target's shields are down. A queued fleet or raised shields can prevent submission. |
| Mining or refining | `production [struct-id]` and `production-by-player [player-id]`. Confirm the current booking, first legal height, window deadline and `solvedToday`. |
| Selling a hull | `fleet-depot-sell-work [struct-id]` at the original `--reference-height`. Execution must fall in R+1 through R+3,600. Recheck sale eligibility and the current price. |

## Common causes and fixes

| Symptom | Response |
| --- | --- |
| Account sequence mismatch | Resolve previous submissions, refresh sequence and serialize the key's next transaction. |
| Out of gas | Simulate again, check the gas allowance and split heavy messages. Submit mining and refining separately. |
| `proof_rejected` right after the worker finished | You were one block early. Wait a block and send the same proof and nonce. Discard it only if the challenge changed. |
| Work refused before opening | Wait for the legal execution height. Query the same live job again before signing. |
| No live production attempt | Check for an existing credit, cancellation or rollover. Only activate an eligible idle producer. A new attempt has a fresh challenge. |
| Raid visitor or missing ore | A visiting fleet blocks credit even with shields up. Restore the required ore and clear the visitor. A proof can remain valid for the same challenge before its deadline. |
| Successful submission with unchanged balance | Inspect the production result’s `action`, `creditedStep` and `payout`. Default mining credits one ore on step 3, refining credits 1,000,000 ualpha on step 6. |
| Production rig offline | A credited rig releases its draw and locks the operation for that player until the next window. Rebuilding cannot bypass the lock. |

## Stop / escalate

Pause if the production clock is unavailable, job identity conflicts with committed state or a broadcast cannot be resolved. Save the hash, height, codespace, code and message. Do not cancel a valid booking just because the worker stopped. Deactivation invalidates its proof.

## See also

- [async operations](../../awareness/async-operations.md) · [hashing](../../knowledge/mechanics/hashing.md)
- Skills: [production](/skills/structs-production/SKILL.html) · [building](/skills/structs-building/SKILL.html) · [combat](/skills/structs-combat/SKILL.html)
