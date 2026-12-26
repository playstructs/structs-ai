---
title: "Proof-of-work"
description: "Read build and raid openings, activate production jobs, check eligibility and distinguish a prepared proof from a committed credit."
find: hash taking so long, hash so slow, proof taking forever, why so slow
---

# Proof-of-work

A work query tells you which challenge is live, when a proof can be submitted and which target applies. Read [the consensus query contract](../../api/queries/production.md) before starting a worker. Use a supported `structsd` helper to prepare the proof.

## The Four Struct-Bound Hash Types

| Operation | Work query | Trigger | Completion |
|-----------|------------|---------|------------|
| Build | `build-work [struct-id]` | Successful build initiation | `struct-build-complete` |
| Raid | `raid-work [fleet-id]` | First visiting fleet, defender's shields down | `planet-raid-complete` |
| Mine | `production [extractor-id]` | Activated job with buried Ore | `struct-ore-mine-complete` |
| Refine | `production [refinery-id]` | Activated job with stored Ore | `struct-ore-refine-complete` |

[Fleet Depot sales](fleet-depot.md#sell-one-ship) use `fleet-depot-sell-work` and a proof tied to a reference block. Selling requires the owner and a key with play plus token transfer (17). Hash grants alone cannot sell a hull. Guild founding costs two Alpha from the player vault and requires no proof. A proof for one purpose cannot authorize a different action. A sale and a build completion share the per-struct throttle.

## The Algorithm

Version 1 uses the 32-byte challenge returned by the chain. Protobuf JSON encodes bytes as base64. `--proof-only` displays the challenge in hex. Keep the original bytes when comparing responses.

For interoperability, the game checks SHA-256 of the challenge followed by the unsigned 64-bit nonce as eight big-endian bytes. The proof is the full 64-character lowercase hexadecimal digest. Submit the nonce as canonical unsigned decimal, with zero written `0`. The score is the first eight digest bytes as an unsigned big-endian integer. Work must be positive and the score must be **at most** the supplied `limit`. Preserve full integer precision, including in JavaScript. `requiredBits` alone cannot represent an arbitrary production limit.

## Difficulty and Decay

<div data-tool="work"><p><strong>Work planner</strong> Compare when to start hashing a build or raid, how long the worker runs and when a proof is ready to submit. Check <code>structsd query structs build-work [struct-id]</code> or <code>structsd query structs raid-work [fleet-id]</code> for the live opening.</p></div>

The CLI can hash while submission is closed and keep a candidate for the same challenge. The target falls as blocks arrive. A low work value at submission tells you how easy a fresh search would be at that height. It cannot tell you how much time the worker already spent hashing. With `--gas auto`, allow time after the opening for simulation, signing and inclusion.

Build and raid openings have a timed target. Read `status`, `proofVersion`, `challenge`, `height`, `startHeight`, `workRange`, `firstLegalHeight`, `work` and `limit` from the same answer.

- `waiting` has a usable challenge. Work and limit are zero and submission is closed.
- `eligible` allows submission subject to the live limit and action checks. The opening gate is 31 bits. At age equal to the range, work is 16.
- `queued`, `closed` and `invalid` do not supply a usable opening. Resolve the cause and fetch again.

The Command Ship build range is 160. A raid against a displayed shield of 212 uses range 165. A shield change can move the first legal height earlier or later, including returning an eligible job to waiting. Keep a candidate if the challenge is unchanged, then compare against the refreshed target. When a fleet is promoted, query the promoted fleet even if the start height is unchanged. A new challenge invalidates saved candidates.

## Mine/Refine Cycle Lifecycle

1. Read `production-window` and `production-by-player`. Check both slots against the active planet's rigs. An owner slot can be unbound even after the rig is built.
2. Check input Ore, power and charge. Activate the rig with `struct-activate`. Wait for committed success, then read `production` for the rig's current attempt, job and deadline.
3. The default work is 600,000,000 for each step and stays fixed. Use the window's exact limit. Earliest submission is `job.startHeight + 1`. Inclusion must precede the exclusive Unix deadline.
4. Confirm `action=credited` and `creditedStep` in the committed result. The rig goes offline and releases its draw. A player can earn one credit per operation in each window. Each subsequent step requires activation.
5. With default rules, three consecutive mining credits move one Ore from planet to player. Six consecutive refining credits consume one stored Ore and deposit 1,000,000 ualpha in the player vault. The slot resets progress on payout. Missing a full window breaks the streak.

**Budgeting a daily step.** Divide the window’s work by your sustained binary hashes per second across the workers assigned to that step. At 1 million hashes per second and 600 million work, a step averages 10 minutes. If it is still running after 10 minutes, the expected remaining search time is still about 10 minutes at that rate.

For roughly a 95% chance of finding the proofs, allow 30 minutes for one step or 48 minutes for two sequential steps at that speed. The [production planner](../../skills/structs-production/SKILL.md) reserves another 10 minutes in total for activation, signing and inclusion. Allow more for many submissions or a slow chain. The estimate assumes a steady rate and uninterrupted work. Only credit committed before the deadline counts.

Deactivating cancels an attempt. A restart creates a fresh challenge. Expiry clears effective online status and draw even when raw settlement is deferred. Destruction loses the streak. The owner's solved lock applies to a replacement rig as well.

## Production during a raid

A visiting fleet blocks submissions on the home planet, even if the Command Ship is online and shields hold. Activation and computation can proceed. The window deadline continues to apply. Keep a saved proof through a temporary blockade or loss of Ore while the same job is live. Requery the attempt, challenge, input and deadline before submitting. See [production](../../api/queries/production.md#player-slots-and-rig-view).

## Permissions Relating to Hashing

**Hashing is *not* permissionless.** Completing a struct-bound proof is gated at two independent layers, and each of the four types requires its **own** matching permission bit (not all four).

### Layer 1 — Address permission (ante handler)

Before a `complete` message reaches its handler, the ante decorator checks the **signing address** holds the matching bit:

| Message | Required bit |
|---------|--------------|
| `MsgStructBuildComplete` | `PermHashBuild` |
| `MsgStructOreMinerComplete` | `PermHashMine` |
| `MsgStructOreRefineryComplete` | `PermHashRefine` |
| `MsgPlanetRaidComplete` | `PermHashRaid` |

An unregistered address, or a registered address lacking the bit, is rejected here.

### Layer 2 — Object permission (keeper handler)

The handler then verifies the caller may act on the **owner** of the object via `CanBuildHashedBy` / `CanMineHashedBy` / `CanRefineHashedBy` / `CanRaidHashedBy`, each of which runs a `PermissionCheck` for the same single bit (`PermHashBuild` / `PermHashMine` / `PermHashRefine` / `PermHashRaid`). The check passes if the caller:

1. is the **owner** of the object, **or**
2. holds object-level permission for that bit on the owner, **or**
3. meets the **guild-rank** threshold for that permission.

### The permission bits

| Bit | Value | Label | Gates |
|-----|-------|-------|-------|
| `PermHashBuild` | 1,048,576 | `hash_build` | Build completion |
| `PermHashMine` | 2,097,152 | `hash_mine` | Mine completion |
| `PermHashRefine` | 4,194,304 | `hash_refine` | Refine completion |
| `PermHashRaid` | 8,388,608 | `hash_raid` | Raid completion |
| `PermHashAll` | 15,728,640 | — | Composite of all four |

A player's **primary address** receives `PermAll`, so owners can always complete their own work. The interesting case is delegation.

### Delegation

Grant only the hash permission needed for a worker's completion. Review both address and object authorization. Activating a rig is a separate gameplay action requiring play permission. See [permission management](/skills/structs-permissions/SKILL.html).

### Throttle

The ante also throttles proofs to **one attempt per object per block** (keyed by the struct/fleet ID). Spamming proofs for the same object in a single block is rejected.

---

## CLI and Client Surfaces

Use `structsd tx structs` with the helper for your operation. All four accept `--proof-only` to print JSON without broadcasting. Without it they prepare a completion for signing. Use [transaction conventions](/skills/conventions.html) for flags, approval and sequencing.

| Helper | ID | Optional delay |
|--------|----|----------------|
| `struct-build-compute` | Struct | `-D` from 0 to 64 |
| `planet-raid-compute` | Fleet | `-D` from 0 to 64 |
| `struct-ore-mine-compute` | Extractor | Fixed work. Rejects `-D` |
| `struct-ore-refine-compute` | Refinery | Fixed work. Rejects `-D` |

For timed work, zero starts immediately. A positive delay waits for at most four times that value in required bits. Complete commands take an ID, proof and nonce. Check the signed transaction's committed code and its effects. A saved proof or a transaction hash alone cannot establish credit.

## Source References

- `x/structs/types/timed_work.go` and `timed_work_test.go` define timed targets and reference vectors.
- `x/structs/types/production_rules.go`, `production_work.go` and `production_work_test.go` define window rules, proof checks and reference vectors.
- `x/structs/keeper/query_production.go`, `production.go` and `timed_work.go` define authoritative reads, activation, credits and openings.
- `x/structs/client/cli/production.go` and `timed_work.go` implement the command helpers.

## See Also

- [Building Mechanics](building.md) — Build-specific PoW framing, struct states, charge
- [Background work](../../awareness/async-operations.md) — Background compute, the pipeline pattern, job tracking
- [Combat](combat.md) — Raids, shield vulnerability, the raid clock
- [Fleet](fleet.md) — Visiting-fleet queue that arms `under_raid`
- [Resource Mechanics](resources.md) — Stored Ore exposure and payout
- [Permission System](permissions.md) — Permission model
- [Guild skill](/skills/structs-guild/SKILL.html) — guild founding requirements
- [Structs Formula Definitions](../../schemas/formulas.md) — Difficulty formulas alongside other game math
- [Integration notes](../../api/integration-notes.md) — Live data-shape gotchas for integrators (endpoints, event detail, field-name traps)
- [conventions](/skills/conventions.html) — Proof preparation and submission policy
