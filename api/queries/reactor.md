---
title: "Read a reactor (chain API)"
description: "Query reactors on the consensus network: infused Alpha Matter, capacity produced, and the validator each one backs."
---

# Read a reactor

Ask `https://public.testnet.structs.network`, with no sign-in. [Numbers, paging and missing objects](../endpoints.md#rules-for-every-chain-read) work the same for every address. Every field: [Reactor](../../schemas/records.md#reactor).

| `GET` | Gives |
|---|---|
| `/structs/reactor/{id}` | One reactor |
| `/structs/reactor` | Every reactor, in pages |
| `/structs/reactor/{reactorId}/stake-share` | Stake cap headroom and slash revisions |
| `/structs/owner/{ownerId}/reactor-diversity` | Owner's diversity bonus accounting |

## Get Reactor by ID

`GET /structs/reactor/{id}`

```bash
curl https://public.testnet.structs.network/structs/reactor/3-1
```

```json
{
  "Reactor": {
    "id": "3-1",
    "validator": "structsvaloper1...",
    "guildId": "0-1",
    "defaultCommission": "0.040000000000000000",
    "owner": "1-11"
  }
}
```

The `owner` field (string, PlayerId) identifies the player who owns this reactor.

## Reactor Stake Share

`GET /structs/reactor/{reactorId}/stake-share`

Run `structsd query structs reactor-stake-share [reactor-id]` before signing. The cap stays active once ten validators are bonded simultaneously. With `capActive` true, an inflow that would put the reactor over `capBps` (3000 = 30%) fails with `1613`. Check `externalDepositHeadroom` for new stake or cancellation and `bondedRedelegationHeadroom` for a transfer from a bonded validator. Both are whole `ualpha`.

| Field | Meaning |
|-------|---------|
| `reactorId`, `validatorAddress` | Identity |
| `validatorTokens` | Tokens bonded to this validator (string) |
| `stakeDenominator` | Bonded pool plus the target’s tokens if the target is outside the bonded set (string) |
| `capBps`, `capActive` | Cap setting and whether it is in force (sticky once activated) |
| `externalDepositHeadroom` | How much a fresh `reactor-infuse` may add before hitting the cap. Empty when the cap is inactive or 100% |
| `bondedRedelegationHeadroom` | How much may arrive by `reactor-begin-migration` from bonded stake (the denominator does not grow) |
| `slashRevision`, `reconciledSlashRevision` | Unequal values mean the reactor has an unreconciled slash and will not take commission until it is reconciled; stake admission is unaffected |

## Owner Reactor Diversity

`GET /structs/owner/{ownerId}/reactor-diversity`

**CLI**: `structsd query structs owner-reactor-diversity [owner-id]`. Shows the [diversity bonus](../../knowledge/mechanics/energy.md#the-owner-diversity-bonus) an owner earns for spreading stake across reactors.

| Field | Meaning |
|-------|---------|
| `stored.power`, `stored.squaredPower`, `stored.appliedBonus` | The accounting currently applied to capacity (Σp, Σp² as strings) |
| `liveBonus` | Exact formula result from current native stake; empty if the portfolio read was incomplete |
| `usableBonus` | Applied bonus bounded by live entitlement — what you actually get |
| `livePortfolioComplete`, `infusionInventoryComplete` | Whether the live read covered everything |
| `maxBonusBps`, `targetExtraReactors` | Params (5000, 9): 50% maximum at ten evenly-funded reactors |
| `initialized` | Whether the chain has initialized reactor diversity accounting globally |
| `storedCapacity` | Primary capacity recorded in the owner's grid |
| `usablePrimaryCapacity` | Primary power the chain can use for readiness, including the usable bonus |

For [player headroom](player.md), read the owner, player and connected substation at one height. Require a matching owner and stored capacity and a complete infusion inventory. A missing read leaves the decision open. The CLI omits zero scalar fields in a valid response.
