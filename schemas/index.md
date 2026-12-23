---
title: Schemas for entities, formats, and formulas
description: "JSON schemas and data shapes for Structs: entities, minimal projections, formats, formulas, requests, responses, and validation."
permalink: /schemas/
---

# Schemas

Which fields an object has, and what type each one is. Load the one file you need, not the folder.

**Two things catch everyone:** numbers arrive as strings, and an ID is a type and an index, as in `1-42`. [Formats](formats.md) has both.

| You need | Open |
|---|---|
| One kind of object | [One file for each entity](entities/README.md) · [all of them on one page](entities.md) |
| Only the fields that matter | [Minimal schemas](minimal/README.md): planet, player, struct |
| IDs, addresses, amounts | [Formats](formats.md) · [validation](validation.md) |
| The arithmetic | [Formulas](formulas.md): load, capacity, damage, proof-of-work |
| What to send, and what comes back | [Requests](requests.md) · [responses](responses.md) · [errors](errors.md) · [actions](actions.md) |
| To sign in | [Authentication](authentication.md) |
| Several objects together | [Game state](game-state.md) · [gameplay](gameplay.md) · [economics](economics.md) · [markets](markets.md) · [trading](trading.md) |
| A Guild Stack's tables | [Database schema](database-schema.md): not the same shape as the chain's JSON |
| Types for your own code | [Code structures](code-structures.md) |
