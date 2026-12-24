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

**Work out the whole price.** `(capacity / rateCapacity) × duration × rate`, paid when you open. Read `rateCapacity` before you compare. A rate of 1 `ualpha` per 1 mW costs 50,000 Alpha for 1 kW over 50,000 blocks. The same rate per 1,000,000 mW costs 0.05 Alpha. Also check `closing`, both penalties and the limits. [Examples](https://structs.ai/knowledge/economy/energy-market#what-it-costs).

**Staking buys power, not a yield.** 96% of what you stake becomes your own capacity, and 4% the reactor's. There is no interest: you earn only when you sell the power. Staking in your guild's reactor raises your capacity, not the guild's. You get the Alpha back only after a wait, so do not stake what you need soon. Spreading it over several reactors gives up to 50% more, starting at two. [Stake Alpha](https://structs.ai/examples/workflows/stake-alpha).

**The energy flywheel (advanced default):** mine → refine → infuse guild reactor → raise the dynamic allocation that feeds your substation → sell via provider for guild tokens → redeem/reinvest. Each turn compounds. Decisions live in [`knowledge/economy/valuation`](https://structs.ai/knowledge/economy/valuation), [`trading`](https://structs.ai/knowledge/economy/trading), and [`playbooks/phases/late-game`](https://structs.ai/playbooks/phases/late-game).

## Allocation types (the routing primitive)

Use `dynamic`: it is the only type you can change or delete. **Never use `automated` on your own player: it takes everything and puts you offline.** [All four types](https://structs.ai/knowledge/economy/energy-market).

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

> **Deleting the substation under a provider** ends every agreement sold from it: each buyer gets the rest of their money plus your penalty. Agreements that deliver into it go on billing until the buyer closes them. Warn buyers first. Allocations that fed it are deleted with it. The provider stays listed with no power, so remove it with `provider-delete`. [More](https://structs.ai/knowledge/mechanics/energy#who-may-connect-what).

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
4. **A resize keeps only the collateral that buys whole blocks at the new capacity.** Less power lasts longer, more power ends sooner. The argument is the amount to add or remove, not the new total. On the cancelled remainder, pay the consumer penalty rounded up, capped at that remainder. Check the new duration against the offer bounds before signing. Extending duration pays for extra blocks and requires update on the agreement plus transfer on its owner. A normal `agreement-close` charges the same rounded fee on unused collateral. While the provider is closing, the buyer receives unused collateral plus the provider penalty on served blocks rounded down. See [price and settlement examples](https://structs.ai/knowledge/economy/energy-market).

## Procedure — Fleet Depot trades

A depot buys and sells fleet ships in its guild's token. Ask for a quote first and read `blockedReason`. A quote holds nothing. Steps, limits and commands: [buy](https://structs.ai/knowledge/mechanics/fleet-depot#buy-one-ship), [sell](https://structs.ai/knowledge/mechanics/fleet-depot#sell-one-ship), [import](https://structs.ai/knowledge/mechanics/fleet-depot#import-between-depots).

## Procedure — reactor staking

```
structsd tx structs reactor-infuse TX_FLAGS -- [validator-address] [amount]ualpha
```
Use the validator address (`structsvaloper1...`), not the reactor ID. Check the validator before every stake: the chain accepts stake on a jailed one, and it makes no power. The stake comes from your player vault. `--delegator-address` uses a registered key instead, and `--owner-id` a guild's vault. Every check and error, and how to move or withdraw: [Stake Alpha](https://structs.ai/examples/workflows/stake-alpha).

## Procedure — guild Central Bank & transfers

- **Mint, redeem or convert guild tokens**: [commands](/reference/commands/bank), [how the price works](https://structs.ai/knowledge/economy/guild-banking).
- **Transfer tokens, vault to vault**: `vault-send TX_FLAGS -- [owner-id] [recipient-owner-id] [amount][denom]`, such as `1000000ualpha` — the game-native payment rail (player `1-N` or guild `0-N` on either side; needs `PermTokenTransfer` on the sending owner).
- **Transfer tokens to or from an address**: `player-send TX_FLAGS -- [from-address] [to-address] [amount][denom]`. `from-address` may be your own registered key *or* a vault address you control — that is how you fund a key with refined Alpha. When the source is a prefunded vault without an owner index, include `--from-owner-id [owner-id]`. Its derived address must match the source. A typo in the destination is permanent — to a brand-new address this is Tier 2. Guild denoms additionally require an eligible recipient.
- **Buy a guild rank**: [`guild-rank-purchase`](/reference/commands/membership#guild-rank-purchase), paid in that guild's token from your vault. Get the token first.

## Procedure — send from a vault

Use `vault-send` for a player or guild ID. A treasury transfer involving a Fleet Depot must go through its parent guild. Funding accepts guild tokens, while a withdrawal to the guild can recover any denomination.

For [vault IBC transfers](https://structs.ai/knowledge/economy/trading#vault-ibc-transfers), verify the trace, channel, receiver and packet deadline. No native Alpha route is approved. The signer pays gas separately. Save the source channel and packet sequence and confirm the acknowledgement or relayed refund before attempting another send.

## Commands reference

Every argument, permission and check: [Sell and buy energy](/reference/commands/energy-market) · [Allocations and substations](/reference/commands/grid) · [Reactors](/reference/commands/reactor) · [Central Bank](/reference/commands/bank) · [Send tokens](/reference/commands/player-and-vault) · [Buy a rank](/reference/commands/membership) · [Fleet Depots](/reference/commands/fleet-depot).

`TX_FLAGS` per [Structs Skill Conventions](/skills/conventions.html). **Requires** [`structsd`](/skills/structsd-install/SKILL.html) on PATH and a signing key.

## Verification

- Provider: `structsd query structs provider [id]` — rate, limits and reserve. Query `agreement-all-by-provider` and bank balances separately.
- Agreement: `structsd query structs agreement [id]` — owner, allocation, capacity, start and end heights.
- Reactor: `structsd query structs reactor [id]` — total `fuel` and `capacity`. Your own stake: `structsd query structs infusion [reactor-id] [vault-address]`. How long a withdrawal takes: `structsd query staking params`, `unbonding_time`.
- Player: `structsd query structs player [id]` — `playerInventory.rocks` is vault-spendable Alpha; `structsd query bank balances [vault-address]` for every denom.

## Errors

[Error lookup](https://structs.ai/play/errors) has every message. Only here:

- **Insufficient balance**: check the account that pays, and any separate network fee.
- **Provider capacity exceeded**: ask for less, or add capacity to the provider.
- **Waiting for a withdrawal**: `reactor-cancel-defusion` stakes it again. Generator fuel never comes back.

## See also

- [knowledge/economy/energy-market](https://structs.ai/knowledge/economy/energy-market) — provider/agreement flow, pricing
- [knowledge/economy/guild-banking](https://structs.ai/knowledge/economy/guild-banking) — Central Bank tokens, collateral
- [api/webapp/analytics](https://structs.ai/api/webapp/analytics) — live `GET /api/guild-bank`, inventory, leaderboards
- [knowledge/economy/valuation](https://structs.ai/knowledge/economy/valuation) / [trading](https://structs.ai/knowledge/economy/trading) — what things are worth
- [playbooks/phases/late-game](https://structs.ai/playbooks/phases/late-game) — market control
- [structs-energy](/skills/structs-energy/SKILL.html) — capacity for your own use; [structs-permissions](/skills/structs-permissions/SKILL.html) — provider access grants
