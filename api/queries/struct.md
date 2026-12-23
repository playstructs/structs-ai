---
title: "Read a struct (chain API)"
description: "Query structs on the consensus network: type, health, status, ambit, and which planet or fleet it belongs to."
---

# Read a struct

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address. Every field: [Struct](../../schemas/records.md#struct).

| `GET` | Gives |
|---|---|
| `/structs/struct/{id}` | One struct |
| `/structs/struct` | Every struct, in pages |

## Get Struct by ID

`GET /structs/struct/{id}`

Its [status and health](struct-attribute.md) come with it, in `structAttributes`. There is no list by owner: read the [player's planet and fleet](player.md) instead.

On v0.24.0 an unfinished build can carry `buildOpening.startHeight` and `buildOpening.header`. Ask [build-work](production.md#build-and-raid-openings) for the challenge and the current target.

An Ore Extractor (type 14) or Ore Refinery (type 15) finishes construction offline. Query [production](production.md#player-slots-and-rig-view) by this ID for activation readiness and the live job, including when the player slot is unbound.
