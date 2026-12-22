---
description: "Query energy agreements on the consensus network: who is supplying whom, at what rate, and for how long."
---

# Agreement Query Endpoints

- **Entity**: Agreement
- **Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
- **Base Path**: `/structs`
{: .cx-spec}

---

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/agreement/{id}` | Get agreement by ID | No | No |
| GET | `/structs/agreement` | List all agreements | No | Yes |
| GET | `/structs/agreement_by_provider/{providerId}` | Get agreements by provider | No | Yes |

---

## Endpoint Details

### Get Agreement by ID

`GET /structs/agreement/{id}`

Read `Agreement.owner`, `providerId`, `allocationId`, `capacity` (mW), `startBlock` and `endBlock`. Query the [provider](provider.md) at the same height for price and penalties. An agreement starts billing at opening even when its allocation has no destination.

To price a term, divide capacity by `Provider.rateCapacity` (default 1 mW), then multiply by blocks and `Provider.rate.amount` in `Provider.rate.denom`. Only positive whole increments qualify, including for free service. At most 256 agreements can share an expiry height. Requote if the expiry bucket is full. On resize, price the cancelled remainder and rounded-up consumer fee at execution. See [agreement settlement](../../knowledge/economy/energy-market.md#agreement-payment-flow).

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `id` | string | Yes | agreement-id | Agreement identifier |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [agreement](../../schemas/entities/agreement.md)

---

### List All Agreements

`GET /structs/agreement`

Returns a paginated list of all agreements.

#### Response

- **Content-Type**: `application/json`
- **Schema**: [agreement](../../schemas/entities/agreement.md) (array)

---

### Get Agreements by Provider

`GET /structs/agreement_by_provider/{providerId}`

Returns a page of agreements for the provider. Walk `pagination.next_key` at one committed height until empty.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `providerId` | string | Yes | provider-id | Provider identifier |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [agreement](../../schemas/entities/agreement.md) (array)
