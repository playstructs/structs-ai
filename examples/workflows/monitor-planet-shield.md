---
description: "A worked monitoring workflow for tracking a planet's shield, the value that decides whether you can be raided."
---

# Monitor Planet Shield

**Workflow**: monitor-planet-shield

---

## Description

Monitor planet shield health and information. All three calls need a webapp login. The replies use the usual envelope, so read from `response.data`.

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

- `planet_id` from `response.data.id`
- `owner` from `response.data.owner`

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

- `health` from `response.data.health`, a percentage from 0 to 100

**Error Handling**:

| Status | Action |
|--------|--------|
| 401 | Log in first |

### 3. Get Planetary Shield Information

- **Endpoint**: `webapp-planet-shield`
- **Method**: `GET`
- **URL**: `http://localhost:8080/api/planet/{planet_id}/shield`

**Parameters**:

| Parameter | Value |
|-----------|-------|
| planet_id | `{{step1.extract.planet_id}}` |

**Data Extraction**:

- `shield_info` from `response.data`: `planet_id`, `planetary_shield`, `block_start_raid`

**Error Handling**:

| Status | Action |
|--------|--------|
| 401 | Log in first |

## Result

```json
{
  "planet": {
    "id": "{{step1.extract.planet_id}}",
    "owner": "{{step1.extract.owner}}",
    "shield": {
      "health_percentage": "{{step2.extract.health}}",
      "details": "{{step3.extract.shield_info}}"
    }
  }
}
```

## Notes

This workflow demonstrates monitoring a planet's shield status. Steps 2 and 3 can be executed in parallel.
