---
title: "Read a player (chain API)"
description: "One request for a player's power, ore, Alpha and last action, the field that answers each question, and a second request for their guild's power."
find: get player state, player state api, read a player, is a player online, player power, player ore, player balance, player charge
---

# Read a player

```bash
curl https://public.testnet.structs.network/structs/player/1-1000
```

```json
{
  "Player": { "id": "1-1000", "guildId": "0-1", "substationId": "4-1", "planetId": "2-1", "fleetId": "9-1000", "guildRank": "101", "primaryAddress": "structs1…" },
  "gridAttributes": { "capacity": "50000000", "load": "0", "structsLoad": "50000000", "connectionCapacity": "0", "lastAction": "12345", "ore": "0" },
  "playerInventory": { "rocks": { "denom": "ualpha", "amount": "2500000" } }
}
```

The values are an example. Every one is a string. Power is in milliwatts, so `50000000` is 50,000 W.

| You want | Read |
|---|---|
| Alpha they can spend | `playerInventory.rocks.amount`, in millionths. This is their vault, not their key |
| Ore a raid could take | `gridAttributes.ore` |
| Power their structs draw | `gridAttributes.structsLoad` |
| Power they give away | `gridAttributes.load` |
| Stored primary power | `gridAttributes.capacity` |
| Charge | The current block height minus `gridAttributes.lastAction` |
| Their planet, fleet, guild | `Player.planetId`, `Player.fleetId`, `Player.guildId` |
| Their structs | No query lists them. Read the planet and the fleet, and take the IDs in `space`, `air`, `land` and `water`, plus the fleet's `commandStruct`. [A program that does it](../../examples/working-api-examples.md) |
| Whether they are online | Needs one more read, below |

Every field: [Player](../../schemas/records.md#player).

## Is the player online?

No field says so. Their guild's substation gives them power too, so read it with the `substationId` you just got:

```bash
curl https://public.testnet.structs.network/structs/substation/4-1
```

A player is online when `load + structsLoad` is no more than `usablePrimaryCapacity` from [`owner-reactor-diversity`](reactor.md#owner-reactor-diversity) plus the **substation's** `connectionCapacity`. With no substation, that last part is 0. Use the connected station’s share and a complete infusion inventory at the same height. Stored `capacity` can overstate usable supply.

## Every request

| Path | Gives |
|---|---|
| `GET /structs/player/{id}` | One player. A wrong ID is HTTP 500 with `object not found` |
| `GET /structs/player` | Every player, [in pages](../endpoints.md#rules-for-every-chain-read) |
| `GET /structs/vault/{ownerId}` | `ownerId`, `address` and `provisioned` |

A vault's address is worked out from its owner, so you can read it before anything is in it, and it can hold coins with `provisioned` still false. Guild tokens are there too: ask the bank module for the balances at that address. A Fleet Depot (`12-N`) has a vault as well, but it can [only be used for trades](guild.md#fleet-depot).

History, lists and rankings: [read a player from a guild's API](../webapp/player.md), which needs a sign-in.
