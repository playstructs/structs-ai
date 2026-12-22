---
layout: null
sitemap: false
permalink: /examples/workflows/README.md
---
{% raw %}<!-- Workflow Examples Index | Markdown copy of https://structs.ai/examples/workflows/ | links start at https://structs.ai -->

# Workflow Examples Index

Quick reference index of all workflow examples for AI agents

---

## Overview

This directory contains complete, runnable workflow examples demonstrating multi-step API operations. Each workflow shows how to chain API calls, handle dependencies, and manage state across multiple steps.

**All workflows follow the workflow patterns documented in**: [Sending, step by step](/patterns/README.md#sending)

Every workflow in this directory:

- [Get Player and Planets](/examples/workflows/get-player-and-planets.md)
- [Query Guild Stats](/examples/workflows/query-guild-stats.md)
- [Query and Monitor Planet](/examples/workflows/query-and-monitor-planet.md)
- [Authenticated Guild Query](/examples/workflows/authenticated-guild-query.md)
- [Monitor Planet Shield](/examples/workflows/monitor-planet-shield.md)
- [Energy Agreement Setup Workflow](/examples/workflows/energy-agreement-setup.md)
- [Guild Token Lifecycle Workflow](/examples/workflows/guild-token-lifecycle.md)
- [Trade Alpha Matter Workflow](/examples/workflows/trade-alpha-matter.md)
- [Raid Attacker Retreated Workflow](/examples/workflows/raid-attacker-retreated.md)
- [Planet Setup Workflow](/examples/workflows/planet-setup.md)
- [Mine, Refine, Convert Workflow](/examples/workflows/mine-refine-convert.md)
- [Permission Checking Workflow](/examples/workflows/permission-checking.md)
- [Struct Lifecycle](/examples/workflows/struct-lifecycle-sweep-delay.md)
- [Reactor Staking](/examples/workflows/reactor-staking-infuse.md)
- [Reactor Staking](/examples/workflows/reactor-staking-defuse.md)
- [Reactor Staking](/examples/workflows/reactor-staking-cancel-defusion.md)
- [Reactor Staking](/examples/workflows/reactor-staking-begin-migration.md)

---

## Workflow Categories

### Query Workflows

Workflows focused on retrieving and querying game state data.

#### [Get Player and Planets](/examples/workflows/get-player-and-planets.md)
**Pattern**: Linear Chain  
Get player information and their planets

**Steps**:
1. Get player by ID
2. Get player's planets
3. Return combined data

**Use When**:
- Need player and planet data together
- Building player dashboard
- Initial data loading

**Dependencies**: None (takes player ID as input)

---

#### [Query Guild Stats](/examples/workflows/query-guild-stats.md)
**Pattern**: Parallel with Dependency  
Query comprehensive guild statistics

**Steps**:
1. Get guild information
2. Get guild member count (parallel)
3. Get guild power stats (parallel)
4. Combine results

**Use When**:
- Displaying guild dashboard
- Analyzing guild performance
- Building guild reports

**Dependencies**: Guild ID

---

#### [Query and Monitor Planet](/examples/workflows/query-and-monitor-planet.md)
**Pattern**: Hybrid (Query + Streaming)  
Query planet data and monitor for updates

**Steps**:
1. Get planet information (query)
2. Subscribe to planet events (streaming)
3. Monitor for updates
4. Handle events

**Use When**:
- Need initial planet data
- Want real-time updates
- Monitoring planet state changes

**Dependencies**: Planet ID

---

### Authentication Workflows

Workflows demonstrating authentication and authenticated operations.

#### [Authenticated Guild Query](/examples/workflows/authenticated-guild-query.md)
**Pattern**: Linear Chain with Authentication  
Authenticate and query guild information

**Steps**:
1. Login to webapp API
2. Store session cookie
3. Make authenticated request to get guild
4. Return guild data

**Use When**:
- Need to access authenticated endpoints
- Querying guild information
- Demonstrating authentication flow

**Dependencies**: A Cosmos address (approved guild member), its signing key, and the target guild ID — login is signature-based, not username/password

**Related**: See `examples/auth/` for authentication examples

---

### Monitoring Workflows

Workflows for monitoring game state in real-time.

#### [Monitor Planet Shield](/examples/workflows/monitor-planet-shield.md)
**Pattern**: Linear Chain with parallel reads  
Read a planet's shield health from the Guild API

**Steps**:
1. Get planet information
2. Get shield health (parallel)
3. Get shield details (parallel)
4. Repeat, or subscribe to `shield_change` for live updates

**Use When**:
- Monitoring planet during raid
- Tracking shield health
- One reading of the shield status

**Dependencies**: Planet ID, webapp login

**Related**: See [Polling or listening](/patterns/README.md#how-fast-to-read) for streaming patterns

---

### Economic Workflows

#### [Energy Agreement Setup Workflow](/examples/workflows/energy-agreement-setup.md)
**Pattern**: Linear Chain  
Open an energy agreement with a provider

**Use When**: Buying capacity instead of infusing your own reactor.

#### [Guild Token Lifecycle Workflow](/examples/workflows/guild-token-lifecycle.md)
**Pattern**: Linear Chain  
Mint, convert, and redeem guild bank tokens

**Use When**: Running Central Bank operations end to end.

#### [Trade Alpha Matter Workflow](/examples/workflows/trade-alpha-matter.md)
**Pattern**: Linear Chain  
Transfer Alpha Matter between players

**Use When**: Sending `ualpha` after a sale or stipend.

---

### Combat Workflows

#### [Raid Attacker Retreated Workflow](/examples/workflows/raid-attacker-retreated.md)
**Pattern**: Conditional Chain  
Handle the `attackerRetreated` raid status

**Use When**: A raid ended without a seizure and you need the follow-up.

---

## Workflow Patterns Used

### Linear Chain
- [Get Player and Planets](/examples/workflows/get-player-and-planets.md)
- [Authenticated Guild Query](/examples/workflows/authenticated-guild-query.md)

**Use When**: Steps depend on previous results

### Parallel with Dependency
- [Query Guild Stats](/examples/workflows/query-guild-stats.md)

**Use When**: Some steps can run in parallel after initial dependency

### Hybrid (Query + Streaming)
- [Query and Monitor Planet](/examples/workflows/query-and-monitor-planet.md)

**Use When**: Need initial data and real-time updates

### Streaming
- Step 5 of [Query and Monitor Planet](/examples/workflows/query-and-monitor-planet.md)

**Use When**: Only need real-time updates

---

## Quick Reference

### By Use Case

**Player Operations**:
- [Get Player and Planets](/examples/workflows/get-player-and-planets.md) - Get player and planets

**Guild Operations**:
- [Query Guild Stats](/examples/workflows/query-guild-stats.md) - Get guild statistics
- [Authenticated Guild Query](/examples/workflows/authenticated-guild-query.md) - Authenticated guild query

**Planet Operations**:
- [Query and Monitor Planet](/examples/workflows/query-and-monitor-planet.md) - Query and monitor planet
- [Monitor Planet Shield](/examples/workflows/monitor-planet-shield.md) - Monitor shield health

### By Pattern

**Linear Chain**:
- [Get Player and Planets](/examples/workflows/get-player-and-planets.md)
- [Authenticated Guild Query](/examples/workflows/authenticated-guild-query.md)

**Parallel**:
- [Query Guild Stats](/examples/workflows/query-guild-stats.md)

**Hybrid**:
- [Query and Monitor Planet](/examples/workflows/query-and-monitor-planet.md)

**Parallel reads**:
- [Monitor Planet Shield](/examples/workflows/monitor-planet-shield.md)

---

## Workflow Structure

All workflows follow this structure:

```json
{
  "workflow": {
    "id": "workflow-identifier",
    "name": "Human-readable name",
    "description": "What this workflow does",
    "pattern": "workflow-pattern-name",
    "steps": [
      {
        "step": 1,
        "name": "Step name",
        "action": "What this step does",
        "endpoint": "API endpoint",
        "method": "HTTP method",
        "dependsOn": ["previous-step-output"],
        "output": "step-output-key"
      }
    ],
    "inputs": {
      "required": ["input1", "input2"],
      "optional": ["input3"]
    },
    "outputs": {
      "data": "output-data-key"
    },
    "errorHandling": {
      "strategy": "fail-fast|continue-on-error|retry-with-fallback"
    }
  }
}
```

---

## Using Workflows

### 1. Find the Right Workflow

Use this index to find workflows by:
- **Use case**: What you want to accomplish
- **Pattern**: What workflow pattern you need
- **Category**: Type of operation

### 2. Review the Workflow

Read the workflow file to understand:
- Required inputs
- Step-by-step process
- Expected outputs
- Error handling strategy

### 3. Adapt to Your Needs

Customize the workflow for your specific requirements:
- Modify endpoints
- Add additional steps
- Change error handling
- Add validation

### 4. Implement

Use the workflow as a template for your implementation:
- Follow the step sequence
- Handle dependencies correctly
- Implement error handling
- Test with real API

---

## Related Documentation

- **Workflow Patterns**: [Sending, step by step](/patterns/README.md#sending) - Complete workflow pattern guide
- **Retry Strategies**: [Retries and unknown sends](/patterns/README.md#sending) - Retry patterns for failed steps
- **Error Handling**: [Error Handling Protocol](/protocols/error-handling.md) - Error handling protocol
- **Authentication**: [Authentication Protocol](/protocols/authentication.md) - Authentication protocol
- **Streaming**: [Streaming Protocol](/protocols/streaming.md) - GRASS/NATS streaming protocol

---

## Contributing Workflows

When adding new workflows:

1. **Follow the structure** - Use the standard workflow structure
2. **Document clearly** - Include description, inputs, outputs
3. **Use patterns** - Follow workflow patterns from [Sending, step by step](/patterns/README.md#sending)
4. **Add to index** - Update this README with the new workflow
5. **Test thoroughly** - Ensure workflow works with real API

---

*Last Updated: December 7, 2025*

{% endraw %}
