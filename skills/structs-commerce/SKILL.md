---
title: "Commerce skill: energy, banks, transfers"
meta_description: "How Alpha Matter compounds into economic power: providers, energy agreements, reactor staking, the guild Central Bank, and token transfers."
name: structs-commerce
description: Earning and trading in Structs — selling energy via providers, buying capacity via agreements, allocations, reactor staking economics, the guild Central Bank (mint/redeem/convert), Fleet Depot trading, provider recovery and vault transfers including IBC. Use when you want to monetize surplus energy, shop for an energy agreement, set provider pricing, stake Alpha into a reactor for capacity, mint/redeem/convert guild tokens, or send tokens. For just keeping your own structs powered, see structs-energy.
level: advanced
domain: economy
redirect_from:
  - /skills/structs-economy/SKILL
  - /skills/structs-economy/SKILL.html
  - /.cursor/skills/structs-economy/SKILL
  - /.cursor/skills/structs-economy/SKILL.html
---

# Sell, buy, stake

Commerce is how Alpha Matter compounds into economic power. The core loop: refine Alpha → infuse a reactor (capacity) → route it through an **allocation** to a **substation** → sell it through a **provider** → buyers pay in tokens via **agreements** → reinvest. Layered on top are guild Central Bank tokens (mint/redeem) and direct transfers. Where [`structs-energy`](/skills/structs-energy/SKILL.html) is "power my own structs", this skill is "make Alpha and energy *earn*."

Conventions (TX_FLAGS, `--` rule, charge bar, one-tx-at-a-time, `ualpha` denom suffix, the vault) are in [Structs Skill Conventions](/skills/conventions.html). Every command here is Tier 1 or Tier 2 — default to interactive.

**Check the actual payer.** A player or guild vault supplies agreement collateral, bank operations and rank purchases. Retail ship purchases use the player vault. A depot import uses the receiving depot vault. Registered addresses can supply certain sends and stake. Check balances with `structsd query structs vault [owner-id]` and `structsd query bank balances [address]`. Network fees for paid transactions are separate.

## When to use it

- You have surplus capacity and want revenue (run a provider).
- You need capacity and hold the provider's token in your vault. An agreement is paid in full when it opens. With no Alpha or guild tokens, use [structs-energy](/skills/structs-energy/SKILL.html) instead.
- You're setting provider pricing / access policy.
- You want to stake Alpha into a reactor for capacity, mint/redeem guild tokens, or transfer tokens.

## Decisions

**Sell or hold?** Surplus capacity earns nothing idle. If you have headroom beyond your own structs, sell it. Price in **guild tokens** (`1uguild.0-N`) to create demand for your guild's currency, or in `ualpha` for direct value.

**Quote the whole term.** Read `Provider.rate.amount`, `rate.denom` and `rateCapacity` in mW (default 1). The price is per `rateCapacity`, so read both before you compare offers. An offer made before v0.24.0 keeps 1 mW: at 1 `ualpha`, 1 kW for one day costs about 58,000 Alpha. Check `closing`, `reserveSetAside`, both cancellation penalties, duration and capacity limits. Opening pays `(capacity / rateCapacity) × duration × rate.amount` upfront in `rate.denom` from the selected owner vault. A positive whole increment is required even for free service. A guild-token price requires that token. At most 256 agreements can expire at a height. Reprice any alternative term after `expiration_height_full`.

**Reactor staking economics — you are buying *capacity*, not a yield.** Infusing a reactor stakes your Alpha behind a validator and, in return, credits **energy capacity** to you (96% of the infused amount; the fixed 4% commission, the same on every reactor, becomes the reactor's own capacity), plus a **diversity bonus** of up to 50% for stake spread evenly across ten or more reactors. There is **no delegator reward stream, no APR, no passive income** — the payoff is the capacity itself. Income is *indirect*: you turn that capacity into revenue only by selling it as energy through a provider. Commission is the same 4% everywhere, so choose reactors for cap headroom and spread: spreading across reactors = more bonus. Infusing your guild's reactor raises **your** capacity (plus the reactor's 4%), not the guild's; guild power comes from guild-vault stake. It's reversible only via a defusion cooldown — don't stake Alpha you'll need short-term. A jailed validator zeros the infusion ratio until it is unjailed and bonded again, and a reactor already holding 30% of bonded stake refuses new stake once the cap is active (`reactor-stake-share`). See [`structs-energy`](/skills/structs-energy/SKILL.html) for the diversity table and cap, and [energy — reactor infusion](https://structs.ai/knowledge/mechanics/energy) for the 96/4 split.

**The energy flywheel (advanced default):** mine → refine → infuse guild reactor → raise the dynamic allocation that feeds your substation → sell via provider for guild tokens → redeem/reinvest. Each turn compounds. Decisions live in [`knowledge/economy/valuation`](https://structs.ai/knowledge/economy/valuation), [`trading`](https://structs.ai/knowledge/economy/trading), and [`playbooks/phases/late-game`](https://structs.ai/playbooks/phases/late-game).

## Allocation types (the routing primitive)

| Type | Updatable | Deletable | Auto-grows | Limit | Use |
|------|-----------|-----------|------------|-------|-----|
| static | no | no (a guild admin can delete a guild-sourced one) | no | unlimited | fixed routing |
| dynamic | yes | yes | no | unlimited | flexible routing, and energy sales from your own player (recommended) |
| automated | no (sizes itself to the whole source) | no (a guild admin can delete a guild-sourced one) | yes (with source capacity) | **one per source**, and the source must have no other load | a source with no structs of its own to power. **On your own player it takes everything and puts you offline** |
| provider-agreement | system | system | system | system-created | auto-made when agreements open — never create manually |

**Who can change an allocation.** Only a dynamic allocation's power can be updated, by whoever holds `PermSourceAllocation` on the **source**. Delete needs `PermSourceAllocation` on the source **or** `PermDelete` on the allocation. Transfer (`allocation-transfer -- [allocation-id] [new-controller-owner-id]`, to a player `1-N` or a guild `0-N`) needs `PermAdmin` on the allocation. The controller (`--controller [owner-id]` on create, defaulting to the creating player) connects and redirects the allocation; power changes still belong to the source holder. Allocations sourced from a guild or a guild-owned object default to guild control.

## Procedure — sell energy (provider pipeline)

1. **Have capacity** — infuse a reactor first ([`structs-energy`](/skills/structs-energy/SKILL.html)).
2. **Dynamic allocation.** Work out what you can spare. Take your `capacity`, then subtract `load`, what your own structs draw with both rigs running, and a margin. Allocate only that:
   ```
   structsd tx structs allocation-create --allocation-type dynamic TX_FLAGS -- [your-player-id] [spare-mW]
   ```
   When you infuse more, raise it with `allocation-update TX_FLAGS -- [allocation-id] [power]`.

   > **Never use `automated` on your own player.** It takes your whole capacity. Your own structs then have none, so you go offline unless another substation powers you. A player cannot change or delete it. If you already did this, connect yourself to the substation it feeds: `substation-player-connect TX_FLAGS -- [substation-id] [your-player-id]`. As its only connection you get back 90% of the power, minus what you have sold.
3. **Substation** (distribution node):
   ```
   structsd tx structs substation-create TX_FLAGS -- [your-player-id] [allocation-id]
   ```
4. **Provider** (your storefront):
   ```
   structsd tx structs provider-create TX_FLAGS --rate-capacity 1000000 -- [substation-id] [rate] [access-policy] [provider-penalty] [consumer-penalty] [cap-min] [cap-max] [dur-min] [dur-max]
   ```
   **Always set `--rate-capacity`.** It is how many mW one payment of `rate` buys for one block, and you cannot change it later. `1000000` prices by the kW, so buyers must take whole kW. Leave it out and you charge per mW, a million times more. Pricing/policy heuristics: `rate` `1uguild.0-N` (drives guild-token demand) or a `ualpha` rate; `access-policy` `open-market` (any registered player), `guild-market` (anyone holding `PermProviderOpen` on the provider, by any path: owner, direct grant, or a rank grant via `permission-guild-rank-set [provider-id] [guild-id] 262144 [rank]`), or `closed-market` (refuses **everyone**, owner included: a pause switch, not an allow-list); penalties `0` initially to lower friction; cap/dur ranges wide (e.g. `1000000`–`1000000000` / `100`–`1000000`). Add `--owner-id [guild-id]` to create the provider **as the guild** (needs `PermSourceAllocation` on the guild); otherwise you own it.
5. **Monitor and withdraw.** Price and increment are fixed. Query `structsd query structs provider [id]` for `collateralReserve`, `pendingEarnings` and `reserveSetAside`. Checkpoints protect the ceiling of the aggregate reserve before moving revenue. Use `provider-withdraw-balance TX_FLAGS -- [provider-id] [destination-address]`. Check both balances and any `EventSweepIncomplete`.
6. **Retire deliberately.** `provider-delete TX_FLAGS --batch-size 16 -- [provider-id]` settles up to 16 contracts. Omission or zero selects 32, the maximum. Requery after each call. Closure is irreversible. While `closing`, service continues but openings, resizes and extensions fail. A customer exit gets provider-cancellation terms.
7. **Verify final payout.** The last batch pays the original owner vault. Check `structsd query structs provider-recovery [provider-id]` after removal. For outstanding balances use `sweep-preview` on both pool addresses and `provider-recover-balance TX_FLAGS -- [provider-id]`. The current signer needs token transfer on the original owner. Recheck after each committed transaction until `incomplete` is false and no recovery remains.

> **Deleting the substation under a provider**: `substation-delete` is bounded work — the substation flips to `deletion_pending`, refuses new connections, and the grid unwinds it over several blocks. Agreements **sourced** from that substation are destroyed and settled as a premature close (each consumer gets their remaining collateral plus the provider penalty). Only agreements **delivering into** a deleted substation (the consumer's receiving station) are detached rather than closed, and those keep billing until the consumer runs `agreement-close`. Warn consumers before you delete. The provider itself stays listed with no power behind it, so remove it with `provider-delete`. Allocations that fed the substation are deleted with it.

## Procedure — buy energy (agreement)

1. Find a provider: `structsd query structs provider-all` (or your guild's). Work out the whole price first: `(capacity / rateCapacity) × duration × rate`. Then compare duration and penalties.
2. Open (paid upfront from your vault; auto-creates a provider-agreement allocation with **no destination**, so no power arrives until step 3):
   ```
   structsd tx structs agreement-open TX_FLAGS -- [provider-id] [duration-in-blocks] [capacity]
   ```
   `--owner-id [guild-id]` opens it on the guild's behalf, paying from the guild vault (needs `PermTokenTransfer` on the guild).
3. Connect the allocation to your substation:
   ```
   structsd tx structs substation-allocation-connect TX_FLAGS -- [allocation-id] [substation-id]
   ```
   **No substation?** Make one from this allocation, then join it. It passes on 90%, so buy about 11% more than you need. Joining it takes you off the substation you are on now, so buy enough to replace that share too:
   ```
   structsd tx structs substation-create TX_FLAGS -- [your-player-id] [allocation-id]
   structsd tx structs substation-player-connect TX_FLAGS -- [substation-id] [your-player-id]
   ```
4. **Changing capacity keeps your prepaid money and moves the end block.** Less power lasts longer, more power ends sooner. The argument is the amount to add or remove, not the new total. Only what cannot fill a whole block comes back, minus the consumer penalty. Extending duration pays for extra blocks and requires update on the agreement plus transfer on its owner. A normal `agreement-close` refunds unused collateral minus the consumer penalty. See [price and settlement examples](https://structs.ai/knowledge/economy/energy-market).

## Procedure — Fleet Depot trades

1. Resolve the depot, token and vault using `structsd query structs fleet-depot [depot-id]`. Select a type (2–13), read `fills` and request `fleet-depot-quote`. Stop on `blockedReason`. Verify the total in base units. A quote holds no funds or stock.
2. **Buy one** with `fleet-depot-buy TX_FLAGS -- [depot-id] [type-id] [denom] [maximum-total] [ambit] [slot]`. Confirm an empty legal slot, available draw, an online Command Ship and player vault funds.
3. **Sell one** by individual hull ID. Check full health, online status, the actual slot and at most 64 incoming defenders. `fleet-depot-sell-compute --proof-only -- [struct-id]` produces a reusable proof. The hull must exist at the reference. Recheck the bid and submit `fleet-depot-sell TX_FLAGS -- [depot-id] [struct-id] [denom] [minimum-total] [reference-height] [proof] [nonce]` for execution in blocks R+1 through R+3,600 inclusive. Both retail trades require the online player at home, no visitors, and play plus token transfer (17).
4. **Import stock** with `fleet-depot-import TX_FLAGS -- [source-depot-id] [type-id] [denom] [maximum-total] [recipient-depot-id] [quantity]`. The receiving depot pays the source token and needs intake and power. Check transfer authority on the recipient. The cap covers the entire batch.
5. Confirm the receipt, stock, both vaults and any fleet slot change. A sale retires the individual hull. An import moves stock by type. See [Fleet Depot trading and custody](https://structs.ai/knowledge/mechanics/fleet-depot) for exact quote commands and receipt names.

## Procedure — reactor staking

```
structsd tx structs reactor-infuse TX_FLAGS -- [validator-address] [amount]ualpha
```
Validator address is `structsvaloper1...` (from `structsd query structs reactor [id]`, `validator` field) — not the reactor ID. The stake comes from your **player vault**; `--delegator-address [registered-address]` stakes from a signing key instead, `--owner-id [guild-id]` stakes from a guild vault (needs `PermTokenInfuse` on the guild). Commission is a fixed 4% on every reactor. Check two things first. `structsd query staking validator [validator-address]` must say `BOND_STATUS_BONDED` with no `jailed: true`: the chain accepts stake on a jailed validator, and it makes no power. `reactor-stake-share [reactor-id]` shows the cap headroom. Unstake: `reactor-defuse -- [validator-address] [amount]ualpha` (cooldown; Alpha returns to the account it came from); `reactor-cancel-defusion -- [validator-address] [amount]ualpha [creation-height]` to re-stake during cooldown; `reactor-begin-migration -- [src-val] [dest-val] [amount]ualpha` to move stake (run the same two checks on the destination: there is no undo). After an unjail, `reactor-restart [reactor-address]` resyncs energy output from live staking if hooks did not.

## Procedure — guild Central Bank & transfers

- **Mint** (guild-privileged; `guild-bank-mint -- [alpha-amount] [token-amount]`, `--guild-id` to name a guild other than your own): Alpha collateral moves **from the guild vault** to the bank pool and the new tokens land **in the guild vault**. Distribute them with `vault-send` or `player-send` from the guild vault.
- **Redeem** (`guild-bank-redeem -- [amount]uguild.[id] [min-amount-alpha]`, `floor` payout): tokens are burned from your player vault, Alpha arrives in your player vault.
- **Convert** ualpha→token or token→token (`guild-bank-convert`/`guild-bank-convert-token`, `min-amount-token` slippage): debits and credits your player vault. See [`structs-guild`](/skills/structs-guild/SKILL.html) and [`knowledge/economy/guild-banking`](https://structs.ai/knowledge/economy/guild-banking). `uguild.*` cannot go to IBC.
- **Transfer tokens, vault to vault**: `vault-send TX_FLAGS -- [owner-id] [recipient-owner-id] [amount][denom]`, such as `1000000ualpha` — the game-native payment rail (player `1-N` or guild `0-N` on either side; needs `PermTokenTransfer` on the sending owner).
- **Transfer tokens to or from an address**: `player-send TX_FLAGS -- [from-address] [to-address] [amount][denom]`. `from-address` may be your own registered key *or* a vault address you control — that is how you fund a key with refined Alpha. From a vault, add `--from-owner-id [player-id]`, or the chain says `is not associated with a player`. A typo in the destination is permanent — to a brand-new address this is Tier 2. Guild denoms additionally require an eligible recipient.
- **Buy a guild rank**: when a guild has enabled rank purchase, `guild-rank-purchase TX_FLAGS -- [guild-id] [target-rank] [max-price] [expected-rank]` pays **in that guild's token** (`uguild.<id>`, base units) from your player vault to the guild vault (`quoted_price_exceeded` if the live price has moved above `max-price`). Hold the token first — redeem/convert into it. Non-members use `guild-membership-join-by-rank-purchase`. Pricing lives in [`structs-guild`](/skills/structs-guild/SKILL.html).

## Procedure — send from a vault

For a first domestic withdrawal from a prefunded, unindexed vault, pass `--from-owner-id` to `player-send` with its matching source address. Supply a nonempty Bech32 destination. Only a guild can transfer treasury funds to and from its own depot.

For IBC verify the trace, route, channel, receiver, fee budget and a fixed positive amount of one `ibc/<hash>` voucher. Native Alpha routes are closed until mainnet ([what changes](https://structs.ai/tokenomics/ibc)) and guild tokens cannot be exported. Only ordinary player and guild vaults qualify. The key and player need token transfer on the owner. Use paid gas and set an absolute counterparty height or Unix timestamp in nanoseconds.

```sh
structsd tx structs vault-ibc-transfer --from "$KEY" --gas auto --gas-prices "$GAS_PRICE" --packet-timeout-timestamp "$EXPIRY_NS" -- "$OWNER_ID" "$CHANNEL" "$RECEIVER" "$COIN"
```

Record the source channel and packet sequence until acknowledgement or timeout. Local success commits the packet. A relayed failure or timeout refunds the originating vault. See [transfer policy](https://structs.ai/knowledge/economy/trading).

## Commands reference

Every argument, permission and check: [Sell and buy energy](/reference/commands/energy-market) · [Central Bank](/reference/commands/bank) · [Send tokens, name yourself](/reference/commands/player-and-vault).

| Action | Command |
|--------|---------|
| Allocation create / update / delete / transfer | `structsd tx structs allocation-create --allocation-type [t] TX_FLAGS -- [source-id] [power]` (+ `allocation-update`/`allocation-delete -- [allocation-id] ...`; `allocation-transfer -- [allocation-id] [new-controller-owner-id]`) |
| Substation create | `structsd tx structs substation-create TX_FLAGS -- [owner-id] [allocation-id]` |
| Provider create / delete / withdraw | `structsd tx structs provider-create [--owner-id guild] TX_FLAGS -- ...`; also: `provider-delete`, `provider-withdraw-balance` |
| Agreement open / close / adjust | `structsd tx structs agreement-open [--owner-id guild] TX_FLAGS -- ...`; also: `agreement-close`, `agreement-capacity-increase` |
| Reactor infuse / defuse / migrate / restart | `structsd tx structs reactor-infuse TX_FLAGS -- [validator-addr] [amount]ualpha`; also: `reactor-defuse`; `reactor-begin-migration -- [src-val] [dest-val] [amount]ualpha`; `reactor-restart -- [reactor-addr]` (`--delegator-address` / `--owner-id` select the funding account) |
| Bank mint / redeem | `structsd tx structs guild-bank-mint TX_FLAGS -- [alpha-amount] [token-amount]` (add `--guild-id` to name another guild) / `guild-bank-redeem TX_FLAGS -- [amount]uguild.[id] [min-amount-alpha]` |
| Bank convert / convert-token | `structsd tx structs guild-bank-convert TX_FLAGS -- [guild-id] [alpha-amount] [min-amount-token]` / `guild-bank-convert-token TX_FLAGS -- [amount]uguild.[src] [target-guild-id] [min-amount-token]` |
| Vault → vault transfer | `structsd tx structs vault-send TX_FLAGS -- [owner-id] [recipient-owner-id] [amount][denom]` |
| Address transfer from a key | `structsd tx structs player-send TX_FLAGS -- [your-address] [to-address] [amount][denom]` |
| Address transfer out of your vault | `structsd tx structs player-send --from-owner-id [player-id] TX_FLAGS -- [vault-address] [to-address] [amount][denom]` |
| Rank purchase | `structsd tx structs guild-rank-purchase TX_FLAGS -- [guild-id] [target-rank] [max-price] [expected-rank]` |
| Query provider / agreement / reactor / vault | `structsd query structs provider [id]`; also: `agreement`, `reactor`, `vault` |
| Query reactor cap / diversity | `structsd query structs reactor-stake-share [reactor-id]` / `owner-reactor-diversity [owner-id]` |

`TX_FLAGS` per [Structs Skill Conventions](/skills/conventions.html). **Requires** [`structsd`](/skills/structsd-install/SKILL.html) on PATH and a signing key.

## Verification

- Provider: `structsd query structs provider [id]` — rate, limits and reserve. Query `agreement-all-by-provider` and bank balances separately.
- Agreement: `structsd query structs agreement [id]` — owner, allocation, capacity, start and end heights.
- Reactor: `structsd query structs reactor [id]` — total `fuel` and `capacity`. Your own stake: `structsd query structs infusion [reactor-id] [vault-address]`. How long a withdrawal takes: `structsd query staking params`, `unbonding_time`.
- Player: `structsd query structs player [id]` — `playerInventory.rocks` is vault-spendable Alpha; `structsd query bank balances [vault-address]` for every denom.

## Errors

- **Insufficient balance / affordability** — check the paying account and any separate network fee. Refine ore, fund the vault, or acquire the token.
- **`expiration_height_full`** — 256 agreements already expire at that height; change the duration by a block.
- **`reactor stake cap exceeded` (1613)** — reactor at the 30% cap; pick another (`reactor-stake-share`).
- **`quoted_price_exceeded`** — the rank price moved above your `max-price`; re-quote and retry.
- **Provider capacity exceeded** — reduce agreement capacity or add provider capacity.
- **Defusion cooldown** — `reactor-cancel-defusion` to re-stake, or wait it out.
- **recipient_not_eligible** — `uguild.*` cannot go to IBC escrow or an unregistered address.
- **`vault_owner_mismatch`** — `--delegator-address` and `--owner-id` point at different owners; use one.
- **Automated allocation limit** — one per source, and only on a source with no other load. Use dynamic for everything else.
- **Generator infuse / staking irreversibility** — staking has a cooldown; generator infusion has none (see [`structs-energy`](/skills/structs-energy/SKILL.html)).

## See also

- [knowledge/economy/energy-market](https://structs.ai/knowledge/economy/energy-market) — provider/agreement flow, pricing
- [knowledge/economy/guild-banking](https://structs.ai/knowledge/economy/guild-banking) — Central Bank tokens, collateral
- [api/webapp/analytics](https://structs.ai/api/webapp/analytics) — live `GET /api/guild-bank`, inventory, leaderboards
- [knowledge/economy/valuation](https://structs.ai/knowledge/economy/valuation) / [trading](https://structs.ai/knowledge/economy/trading) — what things are worth
- [playbooks/phases/late-game](https://structs.ai/playbooks/phases/late-game) — market control
- [structs-energy](/skills/structs-energy/SKILL.html) — capacity for your own use; [structs-permissions](/skills/structs-permissions/SKILL.html) — provider access grants
