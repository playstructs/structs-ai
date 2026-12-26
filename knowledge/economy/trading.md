---
title: "Trading: what you can sell, and how"
description: "There is no order book. How power, guild tokens, ships and Alpha change hands, which account pays, and how coins move between chains."
redirect_from:
  - /schemas/trading
  - /schemas/trading.html
  - /schemas/markets
  - /schemas/markets.html
  - /patterns/decision-tree-trading
  - /patterns/decision-tree-trading.html
---

# Trading: what you can sell, and how

**Each market has its own rules. There is no general order book.** You sell power through a provider, swap guild tokens at a Central Bank, trade ships at a Fleet Depot, and send Alpha directly.

| What | Can you sell it? | Where |
|---|---|---|
| Alpha | Only to another player, by sending it. No exchange lists it, and nothing on the test network turns it into outside money | [Vaults](../../tokenomics/vaults.md) |
| Power | Yes, by the block in Alpha, a guild token or a specific IBC voucher | [Energy market](energy-market.md) |
| Guild tokens | Yes. Check what backs them and who may hold them | [Central Banks](guild-banking.md) |
| Fleet ships, types 2 to 13 | Yes, for that guild's token | [Fleet Depot](../mechanics/fleet-depot.md) |
| Ore | No. It changes hands only in a raid | [Ore](../../tokenomics/ore.md) |

Read the denomination first. Amounts are whole base units of that coin. For Alpha, 1,000,000 `ualpha` is one gram. Keep them as strings or exact integers, never as floating point.

## Choose the source and destination

Query `structsd query structs vault [owner-id]` and inspect bank balances at the returned address. A player or guild vault can receive funds before provisioning. Check spendable balances and locks separately. A signing address, owner vault, depot vault and provider pool are different accounts.

| Goal | Action |
| --- | --- |
| Domestic owner-to-owner transfer | `vault-send [owner-id] [recipient-owner-id] [amount]` with token transfer on the source owner |
| Send from a registered address or owner vault | `player-send [from-address] [to-address] [amount]`. Supply a nonempty Bech32 recipient. For a prefunded unindexed vault, include `--from-owner-id` matching the derived source. |
| Move treasury funds to or from a depot | Use `vault-send` only between the depot and its parent guild. See [custody](../mechanics/fleet-depot.md#run-a-depot). |
| Transfer an imported voucher across chains | Verify the full trace, trusted channel, receiver, amount, packet deadline and fee budget. |

## Vault IBC transfers

Only [IBC vouchers](../../tokenomics/ibc.md) with a known `ibc/<hash>` trace can leave through an open channel. Native Alpha has no approved outbound route. Guild tokens, ore and ships cannot be exported. Verify the channel and trace with `structsd query ibc-transfer denom "$IBC_DENOM"`. A foreign coin with a familiar name is a separate asset.

Vouchers cannot pay transaction fees or fund staking rewards or the community pool. Provider pools accept Alpha and the provider’s rate denomination. Check the exact destination before sending.

For a player or guild vault, use a signing key and player with `PermTokenTransfer` on that owner. Choose a fixed positive single coin amount. Full-balance sentinels are rejected. The vault supplies the coin and the local transaction requires paid gas. Use the ordinary ICS-20 transfer command for an address-held voucher.

```sh
structsd tx structs vault-ibc-transfer --from "$KEY" --gas auto --gas-prices "$GAS_PRICE" \
  --packet-timeout-timestamp "$EXPIRY_NS" -- "$OWNER_ID" "$CHANNEL" "$RECEIVER" "$COIN"
```

`EXPIRY_NS` is an absolute Unix timestamp in nanoseconds. You may also set `--packet-timeout-height` to an absolute counterparty height with `--packet-timeout-revision`. A revision requires a height. When both deadlines are present, the first reached expires the packet. `--packet-memo` travels with it. `--timeout-height` and `--note` concern the local transaction.

Record the source port `transfer`, channel and packet sequence. Wait for a relayed acknowledgement or timeout. Local inclusion only commits the packet. A relayed error or timeout refunds the originating vault. For an incoming transfer, give the sender your signing address or your player or guild vault's Bech32 address. Check the voucher with `structsd query bank balances [address]`. The player's `playerInventory.rocks` counts spendable native Alpha only.

---

## See Also

- [Energy market](energy-market.md) — Energy agreements as tradeable capacity
- [Central Banks](guild-banking.md) — Guild tokens in trade
- [Resource Mechanics](../mechanics/resources.md) — Alpha Matter lifecycle
- [How values are written](../../schemas/records.md#how-values-are-written) — Micrograms format specification
