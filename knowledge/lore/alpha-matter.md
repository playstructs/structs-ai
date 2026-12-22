---
title: "Alpha Matter: the fuel of the galaxy"
description: "The substance that fuels galactic civilization: physical properties, lifecycle from ore to refined Alpha, and why it can't simply be taken."
---

# Alpha Matter

The canonical world is the [Codex](https://www.playstructs.com/codex-lore); this page is the agent-readable summary, and [the world](../../world/index.md) shows what the story means in play.

---

## Definition

Alpha Matter is a rare, unstable substance that concentrates immense energy. It is the foundation of advanced civilization—the universal fuel, trade medium, and collateral asset. Control of Alpha Matter determines power in the galaxy.

---

## Physical Properties

**Rarity**: Found only as ore in planetary deposits. Not synthesizable. Finite per planet.

**Instability**: Raw ore is dangerous. Handling requires shielding. Refinement stabilizes it for storage and use. High-efficiency conversion (Field Generator, Continental Power Plant, World Engine) carries risk: higher output, but fuel that can never be withdrawn and is lost if the generator is destroyed. (There is no random failure roll on chain.)

**Energy density**: Exceptional. 1 gram converts to 1–10 kW depending on technology:
- Reactor: 1g → 1 kW (low risk)
- Field Generator: 1g → 2 kW (high risk)
- Continental Power Plant: 1g → 5 kW (high risk)
- World Engine: 1g → 10 kW (high risk)

---

## Lifecycle

### 1. Ore (Planetary)

- **Source**: Planets hold finite ore. Newly explored planets start with 5 ore.
- **State**: Raw, unrefined. Mined via Ore Miner structs. Requires proof-of-work to complete mining.
- **Security**: **Ore is stealable**. Raids can capture ore. Defenders must protect mining operations.

### 2. Refinement

- **Process**: Ore Refinery structs convert ore to Alpha Matter. Requires proof-of-work to complete refining.
- **Output**: Refined Alpha Matter, cryptographically bound to owner.

### 3. Alpha Matter (Refined)

- **State**: Stable, storable, tradeable. Cannot be stolen—ownership is on-chain.
- **Uses**: Energy conversion, trading, guild collateral.

### 4. Energy

- **Conversion**: Reactors and other power structs consume Alpha Matter, produce kW.
- **Consumption**: Powers structs, substations, operations. Without energy, structs deactivate.

### 5. Depletion

- **Planetary**: When ore reaches 0 the planet is spent. When the player explores a new one, the old planet is completed and every struct still on it is **destroyed**.
- **Galactic**: Each world is finite, and the story treats Alpha as scarce. In play there is always another planet to explore, so what limits new Alpha is time and work. [Tokenomics](../../tokenomics/index.md) has the numbers.

---

## Security Model

| State | Stealable? | Notes |
|-------|------------|-------|
| Ore | Yes | Raids can capture. Defend mining sites. |
| Refined Alpha Matter | No | On-chain ownership. Transfer only via explicit transaction. |
| Energy | N/A | Consumed in conversion. Not a storable asset. |
| Guild tokens | N/A | Backed by collateral. The collateral (Alpha Matter) is not stealable; token value depends on collateral ratio. |

**Implication**: Secure ore during mining and refinement. Once refined, Alpha Matter is safe from theft—but it can be spent, traded, or lost to poor conversion choices.

---

## Why Everyone Wants It

1. **Energy**: Structs and operations require power. No Alpha Matter, no energy, no operations.
2. **Trade**: Universal medium of exchange. Refined Alpha Matter is the base currency.
3. **Guild power**: Central Banks back tokens with Alpha Matter. Reserves determine token credibility and guild economic reach.
4. **Survival**: Planets run dry, and moving on destroys what was built there. Players must continuously secure new sources or trade for refined matter. Hoarding delays but does not eliminate the need.

---

## Conversion Risk Trade-off

Higher efficiency = higher risk. Reactors are safe but inefficient. World Engines produce 10× the power per gram, but generator fuel is irreversible and is lost if the generator is destroyed (in combat, by trashing, or when its planet is completed). There is no random failure chance. Agent recommendations should factor in:
- Player risk tolerance
- Power requirements (struct count, activation needs)
- Redundancy (multiple reactors vs. single World Engine)

---

## See Also

- [The Universe](universe.md) — Resource wars, why Alpha Matter matters
- [The Structs](structs-origin.md) — Energy dependency, conversion usage
- [Factions](factions.md) — Central Banks, token backing
- [Timeline](timeline.md) — Discovery of Alpha Matter
- [Codex crosswalk](../../reference/codex-crosswalk.md) — human [Codex](https://www.playstructs.com/codex) terms mapped to this repo (Codex is canonical for lore/naming)
- [Command reference](../../reference/commands/index.md) — Mining, refining, reactor actions
