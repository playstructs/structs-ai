---
description: What a rate-limit response looks like, and the practices that keep an agent under the threshold.
---

# 429 Rate Limit Exceeded

- **Error Type**: `429-rate-limit`
- **HTTP Status**: 429
{: .cx-spec}

---

Rate limit exceeded error example. Only a few web application routes have a limit. See [rate limits](/api/rate-limits).

## Scenario: Rate Limit Exceeded

**Endpoint**: a limited web application route, here the public Sector Blitz

**Request:**

```json
{
  "method": "GET",
  "url": "http://localhost:8080/api/public/sector-blitz",
  "headers": {
    "Accept": "application/json"
  }
}
```

**Response (429):**

```json
{
  "headers": {
    "Content-Type": "application/json",
    "Retry-After": "2",
    "Cache-Control": "no-store"
  },
  "body": {
    "success": false,
    "errors": { "rate_limited": "Too many requests" },
    "data": null
  }
}
```

### Error Handling

- **Action**: Wait for `Retry-After` seconds before retrying
- **Retry**: Yes
- **Retry after**: Use the `Retry-After` header. The body has no such field
- **Strategy**: Exponential backoff
- **Max retries**: 3
- **Recovery**: Reduce request frequency, use exponential backoff, and respect the `Retry-After` header

### Rate Limit Headers

| Header | Description |
|---|---|
| `Retry-After` | Seconds to wait before the next request. Some routes leave it out; use backoff then |

No Structs service sends `X-RateLimit-*` headers.

---

## Best Practices

- Implement request throttling to stay within limits
- Respect the `Retry-After` header
- Use exponential backoff when rate limited
- Cache responses when possible to reduce API calls

---

## Related Documentation

- [Rate Limit Response Schema](../../schemas/responses.md)
- [How fast to read](../../patterns/README.md#how-fast-to-read)
- [What you may keep](../../patterns/README.md#what-you-may-keep)
- [Error Handling Protocol](../../protocols/error-handling.md)
