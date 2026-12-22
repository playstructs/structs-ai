---
title: 404 not-found error handling
description: Not-found errors on both APIs, and the important detail that the web application and consensus network handle missing resources differently.
---

# 404 not-found error handling

- **Error Type**: `404-not-found`
- **HTTP Status**: 404
{: .cx-spec}

---

Resource not found error examples across both the Web Application API and the Consensus Network API. Note that these two APIs handle missing resources differently, and neither answers 404 for a missing object. You get a 404 from the web application only when the route does not exist. An unknown chain route gives 501.

## Scenario: Player Not Found

**Endpoint**: `webapp-player-by-id`

**Request:**

```json
{
  "method": "GET",
  "url": "http://localhost:8080/api/player/1-999",
  "headers": {
    "Accept": "application/json"
  }
}
```

**Response (200, logged in):**

```json
{
  "success": true,
  "errors": [],
  "data": null
}
```

### Error Handling

- **Action**: Treat `data: null` as not found
- **Retry**: No
- **Recovery**: Check if `player_id` is correct, or query the player list to find valid IDs

---

## Scenario: Planet Not Found

**Endpoint**: `webapp-planet-by-id`

**Request:**

```json
{
  "method": "GET",
  "url": "http://localhost:8080/api/planet/2-999",
  "headers": {
    "Accept": "application/json"
  }
}
```

**Response (200, logged in):**

```json
{
  "success": true,
  "errors": [],
  "data": null
}
```

### Error Handling

- **Action**: Treat `data: null` as not found
- **Retry**: No
- **Recovery**: Check if `planet_id` is correct, or query the planet list to find valid IDs

---

## Scenario: Consensus Network - Object Not Found

The Consensus Network API returns HTTP 500 for a missing object. The reason is in the response body's `message` field.

**Endpoint**: `player-by-id`

**Request:**

```json
{
  "method": "GET",
  "url": "http://localhost:1317/structs/player/1-999",
  "headers": {
    "Accept": "application/json"
  }
}
```

**Response (500):**

```json
{
  "code": 2,
  "message": "codespace structs code 1050: object not found",
  "details": []
}
```

### Error Handling

- **Action**: Verify resource ID and try again
- **Retry**: No
- **Recovery**: Look for `code 1050` or `object not found` in `message` before you treat a 500 as a server fault.

---

## Related Documentation

- [Error Response Schema](../../schemas/responses.md)
- [Error Handling Protocol](../../protocols/error-handling.md)
- [API Quick Reference](../../reference/api-quick-reference.md)
