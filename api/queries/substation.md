---
title: "Read a substation (chain API)"
description: "Query substations on the consensus network: connected capacity, how it is diluted across connections, and who draws from it."
---

# Read a substation

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address. Every field: [Substation](../../schemas/records.md#substation).

| `GET` | Gives |
|---|---|
| `/structs/substation/{id}` | One substation |
| `/structs/substation` | Every substation, in pages |

```bash
curl https://public.testnet.structs.network/structs/substation/4-1
```

| You want | Read |
|---|---|
| What each player on it gets | `gridAttributes.connectionCapacity`, in milliwatts |
| How many are on it | `gridAttributes.connectionCount` |
| All the power it has | `gridAttributes.capacity` |
| Power already sent elsewhere | `gridAttributes.load` |

How the share is worked out: [substations](../../knowledge/mechanics/energy.md#substations-connectioncapacity-dilutes).
