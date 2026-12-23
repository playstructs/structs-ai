---
title: "Read an allocation (chain API)"
description: Query allocations, the primitive that routes energy capacity from a reactor or substation to where it is consumed.
---

# Read an allocation

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address. Every field: [Allocation](../../schemas/records.md#allocation).

| `GET` | Gives |
|---|---|
| `/structs/allocation/{id}` | One allocation |
| `/structs/allocation` | Every allocation, in pages |
| `/structs/allocation_by_source/{sourceId}` | Allocations by source, in pages |
| `/structs/allocation_by_destination/{destinationId}` | Allocations by destination, in pages |
