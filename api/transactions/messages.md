---
title: "structsd message catalog | Structs AI"
description: "Every live Msg RPC structsd accepts, with CLI verb and @type, verified against tx.proto v0.24.0."
permalink: /api/transactions/messages
---

# Message catalog (structsd)

**Verified against**: structsd `0cc3a0b9` (v0.24.0) `proto/structs/structs/tx.proto` — 110 RPCs
**CLI names**: [generated/commands.md](https://github.com/playstructs/structs-ai/blob/main/generated/commands.md)

This is the write surface. [api/transactions/](./) is the **submit envelope**. There is no `MsgStructBuild` — builds are `struct-build-initiate` then complete (or `struct-build-compute`).

`@type` is `/structs.structs.MsgName`. Compute helpers (`*-compute`, `planet-raid-compute`) are CLI wrappers, not extra RPCs.

Skills: [play-structs](/skills/play-structs/SKILL.html) for the first path; pick the domain skill for the rest.

## Address and player

| Msg | CLI | Skill / notes |
|-----|-----|----------------|
| `MsgAddressRegister` | `address-register` | [permissions](/skills/structs-permissions/SKILL.html) |
| `MsgAddressRevoke` | `address-revoke` | Preview the target address with `sweep-preview`. Use `--priority-denoms` for the chosen rescue order and verify remaining balances |
| `MsgPlayerUpdatePrimaryAddress` | `player-update-primary-address` | Needs `PermAll` on the signer. Resolve the target player and preview that player’s old primary |
| `MsgPlayerUpdateGuildRank` | `player-update-guild-rank` | [guild](/skills/structs-guild/SKILL.html) |
| `MsgPlayerUpdateName` | `player-update-name` | [ugc-moderation](../../knowledge/mechanics/ugc-moderation.md) |
| `MsgPlayerUpdatePfp` | `player-update-pfp` | |
| `MsgPlayerUpdatePfpClientRenderAttributes` | `player-update-pfp-cr-attributes` | Owner-only; CLI abbreviates `cr` |
| `MsgPlayerSend` | `player-send` | Token send; `from` may be a vault address (needs `PermTokenTransfer` on the vault's owner) |
| `MsgVaultSend` | `vault-send` | `[owner-id] [recipient-owner-id] [amount]` — vault-to-vault transfer |
| `MsgVaultIBCTransfer` | `vault-ibc-transfer` | One fixed positive coin from a player or guild vault. Paid gas, absolute packet timeout and `PermTokenTransfer`. Track the returned sequence through acknowledgement or timeout. |

## Fleet Depots

Read the [Fleet Depot guide](../../knowledge/mechanics/fleet-depot.md) before quoting a trade. Amounts are in base units of the selected guild token.

| Msg | CLI | Commitment |
|---|---|---|
| `MsgFleetDepotUpdateListing` | `fleet-depot-update-listing` | Set bid, ask and intake maximum for a type |
| `MsgSubstationFleetDepotConnect` | `substation-fleet-depot-connect` | Connect depot power |
| `MsgSubstationFleetDepotDisconnect` | `substation-fleet-depot-disconnect` | Disconnect depot power |
| `MsgFleetDepotBuy` | `fleet-depot-buy` or `fleet-depot-import` | Cap total price for one delivered hull or a quantity transferred to a recipient depot |
| `MsgFleetDepotSell` | `fleet-depot-sell` | Retire a hull for at least the specified total. Include reference height, proof and nonce |
| `MsgFleetDepotSabotage` | `fleet-depot-sabotage` | Destroy stock of a selected type |

## Permissions

| Msg | CLI | Notes |
|-----|------|--------|
| `MsgPermissionGrantOnAddress` | `permission-grant-on-address` | [permissions.md](../../knowledge/mechanics/permissions.md) |
| `MsgPermissionGrantOnObject` | `permission-grant-on-object` | |
| `MsgPermissionRevokeOnAddress` | `permission-revoke-on-address` | |
| `MsgPermissionRevokeOnObject` | `permission-revoke-on-object` | |
| `MsgPermissionSetOnAddress` | `permission-set-on-address` | Replace mask |
| `MsgPermissionSetOnObject` | `permission-set-on-object` | |
| `MsgPermissionGuildRankSet` | `permission-guild-rank-set` | |
| `MsgPermissionGuildRankRevoke` | `permission-guild-rank-revoke` | |

## Guild

| Msg | CLI | Notes |
|-----|------|--------|
| `MsgGuildCreate` | `guild-create` | Paid founding: 2,000,000 ualpha from the founder's vault. `proof`, `nonce`, `founderPlayerId`, `address`, `proofPubKey` are deprecated fields — nonempty values are rejected (`legacy_charter_fields_not_supported`) |
| `MsgGuildBankMint` | `guild-bank-mint` | Spends the **guild vault**; [guild-banking](../../knowledge/economy/guild-banking.md) |
| `MsgGuildBankRedeem` | `guild-bank-redeem` | |
| `MsgGuildBankConvert` | `guild-bank-convert` | |
| `MsgGuildBankConvertToken` | `guild-bank-convert-token` | |
| `MsgGuildBankConfiscateAndBurn` | `guild-bank-confiscate-and-burn` | |
| `MsgGuildUpdateBankConvertInFee` | `guild-update-bank-convert-in-fee` | |
| `MsgGuildUpdateBankConvertOutFee` | `guild-update-bank-convert-out-fee` | |
| `MsgGuildUpdateOwnerId` | `guild-update-owner-id` | |
| `MsgGuildUpdateEntrySubstationId` | `guild-update-entry-substation-id` | New joins only |
| `MsgGuildUpdateEndpoint` | `guild-update-endpoint` | |
| `MsgGuildUpdatePrimaryReactor` | `guild-update-primary-reactor` | |
| `MsgGuildUpdateJoinInfusionMinimum` | `guild-update-join-infusion-minimum` | |
| `MsgGuildUpdateJoinInfusionMinimumBypassByInvite` | `guild-update-join-infusion-minimum-by-invite` | |
| `MsgGuildUpdateJoinInfusionMinimumBypassByRequest` | `guild-update-join-infusion-minimum-by-request` | |
| `MsgGuildUpdateEntryRank` | `guild-update-entry-rank` | |
| `MsgGuildUpdateRankPurchase` | `guild-update-rank-purchase` | `[guild-id] [base-price] [step-increase] [minimum-rank] [join-by-rank-purchase-enabled]`; prices in `uguild.<id>`; `PermAdmin` on guild |
| `MsgGuildRankPurchase` | `guild-rank-purchase` | `[guild-id] [target-rank] [max-price] [expected-rank]`; member buys a higher rank from their vault |
| `MsgGuildUpdateName` | `guild-update-name` | UGC |
| `MsgGuildUpdatePfp` | `guild-update-pfp` | |

### Membership

| Msg | CLI |
|-----|------|
| `MsgGuildMembershipInvite` | `guild-membership-invite` |
| `MsgGuildMembershipInviteApprove` | `guild-membership-invite-approve` |
| `MsgGuildMembershipInviteDeny` | `guild-membership-invite-deny` |
| `MsgGuildMembershipInviteRevoke` | `guild-membership-invite-revoke` |
| `MsgGuildMembershipJoin` | `guild-membership-join` |
| `MsgGuildMembershipJoinByRankPurchase` | `guild-membership-join-by-rank-purchase` |
| `MsgGuildMembershipJoinProxy` | `guild-membership-join-proxy` |
| `MsgGuildMembershipKick` | `guild-membership-kick` |
| `MsgGuildMembershipRequest` | `guild-membership-request` |
| `MsgGuildMembershipRequestApprove` | `guild-membership-request-approve` |
| `MsgGuildMembershipRequestDeny` | `guild-membership-request-deny` |
| `MsgGuildMembershipRequestRevoke` | `guild-membership-request-revoke` |

## Planet, fleet, combat

| Msg | CLI | Notes |
|-----|------|--------|
| `MsgPlanetExplore` | `planet-explore` | [onboarding](/skills/structs-onboarding/SKILL.html) |
| `MsgPlanetUpdateName` | `planet-update-name` | |
| `MsgPlanetRaidComplete` | `planet-raid-complete` | Prefer `planet-raid-compute`; [combat](/skills/structs-combat/SKILL.html) |
| `MsgFleetMove` | `fleet-move` | |
| `MsgStructAttack` | `struct-attack` | |

## Structs (build / status)

| Msg | CLI | Notes |
|-----|------|--------|
| `MsgStructBuildInitiate` | `struct-build-initiate` | [building](/skills/structs-building/SKILL.html) |
| `MsgStructBuildComplete` | `struct-build-complete` | Prefer `struct-build-compute` |
| `MsgStructBuildCancel` | `struct-build-cancel` | |
| `MsgStructTrash` | `struct-trash` | Irreversible |
| `MsgStructActivate` | `struct-activate` | |
| `MsgStructDeactivate` | `struct-deactivate` | |
| `MsgStructDeactivateBatch` | `struct-deactivate-batch` | ≤65 ids |
| `MsgStructDefenseSet` | `struct-defense-set` | |
| `MsgStructDefenseClear` | `struct-defense-clear` | |
| `MsgStructMove` | `struct-move` | Command Ship ambit |
| `MsgStructStealthActivate` | `struct-stealth-activate` | |
| `MsgStructStealthDeactivate` | `struct-stealth-deactivate` | |
| `MsgStructGeneratorInfuse` | `struct-generator-infuse` | |
| `MsgStructOreMinerComplete` | `struct-ore-mine-complete` | Credit an active extraction step. Check `payout` for mined Ore |
| `MsgStructOreRefineryComplete` | `struct-ore-refine-complete` | Credit an active refining step. Check `payout` for vault Alpha |

Commented out in proto (not live): `StructBuildCompleteAndStash`, `StructStorageStash`, `StructStorageRecall`.

## Energy, allocations, providers

| Msg | CLI | Notes |
|-----|------|--------|
| `MsgReactorInfuse` | `reactor-infuse` | `[reactor address] [amount]`; optional `ownerId` picks a player/guild vault (default: signer's own vault); `delegatorAddress` alone names a registered address that funds the stake from its own balance. [energy](/skills/structs-energy/SKILL.html) |
| `MsgReactorDefuse` | `reactor-defuse` | `[reactor address] [amount]`; cooldown; same `ownerId` / `delegatorAddress` semantics |
| `MsgReactorBeginMigration` | `reactor-begin-migration` | `[src] [dest] [amount]` |
| `MsgReactorCancelDefusion` | `reactor-cancel-defusion` | `[reactor address] [amount] [creation height]` |
| `MsgReactorRestart` | `reactor-restart` | After jail |
| `MsgAllocationCreate` | `allocation-create` | |
| `MsgAllocationUpdate` | `allocation-update` | Dynamic only |
| `MsgAllocationDelete` | `allocation-delete` | |
| `MsgAllocationTransfer` | `allocation-transfer` | `[allocation id] [new controller ownerId]` — player or guild |
| `MsgSubstationCreate` | `substation-create` | |
| `MsgSubstationDelete` | `substation-delete` | |
| `MsgSubstationAllocationConnect` | `substation-allocation-connect` | |
| `MsgSubstationAllocationDisconnect` | `substation-allocation-disconnect` | |
| `MsgSubstationPlayerConnect` | `substation-player-connect` | Needs `PermSubstationConnection` on player too |
| `MsgSubstationPlayerDisconnect` | `substation-player-disconnect` | |
| `MsgSubstationPlayerMigrate` | `substation-player-migrate` | |
| `MsgSubstationUpdateConnectionCapacityMaximum` | `substation-update-connection-capacity-maximum` | `[substation id] [maximum]`; uint64 mW, 0 = unlimited; `PermUpdate` on signing address and station; free, no charge/proof |
| `MsgSubstationUpdateName` | `substation-update-name` | |
| `MsgSubstationUpdatePfp` | `substation-update-pfp` | |
| `MsgProviderCreate` | `provider-create` | Use `--rate-capacity` for the fixed mW increment. Optional `ownerId` (guild-owned provider needs `PermSourceAllocation` on the guild). [commerce](/skills/structs-commerce/SKILL.html) |
| `MsgProviderDelete` | `provider-delete` | Irreversible closure. `--batch-size` settles up to 32 agreements at a time. Repeat while the provider exists |
| `MsgProviderRecoverBalance` | `provider-recover-balance` | Check `provider-recovery` for remaining payouts and the recorded owner |
| `MsgProviderWithdrawBalance` | `provider-withdraw-balance` | |
| `MsgProviderUpdateCapacityMinimum` | `provider-update-capacity-minimum` | |
| `MsgProviderUpdateCapacityMaximum` | `provider-update-capacity-maximum` | |
| `MsgProviderUpdateDurationMinimum` | `provider-update-duration-minimum` | |
| `MsgProviderUpdateDurationMaximum` | `provider-update-duration-maximum` | |
| `MsgProviderUpdateAccessPolicy` | `provider-update-access-policy` | |

## Agreements

| Msg | CLI | Notes |
|-----|------|--------|
| `MsgAgreementOpen` | `agreement-open` | Collateral debited from the payer's vault; optional `ownerId` pays from another owner's vault (`PermTokenTransfer` on that owner) |
| `MsgAgreementClose` | `agreement-close` | |
| `MsgAgreementCapacityIncrease` | `agreement-capacity-increase` | |
| `MsgAgreementCapacityDecrease` | `agreement-capacity-decrease` | |
| `MsgAgreementDurationIncrease` | `agreement-duration-increase` | |

## Governance

| Msg | CLI | Notes |
|-----|------|--------|
| `MsgUpdateParams` | Module service | The governance allowlist excludes parameter updates |

Community proposals can signal opinion, schedule or cancel a software upgrade, or pause or resume IBC transfers. The application checks every proposed action at submission and execution. An upgrade must be at least 100,000 blocks ahead at tally. See [the application allowlist](https://github.com/playstructs/structsd/blob/v0.24.0/app/governance.go).

## CLI workers

`struct-build-compute`, `struct-ore-mine-compute`, `struct-ore-refine-compute`, `planet-raid-compute` and `fleet-depot-sell-compute` prepare a proof or submit the corresponding message. Use `--proof-only` to keep work local. A sale and a build completion for the same struct share a proof throttle. See [conventions](/skills/conventions.html).
