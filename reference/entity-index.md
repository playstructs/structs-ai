---
title: "Entity index: every game object type"
description: "Every kind of game object: its ID prefix, how to read it, the fields that matter most, and the page that explains it."
---

# Entities

The number before the dash says what an ID is. `5-31` is a struct. Read any of them with `structsd query structs [kind] [id]`, or at `https://public.testnet.structs.network/structs/[kind]/[id]` with no key.

| ID | What it is | Read it with | Look at first | Explained in |
|---|---|---|---|---|
| `0-N` | Guild | `guild` | `entrySubstationId`, `joinInfusionMinimum` | [Guild](../schemas/entities/guild.md) |
| `1-N` | Player | `player` | `gridAttributes`: `ore` (stored), `load`, `structsLoad`, `capacity`. `playerInventory.rocks` is Alpha | [Player](../schemas/entities/player.md) |
| `2-N` | Planet | `planet` | `gridAttributes.ore` (still buried), `Planet.locationListStart` (a visitor), the slots | [Planet](../schemas/entities/planet.md) |
| `3-N` | Reactor | `reactor` | `validator`, `defaultCommission` | [Reactor](../schemas/entities/reactor.md) |
| `4-N` | Substation | `substation` | `gridAttributes.connectionCapacity`: the share each player gets | [Substation](../schemas/entities/substation.md) |
| `5-N` | Struct | `struct` | `structAttributes`: `health`, `isBuilt`, `isOnline` | [Struct](../schemas/entities/struct.md) |
| `6-N` | Allocation | `allocation` | `sourceObjectId`, `destinationId` | [Allocation](../schemas/entities/allocation.md) |
| `9-N` | Fleet | `fleet` | `status`, `locationId`, `commandStruct` | [Fleet](../schemas/entities/fleet.md) |
| `10-N` | Provider | `provider` | `rate`, `accessPolicy` | [Provider](../schemas/entities/provider.md) |
| `11-N` | Agreement | `agreement` | `providerId`, `capacity`, `endBlock` | [Agreement](../schemas/entities/agreement.md) |
| `12-N` | Fleet Depot (new in v0.24.0) | `fleet-depot` | listings and stock | [Fleet Depot](../knowledge/mechanics/fleet-depot.md) |

Some things have no numbered ID of their own:

| What it is | Named by | Read it with |
|---|---|---|
| Struct type | a plain number, 1 to 22 | `struct-type 14`. All of them: [Struct types](../knowledge/entities/struct-types.md) |
| Vault | its player's or guild's ID | `vault [player-id]` |
| Address | `structs1...` | `address [address]`, which answers with the player it belongs to |
| Infusion | what was infused, then the address | `infusion [destination-id] [address]` |
| Permission | `object@player` or `8-address@0` | [Permissions](../knowledge/mechanics/permissions.md) |

**A missing number means 0.** The command line leaves zero values out of its answer; the web address prints `"0"`.

How they connect: [Entity relationships](../knowledge/entities/entity-relationships.md). A word you do not know: [Glossary](glossary.md).
