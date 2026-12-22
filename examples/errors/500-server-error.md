---
title: 500 internal server error handling
description: Internal server errors and service-unavailable responses, with the practices for backing off and recovering.
---

# 500 internal server error handling

- **Error Type**: `500-server-error`
- **HTTP Status**: 500 / 503
{: .cx-spec}

---

Server error examples including internal server errors and service unavailable responses. These are usually transient and worth a retry with backoff. One is not: the chain also answers 500 when an object does not exist. See [404 not-found](404-not-found.md).

## Scenario: Internal Server Error

**Endpoint**: Any

**Request:**

```json
{
  "method": "GET",
  "url": "http://localhost:8080/api/player/1-11",
  "headers": {
    "Accept": "application/json"
  }
}
```

**Response (500):**

The body can be an HTML error page or empty. Do not parse it as JSON before you check the status code. There is no request ID.

### Error Handling

- **Action**: Retry with exponential backoff
- **Retry**: Yes
- **Strategy**: Exponential backoff
- **Initial delay**: 1000 ms
- **Max delay**: 60000 ms
- **Max retries**: 5
- **Recovery**: If the error persists, report the URL and the time

---

## Scenario: Service Unavailable

**Endpoint**: Any

**Request:**

```json
{
  "method": "GET",
  "url": "http://localhost:8080/api/player/1-11",
  "headers": {
    "Accept": "application/json"
  }
}
```

**Response (503):**

```json
{
  "headers": {
    "Retry-After": "5",
    "Cache-Control": "no-store"
  }
}
```

The Sector Blitz routes send `Retry-After`. A proxy in front of a service may not, and its body may not be JSON.

### Error Handling

- **Action**: Wait for `Retry-After` seconds, then retry
- **Retry**: Yes
- **Retry after**: Use the `Retry-After` header, or exponential backoff without one
- **Max retries**: 10
- **Recovery**: Service may be under maintenance or overloaded

---

## Best Practices

- Implement exponential backoff for retry logic
- Log the URL, status and time for debugging
- Respect the `Retry-After` header when present
- Implement the circuit breaker pattern for repeated failures
- Monitor error rates to detect systemic issues

---

## Related Documentation

- [Error Response Schema](../../schemas/responses.md)
- [Retries and unknown sends](../../patterns/README.md#sending)
- [Error Handling Protocol](../../protocols/error-handling.md)
