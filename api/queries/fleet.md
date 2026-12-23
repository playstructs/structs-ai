---
title: "Read a fleet or raid (chain API)"
description: "Query fleets on the consensus network: status, location, the Command Ship, and which structs are aboard."
---

# Read a fleet or raid

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address. Every field: [Fleet](../../schemas/records.md#fleet).

| `GET` | Gives |
|---|---|
| `/structs/fleet/{id}` | One fleet |
| `/structs/fleet` | Every fleet, in pages |
| `/structs/fleet_by_index/{index}` | The same by number: `7` for `9-7` |
| `/structs/work/raid/{fleetId}` | Raid work at the query height |

```sh
structsd query structs fleet 9-7
structsd query structs fleet-by-index 7
structsd query structs fleet-all
structsd query structs raid-work 9-7
```

## Get Fleet by ID

`GET /structs/fleet/{id}`

Read `Fleet.owner`, `status`, `locationType` and `locationId`. The Command Ship is in `commandStruct` separately from the four ordinary ambit arrays. Check `locationListForward` toward the front and `locationListBackward` toward the tail. Only an away fleet with an empty forward link and a matching planet `locationListStart` can finish a raid.

## Get Raid Work

New in [v0.24.0](../../reference/commands/index.md#versions); a v0.23.0 network answers HTTP 501.

`GET /structs/work/raid/{fleetId}` returns a `WorkView` for a canonical fleet ID. Check `objectId`, `planetId`, `height` and `status`.

| Status | What to do |
|---|---|
| `closed`, `queued`, `invalid` | No usable challenge. A queued or shielded visitor may still see a shield and range. |
| `waiting` | Work on the challenge and track `firstLegalHeight`. Work and limit are zero until the gate opens. |
| `eligible` | Recheck the challenge, front position, owner power and current inclusive `limit` before submission. |

The `challenge` is base64 in query JSON. Treat uint64 values as exact integers. `displayedShield` and `workRange` differ, for example 212 and 165. A shield change can move the first legal height in either direction. Promotion requires the new fleet’s challenge. See [raid mechanics](../../knowledge/mechanics/combat.md#scouting-a-raid-target).
