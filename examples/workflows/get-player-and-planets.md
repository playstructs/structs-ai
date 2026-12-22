---
description: "A worked query workflow: fetch a player and the planets they hold, with prerequisites and the expected result."
---

# Get Player and Planets

**Workflow**: get-player-and-planets

---

## Description

Get player information and their planets - Multi-step API workflow.

## Prerequisites

A webapp login. `GET /api/player/{player_id}` needs one. Step 2 reads the chain and does not.

## Steps

### 1. Get Player Information

- **Endpoint**: `webapp-player-by-id`
- **Method**: `GET`
- **URL**: `http://localhost:8080/api/player/{player_id}`

**Parameters**:

| Parameter | Example Value |
|-----------|---------------|
| player_id | `1-11` |

**Data Extraction**:

- `player_id` from `response.data.id`
- `guild_id` from `response.data.guild_id`

**Expected Response**:

- **Status**: `200`
- **Schema**: [API Response Schemas](../../schemas/responses.md)

**Error Handling**:

| Status | Action |
|--------|--------|
| 200 with `data: null` | Player not found - verify player_id |
| 401 | Log in first |
| 500 | Server error - retry with exponential backoff |

### 2. Get Planets Owned by Player

- **Endpoint**: `planet-by-player`
- **Method**: `GET`
- **URL**: `http://localhost:1317/structs/planet_by_player/{playerId}`

**Parameters**:

| Parameter | Value |
|-----------|-------|
| playerId | `{{step1.extract.player_id}}` |

**Data Extraction**:

- `planets` from `response.Planet`

**Expected Response**:

- **Status**: `200`
- **Schema**: [Structs Entity Definitions](../../schemas/entities.md)

**Error Handling**:

| Status | Action |
|--------|--------|
| 200 with an empty `Planet` array | The player has no planet |
| 500 | Server error - retry with exponential backoff |

## Result

```json
{
  "player": "{{step1.response.data}}",
  "guild_id": "{{step1.extract.guild_id}}",
  "planets": "{{step2.extract.planets}}"
}
```

## Notes

This workflow demonstrates chaining API calls where step 2 depends on data from step 1.
