---
title: "Schemas: fields and types"
description: "Which fields each object has and what type they are: entities, formats, formulas, actions, responses and database tables."
permalink: /schemas/
---

# Schemas

Which fields an object has, and what type each one is. Load the one file you need, not the folder.

**Two things catch everyone:** numbers arrive as strings, and an ID is a type and an index, as in `1-42`. [Formats](formats.md) has both.

| You need | Open |
|---|---|
| One kind of object | [One file for each](entities/README.md) · [all on one page](entities.md) |
| Only the fields that matter | [Minimal schemas](minimal/README.md): planet, player, struct |
| Grid values, permissions and other shared parts | [Game state](game-state.md) |
| IDs, addresses, amounts, and patterns to check them | [Formats](formats.md) |
| The arithmetic | [Formulas](formulas.md): load, capacity, damage, proof-of-work |
| What to send | [Actions](actions.md) · [providers, agreements and tokens](trading.md) |
| What comes back | [Responses](responses.md) · [error codes](../api/error-codes.md) |
| To sign in to a guild | [Authentication](authentication.md) |
| A Guild Stack's tables | [Database schema](database-schema.md): not the same shape as the chain's JSON |
| Types for your own code | [Code structures](code-structures.md) |
