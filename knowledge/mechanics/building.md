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

## Build Process

| Step | Action | Description |
|------|--------|-------------|
| 1 | `struct-build-initiate` | Reserves a slot and build draw, opens a timed challenge |
| 2 | `build-work` | Reports the current challenge, first legal height and live target |
| 3 | `struct-build-compute` | Prepares a proof and can submit `struct-build-complete` |
| 4 | Verify committed completion | The build draw is released and health is set to the type maximum |

An Ore Extractor or Ore Refinery finishes offline. Start a [production job](../../api/queries/production.md) with `struct-activate` when Ore and power are available. Other structs go online at successful completion and draw passive power.

---

## Build Requirements

| Requirement | Description |
|-------------|-------------|
| Player online | Sufficient power (see [Power card](power.md)) |
| Power capacity | **BuildDraw** headroom at initiate (PassiveDraw is checked at complete/activate — not both at once) |
| Resources | Builds cost charge + power, **not** Alpha Matter |
| Valid location | Correct slot type (space/air/land/water) |
| Fleet on station | Required for planet building, and for building on the fleet itself |
| Command Ship online | Required, except to build a Command Ship |
| Fleet has a command struct | Required to build anything on a fleet **except** a Command Ship — see [Building on a fleet](#building-on-a-fleet-three-extra-gates) |

---

## Proof-of-Work (Build Complete)

```
structsd query structs build-work [struct-id]
structsd tx structs struct-build-compute --from [key] --gas auto -- [struct-id]
```

The [work query](../../api/queries/production.md#build-and-raid-openings) returns the current opening. The signed completion requires `PermHashBuild` and an online owner. Use `--proof-only` for separate review, then submit `struct-build-complete` with the same struct ID, proof and decimal nonce. Check the committed status before proceeding.

### The -D Flag

On a build or raid, `-D` sets an optional delay before computing. Its range is 0–64. Zero starts immediately. For example, `-D 3` waits until at most 12 required bits. Before v0.24.0, leave `-D` out: it does not delay the start. The helper can track an opening before a proof is eligible for inclusion. Production has fixed work and rejects this flag.

### Build ranges and eligibility

| Struct | Type ID | Work range |
|--------|---------|------------|
| Ore Extractor | 14 | 10 |
| Command Ship | 1 | 160 |
| Starfighter | 3 | 250 |
| Ore Refinery | 15 | 700 |
| PDC | 19 | 2,880 |
| Ore Bunker | 18 | 3,600 |
| World Engine | 22 | 5,000 |

The live range controls the target as the opening ages. Schedule by `firstLegalHeight`, then check `status` and `limit` again. A range is measured in blocks, and a proof may become eligible before the range is reached.

### Strategic Implications

Initiate only builds whose slot and power you can reserve. Recheck draw before every initiation and serialize signed completions from one account. Start the extractor's first production job as soon as construction, Ore and available power allow. The refinery needs stored Ore at activation. See [work and permissions](hashing.md).

---

## Charge Accumulation

> **Charge is NOT a pool you spend from.** It is `currentBlock - lastActionBlock`, recomputed every block. A per-action "cost" is a **minimum threshold** the bar must reach — not an amount subtracted from a balance. Any charge-consuming action resets the bar to **0**. You cannot bank charge, and you cannot burst several expensive actions back-to-back. A UI that shows "Charge: N" is showing the current `currentBlock - lastActionBlock`, not a wallet you can save up. Do one action, then wait for the bar to refill (~1/block). Reading it as a stockpile is how players lose engagements.

Charge is a **per-player** resource — a single shared bar, not a per-struct value. It is the number of blocks since the player's last charge-consuming action:

```
charge = CurrentBlockHeight - player.LastActionBlock
```

Every charge-consuming action by **any** of the player's structs (build, activate, attack, move, defense change, stealth) draws from and resets this **one** shared bar. Charge accumulates passively at 1 per block (about 1.5 seconds in December 2026) while the player is idle. There is no separate charge per struct — to know whether an action can fire, query the player, not the struct.

Action costs (the charge the player's bar must hold to act):

| Action | Charge Cost | Notes |
|--------|------------|-------|
| Build (initiate) | 1 | `buildCharge` is 1 for every struct type |
| Trash (destroy a struct, built or not) | 1 | Equal to the type's `buildCharge`; irreversible; a registered charge message like any other |
| Activate | 2 | Same for all struct types |
| Deactivate | 0 | No charge; also works while the player is offline (a recovery action) |
| Defend change | 1 | Set or clear defense assignment |
| Move | 3 | Command Ship only |
| Primary weapon | 3-5 | 3 for fast attackers (Command Ship, Starfighter, Pursuit Fighter, Tank); 5 for heavier hulls |
| Secondary weapon | 3-5 | Battleship/Starfighter 5, Cruiser 3 |
| Stealth activate or deactivate | 2 | Only Stealth Bomber, Submersible |

A 5-charge action needs 5 blocks, about 8 seconds, of accumulation since the player's last action. Because the bar is shared, rapid sequences (activating several structs, or repeated attacks) are gated by it — space the actions out, or they fail with `"required charge X but player had Y"`.

**Build cadence**: a build costs **1** charge and, like every action, resets the bar to 0. The binding limit is therefore not the bar but the ante: a player may submit **one charge-consuming message per block** (`ErrChargeAlreadyUsedThisBlock`, code 2021) and never two in one transaction (`ErrDuplicateChargeInTx`, 2020). So you can initiate **at most one build per block** — batch-initiate one per block, then compute the proofs later. Power headroom and open slots, not charge, are what actually cap how fast a base is built out.

**Charge cannot be banked or burst.** Because `charge = CurrentBlockHeight - LastActionBlock`, every charge-consuming action resets the bar to **0** — you do not draw a cost off a running balance, the whole bar zeroes and refills linearly from there. There is no way to stockpile charge for an "alpha strike" of several expensive attacks in one block; idling longer than your next action's cost gains you nothing extra. Plan combat as a sequence of single actions spaced ~1 block/charge apart, not a saved-up burst.

---

## Struct Limits (Per Player)

| Struct Type | Limit |
|-------------|-------|
| Command Ship | 1 |
| Ore Extractor | 1 |
| Ore Refinery | 1 |
| Jamming Satellite | 1 |
| Planetary Defense Cannon | 1 |
| Field Generator | 1 |
| Continental Power Plant | 1 |
| World Engine | 1 |
| Orbital Shield Generator | unlimited |
| Ore Bunker | unlimited |
| Fleet combat structs (IDs 2-13) | unlimited |

Orbital Shield Generator and Ore Bunker are the planet structs whose only effect is contributing to the planetary shield; both are unlimited, so a player can stack them (power permitting) to raise the shield. All other planet structs and the Command Ship remain 1 per player.

---

## Struct State Machine

```
Materialized → Built (producer offline, other types online)
Built (Offline) ⇄ Built (Online)
Built → Destroyed
```

| State | Power Draw | Can Act | Notes |
|-------|-----------|---------|-------|
| Materialized | BuildDraw | No | Awaiting proof-of-work completion |
| Built (Offline) | None | No | Needs activation |
| Built (Online) | PassiveDraw | Yes | Normal operating state |
| Locked | Unchanged | No | Temporary, cannot activate/deactivate |
| Hidden | Unchanged | Yes | Stealth mode, cannot be targeted from another ambit |
| Destroyed | None | No | Terminal state |

**StructSweepDelay**: After destruction, the slot may appear occupied for 5 blocks. Planet/fleet slot arrays may still reference the destroyed struct ID during this delay. The `destroyed_block` field records the exact block height of destruction.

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

## Build Validation Order

1. Per-player build limits (most planet structs and the Command Ship are 1 per player; Orbital Shield Generator, Ore Bunker, and the other fleet structs are unlimited)
2. Enough charge for the build
3. Player online
4. Sufficient power capacity for **BuildDraw** (PassiveDraw applies on activation, including automatic activation of nonproducers)
5. Fleet onStation, for planet and fleet builds alike
6. Command Ship present and online, unless you are building the Command Ship itself
7. Location and ambit allowed for the type, then a free slot (space/air/land/water)

Both the build-limit check (1) and the power-capacity check (4) reject with the **same** error string — `cannot handle new load requirements (required: X, available: Y)` (error key `capacity_exceeded`). Read the magnitude of the numbers to tell which gate you hit:

- **Tiny, often-equal integers** (e.g. `required: 1, available: 1`) — the **per-player build limit**: you already own the maximum of that struct type. `required` is the type's build limit, `available` is how many you already have. Most planet structs and the Command Ship cap at 1; only the Orbital Shield Generator, Ore Bunker, and fleet combat structs stack. Build the struct on a different player, or accept the cap.
- **Large values** (hundreds of thousands to millions) — the **power-capacity** check, in milliwatts: `required` is the struct's `BuildDraw`, `available` is your remaining capacity (`capacity + capacitySecondary − load − structsLoad`). Free capacity by adding generation or deactivating structs (see [Power card](power.md)).

**Common mistakes**: Building on planet before Command Ship is online. Building Command Ship on planet (must be in the fleet).

### Building on a fleet: three extra gates

`FleetCache.BuildInitiateReadiness` (`x/structs/keeper/fleet_cache.go`) adds three checks after the player checks (1 to 4 above), in this order:

1. **The fleet must be on station.** Building on an `away` fleet is rejected with `fleet (9-X) cannot build while away` (`FleetStateError`). Deploy before you travel, not after.
2. **The fleet must already have a command struct** — *unless the struct you are building is itself the Command Ship*. Without one you get `fleet (9-X) needs a command struct before deploy` (`FleetCommandError`, reason `no_command_struct`).
3. **That Command Ship must be online** — same exemption. Otherwise the reason is `command_offline`.

That exemption is the recovery path, and it matters: **if your Command Ship is destroyed, the fleet is frozen** — it cannot move (`PlanetMoveReadinessCheck` requires a command struct that is also *online*, else `needs an online command struct before deploy`) and it cannot deploy anything else. The one build still available is the Command Ship. Do that first; every other build will be rejected until it is back and online.

Because a destroyed Command Ship also drops your planetary shields (see [Defense](defense.md)), the rebuild is both the unblock and the defensive fix. Treat it as the single highest-priority action in that state.

---

## Location Types

| Location | Fleet Required | Command Ship |
|----------|----------------|--------------|
| Planet | On station | Online |
| Fleet | On station | Online, except when you are building the Command Ship itself |

Command Ship must be built in fleet (location type `fleet`, enum 9), not on planet. Power requirement: 50 W.

---

## Slots

Every planet and every fleet has **4 slots per ambit** — 4 each for space, air, land, and water (16 per location). Fleet combat units (IDs 2-13) occupy **fleet** slots; the Command Ship (ID 1) has its own place in the fleet and uses no ambit slot; planet-category structs (IDs 14-22) occupy **planet** slots, in an ambit allowed by the type's `possibleAmbit`.

- A build **reserves its slot immediately** at `struct-build-initiate` — even while the struct is still materializing (before its proof-of-work completes). The slot stays occupied for the whole build.
- A struct's position is exposed as `location_type` (planet/fleet), `operating_ambit`, and `slot` (0-3).
- Slot counts are **fixed at 4 per ambit**. Ore Bunkers raise planetary shield (raid PoW); generators raise power. Neither adds build slots.
- After destruction a slot can still read occupied for a few blocks (see **StructSweepDelay** above).

Building into a taken slot fails with `the planet (2-X) already has a struct on that slot`. A slot number above 3 fails with `doesn't have that slot available to build on`. Verify free slots before initiating (it's check 7 in the validation order above).

---

## Ambit Encoding

There are **two distinct ambit numbering schemes**. Mixing them up is a common error that produces an `invalid int32` failure on build.

**1. Reach bitmask** — used by `StructType.possibleAmbit` and the weapon-reach fields (each bit is `1 << enum`):

| Ambit | Bit Value |
|-------|-----------|
| none | 1 |
| Water | 2 |
| Land | 4 |
| Air | 8 |
| Space | 16 |
| local | 32 |

The four combat ambits are Water/Land/Air/Space; `none` (1) is a placeholder and `local` (32) is the Command Ship's current-ambit flag. Bitmask values are combined. For example: `6` = land + water, `30` = space + air + land + water. This is how you read a struct type's `possibleAmbit` to learn where it can be built.

**2. Ambit enum** — used by transaction messages and a struct's stored `operatingAmbit`:

| Ambit | Enum |
|-------|------|
| none | 0 |
| water | 1 |
| land | 2 |
| air | 3 |
| space | 4 |
| local | 5 |

**When initiating a build (or moving), the `[operating-ambit]` argument is the ENUM, not the bitmask.** The CLI accepts the lowercase name — `space`, `air`, `land`, `water` (mapping to enum 4/3/2/1). Do **not** pass the bitmask value (e.g. `16` for space); passing a bitmask number where the enum is expected fails with `invalid int32` or targets the wrong ambit. The bitmask (2/4/8/16) is only for interpreting `possibleAmbit` and weapon-reach masks.

```
# Correct — enum name:
structsd tx structs struct-build-initiate TX_FLAGS -- 1-11 2 space 0
# Wrong — bitmask number (16) where the enum is expected:
structsd tx structs struct-build-initiate TX_FLAGS -- 1-11 2 16 0
```

See [Struct types](../entities/struct-types.md) for the full table with `possibleAmbit` per type, and [Ambit](../../api/integration-notes.md#ambit-enum-vs-reach-bitmask).

---

## See Also

- [Proof-of-work](hashing.md) — Canonical proof-of-work reference: timed openings, production windows, blockers
- [Power card](power.md) — Power capacity for building
- [Fleet](fleet.md) — Fleet status, Command Ship rules
- [Combat](combat.md) — Planetary Defense Cannon
- [Background work](../../awareness/async-operations.md) — Background PoW, job tracking, pipeline strategy
- [Command reference](../../reference/commands/index.md) — struct-build-initiate, struct-build-complete
- [Structs Formula Definitions](../../schemas/formulas.md) — Build difficulty, charge accumulation
- [Struct types](../entities/struct-types.md) — Struct types, power requirements
