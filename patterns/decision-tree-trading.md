---
description: Choose a payment, guild token conversion, energy agreement or Fleet Depot trade and verify its settlement.
---

# Trading Decision Tree

Choose the asset or service you need, then identify the account that will pay. Use the [trading operation schemas](../schemas/trading.md) for the matching transaction fields.

## Decision Flowchart

```mermaid
flowchart TD
    goal{"What do you need?"}
    goal -->|Pay someone| dest{"Where are the funds going?"}
    dest -->|Domestic vault| vault["Verify both owner IDs and use vault-send"]
    dest -->|Domestic address| send["Verify the Bech32 recipient and use player-send"]
    dest -->|Another chain| ibc["Verify voucher trace, channel, receiver and timeout"]
    goal -->|Different currency| convert["Check guild backing, fees and minimum net output"]
    goal -->|Power| power{"Buy or supply capacity?"}
    power -->|Buy| agree["Quote a provider and connect the agreement allocation"]
    power -->|Supply| offer["Check station headroom and define a provider rate"]
    goal -->|Ship| ship{"Which destination?"}
    ship -->|Player fleet| buy["Quote a purchase by ship type and slot"]
    ship -->|Sell a hull| sell["Quote the hull and prepare sale work"]
    ship -->|Another depot| stock["Check intake and cap the total import price"]
```

## Alpha Matter Trading

- **Pay another owner.** Use `vault-send` between ordinary player or guild vaults, or `player-send` with verified bank addresses. A send does not enforce delivery of a promised asset. Use the operation that settles both sides when one exists.
- **Acquire guild tokens.** Check the live Central Bank ratio and convert-in fee. Set the least acceptable output with `guild-bank-convert`. To switch guild currencies, `guild-bank-convert-token` applies both banks' fees in one transaction.
- **Acquire Alpha.** Check net redemption after rounding and the convert-out fee. Set `minAmountAlpha` before `guild-bank-redeem`. The payout goes to the player's vault.
- **Transfer across chains.** Only traced imported vouchers qualify. Native Alpha routes are closed. Guild tokens, ships and ore cannot be exported. A [vault IBC transfer](../knowledge/economy/trading.md#vault-ibc-transfers) requires paid gas and a packet deadline. Follow the channel and sequence through settlement.

## Energy Trading

If you need power, compare an agreement's prepaid debit with the cost and availability of [reactor or generator capacity](decision-tree-reactor-vs-generator.md). Keep the provider's currency, available station share, cancellation terms and required expiry in view.

For example, a provider sells 1,000,000 mW for 1 ualpha per block. Reserving 2,000,000 mW for 50,000 blocks costs 100,000 ualpha. A request for 1,500,000 mW fails the whole-increment rule. Confirm the payer's spendable balance, provider limits and status. After opening, connect the allocation promptly. The clock runs even when the allocation is disconnected.

If you have spare capacity, check how much you can supply while protecting existing loads. Set a provider's fixed rate and `rateCapacity` with those commitments in mind. A closing provider or reserve hold blocks new commitments. See [agreement pricing and settlement](../knowledge/economy/energy-market.md).

## Fleet Depot Trading

Query the [depot and its live quote](../api/queries/guild.md#fleet-depot). Stop on a blocker. A quote reserves neither stock nor payment. Check that the key and player have the required permissions.

| Goal | Check before approval | Verify after commitment |
| --- | --- | --- |
| Buy a ship | Type 2–13, available ask, approved maximum, online Command Ship, slot and passive power | Player vault pays, stock falls by one, fleet receives a fresh full-health ship |
| Sell a ship | Eligible individual hull, full health, available bid, positive minimum and valid sale proof | Depot pays, hull retires, stock rises by one |
| Import stock | Distinct depots, source ask, receiver's supply of the source token, spare intake and power, whole-batch cap | Receiver pays source and the quantity moves in the opposite direction |

Retail trades require an online player with the fleet on station at the active home planet and no visitors. A depot needs four times deployed passive draw per stocked hull. A shortage blocks trading and exposes inventory to sabotage. Follow the [Fleet Depot guide](../knowledge/mechanics/fleet-depot.md) for the exact quote and signing sequence.

## Best Practices

Record quote height, payer, destination, denomination and limits. If the result is uncertain, resolve the original transaction hash before signing again. Match the committed receipt to the expected balances and state change. A successful transaction can be one stage of settlement, particularly for provider closure or an interchain transfer.

## Related Documentation

- [Trading operation schemas](../schemas/trading.md)
- [Guild banking](../knowledge/economy/guild-banking.md)
- [Provider queries](../api/queries/provider.md)
- [Fleet Depot trading and custody](../knowledge/mechanics/fleet-depot.md)
