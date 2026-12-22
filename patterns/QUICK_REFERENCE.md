---
description: A decision tree for picking the right implementation pattern, with a quick lookup table and the combinations that work well together.
---

# Patterns Quick Reference

Quick lookup guide for AI agents to find the right pattern

---

## When to Use Each Pattern

### Data Retrieval

**Need to fetch paginated data?**
→ Use [Pagination Patterns](pagination.md)
- Key-based pagination (Consensus Network)
- Page-path pagination (Web Application)
- Handling large datasets

**Want to cache API responses?**
→ Use [Caching pattern for Structs APIs](caching.md)
- TTL-based caching
- Event-based invalidation
- Reducing API calls

**Need real-time data?**
→ Use [Polling vs Streaming Pattern](polling-vs-streaming.md)
- Decision framework
- Polling vs streaming comparison
- Hybrid approaches

---

### Error Handling

**Getting rate limit errors (429)?**
→ Use [Rate Limiting Pattern](rate-limiting.md)
- Rate limit detection
- Throttling strategies
- Handling 429 responses

**Need to retry failed requests?**
→ Use [Retry Strategies Pattern](retry-strategies.md)
- Exponential backoff
- Circuit breakers
- Error-specific retry strategies

---

### Workflows

**Implementing multi-step operations?**
→ Use [Workflow Patterns](workflow-patterns.md)
- Sequential workflows
- Parallel workflows
- State management
- Error handling in workflows

**Need workflow examples?**
→ See [Workflow Examples Index](../examples/workflows/README.md)
- Complete workflow examples
- Categorized by use case
- Ready-to-use templates

---

### Security

**Handling credentials or authentication?**
→ Use [Security Patterns](security.md)
- Credential management
- Session security
- Private key security
- Secure communication
- Input validation
- Secure logging

---

### Validation

**Need to verify transaction results?**
→ Use [Validation Patterns](validation-patterns.md)
- Transaction validation flow
- State verification after actions
- Requirement checking before actions
- Handling validation failures

---

### State Synchronization

**Need to sync local state with game state?**
→ Use [State Synchronization Patterns](state-sync.md)
- Polling-based synchronization
- Event-driven synchronization
- Hybrid synchronization patterns
- State change detection

---

### Gameplay Strategies

**Implementing gameplay logic?**
→ Use [Gameplay Strategy Patterns](gameplay-strategies.md)
- Resource security patterns
- Power management patterns
- Build requirements patterns
- Combat preparation patterns
- Defense and expansion patterns

**Need decision trees?**
→ Use the decision tree files
- [Resource Security Decision Tree](decision-tree-resource-security.md)
- [Power Management Decision Tree](decision-tree-power-management.md)
- [Build Requirements Decision Tree](decision-tree-build-requirements.md)
- [Combat Decision Tree](decision-tree-combat.md)
- [5X Framework Decision Tree](decision-tree-5x-framework.md)
- And more...

---

## Pattern Decision Tree

```
Start
  │
  ├─ Need to fetch data?
  │   ├─ Paginated? → pagination.md
  │   ├─ Want to cache? → caching.md
  │   └─ Real-time? → polling-vs-streaming.md
  │
  ├─ Getting errors?
  │   ├─ Rate limit (429)? → rate-limiting.md
  │   └─ Other errors? → retry-strategies.md
  │
  ├─ Multi-step operation?
  │   └─ workflow-patterns.md
  │
  ├─ Need to validate transactions?
  │   └─ validation-patterns.md
  │
  ├─ Need to sync state?
  │   └─ state-sync.md
  │
  ├─ Gameplay logic?
  │   ├─ Strategies → gameplay-strategies.md
  │   └─ Decisions → decision-tree-*.md
  │
  └─ Security concerns?
      └─ security.md
```

---

## Pattern Quick Lookup

### By Problem

| Problem | Pattern | File |
|---------|--------|------|
| Rate limit errors (429) | Rate Limiting | [Rate Limiting Pattern](rate-limiting.md) |
| Too many API calls | Caching | [Caching pattern for Structs APIs](caching.md) |
| Need real-time data | Polling vs Streaming | [Polling vs Streaming Pattern](polling-vs-streaming.md) |
| Failed requests | Retry Strategies | [Retry Strategies Pattern](retry-strategies.md) |
| Multi-step operations | Workflow Patterns | [Workflow Patterns](workflow-patterns.md) |
| Credential management | Security | [Security Patterns](security.md) |
| Paginated responses | Pagination | [Pagination Patterns](pagination.md) |
| Circuit breaker needed | Retry Strategies | [Retry Strategies Pattern](retry-strategies.md) |
| Parallel API calls | Workflow Patterns | [Workflow Patterns](workflow-patterns.md) |
| Session expiration | Security | [Security Patterns](security.md) |
| Transaction validation | Validation Patterns | [Validation Patterns](validation-patterns.md) |
| State synchronization | State Sync | [State Synchronization Patterns](state-sync.md) |
| Gameplay strategies | Gameplay Strategies | [Gameplay Strategy Patterns](gameplay-strategies.md) |
| Decision making | Decision Trees | JSON files |

### By Use Case

| Use Case | Pattern | File |
|----------|---------|------|
| Reduce API calls | Caching | [Caching pattern for Structs APIs](caching.md) |
| Handle 429 errors | Rate Limiting | [Rate Limiting Pattern](rate-limiting.md) |
| Retry failed requests | Retry Strategies | [Retry Strategies Pattern](retry-strategies.md) |
| Chain API calls | Workflow Patterns | [Workflow Patterns](workflow-patterns.md) |
| Choose update method | Polling vs Streaming | [Polling vs Streaming Pattern](polling-vs-streaming.md) |
| Secure credentials | Security | [Security Patterns](security.md) |
| Fetch large lists | Pagination | [Pagination Patterns](pagination.md) |
| Execute parallel requests | Workflow Patterns | [Workflow Patterns](workflow-patterns.md) |
| Prevent cascading failures | Retry Strategies | [Retry Strategies Pattern](retry-strategies.md) |
| Validate inputs | Security | [Security Patterns](security.md) |
| Manage workflow state | Workflow Patterns | [Workflow Patterns](workflow-patterns.md) |
| Verify action results | Validation Patterns | [Validation Patterns](validation-patterns.md) |
| Sync game state | State Sync | [State Synchronization Patterns](state-sync.md) |
| Resource management | Gameplay Strategies | [Gameplay Strategy Patterns](gameplay-strategies.md) |
| Make strategic decisions | Decision Trees | JSON files |

---

## Common Combinations

### High-Frequency API Usage

**Patterns**: Caching + Rate Limiting + Retry Strategies

**Use When**:
- Making many API calls
- Need to stay within rate limits
- Want to reduce redundant requests

**Implementation**:
1. Cache responses (caching.md)
2. Monitor rate limits (rate-limiting.md)
3. Retry with backoff (retry-strategies.md)

---

### Real-time monitoring

**Patterns**: Polling vs Streaming + Caching + Workflow Patterns

**Use When**:
- Need real-time updates
- Want to minimize API calls
- Coordinating multiple operations

**Implementation**:
1. Choose streaming for real-time (polling-vs-streaming.md)
2. Cache initial data (caching.md)
3. Coordinate with workflows (workflow-patterns.md)

---

### Secure Bot Operations

**Patterns**: Security + Retry Strategies + Error Handling

**Use When**:
- Handling credentials
- Need secure communication
- Handling authentication errors

**Implementation**:
1. Secure credential storage (security.md)
2. Retry auth failures (retry-strategies.md)
3. Handle auth errors gracefully

---

## Pattern Dependencies

### Caching Dependencies
- **Works with**: Rate Limiting, Polling vs Streaming
- **Complements**: Retry Strategies (cache as fallback)

### Rate Limiting Dependencies
- **Works with**: Caching, Retry Strategies
- **Complements**: Polling vs Streaming (affects polling frequency)

### Retry Strategies Dependencies
- **Works with**: Rate Limiting, Error Handling
- **Complements**: Caching (use cache on retry failure)

### Workflow Patterns Dependencies
- **Works with**: All patterns
- **Uses**: Retry Strategies, Caching, Rate Limiting
- **Complements**: Polling vs Streaming (for real-time workflows)

### Security Dependencies
- **Works with**: All patterns
- **Required for**: Authentication workflows
- **Complements**: Retry Strategies (secure retry logic)

### Polling vs Streaming Dependencies
- **Works with**: Caching, Workflow Patterns
- **Complements**: Retry Strategies (fallback to polling if streaming fails)

---

## Quick Implementation Checklist

### Setting Up a New Bot

1. **Security** ([Security Patterns](security.md))
   - [ ] Store credentials securely
   - [ ] Use environment variables
   - [ ] Implement secure session handling

2. **Rate Limiting** ([Rate Limiting Pattern](rate-limiting.md))
   - [ ] Count your own requests and read `Retry-After`
   - [ ] Implement throttling
   - [ ] Handle 429 errors

3. **Caching** ([Caching pattern for Structs APIs](caching.md))
   - [ ] Implement response caching
   - [ ] Set appropriate TTL values
   - [ ] Invalidate cache on updates

4. **Retry Strategies** ([Retry Strategies Pattern](retry-strategies.md))
   - [ ] Implement exponential backoff
   - [ ] Handle retryable errors
   - [ ] Set max retry limits

5. **Workflows** ([Workflow Patterns](workflow-patterns.md))
   - [ ] Identify dependencies
   - [ ] Use parallel execution when possible
   - [ ] Handle errors appropriately
   - [ ] Track workflow state

6. **Polling vs Streaming** ([Polling vs Streaming Pattern](polling-vs-streaming.md))
   - [ ] Choose appropriate method
   - [ ] Implement hybrid approach if needed
   - [ ] Handle connection failures

7. **Validation Patterns** ([Validation Patterns](validation-patterns.md))
   - [ ] Verify transaction results after submission
   - [ ] Check game state to confirm actions
   - [ ] Handle validation failures appropriately
   - [ ] Check requirements before actions

8. **State Synchronization** ([State Synchronization Patterns](state-sync.md))
   - [ ] Choose sync method (polling, event-driven, hybrid)
   - [ ] Implement state change detection
   - [ ] Handle state conflicts
   - [ ] Keep local state synchronized

9. **Gameplay Strategies** ([Gameplay Strategy Patterns](gameplay-strategies.md))
   - [ ] Implement resource security patterns
   - [ ] Use power management patterns
   - [ ] Follow build requirements patterns
   - [ ] Apply combat preparation patterns

10. **Decision Trees** (JSON files)
    - [ ] Use appropriate decision tree for scenario
    - [ ] Follow structured decision process
    - [ ] Implement decision logic

---

## Related Documentation

- **Complete Pattern Guide**: [Patterns](README.md) - Full pattern documentation index
- **Workflow Examples**: [Workflow Examples Index](../examples/workflows/README.md) - Workflow examples
- **Error Handling**: [Error Handling Protocol](../protocols/error-handling.md) - Error handling protocol
- **Authentication**: [Authentication Protocol](../protocols/authentication.md) - Authentication protocol
- **API Endpoints**: [Endpoints](../api/endpoints.md) - Endpoint list

---

*Quick Reference Version: 1.0.0 - December 7, 2025*

