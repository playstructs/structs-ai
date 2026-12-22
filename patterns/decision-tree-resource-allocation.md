---
description: A decision tree for allocating Alpha Matter and energy across competing uses, with the conditions that should drive each choice.
---

# Resource Allocation Decision Tree

Start with the intended action and the owner paying for it. A player can hold ore and Alpha simultaneously. Stored ore is exposed to raids until a refining payout. Alpha in the vault can remain there until you approve a use. Unused capacity does not carry forward.

## Decision Flowchart

```mermaid
flowchart TD
    need{"What do you need?"}
    need -->|Protect stored ore| refine["Check daily refinery eligibility and home defense"]
    need -->|More power| power{"How long is the shortfall?"}
    need -->|Guild tokens| currency{"Whose funds?"}
    need -->|Use surplus power| supply{"Usable primary capacity available?"}
    power -->|Temporary| agreement["Quote agreement and receiving station"]
    power -->|Ongoing| reactor["Compare reactor stake with irreversible generator fuel"]
    currency -->|Personal| convert["Quote a guild bank conversion with a minimum output"]
    currency -->|Guild| treasury["Review treasury balance and mint authority"]
    supply -->|Yes| allocation["Compare an allocation with a provider offer"]
    supply -->|No| reserve["Keep the share for local operations"]
```

## Alpha Matter Allocation

Check `structsd query structs vault [owner-id]` and the vault’s spendable balance. Set aside the commander’s reserve and account for existing obligations before quoting a new spend.

| Goal | Decision |
|---|---|
| Ongoing power | Compare reactor commission, validator eligibility, stake cap, diversity and withdrawal delay. A generator offers more power per gram but permanently consumes the Alpha. |
| Temporary power | Compare provider capacity increments, duration, penalties and the actual share delivered by the receiving station. Check the provider's payment currency. |
| Personal guild tokens | Estimate the output of `guild-bank-convert` from the live guild bank ratio and fee. Approve a positive minimum output. |
| Guild issuance | Only a signer with guild mint authority can use `guild-bank-mint` against the guild vault. Check dilution before committing collateral. |
| Fleet procurement | Check the depot’s ask, denomination, stock and intended delivery mode. A player purchase and a depot import use separate vaults. |
| No approved use | Retain Alpha in the vault. |

See the [conversion workflow](../examples/workflows/trade-alpha-matter.md) and [energy agreement example](../examples/workflows/energy-agreement-setup.md).

## Energy Allocation

1. Read player `gridAttributes` and the connected substation’s `connectionCapacity` at the same height. The player’s effective load includes outgoing allocations, base draw, build reservations and online draws.
2. Keep enough usable power for home defense and the intended work. A player and online Command Ship draw 75 W. One producer build or live booking brings the total to 575 W. Two concurrent draws bring it to 1,075 W.
3. Completed Extractors and Refineries wait offline. With space for a single 500 W booking, finish one daily credit and confirm the draw release before activating the other. A visitor blocks submission and leaves the booking active until release or expiry.
4. Allocate only available primary generation. A substation share supplies local operations. It cannot be allocated out again by the receiving player.
5. To share surplus, compare an authorized allocation with a provider listing. A provider sells whole `rateCapacity` increments of mW for a term in blocks. Check upstream supply, existing commitments and the effect of losing a feed before issuing an offer.

## Combined Resource Strategy

For example, a player with a 700 W station share and no other loads can run one producer alongside the Command Ship and retain 125 W of headroom. Running both needs at least another 375 W of usable power. Scheduling the jobs sequentially may avoid an unnecessary vault spend. If a deadline makes that impractical, price the shortfall against the value of the credit and review the cancellation terms.

## Related Documentation

- [Trading Decision Tree](decision-tree-trading.md) -- Trading Alpha Matter and Energy
- [Reactor vs Generator Decision Tree](decision-tree-reactor-vs-generator.md) -- Energy production from Alpha Matter
- [Power Management Decision Tree](decision-tree-power-management.md) -- Managing power capacity
- [Resource Security Decision Tree](decision-tree-resource-security.md) -- Securing resources through refinement
