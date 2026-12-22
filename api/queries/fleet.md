---
title: Fleet and raid work queries
description: "Query fleets on the consensus network: status, location, the Command Ship, and which structs are aboard."
---

# Fleet Query Endpoints

- **Entity**: Fleet
- **Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
- **Base Path**: `/structs`
{: .cx-spec}

---

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/fleet/{id}` | Get fleet by ID | No | No |
| GET | `/structs/fleet` | List all fleets | No | Yes |
| GET | `/structs/fleet_by_index/{index}` | Get fleet by index | No | No |
| GET | `/structs/work/raid/{fleetId}` | Get raid work at the query height | No | No |

```sh
structsd query structs fleet 9-7
structsd query structs fleet-by-index 7
structsd query structs fleet-all
structsd query structs raid-work 9-7
```

---

## Endpoint Details

### Get Fleet by ID

`GET /structs/fleet/{id}`

Read `Fleet.owner`, `status`, `locationType` and `locationId`. The Command Ship is in `commandStruct` separately from the four ordinary ambit arrays. Check `locationListForward` toward the front and `locationListBackward` toward the tail. Only an away fleet with an empty forward link and a matching planet `locationListStart` can finish a raid.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `id` | string | Yes | entity-id | Fleet identifier |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [fleet](../../schemas/entities/fleet.md)

---

### List All Fleets

`GET /structs/fleet`

Read the `Fleet` array and pass the next pagination key until exhausted.

#### Response

- **Content-Type**: `application/json`
- **Schema**: [fleet](../../schemas/entities/fleet.md) (array)

---

### Get Fleet by Index

`GET /structs/fleet_by_index/{index}`

Returns a fleet by its index value.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `index` | uint64 | Yes | Decimal | Fleet index, e.g. 7 for 9-7 |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [fleet](../../schemas/entities/fleet.md)

### Get Raid Work

New in [v0.24.0](../../reference/commands/index.md#versions); a v0.23.0 network answers HTTP 501.

`GET /structs/work/raid/{fleetId}` returns a `WorkView` for a canonical fleet ID. Check `objectId`, `planetId`, `height` and `status`.

| Status | What to do |
|---|---|
| `closed`, `queued`, `invalid` | No usable challenge. A queued or shielded visitor may still see a shield and range. |
| `waiting` | Work on the challenge and track `firstLegalHeight`. Work and limit are zero until the gate opens. |
| `eligible` | Recheck the challenge, front position, owner power and current inclusive `limit` before submission. |

The `challenge` is base64 in query JSON. Treat uint64 values as exact integers. `displayedShield` and `workRange` differ, for example 212 and 165. A shield change can move the first legal height in either direction. Promotion requires the new fleet’s challenge. See [raid mechanics](../../knowledge/mechanics/combat.md#scouting-a-raid-target).
