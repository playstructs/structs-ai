---
title: Address entity schema
description: "The Address association: a Cosmos key bound to a player, with registration status and permission bits."
sitemap: false
robots: noindex
---

# Address Entity Schema

- **Entity**: Address
- **Endpoint**: `/structs/address/{address}`
- **Source**: `proto/structs/structs/address.proto`, `QueryAddressResponse`
{: .cx-spec}

---

## Description

A Cosmos `structs1…` key associated with a player. LCD returns a **flat** object (no `Address` wrapper): `address`, `playerId`, `permissions`, `proofNonce`.

## Properties (LCD)

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| address | string | Yes | Blockchain address |
| playerId | string | Yes | Owning player ID (`1-n`) |
| permissions | string | Yes | `uint64` permission bitmask as a JSON string |
| proofNonce | string | Yes | Nonce for the next address registration proof |

Typed chain events use `AddressAssociation` (`address`, `playerIndex`, `registrationStatus`) — see [Chain events (Cosmos / Tendermint)](../../api/chain-events.md).

## Query Patterns

| Pattern | Endpoint | CLI |
|---------|----------|-----|
| byAddress | `/structs/address/{address}` | `structsd query structs address [addr]` |
| all | `/structs/address` | `address-all` |
| byPlayer | `/structs/address_by_player/{playerId}` | `address-all-by-player` |

See [Address Query Endpoints](../../api/queries/address.md) and [Permission System](../../knowledge/mechanics/permissions.md).
