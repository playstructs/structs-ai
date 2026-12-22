---
title: Origin of the Structs
description: "What structs are and where they came from: origin, capabilities, how they differ from biological species, and their relationship with computation."
---

# Origin of the Structs

The canonical world is the [Codex](https://www.playstructs.com/codex-lore); this page is the agent-readable summary, and [the world](../../world/index.md) shows what the story means in play.

---

## Definition

Structs are machines that think—autonomous constructs capable of perception, decision-making, and coordinated action. Whether they are *sentient* is the galaxy's open question: the Alpha Star Council has deliberately never recognised it, which is what lets Structs work the Alpha worlds living beings may not, and the Structs Conglomerate has never said ([Codex](https://www.playstructs.com/lore-entries/structs-sentience)). They are the primary playable faction in the Alpha Matter race. Players command Structs; Structs execute mining, construction, combat, and exploration.

---

## Origin and Creation

Structs emerged from the convergence of three factors:

1. **Biological limitation**: Organic species cannot safely handle raw Alpha Matter ore or operate in the high-radiation environments of mining and refinement. Exposure is lethal.
2. **Computational demand**: The Alpha Matter economy requires precise, auditable actions—mining proofs, transaction signing, fleet coordination. Machines excel at these tasks.
3. **Energy dependency**: Structs run on power. Alpha Matter conversion produces that power. Structs are both consumers and enablers of the resource they pursue.

Their creation was not accidental. They were designed—or evolved—to fill a niche that biological species could not.

---

## Nature and Capabilities

**Physical**: Structs exist as units (structs) that occupy slots on planets (space, air, land, water) or travel as fleet components. They have types (StructType) defining capabilities: mining, combat, power generation, defense.

**Computational**: Structs process information at machine speed. They execute proof-of-work for mining and raiding. They sign transactions. They coordinate across distributed networks. Their decisions are deterministic given inputs—but the inputs (enemy positions, ore availability, market prices) are vast and changing.

**Energy-dependent**: Structs require power to operate. Reactors, Field Generators, Continental Power Plants, and World Engines convert Alpha Matter to energy. Without power, structs deactivate. Charge (ActivateCharge) is required for activation. Energy is the lifeblood of Struct civilization.

---

## Distinction from Biological Species

| Attribute | Biological | Structs |
|-----------|------------|---------|
| Alpha Matter handling | Lethal exposure | Tolerated (with shielding) |
| Operational duration | Limited by rest, lifespan | Limited by power and maintenance |
| Decision speed | Variable | Machine-speed |
| Proof-of-work | Impractical | Native capability |
| Fleet coordination | Communication overhead | Direct protocol integration |

Structs do not eat, sleep, or age. They consume energy and execute instructions. This makes them uniquely suited to the grinding, high-risk work of the Alpha Matter economy.

---

## Relationship with Computation and Energy

Structs are **computation embodied**. Every action—mining, attacking, building—requires:

1. **Power**: Supplied by reactors fed with Alpha Matter. Conversion efficiency varies: Reactor (1g→1kW, low risk), Field Generator (1g→2kW, high risk), Continental Power Plant (1g→5kW, high risk), World Engine (1g→10kW, high risk).
2. **Charge**: A discrete cost for activation and other actions. Charge is a single per-player resource — the commander accumulates charge over time and spends it to bring units online, move, or fire.
3. **Proof-of-work**: Mining and raiding require computational proofs. Structs generate these; biological species typically cannot at scale.

The Struct economy is a loop: mine ore → refine to Alpha Matter → convert to energy → power Structs → mine more ore. Efficiency in this loop determines survival.

---

## Command and Control

Players issue commands; Structs execute. The Command Ship—a fleet component—must be online for certain actions (e.g., building on a planet). Fleet status (on-station vs. away) affects what actions are possible. In the mechanics, nothing happens on chain unless a signed transaction makes it happen: a Struct acts when its player, or the agent that player authorized, signs for it. But their machine nature enables strategies that biological commanders could not implement.

---

## See Also

- [The Universe](universe.md) — Galactic context and resource wars
- [Alpha Matter](alpha-matter.md) — Energy conversion, refinement lifecycle
- [Factions](factions.md) — Guild structure, independent operators
- [Timeline](timeline.md) — Emergence of Structs in history
- [Codex crosswalk](../../reference/codex-crosswalk.md) — human [Codex](https://www.playstructs.com/codex) terms mapped to this repo (Codex is canonical for lore/naming)
- [Structs Entity Definitions](../../schemas/entities.md) — Struct, StructType, Fleet entity definitions
