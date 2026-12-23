---
title: Open and connect an energy agreement
description: "Quote power in mW, prepay an agreement from an authorized vault, connect the allocation and verify delivery at the receiving substation."
---

# Energy Agreement Setup Workflow

An agreement purchases a fixed amount of power for a number of blocks. **Billing starts in the opening block.** The new allocation has no destination. Choose the receiving substation and check authority to connect the allocation before committing any funds.

## 1. Read the offer

Use a single committed height for the provider, station and vault readings. Replace the illustrative IDs with live ones. Follow pagination when comparing providers.

```sh
structsd query structs provider-all
structsd query structs provider 10-1
structsd query structs substation [source-station-id]
structsd query structs vault [owner-id]
structsd query bank spendable-balances [vault-address]
```

Read `Provider.substationId`, `rate.amount`, `rate.denom`, `rateCapacity`, capacity and duration limits and both cancellation penalties. Reject a closing provider or one with `reserveSetAside`. Check available supply after the station’s 10% operating loss and existing load. The chain validates the upstream supply on admission.

An open market needs a registered player. A guild market also requires `PermProviderOpen` on the provider. A closed market refuses new agreements. Verify the signing key’s token-transfer authority and permission to spend the selected owner’s vault. A Fleet Depot cannot own an agreement.

## 2. Quote the full term

Use exact base units. Capacity is in **milliwatts** and duration in **blocks**. The capacity must be a positive whole multiple of the provider’s `rateCapacity` (default 1 mW).

```text
increments = capacity / rateCapacity
prepayment = increments × duration × rate.amount
```

For example, an offer of 3 ualpha per 1,000,000 mW per block charges 6,000 ualpha for 2,000,000 mW over 1,000 blocks. Confirm that the selected vault holds enough spendable `rate.denom`, and review the penalties, approved amount and destination with the commander.

## 3. Open and identify the agreement

```sh
structsd tx structs agreement-open --from [key] --gas auto --gas-adjustment 1.5 -- 10-1 1000 2000000
structsd query tx [transaction-hash]
```

The example pays from the signing player's vault. To open on behalf of another authorized player or guild, include `--owner-id [owner-id]` before `--`. The message creator is the signing address. Check for committed code zero and find `EventAgreement` and `EventAllocation`. Record both IDs. If the result is uncertain, resolve the transaction before opening another contract.

```sh
structsd query structs agreement-all-by-provider 10-1
structsd query structs agreement [agreement-id]
structsd query structs allocation [allocation-id]
```

Confirm the agreement's `providerId`, `owner`, `capacity`, `startBlock`, `endBlock` and `allocationId`. At opening the end height equals the start plus the duration. If the proposed end height already has 256 expirations, `expiration_height_full` requires a different duration. Reprice the term before retrying.

## 4. Connect and verify delivery

With allocation connection authority, connect the new allocation to an active receiving station. Wait for commitment before checking state.

```sh
structsd tx structs substation-allocation-connect --from [key] --gas auto --gas-adjustment 1.5 -- [allocation-id] [destination-station-id]
structsd query structs allocation [allocation-id]
structsd query structs substation [destination-station-id]
structsd query structs player [player-id]
```

Check `Allocation.destinationId`, receiving capacity, outgoing load, connection count and `gridAttributes.connectionCapacity`. A player benefits from the station only when connected. With a sole 2,000,000 mW feed, zero outgoing load, no cap and two connections, each share is 900,000 mW. Connected Fleet Depots count too.

## 5. Monitor the term

- If the receiving station disappears, the allocation detaches and the contract keeps billing. Reconnect or evaluate early closure.
- A capacity change keeps the money you prepaid and moves the end block: less power lasts longer, more power ends sooner. The number you send is the amount to add or remove, not the new total. To buy more blocks, extend the duration.
- During provider closure, existing agreements can remain live while settlement runs in batches. Recheck individual rows and vault credits. Check the effect on every downstream consumer before voluntary early closure.

See [energy market](../../knowledge/economy/energy-market.md), [station power](../../knowledge/mechanics/energy.md) and [commerce procedures](/skills/structs-commerce/SKILL.html).
