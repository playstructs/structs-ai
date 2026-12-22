---
description: "Query energy providers on the consensus network: what they sell, at what price, and the agreements they have open."
---

# Provider Query Endpoints

- **Entity**: Provider
- **Base URL**: local `http://localhost:1317`; public testnet `https://public.testnet.structs.network`
- **Base Path**: `/structs`
{: .cx-spec}

---

## Endpoint Summary

| Method | Path | Description | Auth | Paginated |
|--------|------|-------------|------|-----------|
| GET | `/structs/provider/{id}` | Get provider by ID | No | No |
| GET | `/structs/provider` | List all providers | No | Yes |
| GET | `/structs/provider-recovery/{providerId}` | Pending payout after provider deletion | No | No |
| GET | `/structs/provider_collateral_address/{providerId}` | Collateral module account | No | No |
| GET | `/structs/provider_collateral_address` | List collateral addresses | No | Yes |
| GET | `/structs/provider_earnings_address/{providerId}` | Earnings module account | No | No |
| GET | `/structs/provider_earnings_address` | List earnings addresses | No | Yes |

---

## Endpoint Details

### Get Provider by ID

`GET /structs/provider/{id}`

Read `Provider` and `gridAttributes` together. Keep all coin and capacity amounts as integers and parse reserves as exact decimals.

| Field | Interpretation |
| --- | --- |
| `rate`, `rateCapacity` | One `rate.amount` in `rate.denom` buys `rateCapacity` mW for one block. Omitted or zero increment means 1 mW. |
| `capacityMinimum`, `capacityMaximum`, `durationMinimum`, `durationMaximum` | Inclusive limits. Check the requested positive multiple of the increment against both capacity bounds. |
| `closing` | Irreversible closure. Existing agreements can run to expiry. Opens, extensions and resizes are refused. |
| `collateralReserve` | Exact unearned principal and holdbacks at the checkpoint. Protect the ceiling of their combined amount. |
| `pendingEarnings` | Whole coins due to the earnings pool. Empty strings on either ledger field mean zero. |
| `reserveSetAside` | Settlement requires care. Revenue transfers and new commitments are on hold. Check remaining agreements and balances. |

`rateCapacity`, `closing`, `collateralReserve`, `pendingEarnings` and `reserveSetAside` are new in v0.24.0. A v0.23.0 reply does not have them, and its rate buys 1 mW.

`EventProviderLedger` carries ledger-only changes. Retain the other provider fields when applying it.

#### Parameters

| Name | Type | Required | Format | Description |
|------|------|----------|--------|-------------|
| `id` | string | Yes | provider-id | Provider identifier |

#### Response

- **Content-Type**: `application/json`
- **Schema**: [provider](../../schemas/entities/provider.md)

---

### List All Providers

`GET /structs/provider`

Returns a paginated list of all providers.

#### Response

- **Content-Type**: `application/json`
- **Schema**: [provider](../../schemas/entities/provider.md) (array)

---

### Provider Collateral and Earnings Addresses

`GET /structs/provider_collateral_address/{providerId}` · `GET /structs/provider_collateral_address`

`GET /structs/provider_earnings_address/{providerId}` · `GET /structs/provider_earnings_address`

Module accounts for provider collateral and earnings pools. **CLI**: `provider-collateral-address`, `provider-collateral-address-all`, `provider-earnings-address`, `provider-earnings-address-all`. Reverse lookup RPCs are commented out in proto.

### Check a pending recovery

New in [v0.24.0](../../reference/commands/index.md#versions); a v0.23.0 network answers HTTP 501.

`GET /structs/provider-recovery/{providerId}`

`provider-delete` settles at most 32 agreements per call. Requery the provider after each batch. Once removed, query `provider-recovery`. A pending payout returns `recovery.providerId`, `recovery.ownerId`, `recovery.rateDenom`, `collateralAddress` and `earningsAddress`. A definitive not-found response means no recovery is pending. Retry unavailable reads before deciding that settlement finished.

Use `sweep-preview` for each pool. Authorized operators use `provider-recover-balance` with token transfer on the original owner vault. The destination is fixed. Verify the vault credit, `incomplete` result and recovery record after each committed call. See [provider settlement](../../knowledge/economy/energy-market.md#provider-settlement).
