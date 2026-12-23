---
title: "Read a power agreement (chain API)"
description: "Query energy agreements on the consensus network: who is supplying whom, at what rate, and for how long."
---

# Read a power agreement

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address. Every field: [Agreement](../../schemas/records.md#agreement).

| `GET` | Gives |
|---|---|
| `/structs/agreement/{id}` | One agreement |
| `/structs/agreement` | Every agreement, in pages |
| `/structs/agreement_by_provider/{providerId}` | Agreements by provider, in pages |

## Get Agreement by ID

`GET /structs/agreement/{id}`

Read `Agreement.owner`, `providerId`, `allocationId`, `capacity` (mW), `startBlock` and `endBlock`. Query the [provider](provider.md) at the same height for price and penalties. An agreement starts billing at opening even when its allocation has no destination.

To price a term, divide capacity by `Provider.rateCapacity` (default 1 mW), then multiply by blocks and `Provider.rate.amount` in `Provider.rate.denom`. Only positive whole increments qualify, including for free service. At most 256 agreements can share an expiry height. Requote if the expiry bucket is full. On resize, price the cancelled remainder and rounded-up consumer fee at execution. See [agreement settlement](../../knowledge/economy/energy-market.md#agreement-payment-flow).

## Get Agreements by Provider

`GET /structs/agreement_by_provider/{providerId}`

Returns a page of agreements for the provider. Walk `pagination.next_key` at one committed height until empty.
