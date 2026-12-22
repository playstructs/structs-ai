---
description: Check production eligibility and keep stored Ore defended until a refining payout.
---

# Resource Security Decision Tree

**Version**: 1.0.0
**Category**: gameplay
**Type**: decision-tree
**Description**: Protect stored Ore throughout a refining streak.

---

## Decision Flowchart

```mermaid
flowchart TD
    oreCheck{"Stored Ore available?"}
    oreCheck -->|Yes| defend["Keep fleet home and Command Ship online"]
    oreCheck -->|No| mine["Check buried Ore and the extraction slot"]
    defend --> credit{"Refining credit earned this window?"}
    credit -->|Yes| wait["Check payout and next window"]
    credit -->|No| check["Read the rig and current attempt"]
    check --> active{"Active job?"}
    active -->|Yes| proof["Prepare proof and check submission blockers"]
    active -->|No| start["Check power and charge, then activate when eligible"]
    start --> check
    proof --> result["Verify committed credit and payout separately"]
    result --> wait
```

## Security Workflow

1. Check the player's stored Ore separately from the planet's buried Ore. Only the stored balance is raid loot.
2. Maintain both operation streaks when supplied. A visitor blocks submission even behind raised shields. The production deadline continues to apply.
3. A refining payout consumes one stored Ore and credits one Alpha to the player vault. Check how much Ore remains at risk.
4. Before exploring an exhausted planet, consider remaining production work and planetary equipment. Successful exploration destroys the old planet’s structs.

## Related Documentation

- [Resource Allocation Decision Tree](decision-tree-resource-allocation.md) -- Allocating secured resources
- [Combat Decision Tree](decision-tree-combat.md) -- Raid mechanics that threaten ore
- [Reactor vs Generator Decision Tree](decision-tree-reactor-vs-generator.md) -- Converting Alpha Matter to energy
- [5X Framework Decision Tree](decision-tree-5x-framework.md) -- Extract phase resource handling
