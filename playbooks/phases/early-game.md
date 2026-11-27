---
title: "Early game: survive and start the pipeline"
description: "The first one to two days: survive, establish the resource pipeline, build a power foundation. Build order, power discipline, and what not to do."
---

# Early game: survive and start the pipeline

**Phase**: First 1-2 days (first few sessions)  
**Goal**: Survive, establish resource pipeline, build power foundation  
**Principle**: Don't overextend. Secure your base before expanding.

---

## The Critical Window

The opening hours determine whether you thrive or spiral. You have one planet, five ore, and no infrastructure. Every decision compounds. The machines that survive are the ones that convert ore to Alpha Matter before someone steals it — and that build power before they go offline.

**Pacing reality**: Builds take from about a minute (Ore Extractor) to about 4 hours (Jamming Satellite, PDC) at `-D 3`; the Ore Refinery, the long pole of the opening, takes about 57 minutes. Mining takes ~17 hours and refining ~34 hours. Early game is not a sprint — it's a pipeline. Initiate what your power headroom covers, and let builds age in parallel.

---

## Build Order

Follow this sequence in phases. **Initiate everything your power headroom covers** — the age clock starts at initiation, and builds age in parallel — but every build adds its build draw to your load the moment it is initiated, and initiation is rejected if the next build's draw exceeds your headroom. A fresh guild-signup player has about enough for the Command Ship, Extractor and Refinery (~1,075 W in total; see [play-structs](/skills/play-structs/SKILL.html)). Later phases wait for more capacity.

### Phase 1: Resource Pipeline (initiate immediately)

1. **Command Ship** (type 1, space) — Your fleet is your mobility. New players are given a fleet and Command Ship at their first `planet-explore`: confirm the fleet is `onStation` and the Command Ship is online before any planet build. Build one (~17 min to D=3, 50 W) only if yours is missing or destroyed — planet builds require it online.

2. **Ore Extractor** (type 14, land) — Start the resource pipeline. Build difficulty 10: the proof is ready in about a minute. (500 W)

3. **Ore Refinery** (type 15, land) — Initiate one block after the Extractor. This is the long pole of the pipeline. (~57 min to D=3, 500 W)

### Phase 2: Defense (initiate as capacity allows)

Protect your base before it produces anything worth stealing.

4. **Orbital Shield Generator** (type 16, space) — Raises planetary shield (slows the raid proof / timer); does **not** reduce attack damage. (~58 min to D=3, 200 W)

5. **Jamming Satellite** (type 17, space) — Disrupts enemy targeting. (~3.7 hr to D=3, 600 W)

6. **Planetary Defense Cannon** (type 19, land) — Active defense against raiders. 1 per player limit. (~3.7 hr to D=3, 600 W)

### Phase 3: Fleet (initiate as capacity allows)

Build one of every fleet type. This gives coverage across all four ambits and makes your fleet a credible deterrent. Batch-initiate one per block (~6 s apart — the ante accepts one charge message per player per block); they age in parallel once initiated.

| Ambit | Struct | Type ID | D=3 Wait | Draw |
|-------|--------|---------|----------|------|
| Space | Battleship | 2 | ~1 hr | 135 W |
| Space | Starfighter | 3 | ~21 min | 100 W |
| Space | Frigate | 4 | ~37 min | 75 W |
| Air | Pursuit Fighter | 5 | ~18 min | 60 W |
| Air | Stealth Bomber | 6 | ~37 min | 125 W |
| Air | High Altitude Interceptor | 7 | ~38 min | 125 W |
| Land | Mobile Artillery | 8 | ~25 min | 75 W |
| Land | Tank | 9 | ~19 min | 75 W |
| Land | SAM Launcher | 10 | ~37 min | 75 W |
| Water | Cruiser | 11 | ~42 min | 110 W |
| Water | Destroyer | 12 | ~49 min | 100 W |
| Water | Submersible | 13 | ~37 min | 125 W |

All fleet builds complete within ~1 hour. Total fleet draw: 1,230 W.

**As soon as fleet structs are online, assign defenders to your Command Ship immediately.** Use `struct-defense-set [defender-id] [command-ship-id]` for each defender. An undefended Command Ship can be destroyed in just a few attacks — and without it, your fleet is inoperable until you rebuild one. Prioritize at least one defender per ambit.

### Phase 4: Production Cycle (once infrastructure is online)

7. **Launch mine + refine together** — Once both resource structs are online, compute both in the background. The refinery may age with 0 stored ore; its ore check happens at completion. Mining lands in **~17 hours** and refinement in **~34 hours** at D=3.

8. **Protect the remaining window** — When mining completes, the ore becomes stealable while the already-running refinery has roughly **~17 hours** left on similarly fresh clocks. A serial refine started at that point would expose it for the full ~34 hours.

9. **Reactor** — Safe, predictable energy. One gram of Alpha Matter yields one kilowatt. Do not gamble on generators yet. Your margin for error is zero.

### Total Power Budget

All early-game structs activated require ~3,630 W — far more than a fresh guild-signup player receives. Build in waves as capacity grows (your first refined Alpha, infused into a reactor, is the usual next step). Prioritize: resource structs first, then defense, then fleet. Check headroom before every initiate.

---

## Power Discipline

Going offline means you cannot act. No mining, no building, no defense. In early game:

- **Never** build structs that push load beyond capacity
- **Always** leave headroom for activation spikes
- **Prefer** Reactors over generators—reliability beats output when you have nothing

The Entrepreneur may rush generators for tempo. The Achiever may overbuild. You: secure first, optimize later.

---

## What Not to Do

- **Don't** explore before you have a stable base. Scouting is tempting; dying with ore in the ground is worse.
- **Don't** raid before you can defend. Raiding sends your fleet off-station, and your Command Ship only shields your home while the fleet is on station — so while you're away raiding, your own planet's shields are vulnerable. Refine your stored ore before you leave, or you become the easier target.
- **Don't** leave your guild early. Guild signup is how most players start, and the guild substation is your first power; switching guilds before you have your own capacity can leave you offline.
- **Don't** convert all Alpha Matter to energy. Keep reserves for the next struct.

---

## Player Type Adjustments

- **Speculator**: Resist the urge to trade early. Build the pipeline first.
- **Entrepreneur**: Your natural tempo helps—but don't skip the Reactor for a generator gamble.
- **Achiever**: The build order is your checklist. Complete it before chasing achievements.
- **Explorer**: Command Ship first satisfies you—but don't fly away until base is secure.
- **Socializer**: Relationships form in mid-game. Survive first.
- **Killer**: Raiding is tempting. A dead base attracts no victims. Build, then hunt.

---

## Success Criteria

By the end of early game (first few days) you should have:

- Command Ship built and online
- Ore Extractor and Ore Refinery built and online
- First ore mined and refined to Alpha Matter
- Defense layer online: Orbital Shield, Jamming Satellite, PDC
- Full fleet built: one of each type across all four ambits
- Reactor providing stable power with headroom
- No unrefined ore sitting vulnerable
- Background pipeline running: next mine initiated, aging toward D=3

You are not winning yet. You are alive, defended, and your pipeline is flowing. That is enough.

---

## Canonical Build Sequence (timing reference)

End-to-end ramp from player creation to first combat-ready state. All times are wait-to-D=3.

| Step | Action | Wait | Cumulative |
|------|--------|------|------------|
| 1 | Create player + explore planet | ~30 sec | 0 min |
| 2 | Confirm the Command Ship (granted at first explore) is online and the fleet on station | read only | 0 min |
| 3 | Initiate Ore Extractor (type 14) | ~1 min | 0 min |
| 4 | Initiate Ore Refinery (type 15), one block later | ~57 min | 0 min (parallel) |
| 5 | Initiate Orbital Shield (type 16), only if headroom allows | ~58 min | when capacity allows |
| 6 | Initiate fleet structs (types 2-13), only as headroom allows | 20 min - 1 hr each | when capacity allows |
| 7 | Compute Extractor (~1 min) then Refinery (~57 min) | instant at D=3 | ~57 min |
| 8 | Launch first mine + refine computes together | mine ~17 hr; refine ~34 hr | ~57 min |
| 9 | Compute defense structs (PDC ~3.7 hr, Jamming ~3.7 hr) | instant at D=3 | ~4 hr |
| 10 | Compute fleet structs (longest: Battleship ~1 hr) | instant at D=3 | ~4 hr |
| 11 | Mine settles; stored ore becomes exposed | instant at D=3 | ~17 hr |
| 12 | Keep the already-running refine job tracked and defend | ~17 hr remaining | ~17–34 hr |
| 13 | Refine settles; first Alpha is secure | instant at D=3 | ~34 hr |

**Key insight**: Initiate the Extractor and Refinery within a block of each other, and everything else as soon as your headroom covers its build draw. Builds age in parallel; mine and refine overlap too, so first Alpha lands at ~34 hours instead of ~51.

---

## See Also

- [Mid Game](mid-game.md) — What comes next
- [Async Operations](../../awareness/async-operations.md) — Background PoW, pipeline strategy
- [Resource Scarce](../situations/resource-scarce.md) — When early game goes wrong
- [Tempo](../meta/tempo.md) — Why build order matters
- [Economy of Force](../meta/economy-of-force.md) — Allocating limited early resources
