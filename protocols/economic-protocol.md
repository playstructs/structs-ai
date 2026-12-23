---
description: "Track production credits, spendable vault balances, power, provider settlement, guild tokens and Fleet Depot stock from committed chain data."
---

# Economic Protocol

Use a single committed height to quote an action. Keep the payer, signing address, intended recipient, denomination, amount and maximum cost or minimum return in the approval record. After signing, resolve the original transaction by hash and check the result before retrying.

## Economic Resource Flow

| Stage | Required state | What to record |
| --- | --- | --- |
| Extraction | Activated Ore Extractor and buried ore | One stored ore on the payout step |
| Refinement | Activated Ore Refinery and stored ore | One ore consumed and 1,000,000 ualpha credited to the player vault on the payout step |
| Reactor infusion | Eligible validator, available stake and cap headroom | Native delegation, capacity split and owner diversity |
| Generator infusion | Eligible generator and spendable player vault Alpha | Irreversible fuel burn and capacity change |
| Supply agreement | Whole price increments, admissible power and owner funds | Agreement, allocation, collateral and expiry |
| Ship trade | Eligible hull or delivery location, power, price and vault funds | Payment, stock changes and any hull created or retired |

## Resource Security

Keep buried ore, stored ore, liquid coins, stake and service capacity separate. A raid can take stored ore. A successful production step can leave every balance unchanged. Only count income once the corresponding asset credit has committed.

A player or guild vault has a deterministic address. Resolve it with `structsd query structs vault [owner-id]` and read the bank's balances at that address. `playerInventory.rocks` covers spendable vault Alpha. A prefunded vault can have balances before provisioning. For the first `player-send` withdrawal, name the matching source address and `--from-owner-id`. Every recipient needs a valid nonempty address.

Before registration, primary rotation or revocation, use [sweep preview](../api/queries/address.md#preview-a-sweep). Transferable stake is processed first. Coin sweeps take spendable Alpha and at most 100 additional denominations per source. Revocation can prioritize 100 distinct denominations. Reconcile `EventSweepIncomplete` with actual residual balances. A revoked key retains control of remaining coins and blocked stake, while that stake loses its game capacity.

## Economic Structs

### Ore Extractor and Ore Refinery

Read the active rules and player's operation locks before estimating payout.

```sh
structsd query structs production-window
structsd query structs production-by-player 1-7
structsd query structs production 5-31
```

Each default window starts at the first committed block at or after UTC midnight. Activate each producer explicitly, wait for commitment and submit its own proof in a later eligible block before the deadline. Use separate transactions for extraction and refinement. Each operation can succeed once per player per window. Success switches that producer offline. The default schedule pays extraction on consecutive step three and refinement on consecutive step six. Each step uses the work returned by the chain, default 600,000,000.

A visiting raider blocks submission. Check buried or stored ore again before sending. A temporary blocker can clear while the challenge remains valid. Deactivation cancels the current attempt and reactivation creates a different challenge. Missing a window breaks the streak. Destroying the producer erases its progress and cannot unlock a second success that day.

Use projected chain load at the read height. Expired production bookings are already excluded. See the [production procedure](/skills/structs-production/SKILL.html).

## Energy Production

### Reactor production

One ualpha of eligible stake supplies one mW before commission. At 4% commission, 1,000,000 ualpha supplies 960,000 mW to the owner and 40,000 mW to the reactor before diversity. The owner bonus depends on distribution across bonded, unjailed reactors and can reach 50%. Query `owner-reactor-diversity` for the owner and `reactor-stake-share` for the destination. A player and their guild have separate portfolios.

### Generator production

| Structure | Gross output per gram |
| --- | ---: |
| Field Generator | 2 kW |
| Continental Power Plant | 5 kW |
| World Engine | 10 kW |

`MsgStructGeneratorInfuse` takes a coin string such as `1000000ualpha`. The player vault supplies the fuel. Turning the generator off suspends its capacity while preserving fuel. Destruction loses the invested fuel. Include passive demand and the cost of protecting the structure in any comparison.

## Reactor Staking and Validation Delegation

The delegator defaults to the player vault. Choose a registered key with `--delegator-address` or a guild vault with `--owner-id` when authorized. Check native stake and pending withdrawals at that actual account. Use validator operator addresses for these actions.

| Action | Effect and confirmation |
| --- | --- |
| `reactor-infuse` | Delegate Alpha. Check stake cap headroom first and verify live capacity after commitment. |
| `reactor-defuse` | Start undelegation. Track its creation height and maturity. Funds return to the originating account. |
| `reactor-cancel-defusion` | Restore eligible stake during the waiting period using the entry's creation height. |
| `reactor-begin-migration` | Redelegate to the selected destination. Check destination headroom and any in-flight redelegation limits. |

A redelegation penalty collects from eligible pending withdrawals first. Active stake can cover only the remaining assessment, bounded by the applicable share fraction and available delegation. If 30,000 units of a 100,000-unit assessment came from withdrawals, at most 70,000 more can come from active stake. Recheck actual debits, delegated shares and usable power.

For a guild join, verify its infusion minimum, applicable bypass rules and entry substation. Check the resulting membership, any required staking moves and connection share independently. See [energy mechanics](../knowledge/mechanics/energy.md) and the [guild procedure](/skills/structs-guild/SKILL.html).

## Energy Markets

The owner prepays the provider's collateral pool. The price in `rate.denom` is `(capacity / rateCapacity) × blocks × rate.amount`. Capacity is in mW and must be a positive whole multiple of the provider increment. A missing or zero increment means one mW. At most 256 agreements may expire at one height. Connect the agreement allocation promptly because the term runs from opening.

On resize, round the remaining service down to whole blocks at the requested capacity. Charge the consumer penalty on any cancelled remainder, rounded up and capped at that remainder. Price extensions using extra blocks and the same rate. A provider cancellation returns unused collateral plus the penalty on served blocks rounded down per agreement.

Protect the ceiling of aggregate `collateralReserve` at the checkpoint. Read `pendingEarnings` and `reserveSetAside` before counting withdrawable revenue. A closing provider refuses new commitments and can settle up to 32 agreements per deletion call. Requery after each batch, then check `provider-recovery` for residual balances. Recovery pays only the original owner vault and requires current transfer authority. See [provider settlement](../knowledge/economy/energy-market.md#provider-settlement).

## Guild Economics

### Guild Central Banks

Read token supply and collateral before converting. Estimate a redemption as `floor(amount × collateral / supply)` less the rounded-up convert-out fee. Set the minimum acceptable net return. Track issuer risk, including dilution and confiscation powers. Provider collateral and earnings pools are protected from confiscation through final payout. See [guild banking](../knowledge/economy/guild-banking.md).

### Fleet Depots

Keep guild treasury, Central Bank backing and depot custody distinct. A guild `0-N` can transfer guild tokens to its own depot `12-N` and recover any coin from it. The guild and depot have separate permission checks. A depot consumes a station share even when empty. Stored ships draw four times deployed passive power. A shortage prevents trades and exposes stock to sabotage.

| Receipt | Token movement | Ship movement |
| --- | --- | --- |
| `EventFleetDepotShipIn` | Player vault to depot | Stock decreases by one and a new ship enters the player's fleet |
| `EventFleetDepotShipOut` | Depot to player vault | The specific hull retires and stock increases by one |
| `EventFleetDepotImport` | Receiving depot pays supplying depot in the supplier's token | Stock moves from supplier to receiver by type and quantity |

Match the payment to its actual bank transfer once. Track ship quantity by type ID 2–13, keeping individual hull IDs for deployment and retirement. A treasury movement creates no sale. Check [Fleet Depot quotes and eligibility](../knowledge/mechanics/fleet-depot.md) before signing.

## IBC settlement

Only traced imported vouchers can leave over an approved channel. Native Alpha has no open route and guild tokens cannot be exported. Use `vault-ibc-transfer` with transfer authority on a player or guild, one fixed positive coin, paid gas and an absolute counterparty height or Unix timestamp in nanoseconds. Record the source channel and sequence until relayed acknowledgement or timeout. Failure or timeout refunds the originating vault when relayed. Follow the [vault transfer procedure](../knowledge/economy/trading.md#vault-ibc-transfers).

## Reconciliation example

Suppose depot `12-42` asks 100 units of `uguild.0-42` per Tank (type 9). An import of two by `12-9` requires 200 units of the source token and 600 W of spare receiving power. Check that the receiver has room for two Tanks, then set a maximum total of 200 if that price is approved. After commitment verify the source lost two units of stock, the destination gained two, and exactly 200 base units moved the other way. Neither depot should have created an individual hull.
