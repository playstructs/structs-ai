---
description: How to detect rate limits, what the defaults are, and how to stay under them without slowing an agent to a crawl.
---

# Rate Limiting Pattern

Guide for AI agents on handling API rate limits effectively

---

## Overview

Rate limiting protects API servers from overload by restricting the number of requests a client can make within a time period. This pattern explains how to detect, handle, and work within rate limits when using Structs APIs.

---

## Rate Limit Basics

### What Are Rate Limits?

Rate limits restrict how many API requests you can make:
- **Burst**: How many requests you can make at once
- **Refill**: How fast that allowance comes back
- **Per endpoint**: Some endpoints have different limits

### Why Rate Limits Exist

- **Server Protection**: Prevent server overload
- **Fair Usage**: Ensure all clients get access
- **Cost Control**: Manage infrastructure costs
- **Quality of Service**: Maintain API performance

---

## Rate Limit Detection

### Response Headers

One header matters, and only when you are limited:

```json
{
  "headers": {
    "Retry-After": "2"
  }
}
```

**Header Meanings**:
- `Retry-After`: Seconds to wait before retrying (when rate limited)

No Structs service sends `X-RateLimit-*` headers. You cannot read how much is left, so count your own requests.

### Rate Limit Status Codes

**429 Too Many Requests**: Rate limit exceeded

```json
{
  "status": 429,
  "headers": {
    "Retry-After": "2"
  },
  "body": {
    "success": false,
    "errors": { "rate_limited": "Too many requests" },
    "data": null
  }
}
```

---

## Default Rate Limits

### Consensus Network API

`structsd` sets no HTTP rate limit. The operator of a public node can add one in front of it. Keep to a few requests at a time.

### Web Application API

Most routes have no limit. Device registration, chain reads made for you, retained funds and the public Sector Blitz routes use token buckets. The exact sizes are in [Rate limits](../api/rate-limits.md#web-application-api).

### RPC API

`structsd` sets no rate limit here either.

---

## Rate Limiting Strategies

### Strategy 1: Monitor and Throttle

**Approach**: Count your own requests and throttle them before the server does

**Implementation**:
```json
{
  "strategy": "monitor-and-throttle",
  "steps": [
    {
      "step": 1,
      "action": "Pick your own limit and count requests against it"
    },
    {
      "step": 2,
      "action": "If remaining < 10, slow down request rate"
    },
    {
      "step": 3,
      "action": "Calculate delay: (60 / your limit) * 1.1 seconds between requests"
    },
    {
      "step": 4,
      "action": "Resume normal rate when remaining > 20"
    }
  ]
}
```

**Example**:
- Your limit: 100/minute
- Delay: (60 / 100) * 1.1 = 0.66 seconds between requests
- This ensures ~90 requests/minute (safety margin)

### Strategy 2: Exponential Backoff on 429

**Approach**: Retry with exponential backoff when rate limited

**Implementation**:
```json
{
  "strategy": "exponential-backoff",
  "on429": {
    "initialDelay": 1000,
    "maxDelay": 60000,
    "backoffMultiplier": 2,
    "maxRetries": 5,
    "useRetryAfter": true
  },
  "steps": [
    {
      "step": 1,
      "action": "Receive 429 response"
    },
    {
      "step": 2,
      "action": "Read Retry-After header (or use initial delay)"
    },
    {
      "step": 3,
      "action": "Wait for delay period"
    },
    {
      "step": 4,
      "action": "Retry request"
    },
    {
      "step": 5,
      "action": "If still 429, double delay and retry (up to max)"
    }
  ]
}
```

**Example**:
- First retry: Wait 2 seconds (from Retry-After)
- Second retry: Wait 4 seconds
- Third retry: Wait 8 seconds
- Max delay: 60 seconds (cap)

### Strategy 3: Request Queuing

**Approach**: Queue requests and process at rate limit pace

**Implementation**:
```json
{
  "strategy": "request-queuing",
  "queue": {
    "maxSize": 1000,
    "processingRate": "100/minute",
    "batchSize": 10
  },
  "steps": [
    {
      "step": 1,
      "action": "Add requests to queue"
    },
    {
      "step": 2,
      "action": "Process queue at rate limit pace"
    },
    {
      "step": 3,
      "action": "Watch for 429 responses"
    },
    {
      "step": 4,
      "action": "Lower the processing rate after a 429"
    }
  ]
}
```

**Benefits**:
- Smooth request distribution
- No wasted requests
- Predictable behavior

---

## Best Practices

### 1. Always Check Rate Limit Headers

**Do**:
```json
{
  "on429or503": {
    "check": "response.headers.get('Retry-After')",
    "action": "Wait that many seconds, then slow down"
  }
}
```

**Don't**:
- Ignore `Retry-After`
- Make requests blindly
- Assume unlimited requests

### 2. Respect Retry-After Header

**Do**:
```json
{
  "on429": {
    "wait": "response.headers.Retry-After",
    "unit": "seconds"
  }
}
```

**Don't**:
- Retry immediately
- Use fixed delays when Retry-After is provided
- Ignore server guidance

### 3. Implement Request Throttling

**Do**:
```json
{
  "throttling": {
    "enabled": true,
    "rate": "90% of limit",
    "monitor": "your own request count"
  }
}
```

**Don't**:
- Use 100% of limit (no safety margin)
- Lose count of your own requests
- Burst requests

### 4. Cache Responses When Possible

**Do**:
```json
{
  "caching": {
    "enabled": true,
    "ttl": 300,
    "keys": ["player-{id}", "guild-{id}"]
  }
}
```

**Benefits**:
- Reduces API calls
- Stays within rate limits
- Improves performance

### 5. Use Streaming for Real-time Data

**Do**:
```json
{
  "streaming": {
    "use": "GRASS/NATS",
    "subjects": ["structs.player.>", "structs.planet.>"],
    "benefit": "No rate limits on streaming"
  }
}
```

**Benefits**:
- Real-time updates
- No rate limit concerns
- Efficient data delivery

---

## Error Handling

### Handling 429 Responses

**Pattern**:
```json
{
  "errorHandling": {
    "429": {
      "action": "retry-with-backoff",
      "strategy": "exponential-backoff",
      "useRetryAfter": true,
      "maxRetries": 5,
      "onMaxRetries": "queue-for-later"
    }
  }
}
```

**Implementation**:
1. Read `Retry-After` header
2. Wait for specified time
3. Retry request
4. If still 429, use exponential backoff
5. After max retries, queue request for later

### Handling Rate Limit Headers

**Pattern**:
```json
{
  "headerMonitoring": {
    "checkOn": [429, 503],
    "headers": [
      "Retry-After"
    ],
    "actions": {
      "header present": "wait-that-many-seconds",
      "header missing": "exponential-backoff"
    }
  }
}
```

---

## Implementation Examples

### Example 1: Simple Throttling

```json
{
  "implementation": "simple-throttling",
  "code": {
    "javascript": "const rateLimit = 60; // your own choice, per minute\nconst delay = (60 / rateLimit) * 1000; // ms\n\nasync function makeRequest(url) {\n  await new Promise(resolve => setTimeout(resolve, delay));\n  return fetch(url);\n}"
  },
  "description": "Simple fixed delay between requests"
}
```

### Example 2: Adaptive Throttling

```json
{
  "implementation": "adaptive-throttling",
  "code": {
    "javascript": "let delay = 0; // ms between requests\n\nasync function makeRequest(url) {\n  if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));\n  \n  const response = await fetch(url);\n  // Slow down after a 429, speed up again after each success\n  delay = response.status === 429 ? Math.min(60000, Math.max(1000, delay * 2)) : Math.floor(delay / 2);\n  return response;\n}"
  },
  "description": "Double the delay after a 429, halve it after a success"
}
```

### Example 3: Exponential Backoff

```json
{
  "implementation": "exponential-backoff",
  "code": {
    "javascript": "async function makeRequestWithRetry(url, retries = 5, attempt = 0) {\n  const response = await fetch(url);\n  \n  if (response.status === 429 && attempt < retries) {\n    const retryAfter = parseInt(response.headers.get('Retry-After'), 10);\n    const delay = retryAfter > 0 ? retryAfter * 1000 : Math.min(60000, 1000 * 2 ** attempt);\n    await new Promise(resolve => setTimeout(resolve, delay));\n    return makeRequestWithRetry(url, retries, attempt + 1);\n  }\n  \n  return response;\n}"
  },
  "description": "Retry with exponential backoff on 429"
}
```

---

## Monitoring Rate Limits

### Track Rate Limit Usage

**Metrics to Monitor**:
- Requests per minute
- Requests left in the budget you set
- 429 error count
- Average delay between requests

**Example**:
```json
{
  "monitoring": {
    "metrics": {
      "requestsPerMinute": 85,
      "ownLimit": 100,
      "ownRemaining": 15,
      "429Errors": 2,
      "averageDelay": 0.7
    },
    "alerts": {
      "ownRemaining < 10": "warning",
      "ownRemaining = 0": "error",
      "429Errors > 5": "error"
    }
  }
}
```

---

## Related Documentation

- **Rate Limits**: [API rate limits by endpoint](../api/rate-limits.md) - Complete rate limit catalog
- **Error Handling**: [Error Handling Protocol](../protocols/error-handling.md) - Error handling protocol
- **Error Codes**: [Error codes](../api/error-codes.md) - Error code definitions
- **Error Examples**: [429 Rate Limit Exceeded](../examples/errors/429-rate-limit.md) - Rate limit error example
- **Streaming**: [Streaming Protocol](../protocols/streaming.md) - GRASS/NATS streaming (no rate limits)

---

## Quick Reference

### Rate Limit Headers
- `Retry-After`: Seconds to wait. The only one sent

### Default Limits
- Consensus Network and RPC: none in `structsd`
- Web Application: only on the routes listed in [Rate limits](../api/rate-limits.md#web-application-api)

### Best Practices
1. Count your own requests
2. Respect Retry-After header
3. Implement request throttling
4. Cache responses when possible
5. Use streaming for real-time data

---

*Pattern Version: 1.0.0 - December 7, 2025*
