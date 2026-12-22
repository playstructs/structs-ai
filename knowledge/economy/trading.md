---
title: Trading and marketplace mechanics
description: "Marketplace mechanics: Alpha Matter exchange, which assets are tradeable, and the on-chain precision rules that govern every trade."
redirect_from:
  - /patterns/decision-tree-trading
  - /patterns/decision-tree-trading.html
---

# Trading

How goods change hands in Structs: selling energy, trading guild tokens, and sending Alpha. For the whole economy on one page, read [Tokenomics](../../tokenomics/index.md).

---

## Overview

Trading enables resource exchange between players. **Alpha Matter** is the primary tradeable asset—refined, on-chain, and non-stealable. Energy agreements provide another tradeable dimension (capacity subscriptions). A marketplace exists for various assets.

---

## Alpha Matter

| Property | Value |
|----------|-------|
| Unit | grams |
| On-chain precision | 1 gram = 1,000,000 micrograms (ualpha) |
| Stealable | No (refined Alpha Matter is secure) |
| Uses | Energy production, trading, guild collateral |

**Format**: Amounts in API responses use micrograms (string integer). Example: `"1000000"` = 1 gram.

---

## Tradeable Assets

| Asset | Tradeable | Notes |
|-------|-----------|-------|
| Alpha Matter | Yes | Primary medium of exchange |
| Energy (capacity) | Yes | Via energy agreements; see [Energy market](energy-market.md) |
| Guild tokens | Yes | Check backing, recipient eligibility and spending authority |
| Fleet ships | Through depots | [Type IDs 2–13](../mechanics/fleet-depot.md) trade for the source guild’s token |
| Ore (unrefined) | Indirect | Mined then refined; ore itself not directly traded on marketplace |

---

## Choose the source and destination

Query `structsd query structs vault [owner-id]` and inspect bank balances at the returned address. A player or guild vault can receive funds before provisioning. Check spendable balances and locks separately. A signing address, owner vault, depot vault and provider pool are different accounts.

| Goal | Action |
| --- | --- |
| Domestic owner-to-owner transfer | `vault-send [owner-id] [recipient-owner-id] [amount]` with token transfer on the source owner |
| Send from a registered address or owner vault | `player-send [from-address] [to-address] [amount]`. Supply a nonempty Bech32 recipient. For a prefunded unindexed vault, include `--from-owner-id` matching the derived source. |
| Move treasury funds to or from a depot | Use `vault-send` only between the depot and its parent guild. See [custody](../mechanics/fleet-depot.md#run-a-depot). |
| Transfer an imported voucher across chains | Verify the full trace, trusted channel, receiver, amount, packet deadline and fee budget. |

## Vault IBC transfers

The test network has no IBC channels. IBC comes with the mainnet launch, and with it a way for Alpha to leave ([what changes](../../tokenomics/ibc.md)). In v0.24.0, only traced `ibc/<hash>` vouchers can leave. Native Alpha has no approved outbound route yet. Guild tokens, ore and ships cannot be exported. Verify the channel and trace with `structsd query ibc-transfer denom "$IBC_DENOM"`. A foreign coin with a familiar name is a separate asset.

Vouchers cannot pay transaction fees or fund staking rewards or the community pool. Provider pools accept Alpha and the provider’s rate denomination. Check the exact destination before sending.

For a player or guild vault, use a signing key and player with `PermTokenTransfer` on that owner. Choose a fixed positive single coin amount. Full-balance sentinels are rejected. The vault supplies the coin and the local transaction requires paid gas. Use the ordinary ICS-20 transfer command for an address-held voucher.

```sh
structsd tx structs vault-ibc-transfer --from "$KEY" --gas auto --gas-prices "$GAS_PRICE" \
  --packet-timeout-timestamp "$EXPIRY_NS" -- "$OWNER_ID" "$CHANNEL" "$RECEIVER" "$COIN"
```

`EXPIRY_NS` is an absolute Unix timestamp in nanoseconds. You may also set `--packet-timeout-height` to an absolute counterparty height with `--packet-timeout-revision`. A revision requires a height. When both deadlines are present, the first reached expires the packet. `--packet-memo` travels with it. `--timeout-height` and `--note` concern the local transaction.

Record the source port `transfer`, channel and packet sequence. Wait for a relayed acknowledgement or timeout. Local inclusion only commits the packet. A relayed error or timeout refunds the originating vault. To receive, supply a signing address or the vault's Bech32 address on the other chain.

---

## On-Chain Precision

| Unit | Micrograms | Use Case |
|------|------------|----------|
| 1 gram | 1,000,000 | Standard unit |
| 0.000001 g | 1 | Minimum precision |

All Alpha Matter amounts use integer micrograms for on-chain consistency. Avoid floating-point; use string representation for large values.

---

## See Also

- [Energy market](energy-market.md) — Energy agreements as tradeable capacity
- [Central Banks](guild-banking.md) — Guild tokens in trade
- [Valuation](valuation.md) — Valuing tradeable assets
- [Resource Mechanics](../mechanics/resources.md) — Alpha Matter lifecycle
- [Structs Data Format Specifications](../../schemas/formats.md) — Micrograms format specification
