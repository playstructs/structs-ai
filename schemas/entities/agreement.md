---
description: "The Agreement entity schema: chain proto fields (id, provider, allocation, capacity, blocks, owner) and matching webapp columns."
---

# Agreement Entity Schema

- **Entity**: Agreement
- **Endpoint**: `/structs/agreement/{id}`
{: .cx-spec}

---

## Description

`GET /structs/agreement/{id}` returns an `Agreement` object. Collection queries return an `Agreement` array with pagination. Read the provider at the same height for immutable rate terms and current limits.

## Properties (consensus / chain shape)

Proto `Agreement` (`agreement.proto`): `id`, `providerId`, `allocationId`, `capacity`, `startBlock`, `endBlock`, `creator`, `owner`. There is **no** `consumerId` on chain.

| Field | Type | Format | Pattern | Required | Description |
|-------|------|--------|---------|----------|-------------|
| id | string | entity-id | `^11-[0-9]+$` | Yes | Unique agreement identifier. Type 11 = Agreement. |
| providerId | string | entity-id | `^10-[0-9]+$` | Yes | Provider ID. Type 10 = Provider. |
| allocationId | string | entity-id | `^6-[0-9]+$` | Yes | Backing allocation. Type 6 = Allocation. |
| capacity | string | integer-string | `^[0-9]+$` | Yes | Contracted capacity (milliwatts as a string). |
| startBlock | string | integer-string | | Yes | Start block |
| endBlock | string | integer-string | | Yes | End block |
| creator | string | address | `structs1…` | Yes | Creating signer’s Bech32 address |
| owner | string | owner-id | `^[01]-[1-9][0-9]*$` | Yes | Paying player or guild |

## Webapp catalog columns (`structs.agreement`)

The webapp HTTP API (`TableReadManager`) returns these raw snake_case columns directly in the response `data`. Note there is **no `consumer_id` and no `guild_id`** on the webapp row — do not filter agreements by guild at this layer (see [Webapp Agreement API Endpoints](../../api/webapp/agreement.md) for guild scoping via substation → provider).

| Column | Description |
|--------|-------------|
| `id` | Agreement identifier |
| `provider_id` | Supplying provider |
| `allocation_id` | Backing allocation |
| `capacity` | Contracted capacity |
| `start_block` / `end_block` | Active block window |
| `creator` | Creating address |
| `owner` | Owning player or guild |
| `created_at` / `updated_at` | Timestamps |

## Relationships

| Relationship | Entity | Schema |
|-------------|--------|--------|
| provider | Provider | [Provider Entity Schema](provider.md) |
| owner | Player or guild | [Player](player.md) or [Guild](guild.md) |
| allocation | Allocation | [Allocation Entity Schema](allocation.md) |

## Pricing and term

`capacity` must be a positive multiple of the provider's `rateCapacity` (default 1 mW). Multiply the number of increments by `endBlock - startBlock` and `rate.amount` to obtain the full term price in `rate.denom`. Requery after a resize to read the new term. At most 256 agreements can share an expiry height.

See [agreement queries](../../api/queries/agreement.md), [payment and cancellation](../../knowledge/economy/energy-market.md#agreement-payment-flow), `proto/structs/structs/agreement.proto` and `x/structs/keeper/agreement_cache.go`.
