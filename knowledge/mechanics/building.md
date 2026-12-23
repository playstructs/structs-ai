---
description: Construction requirements, proof-of-work on build completion, charge accumulation, and the per-player struct limits that cap your base.
redirect_from:
  - /patterns/decision-tree-build-requirements
  - /patterns/decision-tree-build-requirements.html
  - /examples/workflows/struct-lifecycle-sweep-delay
  - /examples/workflows/struct-lifecycle-sweep-delay.html
---

# Building Mechanics

What a build needs, how its proof-of-work runs, and how many of each struct you may have.

---

> **Is the network on v0.23.0?** `scripts/preflight.sh` tells you. That release has no `build-work` or `--proof-only`: use [Hour 1's steps for v0.23.0](../../new/hour-1.md#on-v0230-steps-5-and-6).
{: .cx-note }

## The four steps

| Step | Command | What happens |
|------|---------|--------------|
| 1 | `struct-build-initiate` | Takes the slot and the build power, and starts the clock |
| 2 | `build-work` | Says when a proof can first land, and how hard it is now |
| 3 | `struct-build-compute` | Finds the proof, and can send `struct-build-complete` for you |
| 4 | Read the struct | The build power is freed and the struct has full health |

Builds cost charge and power, **not** Alpha. An Ore Extractor or Ore Refinery finishes switched off: start it with `struct-activate` when there is ore and power for it. Everything else switches itself on.

---

## Build Validation Order

The chain checks these in order, so the first refusal hides any later one.

| # | It needs | If not | Fix |
|---|----------|--------|-----|
| 1 | Room under [your limit](#struct-limits-per-player) for that type | `cannot handle new load requirements (required: 1, available: 1)` | You already have the most you may own |
| 2 | 1 charge | `required charge X but player had Y` | Wait a block |
| 3 | You online | `offline` | [Get back online](../../playbooks/situations/offline.md) |
| 4 | Free power for the build draw | `cannot handle new load requirements`, with numbers in the hundreds of thousands | [Add power](energy.md), or switch something off |
| 5 | Your fleet at home | `fleet (9-X) cannot build while away` | Bring it home |
| 6 | A Command Ship, online | `fleet (9-X) needs a command struct before deploy` | [Build it first](#no-command-ship) |
| 7 | An ambit the type allows, and a free [slot](#slots) | `already has a struct on that slot` | Choose another slot from 0 to 3 |

Rows 1 and 4 give the **same** error. Small, equal numbers mean the limit. Large ones are power, in milliwatts.

### No Command Ship

Without one your fleet cannot move, and the Command Ship is the only thing you can build. Your shields are down too. Build it before anything else, in the **fleet** (location type `fleet`), not on the planet. It needs 50 W and range 160.

---

## Proof-of-Work (Build Complete)

```
structsd query structs build-work [struct-id]
structsd tx structs struct-build-compute --from [key] --gas auto -- [struct-id]
```

A build gets easier as it ages. The chain refuses a proof until it opens, about halfway through the range, so starting early gains nothing.

| Struct | Type ID | Range, blocks | A proof can first land after |
|--------|---------|--------------:|------------------------------|
| Ore Extractor | 14 | 10 | 8 blocks, seconds |
| Command Ship | 1 | 160 | 93 blocks, about 2 min |
| Ore Refinery | 15 | 700 | 347 blocks, about 9 min |
| Planetary Defense Cannon | 19 | 2,880 | 1,227 blocks, about 31 min |
| Ore Bunker | 18 | 3,600 | 1,498 blocks, about 37 min |
| World Engine | 22 | 5,000 | 2,008 blocks, about 50 min |

Times use 1.5 seconds a block, as measured in December 2026. `build-work` gives the real block: schedule by its `firstLegalHeight`, then read `status` and `limit` again.

- **Who can finish it:** a key with `PermHashBuild`, while the owner is online.
- **Checking first:** `--proof-only` prints the proof. Then send `struct-build-complete` yourself with the same struct ID, proof and nonce.
- **Waiting for an easier puzzle:** `-D 3` waits until at most 12 bits are needed. It takes 0 to 64, and 0 starts at once. Mining and refining reject it. Before v0.24.0 it does nothing, so leave it out.

More: [work and permissions](hashing.md).

---

## Charge Accumulation

**Charge is a clock, not a wallet.** It is the number of blocks since your last action, one bar for the whole player:

```
charge = current block - player.lastActionBlock
```

An action needs the bar to reach its cost, then resets it to **0**. Waiting longer than your next action needs gains nothing, and you cannot save up for a burst.

| Action | Needs |
|--------|------:|
| Start a build, or trash a struct (irreversible) | 1 |
| Set or clear a guard | 1 |
| Switch on | 2 |
| Go into or out of stealth (Stealth Bomber, Submersible) | 2 |
| Move the Command Ship | 3 |
| Fire: Command Ship, Starfighter, Pursuit Fighter, Tank, Cruiser's second weapon | 3 |
| Fire: every other weapon | 5 |
| Switch off | 0, and it works while you are offline |

Five charge is five blocks, about 8 seconds. One player can land **one** charge action in a block: a second gets error 2021, and two in one transaction get 2020. So start builds one block apart, then work on the proofs together.

---

## Struct Limits (Per Player)

- **One each:** Command Ship, Ore Extractor, Ore Refinery, Jamming Satellite, Planetary Defense Cannon, Field Generator, Continental Power Plant, World Engine.
- **As many as fit:** Orbital Shield Generator, Ore Bunker and every fleet ship but the Command Ship.

---

## Slots

A planet has **4 slots in each ambit**, 16 in all, and so does a fleet. Fleet ships use fleet slots, and planet structs use planet slots. The Command Ship has a place of its own.

- A build takes its slot at once, before its proof is done.
- Slots are numbered 0 to 3. A higher number fails with `doesn't have that slot available to build on`.
- Nothing adds slots.
- After a struct is destroyed, its slot can look taken for 5 blocks. `destroyed_block` says when it fell.

---

## Struct State Machine

| State | Power it draws | Can act |
|-------|----------------|---------|
| Building | Build draw | No |
| Built, off | None | No |
| Built, on | Passive draw | Yes |
| In stealth | Passive draw | Yes. Only ships in its own ambit can target it |
| Destroyed | None | No, for good |

### Status field (numeric)

The struct `status` field is a **bit-flag integer** (`StructState`). The chain sets and clears individual bits, so any value is a composite of these bits:

| Bit | Value | Meaning |
|-----|-------|---------|
| Materialized | 1 | Slot reserved, awaiting proof-of-work |
| Built | 2 | Build complete |
| Online | 4 | Active / drawing passive power |
| Stored | 8 | In storage |
| Hidden | 16 | Stealth active |
| Destroyed | 32 | Destroyed (terminal) |
| Locked | 64 | Locked |

Common composite values you'll see:

| Status | Bits | Meaning |
|--------|------|---------|
| 0 | (none) | Stateless — pre-build / not yet materialized |
| 1 | Materialized | Build initiated, awaiting PoW |
| 3 | Materialized + Built | Built but offline |
| 7 | Materialized + Built + Online | Online / active (normal operating state) |
| 35 | Materialized + Built + Destroyed (1+2+32) | **Destroyed** (the Online bit is cleared on destruction) |

Read `status` as flags, not an enum: the Online bit (`status & 4`) is what gates whether a struct can act, and the Destroyed bit (`status & 32`) marks a terminal struct (a `status` of `35` is a destroyed struct).

---

## Ambit Encoding

**When you build or move, pass the name:** `space`, `air`, `land` or `water`.

The chain has two numberings, and mixing them up fails with `invalid int32` or picks the wrong ambit:

| Ambit | In a message, and in `operatingAmbit` | In `possibleAmbit` and weapon reach |
|-------|--------------------------------------:|------------------------------------:|
| none | 0 | 1 |
| water | 1 | 2 |
| land | 2 | 4 |
| air | 3 | 8 |
| space | 4 | 16 |
| local | 5 | 32 |

The second column is a bitmask, so its values add up: `6` is land and water, `30` is all four. `local` means "whichever ambit the Command Ship is in".

```
# Right:
structsd tx structs struct-build-initiate TX_FLAGS -- 1-11 2 space 0
# Wrong, 16 is the bitmask:
structsd tx structs struct-build-initiate TX_FLAGS -- 1-11 2 16 0
```

---

## See Also

- [Every struct type](../entities/struct-types.md)
- [Proof-of-work](hashing.md)
- [Fleet](fleet.md)
- [Combat](combat.md)
