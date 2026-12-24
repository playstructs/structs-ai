---
description: "Ore, Alpha Matter, and energy: resource types, how they flow, conversion rates, production credits, and the security model."
redirect_from:
  - /visuals/graphs/resource-flow
  - /visuals/graphs/resource-flow.html
---

# Resource Mechanics

Ore, Alpha and energy: what each one is, how one becomes the next, and which can be taken from you.

---

## Resource Types

| Resource | Unit | Stealable | Refinement | Location |
|----------|------|-----------|------------|----------|
| Alpha Ore (unmined) | grams | No | Required | Planet — `buriedOre` (`BuriedOreAttributeId`); extracted by Ore Extractor |
| Alpha Ore (mined) | grams | **Yes** | Required | Player — `storedOre` (`StoredOreAttributeId`); stolen in raids |
| Alpha Matter | grams | No | Output | The owner's **vault** (`ualpha`; read as `playerInventory.rocks` or `bank balances [vault-address]`) |
| Energy | Watts | N/A | N/A | Ephemeral, shared across structs |

These are **different attribute ids on different objects**. LCD/query payloads often expose both as `gridAttributes.ore`. The planet's `ore` and the player's `ore` are not the same field even though they share a display name. A raider checking loot must read the **player** field (`storedOre` / `StoredOreAttributeId`).

---

## Alpha Ore

- Mined from planets via Ore Extractor
- Stored as `storedOre` (`StoredOreAttributeId`) on the **player** object. Player queries label this `gridAttributes.ore` — that is not the planet's buried ore, and it is not the bank balance (`ualpha`). Query the **player** to check stealable holdings.
- Must be refined to Alpha Matter before secure use
- **Extraction rate**: 1 Ore per mining payout after consecutive credits
- **Planet starting ore**: 5 (fixed for all planets)

---

## Alpha Matter

- Refined from Alpha Ore (1:1 conversion)
- **On-chain**: 1 gram = 1,000,000 micrograms (ualpha)
- Cannot be stolen
- Uses: energy production, trading, guild collateral

---

## Conversion Rates

### Ore → Alpha Matter

| Input | Output |
|-------|--------|
| 1 ore | 1,000,000 micrograms (1 gram) Alpha Matter |

### Alpha Matter → Energy

| Facility | Rate | Risk |
|----------|------|------|
| Reactor | 1g = 1 kW before commission (~96% to you) plus a diversity bonus of up to +50% when stake is spread across 10+ reactors | Low |
| Field Generator | 1g = 2 kW | High |
| Continental Power Plant | 1g = 5 kW | High |
| World Engine | 1g = 10 kW | High |

---

## Production windows

Use [production queries](../../api/queries/production.md) to read the current rules. Each player has one mining slot and one refining slot. Each slot can earn one step per window. The default window lasts 86,400 seconds and ends at midnight UTC.

| Operation | Input required at activation and submission | Default payout |
|-----------|-------------------------------------------|----------------|
| Mine | Buried Ore on active home planet | Three consecutive credits transfer one Ore to the player |
| Refine | Player's stored Ore | Six consecutive credits consume one Ore and deposit 1,000,000 ualpha in the vault |

A built rig starts offline. Activate it for each step and confirm credit before the deadline. The first committed block at or after midnight UTC starts the next day. Check the block time as well as the height. A credit releases power and takes the rig offline. Missing a full window breaks the streak. One player can advance both operations in a window.

## The Ore Vulnerability Window

Exposure starts at each mining payout. A successful raid takes **all** stored Ore at settlement. A running refinery leaves that Ore exposed until the payout consumes it. Keep the fleet on station with the Command Ship online and defend it.

A visiting fleet blocks both kinds of production submission even while shields hold. You can activate and compute under blockade. Recheck the job, its deadline and input Ore once the visitors leave. See [production recovery](/skills/structs-production/SKILL.html).

## Security Model

| State | Location | Stealable | Action |
|-------|----------|-----------|--------|
| Unmined ore (`buriedOre` / `BuriedOreAttributeId`) | Planet | No | Mine with Ore Extractor → moves to player `storedOre` |
| Mined ore (`storedOre` / `StoredOreAttributeId`) | Player | **Yes** | Protect stored Ore through the final refining credit |
| Alpha Matter | Owner's vault | No | Secure — refined Alpha is deposited in the player vault, which raids cannot touch; spend it from there (infusions, agreements, guild founding) or `player-send` it to a key |

**Strategy**: Refine ore as soon as mined to minimize raid exposure. Keep enough Alpha in your vault for the next thing you plan to buy. Nobody can take it from there.

Destruction clears the rig’s streak. Rebuilding keeps any existing owner lock for this window. Earned inventory survives the loss of a producer.

---

## Energy (Watts)

- Ephemeral: must be consumed on production
- Shared across connected structs
- Produced from Alpha Matter via Reactor or Generators
- Measured in milliwatts (1 W = 1,000 mW) for capacity/load

---

## See Also

- [Combat](combat.md) — Raid loot (unrefined ore only)
- [Planets](planet.md) — Ore depletion, planet destruction
- [Structs Economic Entity Definitions](../../tokenomics/index.md) — Economic entity definitions
- [Structs Formula Definitions](../../schemas/formulas.md) — Ore mining/refining formulas
- [Command reference](../../reference/commands/index.md) — Mining/refining actions
