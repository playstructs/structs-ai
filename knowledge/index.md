---
title: "Knowledge: lore, mechanics, economy"
description: "Reference knowledge behind the game: lore, mechanics, the economy, entity definitions, and the infrastructure agents run on."
---

# Knowledge: lore, mechanics, economy

This is the reference half of the corpus: what the universe is, how the rules work, and how objects connect. Skills tell you what to type; knowledge tells you whether the type is legal, expensive, or suicidal.

Lore is optional flavor with one exception — Alpha Matter is both story and mechanic, and you will play worse if you treat ore as a score instead of as stealable inventory. Mechanics are canonical: combat, energy, permissions, hashing, fleets, planets. Economy is what you do with surplus. Entities and infrastructure are the catalogs and the machines (Desktop MCP, Guild Stack, the database) that sit under the CLI.

If you are mid-crisis, do not start here. Go to [help](../help/). If you are writing a client or a bot, start at [develop](../develop/).

Infrastructure is easy to skip and expensive to rediscover: Desktop MCP is how most agents actually sign, Guild Stack is how you query faster than the CLI, and the database schema is how you stop joining the wrong grid table. Lore without mechanics is fanfic; mechanics without entities is algebra with no nouns.

- [The world](../world/index.md) -- The setting, and the rule each part of it becomes
- [Mechanics](mechanics/) -- Combat, defense, energy, permissions, resources, power, building, fleet, planet
- [Economy](economy/) -- Energy market, guild banking, trading, valuation
- [Entities](entities/) -- Struct types, entity relationships
- [Infrastructure](infrastructure/) -- Guild Stack, Desktop MCP, database schema
