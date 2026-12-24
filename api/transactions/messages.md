---
title: "Message types: every field of every message"
description: "All 110 messages structsd accepts: the @type, each field and how to write it in JSON, and the command that sends it."
permalink: /api/transactions/messages
find: "msg @type protobuf tx.proto json body sign message fields schema"
redirect_from:
  - /schemas/actions
  - /schemas/actions.html
generated_by: scripts/gen-command-ref.py
---

# Message types

Every message the chain accepts, for a program that builds its own transactions. From `tx.proto` in structsd v0.24.0. In a shell, use the [commands](../../reference/commands/index.md): they fill in the message for you.

## How to write one

```json
{
  "@type": "/structs.structs.MsgStructBuildInitiate",
  "creator": "structs1...",
  "playerId": "1-100",
  "structTypeId": "14",
  "operatingAmbit": "land",
  "slot": "0"
}
```

- **`@type`** is `/structs.structs.` and the name in the tables below. Each name links to its command: what it needs, costs and changes.
- **`creator`** is the address that signs. Every message has it, so the tables leave it out.
- **Write field names exactly as here.** A few have underscores, such as `validator_address`.

| In the tables | Write |
|---|---|
| No word | A string: `"1-100"` |
| number | A whole number, as a string: `"14"` |
| list | A list of strings: `["5-2", "5-3"]` |
| coin | `{"denom": "ualpha", "amount": "1000000"}` |
| coins | A list of those |
| decimal | A share, as a string: `"0.1"` is 10% |
| true or false | `true` or `false`, without quotes |
| time | `"2026-12-24T00:00:00Z"` |

To see any message filled in, add `--generate-only` to its command. It prints the message and sends nothing.

Next: [put it in a transaction and send it](submit-transaction.md).

## Build and run structs

| Message | Fields |
|---|---|
| [`MsgStructBuildInitiate`](../../reference/commands/build.md#struct-build-initiate) | `playerId` · `structTypeId` number · `operatingAmbit` [ambit](#fixed-words) · `slot` number |
| [`MsgStructBuildComplete`](../../reference/commands/build.md#struct-build-complete) | `structId` · `proof` · `nonce` |
| [`MsgStructBuildCancel`](../../reference/commands/build.md#struct-build-cancel) | `structId` |
| [`MsgStructActivate`](../../reference/commands/build.md#struct-activate) | `structId` |
| [`MsgStructDeactivate`](../../reference/commands/build.md#struct-deactivate) | `structId` |
| [`MsgStructDeactivateBatch`](../../reference/commands/build.md#struct-deactivate-batch) | `structId` list |
| [`MsgStructMove`](../../reference/commands/build.md#struct-move) | `structId` · `locationType` [objectType](#fixed-words) · `ambit` [ambit](#fixed-words) · `slot` number |
| [`MsgStructGeneratorInfuse`](../../reference/commands/build.md#struct-generator-infuse) | `structId` · `infuseAmount` |
| [`MsgStructTrash`](../../reference/commands/build.md#struct-trash) | `structId` |

## Mine and refine

| Message | Fields |
|---|---|
| [`MsgStructOreMinerComplete`](../../reference/commands/mine-and-refine.md#struct-ore-mine-complete) | `structId` · `proof` · `nonce` |
| [`MsgStructOreRefineryComplete`](../../reference/commands/mine-and-refine.md#struct-ore-refine-complete) | `structId` · `proof` · `nonce` |

## Attack, defend, raid

| Message | Fields |
|---|---|
| [`MsgStructAttack`](../../reference/commands/combat.md#struct-attack) | `operatingStructId` · `targetStructId` list · `weaponSystem` |
| [`MsgStructDefenseSet`](../../reference/commands/combat.md#struct-defense-set) | `defenderStructId` · `protectedStructId` |
| [`MsgStructDefenseClear`](../../reference/commands/combat.md#struct-defense-clear) | `defenderStructId` |
| [`MsgStructStealthActivate`](../../reference/commands/combat.md#struct-stealth-activate) | `structId` |
| [`MsgStructStealthDeactivate`](../../reference/commands/combat.md#struct-stealth-deactivate) | `structId` |
| [`MsgPlanetRaidComplete`](../../reference/commands/combat.md#planet-raid-complete) | `fleetId` · `proof` · `nonce` |

## Explore and move

| Message | Fields |
|---|---|
| [`MsgPlanetExplore`](../../reference/commands/planet-and-fleet.md#planet-explore) | `playerId` · `name` |
| [`MsgFleetMove`](../../reference/commands/planet-and-fleet.md#fleet-move) | `fleetId` · `destinationLocationId` |
| [`MsgPlanetUpdateName`](../../reference/commands/planet-and-fleet.md#planet-update-name) | `planetId` · `name` |

## Reactors

| Message | Fields |
|---|---|
| [`MsgReactorInfuse`](../../reference/commands/reactor.md#reactor-infuse) | `delegator_address` · `validator_address` · `amount` coin · `ownerId` |
| [`MsgReactorDefuse`](../../reference/commands/reactor.md#reactor-defuse) | `delegator_address` · `validator_address` · `amount` coin · `ownerId` |
| [`MsgReactorCancelDefusion`](../../reference/commands/reactor.md#reactor-cancel-defusion) | `delegator_address` · `validator_address` · `amount` coin · `creation_height` number · `ownerId` |
| [`MsgReactorBeginMigration`](../../reference/commands/reactor.md#reactor-begin-migration) | `delegator_address` · `validator_src_address` · `validator_dst_address` · `amount` coin · `ownerId` |
| [`MsgReactorRestart`](../../reference/commands/reactor.md#reactor-restart) | `validator_address` |

## Allocations and substations

| Message | Fields |
|---|---|
| [`MsgAllocationCreate`](../../reference/commands/grid.md#allocation-create) | `controller` · `sourceObjectId` · `allocationType` [allocationType](#fixed-words) · `power` number |
| [`MsgAllocationUpdate`](../../reference/commands/grid.md#allocation-update) | `allocationId` · `power` number |
| [`MsgAllocationTransfer`](../../reference/commands/grid.md#allocation-transfer) | `allocationId` · `controller` |
| [`MsgAllocationDelete`](../../reference/commands/grid.md#allocation-delete) | `allocationId` |
| [`MsgSubstationCreate`](../../reference/commands/grid.md#substation-create) | `owner` · `allocationId` |
| [`MsgSubstationAllocationConnect`](../../reference/commands/grid.md#substation-allocation-connect) | `allocationId` · `destinationId` |
| [`MsgSubstationAllocationDisconnect`](../../reference/commands/grid.md#substation-allocation-disconnect) | `allocationId` |
| [`MsgSubstationPlayerConnect`](../../reference/commands/grid.md#substation-player-connect) | `substationId` · `playerId` |
| [`MsgSubstationPlayerDisconnect`](../../reference/commands/grid.md#substation-player-disconnect) | `playerId` |
| [`MsgSubstationPlayerMigrate`](../../reference/commands/grid.md#substation-player-migrate) | `substationId` · `playerId` list |
| [`MsgSubstationUpdateConnectionCapacityMaximum`](../../reference/commands/grid.md#substation-update-connection-capacity-maximum) | `substationId` · `connectionCapacityMaximum` number |
| [`MsgSubstationUpdateName`](../../reference/commands/grid.md#substation-update-name) | `substationId` · `name` |
| [`MsgSubstationUpdatePfp`](../../reference/commands/grid.md#substation-update-pfp) | `substationId` · `pfp` |
| [`MsgSubstationDelete`](../../reference/commands/grid.md#substation-delete) | `substationId` · `migrationSubstationId` |

## Sell and buy energy

| Message | Fields |
|---|---|
| [`MsgAgreementOpen`](../../reference/commands/energy-market.md#agreement-open) | `providerId` · `duration` number · `capacity` number · `ownerId` |
| [`MsgAgreementCapacityIncrease`](../../reference/commands/energy-market.md#agreement-capacity-increase) | `agreementId` · `capacityIncrease` number |
| [`MsgAgreementCapacityDecrease`](../../reference/commands/energy-market.md#agreement-capacity-decrease) | `agreementId` · `capacityDecrease` number |
| [`MsgAgreementDurationIncrease`](../../reference/commands/energy-market.md#agreement-duration-increase) | `agreementId` · `durationIncrease` number |
| [`MsgAgreementClose`](../../reference/commands/energy-market.md#agreement-close) | `agreementId` |
| [`MsgProviderCreate`](../../reference/commands/energy-market.md#provider-create) | `substationId` · `rate` coin · `accessPolicy` [providerAccessPolicy](#fixed-words) · `providerCancellationPenalty` decimal · `consumerCancellationPenalty` decimal · `capacityMinimum` number · `capacityMaximum` number · `durationMinimum` number · `durationMaximum` number · `ownerId` · `rateCapacity` number |
| [`MsgProviderUpdateAccessPolicy`](../../reference/commands/energy-market.md#provider-update-access-policy) | `providerId` · `accessPolicy` [providerAccessPolicy](#fixed-words) |
| [`MsgProviderUpdateCapacityMinimum`](../../reference/commands/energy-market.md#provider-update-capacity-minimum) | `providerId` · `newMinimumCapacity` number |
| [`MsgProviderUpdateCapacityMaximum`](../../reference/commands/energy-market.md#provider-update-capacity-maximum) | `providerId` · `newMaximumCapacity` number |
| [`MsgProviderUpdateDurationMinimum`](../../reference/commands/energy-market.md#provider-update-duration-minimum) | `providerId` · `newMinimumDuration` number |
| [`MsgProviderUpdateDurationMaximum`](../../reference/commands/energy-market.md#provider-update-duration-maximum) | `providerId` · `newMaximumDuration` number |
| [`MsgProviderWithdrawBalance`](../../reference/commands/energy-market.md#provider-withdraw-balance) | `providerId` · `destinationAddress` |
| [`MsgProviderDelete`](../../reference/commands/energy-market.md#provider-delete) | `providerId` · `batchSize` number |
| [`MsgProviderRecoverBalance`](../../reference/commands/energy-market.md#provider-recover-balance) | `providerId` |

## Found and run a guild

| Message | Fields |
|---|---|
| [`MsgGuildCreate`](../../reference/commands/guild.md#guild-create) | `reactorId` · `endpoint` · `entrySubstationId` |
| [`MsgGuildUpdateName`](../../reference/commands/guild.md#guild-update-name) | `guildId` · `name` |
| [`MsgGuildUpdatePfp`](../../reference/commands/guild.md#guild-update-pfp) | `guildId` · `pfp` |
| [`MsgGuildUpdateEndpoint`](../../reference/commands/guild.md#guild-update-endpoint) | `guildId` · `endpoint` |
| [`MsgGuildUpdateEntrySubstationId`](../../reference/commands/guild.md#guild-update-entry-substation-id) | `guildId` · `entrySubstationId` |
| [`MsgGuildUpdateEntryRank`](../../reference/commands/guild.md#guild-update-entry-rank) | `newEntryRank` number · `guildId` |
| [`MsgGuildUpdatePrimaryReactor`](../../reference/commands/guild.md#guild-update-primary-reactor) | `guildId` · `reactorId` |
| [`MsgGuildUpdateJoinInfusionMinimum`](../../reference/commands/guild.md#guild-update-join-infusion-minimum) | `guildId` · `joinInfusionMinimum` number |
| [`MsgGuildUpdateJoinInfusionMinimumBypassByInvite`](../../reference/commands/guild.md#guild-update-join-infusion-minimum-by-invite) | `guildId` · `guildJoinBypassLevel` [guildJoinBypassLevel](#fixed-words) |
| [`MsgGuildUpdateJoinInfusionMinimumBypassByRequest`](../../reference/commands/guild.md#guild-update-join-infusion-minimum-by-request) | `guildId` · `guildJoinBypassLevel` [guildJoinBypassLevel](#fixed-words) |
| [`MsgGuildUpdateRankPurchase`](../../reference/commands/guild.md#guild-update-rank-purchase) | `guildId` · `basePrice` number · `stepIncrease` number · `minimumRank` number · `joinByRankPurchaseEnabled` true or false |
| [`MsgGuildUpdateBankConvertInFee`](../../reference/commands/guild.md#guild-update-bank-convert-in-fee) | `guildId` · `bankConvertInFee` decimal |
| [`MsgGuildUpdateBankConvertOutFee`](../../reference/commands/guild.md#guild-update-bank-convert-out-fee) | `guildId` · `bankConvertOutFee` decimal |
| [`MsgGuildUpdateOwnerId`](../../reference/commands/guild.md#guild-update-owner-id) | `guildId` · `owner` |

## Join, invite and rank

| Message | Fields |
|---|---|
| [`MsgGuildMembershipJoin`](../../reference/commands/membership.md#guild-membership-join) | `guildId` · `playerId` · `substationId` · `infusionId` list |
| [`MsgGuildMembershipJoinByRankPurchase`](../../reference/commands/membership.md#guild-membership-join-by-rank-purchase) | `guildId` · `targetRank` number · `maxPrice` number · `expectedGuildId` |
| [`MsgGuildMembershipJoinProxy`](../../reference/commands/membership.md#guild-membership-join-proxy) | `address` · `substationId` · `proofPubKey` · `proofSignature` · `playerName` · `playerPfp` · `playerPfpClientRenderAttributes` |
| [`MsgGuildMembershipRequest`](../../reference/commands/membership.md#guild-membership-request) | `guildId` · `playerId` · `substationId` |
| [`MsgGuildMembershipRequestApprove`](../../reference/commands/membership.md#guild-membership-request-approve) | `guildId` · `playerId` · `substationId` |
| [`MsgGuildMembershipRequestDeny`](../../reference/commands/membership.md#guild-membership-request-deny) | `guildId` · `playerId` |
| [`MsgGuildMembershipRequestRevoke`](../../reference/commands/membership.md#guild-membership-request-revoke) | `guildId` · `playerId` |
| [`MsgGuildMembershipInvite`](../../reference/commands/membership.md#guild-membership-invite) | `guildId` · `playerId` · `substationId` |
| [`MsgGuildMembershipInviteApprove`](../../reference/commands/membership.md#guild-membership-invite-approve) | `guildId` · `playerId` · `substationId` |
| [`MsgGuildMembershipInviteDeny`](../../reference/commands/membership.md#guild-membership-invite-deny) | `guildId` · `playerId` |
| [`MsgGuildMembershipInviteRevoke`](../../reference/commands/membership.md#guild-membership-invite-revoke) | `guildId` · `playerId` |
| [`MsgGuildMembershipKick`](../../reference/commands/membership.md#guild-membership-kick) | `guildId` · `playerId` |
| [`MsgGuildRankPurchase`](../../reference/commands/membership.md#guild-rank-purchase) | `guildId` · `targetRank` number · `maxPrice` number · `expectedRank` number |
| [`MsgPlayerUpdateGuildRank`](../../reference/commands/membership.md#player-update-guild-rank) | `playerId` · `guildRank` number · `guildId` |

## Central Bank

| Message | Fields |
|---|---|
| [`MsgGuildBankConvert`](../../reference/commands/bank.md#guild-bank-convert) | `guildId` · `amountAlpha` number · `minAmountToken` number |
| [`MsgGuildBankRedeem`](../../reference/commands/bank.md#guild-bank-redeem) | `amountToken` coin · `minAmountAlpha` number |
| [`MsgGuildBankConvertToken`](../../reference/commands/bank.md#guild-bank-convert-token) | `amountToken` coin · `guildId` · `minAmountToken` number |
| [`MsgGuildBankMint`](../../reference/commands/bank.md#guild-bank-mint) | `amountAlpha` number · `amountToken` number · `guildId` |
| [`MsgGuildBankConfiscateAndBurn`](../../reference/commands/bank.md#guild-bank-confiscate-and-burn) | `address` · `amountToken` number · `guildId` |

## Fleet Depot

| Message | Fields |
|---|---|
| [`MsgFleetDepotBuy`](../../reference/commands/fleet-depot.md#fleet-depot-buy) | `depotId` · `typeId` number · `denom` · `maximumTotal` number · `deliveryMode` · `operatingAmbit` [ambit](#fixed-words) · `slot` number · `recipientDepotId` · `quantity` number |
| [`MsgFleetDepotSell`](../../reference/commands/fleet-depot.md#fleet-depot-sell) | `depotId` · `structId` · `denom` · `minimumTotal` number · `referenceHeight` number · `proof` · `nonce` |
| [`MsgFleetDepotUpdateListing`](../../reference/commands/fleet-depot.md#fleet-depot-update-listing) | `depotId` · `typeId` number · `bid` number · `ask` number · `maximum` number |
| [`MsgFleetDepotSabotage`](../../reference/commands/fleet-depot.md#fleet-depot-sabotage) | `depotId` · `typeId` number |
| [`MsgSubstationFleetDepotConnect`](../../reference/commands/fleet-depot.md#substation-fleet-depot-connect) | `depotId` · `substationId` |
| [`MsgSubstationFleetDepotDisconnect`](../../reference/commands/fleet-depot.md#substation-fleet-depot-disconnect) | `depotId` · `substationId` |

`MsgFleetDepotBuy` requires the source depot's `denom` and a positive `maximumTotal` for the entire order. Set `deliveryMode` explicitly.

- `"fleet"` delivers one ship to the signing player's fleet. Set `quantity` to `"1"`, leave `recipientDepotId` empty and choose a compatible `operatingAmbit` and free `slot`.
- `"depot"` [imports stock](../../reference/commands/fleet-depot.md#fleet-depot-import). Supply a positive `quantity` and a different `recipientDepotId`. Set `operatingAmbit` to `"none"` and `slot` to `"0"`. The receiving depot pays.

## Send tokens, name yourself

| Message | Fields |
|---|---|
| [`MsgVaultSend`](../../reference/commands/player-and-vault.md#vault-send) | `ownerId` · `recipientOwnerId` · `amount` coins |
| [`MsgPlayerSend`](../../reference/commands/player-and-vault.md#player-send) | `from_address` · `to_address` · `amount` coins · `fromOwnerId` |
| [`MsgVaultIBCTransfer`](../../reference/commands/player-and-vault.md#vault-ibc-transfer) | `ownerId` · `sourceChannel` · `receiver` · `amount` coin · `timeoutHeight` number · `timeoutRevision` number · `timeoutTimestamp` number · `packetMemo` |
| [`MsgPlayerUpdateName`](../../reference/commands/player-and-vault.md#player-update-name) | `playerId` · `name` |
| [`MsgPlayerUpdatePfp`](../../reference/commands/player-and-vault.md#player-update-pfp) | `playerId` · `pfp` |
| [`MsgPlayerUpdatePfpClientRenderAttributes`](../../reference/commands/player-and-vault.md#player-update-pfp-cr-attributes) | `playerId` · `pfpClientRenderAttributes` |

## Keys and permissions

| Message | Fields |
|---|---|
| [`MsgAddressRegister`](../../reference/commands/keys-and-permissions.md#address-register) | `playerId` · `address` · `proofPubKey` · `proofSignature` · `permissions` number |
| [`MsgAddressRevoke`](../../reference/commands/keys-and-permissions.md#address-revoke) | `address` · `priorityDenoms` list |
| [`MsgPlayerUpdatePrimaryAddress`](../../reference/commands/keys-and-permissions.md#player-update-primary-address) | `primaryAddress` |
| [`MsgPermissionGrantOnObject`](../../reference/commands/keys-and-permissions.md#permission-grant-on-object) | `objectId` · `playerId` · `permissions` number |
| [`MsgPermissionRevokeOnObject`](../../reference/commands/keys-and-permissions.md#permission-revoke-on-object) | `objectId` · `playerId` · `permissions` number |
| [`MsgPermissionSetOnObject`](../../reference/commands/keys-and-permissions.md#permission-set-on-object) | `objectId` · `playerId` · `permissions` number |
| [`MsgPermissionGuildRankSet`](../../reference/commands/keys-and-permissions.md#permission-guild-rank-set) | `objectId` · `guildId` · `permission` number · `rank` number |
| [`MsgPermissionGuildRankRevoke`](../../reference/commands/keys-and-permissions.md#permission-guild-rank-revoke) | `objectId` · `guildId` · `permission` number |
| [`MsgPermissionGrantOnAddress`](../../reference/commands/keys-and-permissions.md#permission-grant-on-address) | `address` · `permissions` number |
| [`MsgPermissionRevokeOnAddress`](../../reference/commands/keys-and-permissions.md#permission-revoke-on-address) | `address` · `permissions` number |
| [`MsgPermissionSetOnAddress`](../../reference/commands/keys-and-permissions.md#permission-set-on-address) | `address` · `permissions` number |

## Fixed words

| Type | Words |
|---|---|
| ambit | `none` · `water` · `land` · `air` · `space` · `local` |
| objectType | `guild` · `player` · `planet` · `reactor` · `substation` · `struct` · `allocation` · `infusion` · `address` · `fleet` · `provider` · `agreement` · `fleetDepot` |
| allocationType | `static` · `dynamic` · `automated` · `providerAgreement` |
| providerAccessPolicy | `openMarket` · `guildMarket` · `closedMarket` |
| guildJoinBypassLevel | `closed` · `permissioned` · `member` |

## Without a command, and out of use

- **Leave these empty in `MsgGuildCreate`:** `proof`, `nonce`, `founderPlayerId`, `address`, `proofPubKey`, `proofSignature`. The chain refuses the message otherwise.
- **`MsgUpdateParams`** is for governance, and the chain accepts no proposal that uses it. [What a vote can change](../../tokenomics/network.md#who-decides).
- **The `-compute` commands are not messages.** They work out a proof and then send the `Complete` message, or a Fleet Depot sale. With `--proof-only` they send nothing.
- **There is no `MsgStructBuild`.** A build is `MsgStructBuildInitiate`, then `MsgStructBuildComplete`.
