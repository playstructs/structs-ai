---
title: API rate limits by endpoint
description: Rate limits by endpoint, the headers that report your remaining budget, and what a rate-limit error looks like when you hit one.
---

# API rate limits by endpoint

**Description**: Rate limiting information for API endpoints

Limits vary by deployment. The numbers below are the defaults in the guild webapp source. They were not probed on a live host.

---

## Rate Limit Headers

| Header | Description |
|--------|-------------|
| `Retry-After` | Seconds to wait before retrying. Sent with most 429 responses |

No Structs service sends `X-RateLimit-Limit`, `X-RateLimit-Remaining` or `X-RateLimit-Reset`. You cannot read a remaining budget, so pace requests yourself.

---

## Default Rate Limits

| API | Limit |
|-----|-------|
| Consensus Network (`/structs/...`, `/cosmos/...`) | None documented in `structsd`. An operator can add one in front of the node |
| RPC | None documented in `structsd`. An operator can add one in front of the node |
| Web Application | Only the routes below |

---

## Endpoint-Specific Rate Limits

### Consensus Network API

There are no per-endpoint limits. Keep to a few requests at a time, and use `pagination.limit` (up to 1000) instead of many small pages. Transactions are limited by gas and by the one-charge-action-per-block rule, not by HTTP.

### Web Application API

These are token buckets. The burst is the bucket size. The refill is how fast it fills again. Each client has its own bucket, and every client shares the global one.

| Used by | Client burst | Client refill | Global burst | Global refill |
|---------|--------------|---------------|--------------|---------------|
| Device registration proof, status and pending consent | 12 | 1 every 2 seconds | 60 | 10 per second |
| Chain reads made for you (about 3 tokens for a player, up to 10 for a reactor, 5 for device state) | 120 | 12 per second | 480 | 48 per second |
| Retained funds lookups (uncached) | 66 | 8 per second | 264 | 32 per second |
| Public Sector Blitz | 60 | 2 per second | 60 | 20 per second |

`PUT /api/player/objective-state` allows 30 writes per minute for each player.

> UGC writes (username/pfp) flow through chain transactions and are subject to per-block gas caps rather than HTTP rate limits -- see [Transactions and gas](../knowledge/mechanics/transactions.md).

### RPC Endpoints

There are no per-endpoint limits. Subscribe to `NewBlock` or read `/blockheight` about once per block (about 1.5 seconds) instead of polling `/status` in a tight loop.

---

## Rate Limit Error Response

**HTTP Status**: 429

**Headers**:

| Header | Example Value |
|--------|---------------|
| Content-Type | `application/json` |
| Retry-After | `2` |
| Cache-Control | `no-store` |

**Body** (Sector Blitz):

```json
{
  "success": false,
  "errors": { "rate_limited": "Too many requests" },
  "data": null
}
```

Device registration routes answer with a different body: `success` is `false` and the text is in `message`, with no `errors` or `data` key. The objective-state and onboarding routes return the usual envelope but no `Retry-After`. Check the status code first.

---

## Best Practices

### Monitor Rate Limit Headers

The only header to read is `Retry-After`, on a 429 or a 503.

### Implement Request Throttling

Throttle requests to stay within limits. Use a token bucket or sliding window algorithm.

### Respect Retry-After Header

When receiving 429, wait for `Retry-After` seconds:

```javascript
if (response.status === 429) {
  const retryAfter = parseInt(response.headers.get('Retry-After') || '5', 10);
  await new Promise(resolve => setTimeout(resolve, retryAfter * 1000));
  // Retry request
}
```

### Use Exponential Backoff

If a 429 has no `Retry-After`, use exponential backoff:

```json
{
  "initialDelay": 1000,
  "maxDelay": 60000,
  "backoffMultiplier": 2,
  "maxRetries": 3
}
```

### Cache Responses

Cache GET requests with appropriate TTL to reduce API calls.

### Batch Requests

Use catalog pages and list queries instead of one request per object.

### Prioritize Critical Requests

Prioritize critical operations (e.g., transaction submission) over non-critical ones (e.g., status queries).

---

## Rate Limit Strategies

These are client-side examples. The numbers are yours to choose.

### Token Bucket

```json
{
  "maxTokens": 60,
  "refillPerSecond": 2
}
```

### Sliding Window

```json
{
  "windowSize": 60000,
  "maxRequests": 100
}
```

### Fixed Window

```json
{
  "windowSize": 60000,
  "maxRequests": 100,
  "resetAt": "top of minute"
}
```

---

## Handling Rate Limits

### When Exceeded

1. **Check Retry-After header** - Read `Retry-After` value from response header
2. **Wait for retry window** - Wait for `Retry-After` seconds before retrying
3. **Implement backoff** - Use exponential backoff if `Retry-After` not provided
4. **Reduce request rate** - Reduce overall request frequency
5. **Cache responses** - Increase caching to reduce API calls

### Prevention

- Implement client-side rate limiting
- Use request queuing for high-volume operations
- Subscribe to [live events](streaming/README.md) instead of polling
- Cache responses that rarely change, such as struct types

---

## Code Examples

### Handle Rate Limit Error

```javascript
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function makeRequestWithRetry(url, options = {}, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    const response = await fetch(url, options);

    if (response.status === 429) {
      const header = response.headers.get('Retry-After');
      const seconds = header ? parseInt(header, 10) : 2 ** i;
      await sleep(seconds * 1000);
      continue;
    }

    return response;
  }
  throw new Error('Max retries exceeded');
}
```

### Implement Request Throttling

```javascript
class RateLimiter {
  constructor(requestsPerMinute) {
    this.requestsPerMinute = requestsPerMinute;
    this.requests = [];
  }

  async waitIfNeeded() {
    const now = Date.now();
    this.requests = this.requests.filter(time => time > now - 60000);

    if (this.requests.length >= this.requestsPerMinute) {
      const waitTime = 60000 - (now - this.requests[0]);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }

    this.requests.push(Date.now());
  }
}
```

---

## Related Documentation

- [Error codes](error-codes.md) - Error code reference (including 429)
- [How fast to read](../patterns/README.md#how-fast-to-read) - Rate limiting patterns
- [Retries and unknown sends](../patterns/README.md#sending) - Retry strategy patterns
- [What you may keep](../patterns/README.md#what-you-may-keep) - Caching strategies
