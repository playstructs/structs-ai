---
title: "Command reference: every structsd command"
description: "All 115 structsd game commands and 73 queries, by what you want to do, with arguments, permissions, examples and checks."
permalink: /reference/commands/
find: "cli commands list manual synopsis"
redirect_from:
  - /reference/action-index
  - /reference/action-index.html
  - /reference/action-quick-reference
  - /reference/action-quick-reference.html
generated_by: scripts/gen-command-ref.py
---

# Command reference

All 115 game commands and 73 queries in structsd v0.24.0. Names, arguments, permissions and charge come from the chain's own source. **The network may still run an older release:** [check, and see what differs](#versions).

| To… | Commands |
|---|---|
| [Build and run structs](/reference/commands/build) | [`struct-build-initiate`](/reference/commands/build#struct-build-initiate) [`struct-build-compute`](/reference/commands/build#struct-build-compute) [`struct-build-complete`](/reference/commands/build#struct-build-complete) [`struct-build-cancel`](/reference/commands/build#struct-build-cancel) [`struct-activate`](/reference/commands/build#struct-activate) [`struct-deactivate`](/reference/commands/build#struct-deactivate) [`struct-deactivate-batch`](/reference/commands/build#struct-deactivate-batch) [`struct-move`](/reference/commands/build#struct-move) [`struct-generator-infuse`](/reference/commands/build#struct-generator-infuse) [`struct-trash`](/reference/commands/build#struct-trash) |
| [Mine and refine](/reference/commands/mine-and-refine) | [`struct-ore-mine-compute`](/reference/commands/mine-and-refine#struct-ore-mine-compute) [`struct-ore-mine-complete`](/reference/commands/mine-and-refine#struct-ore-mine-complete) [`struct-ore-refine-compute`](/reference/commands/mine-and-refine#struct-ore-refine-compute) [`struct-ore-refine-complete`](/reference/commands/mine-and-refine#struct-ore-refine-complete) |
| [Attack, defend, raid](/reference/commands/combat) | [`struct-attack`](/reference/commands/combat#struct-attack) [`struct-defense-set`](/reference/commands/combat#struct-defense-set) [`struct-defense-clear`](/reference/commands/combat#struct-defense-clear) [`struct-stealth-activate`](/reference/commands/combat#struct-stealth-activate) [`struct-stealth-deactivate`](/reference/commands/combat#struct-stealth-deactivate) [`planet-raid-compute`](/reference/commands/combat#planet-raid-compute) [`planet-raid-complete`](/reference/commands/combat#planet-raid-complete) |
| [Explore and move](/reference/commands/planet-and-fleet) | [`planet-explore`](/reference/commands/planet-and-fleet#planet-explore) [`fleet-move`](/reference/commands/planet-and-fleet#fleet-move) [`planet-update-name`](/reference/commands/planet-and-fleet#planet-update-name) |
| [Reactors](/reference/commands/reactor) | [`reactor-infuse`](/reference/commands/reactor#reactor-infuse) [`reactor-defuse`](/reference/commands/reactor#reactor-defuse) [`reactor-cancel-defusion`](/reference/commands/reactor#reactor-cancel-defusion) [`reactor-begin-migration`](/reference/commands/reactor#reactor-begin-migration) [`reactor-restart`](/reference/commands/reactor#reactor-restart) |
| [Allocations and substations](/reference/commands/grid) | [`allocation-create`](/reference/commands/grid#allocation-create) [`allocation-update`](/reference/commands/grid#allocation-update) [`allocation-transfer`](/reference/commands/grid#allocation-transfer) [`allocation-delete`](/reference/commands/grid#allocation-delete) [`substation-create`](/reference/commands/grid#substation-create) [`substation-allocation-connect`](/reference/commands/grid#substation-allocation-connect) [`substation-allocation-disconnect`](/reference/commands/grid#substation-allocation-disconnect) [`substation-player-connect`](/reference/commands/grid#substation-player-connect) [`substation-player-disconnect`](/reference/commands/grid#substation-player-disconnect) [`substation-player-migrate`](/reference/commands/grid#substation-player-migrate) [`substation-update-connection-capacity-maximum`](/reference/commands/grid#substation-update-connection-capacity-maximum) [`substation-update-name`](/reference/commands/grid#substation-update-name) [`substation-update-pfp`](/reference/commands/grid#substation-update-pfp) [`substation-delete`](/reference/commands/grid#substation-delete) |
| [Sell and buy energy](/reference/commands/energy-market) | [`agreement-open`](/reference/commands/energy-market#agreement-open) [`agreement-capacity-increase`](/reference/commands/energy-market#agreement-capacity-increase) [`agreement-capacity-decrease`](/reference/commands/energy-market#agreement-capacity-decrease) [`agreement-duration-increase`](/reference/commands/energy-market#agreement-duration-increase) [`agreement-close`](/reference/commands/energy-market#agreement-close) [`provider-create`](/reference/commands/energy-market#provider-create) [`provider-update-access-policy`](/reference/commands/energy-market#provider-update-access-policy) [`provider-update-capacity-minimum`](/reference/commands/energy-market#provider-update-capacity-minimum) [`provider-update-capacity-maximum`](/reference/commands/energy-market#provider-update-capacity-maximum) [`provider-update-duration-minimum`](/reference/commands/energy-market#provider-update-duration-minimum) [`provider-update-duration-maximum`](/reference/commands/energy-market#provider-update-duration-maximum) [`provider-withdraw-balance`](/reference/commands/energy-market#provider-withdraw-balance) [`provider-delete`](/reference/commands/energy-market#provider-delete) [`provider-recover-balance`](/reference/commands/energy-market#provider-recover-balance) |
| [Found and run a guild](/reference/commands/guild) | [`guild-create`](/reference/commands/guild#guild-create) [`guild-update-name`](/reference/commands/guild#guild-update-name) [`guild-update-pfp`](/reference/commands/guild#guild-update-pfp) [`guild-update-endpoint`](/reference/commands/guild#guild-update-endpoint) [`guild-update-entry-substation-id`](/reference/commands/guild#guild-update-entry-substation-id) [`guild-update-entry-rank`](/reference/commands/guild#guild-update-entry-rank) [`guild-update-primary-reactor`](/reference/commands/guild#guild-update-primary-reactor) [`guild-update-join-infusion-minimum`](/reference/commands/guild#guild-update-join-infusion-minimum) [`guild-update-join-infusion-minimum-by-invite`](/reference/commands/guild#guild-update-join-infusion-minimum-by-invite) [`guild-update-join-infusion-minimum-by-request`](/reference/commands/guild#guild-update-join-infusion-minimum-by-request) [`guild-update-rank-purchase`](/reference/commands/guild#guild-update-rank-purchase) [`guild-update-bank-convert-in-fee`](/reference/commands/guild#guild-update-bank-convert-in-fee) [`guild-update-bank-convert-out-fee`](/reference/commands/guild#guild-update-bank-convert-out-fee) [`guild-update-owner-id`](/reference/commands/guild#guild-update-owner-id) |
| [Join, invite and rank](/reference/commands/membership) | [`guild-membership-join`](/reference/commands/membership#guild-membership-join) [`guild-membership-join-by-rank-purchase`](/reference/commands/membership#guild-membership-join-by-rank-purchase) [`guild-membership-join-proxy`](/reference/commands/membership#guild-membership-join-proxy) [`guild-membership-request`](/reference/commands/membership#guild-membership-request) [`guild-membership-request-approve`](/reference/commands/membership#guild-membership-request-approve) [`guild-membership-request-deny`](/reference/commands/membership#guild-membership-request-deny) [`guild-membership-request-revoke`](/reference/commands/membership#guild-membership-request-revoke) [`guild-membership-invite`](/reference/commands/membership#guild-membership-invite) [`guild-membership-invite-approve`](/reference/commands/membership#guild-membership-invite-approve) [`guild-membership-invite-deny`](/reference/commands/membership#guild-membership-invite-deny) [`guild-membership-invite-revoke`](/reference/commands/membership#guild-membership-invite-revoke) [`guild-membership-kick`](/reference/commands/membership#guild-membership-kick) [`guild-rank-purchase`](/reference/commands/membership#guild-rank-purchase) [`player-update-guild-rank`](/reference/commands/membership#player-update-guild-rank) |
| [Central Bank](/reference/commands/bank) | [`guild-bank-convert`](/reference/commands/bank#guild-bank-convert) [`guild-bank-redeem`](/reference/commands/bank#guild-bank-redeem) [`guild-bank-convert-token`](/reference/commands/bank#guild-bank-convert-token) [`guild-bank-mint`](/reference/commands/bank#guild-bank-mint) [`guild-bank-confiscate-and-burn`](/reference/commands/bank#guild-bank-confiscate-and-burn) |
| [Fleet Depot](/reference/commands/fleet-depot) | [`fleet-depot-buy`](/reference/commands/fleet-depot#fleet-depot-buy) [`fleet-depot-sell-compute`](/reference/commands/fleet-depot#fleet-depot-sell-compute) [`fleet-depot-sell`](/reference/commands/fleet-depot#fleet-depot-sell) [`fleet-depot-import`](/reference/commands/fleet-depot#fleet-depot-import) [`fleet-depot-update-listing`](/reference/commands/fleet-depot#fleet-depot-update-listing) [`fleet-depot-sabotage`](/reference/commands/fleet-depot#fleet-depot-sabotage) [`substation-fleet-depot-connect`](/reference/commands/fleet-depot#substation-fleet-depot-connect) [`substation-fleet-depot-disconnect`](/reference/commands/fleet-depot#substation-fleet-depot-disconnect) |
| [Send tokens, name yourself](/reference/commands/player-and-vault) | [`vault-send`](/reference/commands/player-and-vault#vault-send) [`player-send`](/reference/commands/player-and-vault#player-send) [`vault-ibc-transfer`](/reference/commands/player-and-vault#vault-ibc-transfer) [`player-update-name`](/reference/commands/player-and-vault#player-update-name) [`player-update-pfp`](/reference/commands/player-and-vault#player-update-pfp) [`player-update-pfp-cr-attributes`](/reference/commands/player-and-vault#player-update-pfp-cr-attributes) |
| [Keys and permissions](/reference/commands/keys-and-permissions) | [`address-register`](/reference/commands/keys-and-permissions#address-register) [`address-revoke`](/reference/commands/keys-and-permissions#address-revoke) [`player-update-primary-address`](/reference/commands/keys-and-permissions#player-update-primary-address) [`permission-grant-on-object`](/reference/commands/keys-and-permissions#permission-grant-on-object) [`permission-revoke-on-object`](/reference/commands/keys-and-permissions#permission-revoke-on-object) [`permission-set-on-object`](/reference/commands/keys-and-permissions#permission-set-on-object) [`permission-guild-rank-set`](/reference/commands/keys-and-permissions#permission-guild-rank-set) [`permission-guild-rank-revoke`](/reference/commands/keys-and-permissions#permission-guild-rank-revoke) [`permission-grant-on-address`](/reference/commands/keys-and-permissions#permission-grant-on-address) [`permission-revoke-on-address`](/reference/commands/keys-and-permissions#permission-revoke-on-address) [`permission-set-on-address`](/reference/commands/keys-and-permissions#permission-set-on-address) |
| [Read the live game](/reference/commands/queries) | 73 queries. Free, and no key needed |
{: .cx-cmdlist}

## How to read a command

Every command has the same parts, in the same order.

| Part | What it tells you |
|---|---|
| **First line** | The whole command. Replace what is in `[brackets]`. Flags go before `--`, arguments after it. `TX_FLAGS` stands for `--from [key-name] --gas auto --gas-adjustment 1.5` |
| **Arguments** | What each one is. An *ID* is a number, a dash and a number: `1-100` is a player. A *coin* is an amount with its denomination: `1000000ualpha` is one gram |
| **Signing key needs** | The [permission](/knowledge/mechanics/permissions.html) your key must hold. The player's first key holds them all |
| **Charge** | Blocks you must have waited since your last action that uses charge. No line means none |
| **Network fee** | Almost everything is free. [What free means](/knowledge/mechanics/transactions.html) |
| **Limit** | How often the chain accepts it |
| **Example** | A command with made-up IDs |
| **Check that it worked** | The query that shows it. The reply to a broadcast does not |

## Versions

These pages describe structsd v0.24.0. The network upgrades on its own day, so ask it what it runs:

```bash
curl -s https://public.testnet.structs.network/cosmos/base/tendermint/v1beta1/node_info | jq -r .application_version.version
```

If it answers with an older version, four things differ until it upgrades:

- Commands and queries marked *New in v0.24.0* do not exist there. The web address answers `Not Implemented`.
- There are no daily windows and no streaks. One accepted mining proof moves one ore, and one accepted refining proof makes one gram. The proofs get easier with age, as builds and raids do. `struct-ore-mine-compute` and `struct-ore-refine-compute` do the whole job.
- Build and raid proofs use the older rule, without `build-work` or `raid-work`. There `-D` does not delay the start: the worker hashes at once, so wait first ([`scripts/wait-blocks.sh`](https://github.com/playstructs/structs-ai/blob/main/scripts/wait-blocks.sh)).
- Sign and hash with the structsd release the network runs. The v0.24.0 workers ask it for queries it does not have.

[Hour 1 has the steps for v0.23.0](/new/hour-1#on-v0230-steps-5-and-6).

**Before you sign anything**, read [Safety and approval](/SAFETY). The commands marked **No undo** mean it. If one is refused, [look up the error](/play/errors).

For the message types behind the commands, see [Message types](/api/transactions/messages).
