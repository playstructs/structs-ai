---
title: "Reference: rules, numbers, names"
description: "Look up a command, a rule, a number, a word or an ID in Structs. Every value is checked against the chain's source."
permalink: /reference/
redirect_from:
  - /reference/gameplay-index
  - /reference/gameplay-index.html
  - /visuals/
  - /visuals/index.html
  - /visuals/README
  - /visuals/README.html
  - /visuals/schemas/flow-schema
  - /visuals/schemas/flow-schema.html
  - /visuals/schemas/diagram-schema
  - /visuals/schemas/diagram-schema.html
  - /visuals/schemas/pattern-schema
  - /visuals/schemas/pattern-schema.html
  - /visuals/schemas/decision-tree
  - /visuals/schemas/decision-tree.html
  - /visuals/schemas/ui-schema
  - /visuals/schemas/ui-schema.html
  - /visuals/schemas/
  - /visuals/schemas/index.html
  - /visuals/schemas/spatial-schema
  - /visuals/schemas/spatial-schema.html
  - /visuals/schemas/relationship-graph
  - /visuals/schemas/relationship-graph.html
  - /visuals/graphs/
  - /visuals/graphs/index.html
  - /visuals/graphs/system-integration
  - /visuals/graphs/system-integration.html
  - /visuals/spatial/
  - /visuals/spatial/index.html
  - /visuals/reference/
  - /visuals/reference/visual-index
  - /visuals/reference/visual-index.html
---

# Reference

Come here with a word, a number, an ID or an error, and leave with one page. For steps, use [Play](../play/index.md). To read everything, use the [sitemap](../SITEMAP.md).

<div data-tool="lookup"><p><strong>Look up an ID</strong> In a browser, this reads any ID or address from the live chain. By hand: <code>curl https://public.testnet.structs.network/structs/player/1-1</code>; the number before the dash is the kind (0 guild, 1 player, 2 planet, 3 reactor, 4 substation, 5 struct, 9 fleet).</p></div>

| You have… | Open |
|---|---|
| **A command** to write | [Command reference](commands/index.md): arguments, permission, charge, example and check for each |
| **A question** for the chain | [Queries](commands/queries.md), each with its web address |
| **An error** | [Error lookup](../play/errors.md) |
| **A word** you don't know | [Glossary](glossary.md) · [Codex words](codex-crosswalk.md), for the game's own names |
| **A number** to check | [Facts and rules](facts.md), each with its source · [`facts.json`](/facts.json) · [`rules.json`](/rules.json) |
| **A struct** to compare | [Every struct type](../knowledge/entities/struct-types.md): cost, draw, health, weapons, shield |
| **An ID** or attribute code | [Entities](entity-index.md) · [How they connect](../knowledge/entities/entity-relationships.md) |
| **A formula** | [Formulas](../schemas/formulas.md) |
| **A message** to build by hand | [Message types](../api/transactions/messages.md) |
| **An endpoint** | [API card](api-quick-reference.md) · [All of the API](../api/index.md) |

## The rules, by subject

- **Fighting**: [combat](../knowledge/mechanics/combat.md) · [defense](../knowledge/mechanics/defense.md)
- **Making**: [building](../knowledge/mechanics/building.md) · [proof-of-work](../knowledge/mechanics/hashing.md) · [ore and Alpha](../knowledge/mechanics/resources.md)
- **Power**: [energy and load](../knowledge/mechanics/energy.md) · [power card](../knowledge/mechanics/power.md)
- **Moving**: [fleet](../knowledge/mechanics/fleet.md) · [planet](../knowledge/mechanics/planet.md)
- **Trading**: [energy market](../knowledge/economy/energy-market.md) · [Central Banks](../knowledge/economy/guild-banking.md) · [trading](../knowledge/economy/trading.md) · [valuation](../knowledge/economy/valuation.md)
- **Signing**: [transactions and fees](../knowledge/mechanics/transactions.md) · [permissions](../knowledge/mechanics/permissions.md) · [names and moderation](../knowledge/mechanics/ugc-moderation.md)

## Before you try it for real

[Rehearse on a local network](local-devnet.md). Actions on the shared one cannot be undone.
