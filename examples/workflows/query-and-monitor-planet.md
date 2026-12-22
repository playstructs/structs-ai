---
description: "A worked monitoring workflow: query a planet, then watch it for changes over time."
---

# Query and Monitor Planet

**Workflow**: query-and-monitor-planet

---

## Description

Query planet information and set up monitoring via streaming. The four HTTP calls need a webapp login. Here `response.body` is the parsed JSON envelope.

## Prerequisites

- `planet_id`

## Steps

### 1. Get Planet Information

- **Endpoint**: `webapp-planet-by-id`
- **Method**: `GET`
- **URL**: `http://localhost:8080/api/planet/{planet_id}`

**Parameters**:

| Parameter | Example Value |
|-----------|---------------|
| planet_id | `2-1` |

**Data Extraction**:

- `planet_id` from `response.body.data.id`
- `owner` from `response.body.data.owner`
- `planet_name` from `response.body.data.name`

**Expected Response**:

- **Status**: `200`
- **Schema**: [Structs Entity Definitions](../../schemas/entities.md)

**Error Handling**:

| Status | Action |
|--------|--------|
| 200 with `data: null` | Planet not found - verify planet_id |
| 401 | Log in first |

### 2. Get Planetary Shield Health

- **Endpoint**: `webapp-planet-shield-health`
- **Method**: `GET`
- **URL**: `http://localhost:8080/api/planet/{planet_id}/shield/health`

**Parameters**:

| Parameter | Value |
|-----------|-------|
| planet_id | `{{step1.extract.planet_id}}` |

**Data Extraction**:

- `shield_percentage` from `response.body.data.health`, a percentage from 0 to 100

**Expected Response**:

- **Status**: `200`
- **Schema**: [API Response Schemas](../../schemas/responses.md)

**Error Handling**:

| Status | Action |
|--------|--------|
| 401 | Log in first |

### 3. Check for Active Raids

- **Endpoint**: `webapp-planet-raid-active`
- **Method**: `GET`
- **URL**: `http://localhost:8080/api/planet/{planet_id}/raid/active`

**Parameters**:

| Parameter | Value |
|-----------|-------|
| planet_id | `{{step1.extract.planet_id}}` |

**Data Extraction**:

- `has_active_raid` from `response.body.data !== null`
- `raid_info` from `response.body.data`: `planet_id`, `fleet_id`, `status`, `updated_at`, `fleet_owner`

**Expected Response**:

- **Status**: `200`
- **Schema**: [Structs Entity Definitions](../../schemas/entities.md)

`data` is null if there is no active raid.

**Error Handling**:

| Status | Action |
|--------|--------|
| 401 | Log in first |

### 4. Get All Structs on Planet

- **Endpoint**: `webapp-struct-list-by-location`
- **Method**: `GET`
- **URL**: `http://localhost:8080/api/struct/list/location/{location_id}/page/{page}`

**Parameters**:

| Parameter | Value |
|-----------|-------|
| location_id | `{{step1.extract.planet_id}}` |
| page | `1` (fixed page size 100 — if `data.length === 100`, fetch the next page) |

**Data Extraction**:

- `structs` from `response.body.data`
- `struct_count` from `response.body.data.length`

**Expected Response**:

- **Status**: `200`
- **Schema**: [Structs Entity Definitions](../../schemas/entities.md)

**Error Handling**:

| Status | Action |
|--------|--------|
| 200 with an empty `data` array | No structs there |

### 5. Subscribe to Planet Updates via GRASS/NATS

Set up real-time monitoring via streaming.

- **Endpoint**: `grass-nats-protocol`
- **Method**: `NATS`
- **Connection URL**: `nats://localhost:4222`

**Subscription**:

- **Subject**: `structs.planet.{{step1.extract.planet_id}}.*`
- Subscribe to planet-specific events

**Events**:

- `raid_status`
- `shield_change`
- `block_raid_start`
- `fleet_arrive`
- `fleet_depart`

**Documentation**: See [Streaming Protocol](../../protocols/streaming.md)

**Error Handling**:

| Error | Action |
|-------|--------|
| connection_error | NATS connection failed - check NATS server |
| subscription_error | Subscription failed - verify subject pattern |

## Result

```json
{
  "planet": {
    "id": "{{step1.extract.planet_id}}",
    "name": "{{step1.extract.planet_name}}",
    "owner": "{{step1.extract.owner}}",
    "shield": {
      "health_percentage": "{{step2.extract.shield_percentage}}"
    },
    "raid": {
      "active": "{{step3.extract.has_active_raid}}",
      "info": "{{step3.extract.raid_info}}"
    },
    "structs": {
      "count": "{{step4.extract.struct_count}}",
      "list": "{{step4.extract.structs}}"
    }
  },
  "monitoring": {
    "streaming_subject": "structs.planet.{{step1.extract.planet_id}}.*",
    "status": "subscribed"
  }
}
```

## Notes

This workflow demonstrates querying planet information and setting up real-time monitoring. Steps 2-4 can be executed in parallel for better performance. Step 5 establishes a streaming connection for real-time updates.
