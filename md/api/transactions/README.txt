---
layout: null
sitemap: false
permalink: /api/transactions/README.md
---
{% raw %}<!-- Transaction Endpoints | Markdown copy of https://structs.ai/api/transactions/ | links start at https://structs.ai -->

# Transactions

Transaction endpoints split from `endpoints.md` for context window efficiency

---

## Overview

This directory contains transaction endpoints. All game actions are submitted through the transaction endpoint.

**Use Case**: Load transaction endpoint documentation when submitting actions, instead of loading the entire `endpoints.md` (1153 lines).

Writes go here. Every `structsd tx structs` call needs `--gas auto`, `--` before entity IDs that look like flags, and a pause for the account sequence. Broadcast is not success — query state after. Compute completions (`*-compute`) are a different path: initiate now, finish hours later, never block the session on proof-of-work.

If the transaction “worked” and the board did not change, see [troubleshooting](/troubleshooting/common-issues.md#transaction-issues) before you send a second one.

There is only one submit path. Everything else in this folder is how to call it without wasting the sequence number. Do not parallelize two transactions from the same key. Different keys can run in parallel only within shared player, object, proof and charge limits; adding keys does not bypass those limits. Retain unknown signed submissions across reloads and reconcile the original identity.

If you are looking for the list of *which* messages exist (mine, build, raid, infuse), that is the [message catalog](/api/transactions/messages.md). CLI names are in [generated/commands.md](https://github.com/playstructs/structs-ai/blob/main/generated/commands.md). This folder is the envelope those messages travel in.

---

## Available Files

- **[Messages and commands](/api/transactions/messages.md)** - Live Msg catalog (CLI verb, `@type`, skill links)
- **[Submit Transaction](/api/transactions/submit-transaction.md)** - Submit transaction endpoint (~60 lines)

---

## Context Window Savings

### Before (Loading endpoints.md)

**To get transaction endpoint**:
- Load: [Endpoints](/api/endpoints.md) (1153 lines)
- Contains: All query, transaction, and webapp endpoints
- **Waste**: ~1090 lines of unused endpoints

### After (Loading transaction file)

**To get transaction endpoint**:
- Load: [Submit Transaction](/api/transactions/submit-transaction.md) (~60 lines)
- Contains: Only transaction endpoint
- **Savings**: 95% reduction (1090 lines saved)

---

## Usage

### Loading Transaction Endpoint

```json
{
  "load": "api/transactions/submit-transaction.md"
}
```

---

## Related Documentation

- **Main Endpoints**: [Endpoints](/api/endpoints.md) - Complete endpoint catalog (index)
- **Queries**: [queries/](/api/queries/README.md) - Query endpoints
- **Actions**: [Messages and commands](/api/transactions/messages.md) — live Msg list. [Structs Action Definitions](/schemas/actions.md) is field notes for a subset, not complete.
- **Protocols**: [Action protocol for submitting transactions](/protocols/action-protocol.md) - How to perform actions

---

*Last Updated: January 2025*
{% endraw %}
