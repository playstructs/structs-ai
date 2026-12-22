---
title: "Action index: a subset of common verbs"
description: "Subset of common CLI verbs with keeper notes. Incomplete — the live Msg list is the message catalog."
---

# Action index: a subset of common verbs

**Canonical list**: [message catalog](../api/transactions/messages.md) (every live `Msg*` RPC) and [generated/commands.md](https://github.com/playstructs/structs-ai/blob/main/generated/commands.md) (CLI names from `structsd` 0.21.0). This page is a **subset** with keeper/proto notes, not a complete catalog.

---

## Construction Actions

| ID | Name | Message Type | Verified | Description |
|----|------|-------------|----------|-------------|
| struct-build-initiate | Initiate Struct Build | `/structs.structs.MsgStructBuildInitiate` | Yes | Start building a struct (first step of two-step process) |
| struct-build-complete | Complete Struct Build | `/structs.structs.MsgStructBuildComplete` | Yes | Complete building a struct (requires proof-of-work) |

**Details**:

- **struct-build-initiate**: Code: `x/structs/keeper/msg_server_struct_build_initiate.go:18-88` | Proto: `proto/structs/structs/tx.proto:660-669` | Follow-up: struct-build-complete
- **struct-build-complete** uses `build-work` for the target and requires `PermHashBuild`. A producer finishes offline. Other structs go online on completion.

All construction actions use endpoint: `POST /cosmos/tx/v1beta1/txs`

---

## Struct Management Actions

| ID | Name | Message Type | Verified | Description |
|----|------|-------------|----------|-------------|
| struct-activate | Activate Struct | `/structs.structs.MsgStructActivate` | Yes | Bring online or bind a fresh production attempt |
| struct-deactivate | Deactivate Struct | `/structs.structs.MsgStructDeactivate` | Yes | Release draw and cancel any active production job |
| struct-deactivate-batch | Deactivate Structs (batch) | `/structs.structs.MsgStructDeactivateBatch` | Yes | Deactivate up to 65 structs in one transaction |
| struct-trash | Trash Struct | `/structs.structs.MsgStructTrash` | Yes | Permanently destroy a built struct you own (costs build charge) |
| struct-stealth-activate | Activate Stealth | `/structs.structs.MsgStructStealthActivate` | Yes | Activate stealth mode for a struct |
| struct-stealth-deactivate | Deactivate Stealth | `/structs.structs.MsgStructStealthDeactivate` | Yes | Deactivate stealth mode for a struct |
| struct-defense-set | Set Defender | `/structs.structs.MsgStructDefenseSet` | Yes | Assign a defender struct to protect another struct |
| struct-defense-clear | Clear Defender | `/structs.structs.MsgStructDefenseClear` | Yes | Remove defender assignment |
| struct-move | Move Struct | `/structs.structs.MsgStructMove` | Yes | Move a struct to a new location |

**Details**:

- **struct-activate**: Code: `x/structs/keeper/msg_server_struct_activate.go` | Proto: `proto/structs/structs/tx.proto:644-649` | Requires player online, requires charge (`activateCharge`), requires power
- **struct-deactivate**: Code: `x/structs/keeper/msg_server_struct_deactivate.go` | Proto: `proto/structs/structs/tx.proto:651-656` | No charge cost; does **not** require the player to be online (a recovery action)
- **struct-deactivate-batch**: Code: `x/structs/keeper/msg_server_struct_deactivate_batch.go` | Proto: `proto/structs/structs/tx.proto:776-781` | Takes a list of struct IDs (max 65, `MaxStructDeactivateBatchSize`); rejects duplicates/empty; validates every struct before deactivating any; no charge cost
- **struct-trash**: Code: `x/structs/keeper/msg_server_struct_trash.go` | Proto: `proto/structs/structs/tx.proto:817-822` | Permanently destroys a built, non-destroyed struct; costs the type's `buildCharge` and resets the charge bar. **Irreversible.**
- **struct-stealth-activate**: Code: `x/structs/keeper/msg_server_struct_stealth_activate.go` | Proto: `proto/structs/structs/tx.proto:117` | Requires charge
- **struct-stealth-deactivate**: Code: `x/structs/keeper/msg_server_struct_stealth_deactivate.go` | Proto: `proto/structs/structs/tx.proto:118`
- **struct-defense-set**: Code: `x/structs/keeper/msg_server_struct_defense_set.go` | Proto: `proto/structs/structs/tx.proto:702-708`
- **struct-defense-clear**: Code: `x/structs/keeper/msg_server_struct_defense_clear.go` | Proto: `proto/structs/structs/tx.proto:710-715`
- **struct-move**: Code: `x/structs/keeper/msg_server_struct_move.go` | Proto: `proto/structs/structs/tx.proto:717-725`

All struct management actions use endpoint: `POST /cosmos/tx/v1beta1/txs`

---

## Combat Actions

| ID | Name | Message Type | Verified | Description |
|----|------|-------------|----------|-------------|
| struct-attack | Attack with Struct | `/structs.structs.MsgStructAttack` | Yes | Attack another struct |
| planet-raid-complete | Complete Planet Raid | `/structs.structs.MsgPlanetRaidComplete` | Yes | Complete a raid on a planet (requires proof-of-work) |

**Details**:

- **struct-attack**: Code: `x/structs/keeper/msg_server_struct_attack.go:13-184` | Proto: `proto/structs/structs/tx.proto:727-734` | Requires charge
- **planet-raid-complete** uses `raid-work` for the fleet. Recheck the current live limit after shield changes and the challenge after a queue promotion.

All combat actions use endpoint: `POST /cosmos/tx/v1beta1/txs`

---

## Resource Actions

| ID | Name | Message Type | Verified | Description |
|----|------|-------------|----------|-------------|
| struct-ore-mine-complete | Complete Ore Mining | `/structs.structs.MsgStructOreMinerComplete` | Yes | Submit a live mining proof for one step |
| struct-ore-refine-complete | Complete Ore Refining | `/structs.structs.MsgStructOreRefineryComplete` | Yes | Submit a live refining proof for one step |
| struct-generator-infuse | Infuse Generator with Alpha Matter | `/structs.structs.MsgStructGeneratorInfuse` | Yes | Infuse a generator struct with Alpha Matter to produce energy |
| reactor-infuse | Infuse Reactor | `/structs.structs.MsgReactorInfuse` | Yes | Stake Alpha from a vault into a reactor; produces capacity for the funding owner |
| reactor-restart | Restart Reactor | `/structs.structs.MsgReactorRestart` | Yes | Resync energy output from the validator after unjail |
| reactor-defuse | Defuse Reactor | `/structs.structs.MsgReactorDefuse` | Yes | Unbond stake back to the funding vault |
| reactor-begin-migration | Begin Reactor Migration | `/structs.structs.MsgReactorBeginMigration` | No | Begin redelegation process for reactor validation stake |
| reactor-cancel-defusion | Cancel Reactor Defusion | `/structs.structs.MsgReactorCancelDefusion` | No | Cancel undelegation process for reactor validation stake |
| substation-update-connection-capacity-maximum | Set connection maximum | `/structs.structs.MsgSubstationUpdateConnectionCapacityMaximum` | Yes | Cap each player connection in mW; 0 = unlimited; `PermUpdate` on address and station |
| substation-create | Create Substation | `/structs.structs.MsgSubstationCreate` | Yes | Create a new substation for power distribution |
| substation-player-connect | Connect Player to Substation | `/structs.structs.MsgSubstationPlayerConnect` | Yes | Connect a player to a substation for power capacity |
| substation-allocation-connect | Connect Allocation to Substation | `/structs.structs.MsgSubstationAllocationConnect` | Yes | Connect an allocation to a substation for power distribution |

**Details**:

- **struct-ore-mine-complete** credits one activated step with buried Ore available. The default third consecutive credit moves one Ore to player storage.
- **struct-ore-refine-complete** credits one activated step with stored Ore available. The default sixth consecutive credit consumes one Ore and deposits 1,000,000 ualpha into the player vault.

Read [production queries](../api/queries/production.md) for the current window, owner slots and specific rig. Activation costs charge and requires input Ore. Submit only after the activation block and before the deadline while the visiting queue is empty. Each kind can earn one credit per player per window. A credit takes the rig offline. Confirm `creditedStep` and `payout` separately.
- **struct-generator-infuse**: Code: `x/structs/keeper/msg_server_struct_generator_infuse.go` | Proto: `proto/structs/structs/tx.proto:120` | Generator rates: Field Generator 2 kW/g, Continental Power Plant 5 kW/g, World Engine 10 kW/g
- **reactor-infuse**: Code: `x/structs/keeper/msg_server_reactor_infuse.go` | Proto: `MsgReactorInfuse` (`validator_address`, `amount`, optional `ownerId`/`delegator_address`) | `PermTokenInfuse` on the funding owner; refused by the stake cap (1613)
- **reactor-defuse**: Code: `x/structs/keeper/msg_server_reactor_defuse.go` | Proto: `MsgReactorDefuse` | `PermTokenDefuse` on the funding owner
- **reactor-begin-migration**: Begins redelegation process for validation stake; reactor staking managed at player level
- **reactor-cancel-defusion**: Cancels ongoing undelegation process; reactor staking managed at player level
- **substation-create**: Code: `x/structs/keeper/msg_server_substation_create.go` | Proto: `proto/structs/structs/tx.proto:131`
- **substation-player-connect**: Code: `x/structs/keeper/msg_server_substation_player_connect.go` | Proto: `proto/structs/structs/tx.proto:135`
- **substation-allocation-connect**: Code: `x/structs/keeper/msg_server_substation_allocation_connect.go` | Proto: `proto/structs/structs/tx.proto:133`

All resource actions use endpoint: `POST /cosmos/tx/v1beta1/txs`

---

## Economic Actions

| ID | Name | Message Type | Verified | Description |
|----|------|-------------|----------|-------------|
| provider-create | Create Energy Provider | `/structs.structs.MsgProviderCreate` | Yes | Create an energy provider |
| agreement-open | Open Energy Agreement | `/structs.structs.MsgAgreementOpen` | Yes | Open an energy agreement with a provider; collateral from the consumer's vault (optional `ownerId`) |
| allocation-create | Create Allocation | `/structs.structs.MsgAllocationCreate` | Yes | Route power from a source object (player/reactor/struct/substation) |
| allocation-update | Update Allocation | `/structs.structs.MsgAllocationUpdate` | Yes | Change a dynamic allocation's power |
| allocation-delete | Delete Allocation | `/structs.structs.MsgAllocationDelete` | Yes | Remove an allocation (destination capacity cascades) |
| allocation-transfer | Transfer Allocation | `/structs.structs.MsgAllocationTransfer` | Yes | Reassign an allocation's controller |

**Details**:

- **provider-create**: Code: `x/structs/keeper/msg_server_provider_create.go` | Proto: `proto/structs/structs/tx.proto:83`
- **agreement-open**: Code: `x/structs/keeper/msg_server_agreement_open.go` | Proto: `proto/structs/structs/tx.proto:32`
- **allocation-create**: Code: `x/structs/keeper/msg_server_allocation_create.go` | Proto: `proto/structs/structs/tx.proto:199-207` | Fields: `creator`, `controller`, `sourceObjectId`, `allocationType`, `power`. No `destinationId` (set later via `substation-allocation-connect`). Requires `PermSourceAllocation` on the source.
- **allocation-update**: Code: `x/structs/keeper/msg_server_allocation_update.go` | Proto: `proto/structs/structs/tx.proto:225-231` | Fields: `creator`, `allocationId`, `power`. Only `dynamic` allocations are updatable. Increasing an existing allocation releases its current power before the capacity check (so growing a live allocation no longer false-errors as `capacity_exceeded`).
- **allocation-delete**: Code: `x/structs/keeper/msg_server_allocation_delete.go` | Proto: `proto/structs/structs/tx.proto:213-218` | Fields: `creator`, `allocationId`.
- **allocation-transfer**: Code: `x/structs/keeper/msg_server_allocation_transfer.go` | Proto: `proto/structs/structs/tx.proto:237-243` | Fields: `creator`, `allocationId`, `controller`. Requires `PermAdmin`.

All economic actions use endpoint: `POST /cosmos/tx/v1beta1/txs`

---

## Exploration Actions

| ID | Name | Message Type | Verified | Description |
|----|------|-------------|----------|-------------|
| planet-explore | Explore Planet | `/structs.structs.MsgPlanetExplore` | Yes | Explore a new planet (creates new planet) |

**Details**:

- **planet-explore**: Code: `x/structs/keeper/msg_server_planet_explore.go` | Proto: `proto/structs/structs/tx.proto:77` | Requires empty planet

Endpoint: `POST /cosmos/tx/v1beta1/txs`

---

## Fleet Actions

| ID | Name | Message Type | Verified | Description |
|----|------|-------------|----------|-------------|
| fleet-move | Move Fleet | `/structs.structs.MsgFleetMove` | Yes | Move fleet to a different location |

**Details**:

- **fleet-move**: Code: `x/structs/keeper/msg_server_fleet_move.go` | Proto: `proto/structs/structs/tx.proto:236-242` | Requires Command Ship

Endpoint: `POST /cosmos/tx/v1beta1/txs`

---

## Guild Actions

| ID | Name | Message Type | Verified | Description |
|----|------|-------------|----------|-------------|
| guild-create | Create Guild | `/structs.structs.MsgGuildCreate` | Yes | Paid founding: 2,000,000 ualpha from the founder's vault |
| guild-update-rank-purchase | Configure Rank Sales | `/structs.structs.MsgGuildUpdateRankPurchase` | Yes | Price ranks in `uguild.<id>`; `PermAdmin` |
| guild-rank-purchase | Purchase Rank | `/structs.structs.MsgGuildRankPurchase` | Yes | Member buys a higher rank from their vault |
| guild-membership-join-by-rank-purchase | Join by Rank Purchase | `/structs.structs.MsgGuildMembershipJoinByRankPurchase` | Yes | Join and buy a rank in one message |
| vault-send | Vault Send | `/structs.structs.MsgVaultSend` | Yes | Move coins between owner vaults |
| guild-membership-join | Join Guild | `/structs.structs.MsgGuildMembershipJoin` | Yes | Join an existing guild |
| guild-membership-kick | Kick Guild Member | `/structs.structs.MsgGuildMembershipKick` | Yes | Remove a member from a guild |
| guild-bank-mint | Mint Guild Tokens | `/structs.structs.MsgGuildBankMint` | Yes | Mint guild tokens (privileged) |
| guild-bank-redeem | Redeem Guild Tokens | `/structs.structs.MsgGuildBankRedeem` | Yes | Redeem tokens; floor payout must clear minAmountAlpha |
| guild-bank-convert | Convert Alpha to Token | `/structs.structs.MsgGuildBankConvert` | Yes | Open-market ualpha → uguild at live ratio |
| guild-bank-convert-token | Convert Token to Token | `/structs.structs.MsgGuildBankConvertToken` | Yes | Atomic token → alpha → other token |

**Details**:

- **guild-create**: Code: `x/structs/keeper/msg_server_guild_create.go` | Proto: `proto/structs/structs/tx.proto` | 1,000,000 burned + 1,000,000 collateral; legacy proof fields rejected (`legacy_charter_fields_not_supported`)
- **guild-update-rank-purchase** / **guild-rank-purchase** / **guild-membership-join-by-rank-purchase**: Code: `x/structs/keeper/msg_server_guild_update_rank_purchase.go`, `msg_server_guild_rank_purchase.go`, `msg_server_guild_membership_join_by_rank_purchase.go` | Emits `EventGuildRankPurchase`
- **vault-send**: Code: `x/structs/keeper/msg_server_vault_send.go` | Fields: `ownerId`, `recipientOwnerId`, `amount` | `PermTokenTransfer` on the source owner
- **guild-membership-join**: Code: `x/structs/keeper/msg_server_guild_membership_join.go` | Proto: `proto/structs/structs/tx.proto`
- **guild-membership-kick**: Code: `x/structs/keeper/msg_server_guild_membership_kick.go` | Proto: `proto/structs/structs/tx.proto`
- **guild-bank-mint**: Code: `x/structs/keeper/msg_server_guild_bank_mint.go` | Proto: `proto/structs/structs/tx.proto`
- **guild-bank-redeem**: Code: `x/structs/keeper/msg_server_guild_bank_redeem.go` | Proto: `proto/structs/structs/tx.proto`
- **guild-bank-convert** / **guild-bank-convert-token**: Code: `x/structs/keeper/` guild bank convert keepers | Proto: `MsgGuildBankConvert`, `MsgGuildBankConvertToken`

All guild actions use endpoint: `POST /cosmos/tx/v1beta1/txs`

---

## Player Identity Actions

| ID | Name | Message Type | Verified | Description |
|----|------|-------------|----------|-------------|
| player-update-name | Update Player Name | `/structs.structs.MsgPlayerUpdateName` | Yes | Set/clear the player's UGC username |
| player-update-pfp | Update Player PFP | `/structs.structs.MsgPlayerUpdatePfp` | Yes | Set/clear the player's profile-picture reference (URI) |
| player-update-pfp-cr-attributes | Update Player PFP Render Attributes | `/structs.structs.MsgPlayerUpdatePfpClientRenderAttributes` | Yes | Set/clear the composited 5-layer avatar recipe (JSON object) |

**Details**:

- **player-update-name**: Code: `x/structs/keeper/msg_server_player_update_name.go` | Proto: `proto/structs/structs/tx.proto:645` | Validated by `ValidatePlayerName`; guild-moderatable via UGC permission
- **player-update-pfp**: Code: `x/structs/keeper/msg_server_player_update_pfp.go` | Proto: `proto/structs/structs/tx.proto:653` | Validated by `ValidatePfp`; guild-moderatable via UGC permission
- **player-update-pfp-cr-attributes**: Code: `x/structs/keeper/msg_server_player_update_pfp_cr_attributes.go` | Proto: `proto/structs/structs/tx.proto:661` | CLI name is abbreviated (`-cr-`) while the RPC method and `Msg` type spell out `ClientRenderAttributes` | Validated by `ValidatePfpClientRenderAttributes` (JSON object ≤512 bytes, compacted); owner-only / self-service (not guild-moderatable). Webapp convention: 5 layer indices `{head, neck, body, arms, background}` — see `knowledge/mechanics/ugc-moderation.md`.

All player identity actions use endpoint: `POST /cosmos/tx/v1beta1/txs`

---

## Verification Notes

Consensus baseline: structsd v0.24.0; the message and command catalogs describe the supported surface. Energy from generators uses `struct-generator-infuse`; energy agreements use `agreement-open`; substation sourcing uses `substation-allocation-connect`; guild member removal uses `guild-membership-kick`. `reactor-restart` resyncs a reactor after unjail. Alpha for every paid action is debited from the acting owner's vault (`structsd query structs vault [owner-id]`).