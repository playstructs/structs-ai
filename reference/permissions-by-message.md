---
title: "Permissions by message"
description: "Which permission every Structs message needs, on which object, and which messages each permission unlocks."
---

# Permissions by message

Look up a message to see what a key needs to send it, or a permission to see what it unlocks. What the permissions mean and how to grant them: [Permissions](../knowledge/mechanics/permissions.md). The same facts beside each command: [Command reference](commands/index.md).

Taken from the chain's message handlers (`msg_server_*`).

## By permission

| Permission | Value | Used By |
|------------|-------|---------|
| `PermPlay` | 1 | StructBuildInitiate, StructBuildCancel, StructActivate, StructDeactivate, StructDeactivateBatch, StructTrash, StructStealthActivate, StructStealthDeactivate, StructMove, StructAttack, StructDefenseSet, StructDefenseClear, FleetMove, PlanetExplore, FleetDepotBuy (into fleet), FleetDepotSell, FleetDepotSabotage |
| `PermAdmin` | 2 | GuildUpdateOwnerId, PlayerUpdateGuildRank (on the signing address), GuildUpdateEntryRank, GuildUpdateRankPurchase, AllocationTransfer, Permission transactions — always a direct grant or ownership, never via rank register |
| `PermUpdate` | 4 | SubstationUpdateConnectionCapacityMaximum, ProviderUpdate*, AgreementClose, AgreementCapacity/Duration*, GuildUpdateName, GuildUpdatePfp; self-service path of PlayerUpdateName/Pfp, PlanetUpdateName, SubstationUpdateName/Pfp |
| `PermDelete` | 8 | AddressRevoke, ProviderDelete, SubstationDelete, AllocationDelete (fallback) |
| `PermTokenTransfer` | 16 | PlayerSend, VaultSend, VaultIBCTransfer, ProviderRecoverBalance, FleetDepotUpdateListing, FleetDepotBuy, FleetDepotSell, GuildCreate, AgreementOpen and AgreementDurationIncrease (payer), GuildBankRedeem/Convert/ConvertToken, GuildBankMint (guild vault), GuildRankPurchase, GuildMembershipJoinByRankPurchase |
| `PermTokenInfuse` | 32 | ReactorInfuse, ReactorCancelDefusion, StructGeneratorInfuse |
| `PermTokenMigrate` | 64 | ReactorBeginMigration, GuildMembershipJoin (when stake must migrate) |
| `PermTokenDefuse` | 128 | ReactorDefuse |
| `PermSourceAllocation` | 256 | AllocationCreate, AllocationUpdate, AllocationDelete (primary), ProviderCreate |
| `PermGuildMembership` | 512 | All GuildMembership* transactions, GuildMembershipKick |
| `PermSubstationConnection` | 1024 | SubstationPlayerConnect/Disconnect/Migrate, GuildCreate (entry substation), GuildUpdateEntrySubstationId, GuildMembershipJoinProxy, SubstationDelete (migration) |
| `PermAllocationConnection` | 2048 | SubstationCreate, SubstationAllocationConnect/Disconnect |
| `PermGuildTokenBurn` | 4096 | GuildBankConfiscateAndBurn |
| `PermGuildTokenMint` | 8192 | GuildBankMint |
| `PermGuildEndpointUpdate` | 16384 | GuildUpdateEndpoint |
| `PermGuildJoinConstraintsUpdate` | 32768 | GuildUpdateJoinInfusionMinimum, GuildUpdateJoinInfusionMinimumBypassBy* |
| `PermGuildSubstationUpdate` | 65536 | GuildUpdateEntrySubstationId |
| `PermProviderWithdraw` | 131072 | ProviderWithdrawBalance |
| `PermProviderOpen` | 262144 | AgreementOpen (guildMarket only) |
| `PermReactorGuildCreate` | 524288 | No handler; reserved (part of `PermReactorAll`) |
| `PermHashBuild` | 1048576 | StructBuildComplete; part of PermHashAll |
| `PermHashMine` | 2097152 | StructOreMinerComplete; part of PermHashAll |
| `PermHashRefine` | 4194304 | StructOreRefineryComplete; part of PermHashAll |
| `PermHashRaid` | 8388608 | PlanetRaidComplete; part of PermHashAll |
| `PermHashAll` (composite) | 15728640 | Composite convenience flag granting all four hash bits; no single message requires all four |
| `PermGuildUGCUpdate` | 16777216 | Guild moderation path of PlayerUpdateName/Pfp, PlanetUpdateName, SubstationUpdateName/Pfp (checked on the target object owner's guild) |

## Messages that check two objects

Some handlers check permissions on multiple objects. All checks must pass unless noted as fallback.

| Message | Check 1 | Check 2 | Relationship |
|---------|---------|---------|-------------|
| `GuildCreate` | `PermPlay` + `PermTokenTransfer` on founder | `PermSubstationConnection` on entry substation | Both required (substation only if specified) |
| `ProviderCreate` | `PermSourceAllocation` on substation | `PermSourceAllocation` on the guild named by `--owner-id` | Both required (guild only if specified) |
| `GuildUpdateEntrySubstationId` | `PermGuildSubstationUpdate` on guild | `PermSubstationConnection` on target substation | Both required |
| `SubstationPlayerConnect` | `PermSubstationConnection` on substation | `PermSubstationConnection` on player | Both required |
| `SubstationPlayerDisconnect` | `PermSubstationConnection` on player | `PermSubstationConnection` on substation | Either sufficient |
| `SubstationPlayerMigrate` | `PermSubstationConnection` on destination | `PermSubstationConnection` on player | Both required (checked once per player in the list) |
| `SubstationDelete` | `PermDelete` on substation | `PermSubstationConnection` on migration substation | Both required (migration only) |
| `AllocationDelete` | `PermSourceAllocation` on source | `PermDelete` on allocation | Either sufficient |
| `SubstationAllocationDisconnect` | `PermAllocationConnection` on allocation | `PermAllocationConnection` on destination | Either sufficient |
| `GuildMembershipJoinProxy` | `PermGuildMembership` on guild | `PermSubstationConnection` on substation | Both required (substation only if specified) |

## Permission Transactions

| Message | Object Checked | Permission Flag(s) |
|---------|---------------|-------------------|
| `PermissionGrantOnObject` | Target object (`msg.ObjectId`) | `Permission(msg.Permissions)` (caller-specified) |
| `PermissionRevokeOnObject` | Target object (`msg.ObjectId`) | `Permission(msg.Permissions)` (caller-specified) |
| `PermissionSetOnObject` | Target object (`msg.ObjectId`) | `Permission(msg.Permissions)` (caller-specified) |
| `PermissionGrantOnAddress` | Target player (owner of `msg.Address`) | `Permission(msg.Permissions)` (caller-specified) |
| `PermissionRevokeOnAddress` | Target player (owner of `msg.Address`) | `Permission(msg.Permissions)` (caller-specified) |
| `PermissionSetOnAddress` | Target player (owner of `msg.Address`) | `Permission(msg.Permissions)` (caller-specified) |
| `PermissionGuildRankSet` | Target object (`msg.ObjectId`) | `Permission(msg.Permission)` (caller-specified) |
| `PermissionGuildRankRevoke` | Target object (`msg.ObjectId`) | `Permission(msg.Permission)` (caller-specified) |

For all permission transactions, the caller must already possess the permission flags they are granting, revoking, or setting. Object and guild-rank changes also need ownership of the object or a direct `PermAdmin` grant on it.

## Player Transactions

| Message | Object Checked | Permission Flag(s) |
|---------|---------------|-------------------|
| `PlayerUpdatePrimaryAddress` | Target player | `PermAll` (33554431), via `CanUpdatePrimaryAddressBy`; limited delegates cannot rotate primary |
| `PlayerSend` | Target player | `PermTokenTransfer` (16) |
| `PlayerUpdateGuildRank` | Guild | `PermAdmin` (2) — ownership or direct grant only; no rank fallback |
| `PlayerUpdateName` | Target player (UGC) | `PermUpdate` (4) on player **OR** `PermGuildUGCUpdate` (16777216) on the player's guild |
| `PlayerUpdatePfp` | Target player (UGC) | `PermUpdate` (4) on player **OR** `PermGuildUGCUpdate` (16777216) on the player's guild |

## UGC Transactions

| Message | Object Checked | Permission Flag(s) |
|---------|---------------|-------------------|
| `GuildUpdateName` | Guild | `PermUpdate` (4) on the guild |
| `GuildUpdatePfp` | Guild | `PermUpdate` (4) on the guild |
| `PlanetUpdateName` | Planet (UGC) | `PermUpdate` (4) on planet **OR** `PermGuildUGCUpdate` (16777216) on the planet owner's guild |
| `SubstationUpdateName` | Substation (UGC) | `PermUpdate` (4) on substation **OR** `PermGuildUGCUpdate` (16777216) on the substation owner's guild |
| `SubstationUpdatePfp` | Substation (UGC) | `PermUpdate` (4) on substation **OR** `PermGuildUGCUpdate` (16777216) on the substation owner's guild |

## Address Transactions

| Message | Object Checked | Permission Flag(s) |
|---------|---------------|-------------------|
| `AddressRegister` | Target player | `Permission(msg.Permissions)` (caller-specified) |
| `AddressRevoke` | Target player | `PermDelete` (8) |

## Reactor Transactions

| Message | Object Checked | Permission Flag(s) |
|---------|---------------|-------------------|
| `ReactorInfuse` | Funding owner (signing player's vault by default; the registered key named by `--delegator-address`; or the guild named by `--owner-id`) | `PermTokenInfuse` (32) |
| `ReactorDefuse` | Same funding owner | `PermTokenDefuse` (128) |
| `ReactorBeginMigration` | Same funding owner | `PermTokenMigrate` (64) |
| `ReactorCancelDefusion` | Same funding owner | `PermTokenInfuse` (32) |
| `VaultSend` | Sending owner for ordinary player or guild transfers | `PermTokenTransfer` (16) |
| `VaultIBCTransfer` | Player or guild vault owner | `PermTokenTransfer` (16) and paid gas |

## Guild Transactions

| Message | Object Checked | Permission Flag(s) | Notes |
|---------|---------------|-------------------|-------|
| `GuildCreate` | Founder (self) | `PermPlay` (1) + `PermTokenTransfer` (16) | Pays 2,000,000 ualpha from the founder's vault; reactor's validator must exist and not be jailed; `PermSubstationConnection` (1024) on the entry substation if specified; the founder acts directly |
| `GuildUpdateRankPurchase` | Guild | `PermAdmin` (2) | Direct grant or ownership; configures rank sales |
| `GuildRankPurchase` | Calling player | `PermGuildMembership` (512) + `PermTokenTransfer` (16) | Pays guild token from player vault to guild vault |
| `GuildMembershipJoinByRankPurchase` | Calling player | `PermGuildMembership` (512) + `PermTokenTransfer` (16) | Paid admission; migrates to entry substation |
| `GuildUpdateEndpoint` | Guild | `PermGuildEndpointUpdate` (16384) | |
| `GuildUpdateEntrySubstationId` | Guild | `PermGuildSubstationUpdate` (65536) | Also checks `PermSubstationConnection` (1024) on target substation |
| `GuildUpdateEntryRank` | Guild | `PermAdmin` (2) — ownership or direct grant only; no rank fallback | New entry rank must be >= caller's own rank, and >= `rankPurchaseMinimumRank` when rank sales are on |
| `GuildUpdateJoinInfusionMinimum` | Guild | `PermGuildJoinConstraintsUpdate` (32768) | |
| `GuildUpdateJoinInfusionMinimumBypassByRequest` | Guild | `PermGuildJoinConstraintsUpdate` (32768) | Unknown enum values denied |
| `GuildUpdateJoinInfusionMinimumBypassByInvite` | Guild | `PermGuildJoinConstraintsUpdate` (32768) | Unknown enum values denied |
| `GuildUpdateOwnerId` | Guild | `PermAdmin` (2) | Clears the outgoing owner's entire direct permission row on the guild |
| `GuildBankMint` | Guild | `PermGuildTokenMint` (8192) | Plus `PermTokenTransfer` on the guild vault (collateral leaves the guild vault; tokens arrive there) |
| `GuildBankConfiscateAndBurn` | Guild | `PermGuildTokenBurn` (4096) | |
| `GuildBankRedeem` | Calling player | `PermTokenTransfer` (16) | Self-check |
| `GuildBankConvert` | Calling player | `PermTokenTransfer` (16) | Open-market ualpha → token |
| `GuildBankConvertToken` | Calling player | `PermTokenTransfer` (16) | Atomic token → token |

## Guild Membership Transactions

For guild-side invites and request decisions, the signing key needs `PermGuildMembership` (512). Under `member`, a guild member or owner may act without a guild object grant. Under `permissioned`, the actor also needs that permission on the guild. `closed` refuses the action.

| Message | Object Checked | Permission Flag(s) | Notes |
|---------|---------------|-------------------|-------|
| `GuildMembershipInvite` | Guild | `PermGuildMembership` (512) | Subject to the invite policy and the signing key permission. |
| `GuildMembershipInviteApprove` | Target player | `PermGuildMembership` (512) | Caller must be the invited player; requires a pending application |
| `GuildMembershipInviteDeny` | Target player | `PermGuildMembership` (512) | Caller must be the invited player |
| `GuildMembershipInviteRevoke` | Guild | `PermGuildMembership` (512) | Conditional on bypass level |
| `GuildMembershipRequest` | Target player | `PermGuildMembership` (512) | Guild must allow requests |
| `GuildMembershipRequestApprove` | Guild | `PermGuildMembership` (512) | Conditional on bypass level; requires a pending application |
| `GuildMembershipRequestDeny` | Guild | `PermGuildMembership` (512) | Same conditions as approve |
| `GuildMembershipRequestRevoke` | Target player | `PermGuildMembership` (512) | Caller must be the requesting player |
| `GuildMembershipJoin` | Target player | `PermGuildMembership` (512) | Direct join (pre-approved). Additionally `PermTokenMigrate` (64) when an infusion's reactor lies outside the destination guild and its stake must be redelegated |
| `GuildMembershipJoinProxy` | Guild | `PermGuildMembership` (512) | Also checks `PermSubstationConnection` (1024) if substation override. If the joined address is **already registered** to a player, that address must itself hold `PermGuildMembership`; onboarding a brand-new address stays permissionless |
| `GuildMembershipKick` | Guild | `PermGuildMembership` (512) | Cannot kick the guild owner. Removes rank authority but **preserves the player's direct grants** (including on the guild itself) — revoke them explicitly |

## Struct Transactions

| Message | Object Checked | Permission Flag(s) | Notes |
|---------|---------------|-------------------|-------|
| `StructBuildInitiate` | Owner (player) | `PermPlay` (1) | |
| `StructBuildCancel` | Owner (player) | `PermPlay` (1) | |
| `StructBuildComplete` | Owner (player) | `PermHashBuild` (1048576) | Only this single bit; ante also checks `PermHashBuild` on the signing address |
| `StructActivate` | Owner (player) | `PermPlay` (1) | |
| `StructDeactivate` | Owner (player) | `PermPlay` (1) | No player-online requirement; costs no charge |
| `StructDeactivateBatch` | Owner (player) | `PermPlay` (1) | Checked per struct; up to 65 per tx |
| `StructTrash` | Owner (player) | `PermPlay` (1) | Costs the type’s `buildCharge` and destroys a built struct |
| `StructStealthActivate` | Owner (player) | `PermPlay` (1) | |
| `StructStealthDeactivate` | Owner (player) | `PermPlay` (1) | |
| `StructMove` | Owner (player) | `PermPlay` (1) | |
| `StructAttack` | Owner (player) | `PermPlay` (1) | |
| `StructDefenseSet` | Owner (player) | `PermPlay` (1) | |
| `StructDefenseClear` | Owner (player) | `PermPlay` (1) | |
| `StructOreMinerComplete` | Owner (player) | `PermHashMine` (2097152) | Only this single bit |
| `StructOreRefineryComplete` | Owner (player) | `PermHashRefine` (4194304) | Only this single bit |
| `StructGeneratorInfuse` | Calling player | `PermTokenInfuse` (32) | Self-check |

`CanBePlayedBy` checks `PermPlay` on the **struct's owner** (player object), not the struct itself. Each proof-of-work completion checks its own single hash bit on the **owner** (player): `CanBuildHashedBy` → `PermHashBuild`, `CanMineHashedBy` → `PermHashMine`, `CanRefineHashedBy` → `PermHashRefine`, `CanRaidHashedBy` → `PermHashRaid`. None of them requires all four bits. The ante handler independently requires the same single bit on the signing address. See [Proof-of-work](../knowledge/mechanics/hashing.md) for the full proof-of-work mechanism.

## Fleet Depot transactions

| Message | Object checked | Required permission |
| --- | --- | --- |
| `FleetDepotUpdateListing` | Managed depot | Token transfer (16) |
| `FleetDepotBuy` into fleet, `FleetDepotSell` | Trading player | Play and token transfer (17) |
| `FleetDepotBuy` for import | Receiving depot | Token transfer (16) |
| `SubstationFleetDepotConnect` | Depot and destination substation | Substation connection (1024) on both |
| `SubstationFleetDepotDisconnect` | Depot or current substation | Depot connection (1024) or substation administration (2) through ownership or direct grant |
| `FleetDepotSabotage` | Acting player | Play (1) and an exposed depot |
| `VaultSend` for depot funding or withdrawal | Parent guild | Token transfer (16) |

## Fleet / Planet Transactions

| Message | Object Checked | Permission Flag(s) |
|---------|---------------|-------------------|
| `FleetMove` | Fleet owner (player) | `PermPlay` (1) |
| `PlanetExplore` | Player | `PermPlay` (1) |
| `PlanetRaidComplete` | Fleet owner (player) | `PermHashRaid` (8388608) |

## Substation Transactions

| Message | Object Checked | Permission Flag(s) | Notes |
|---------|---------------|-------------------|-------|
| `SubstationUpdateConnectionCapacityMaximum` | Substation | `PermUpdate` (4) | Signing address also needs `PermUpdate`; UGC moderation does not authorize it; closing stations reject it |
| `SubstationCreate` | Allocation | `PermAllocationConnection` (2048) | |
| `SubstationDelete` | Substation | `PermDelete` (8) | Also checks `PermSubstationConnection` (1024) on migration target if specified |
| `SubstationPlayerConnect` | Substation + Player | `PermSubstationConnection` (1024) on both | Both checks must pass |
| `SubstationPlayerDisconnect` | Player OR Substation | `PermSubstationConnection` (1024) | Either check sufficient |
| `SubstationPlayerMigrate` | Substation + Player | `PermSubstationConnection` (1024) on both | Both required; the player-side check runs for **every** player in the list |
| `SubstationAllocationConnect` | Allocation | `PermAllocationConnection` (2048) | |
| `SubstationAllocationDisconnect` | Allocation OR Destination | `PermAllocationConnection` (2048) | Either sufficient |

## Allocation Transactions

| Message | Object Checked | Permission Flag(s) | Notes |
|---------|---------------|-------------------|-------|
| `AllocationCreate` | Source object (guild/player/reactor/substation) | `PermSourceAllocation` (256) | Valid sources: a guild, a player, a reactor (bonded, unjailed) or a substation (accepting connections). Structs, generators and providers are not sources; destinations are substations only |
| `AllocationUpdate` | Source object | `PermSourceAllocation` (256) | |
| `AllocationDelete` | Source, then allocation | `PermSourceAllocation` (256) OR `PermDelete` (8) | Fallback: if source check fails, checks direct delete |
| `AllocationTransfer` | Allocation | `PermAdmin` (2) | |

## Provider Transactions

| Message | Object Checked | Permission Flag(s) |
|---------|---------------|-------------------|
| `ProviderCreate` | Substation | `PermSourceAllocation` (256) |
| `ProviderDelete` | Provider | `PermDelete` (8) |
| `ProviderUpdateCapacityMinimum` | Provider | `PermUpdate` (4) |
| `ProviderUpdateCapacityMaximum` | Provider | `PermUpdate` (4) |
| `ProviderUpdateDurationMinimum` | Provider | `PermUpdate` (4) |
| `ProviderUpdateDurationMaximum` | Provider | `PermUpdate` (4) |
| `ProviderUpdateAccessPolicy` | Provider | `PermUpdate` (4) |
| `ProviderWithdrawBalance` | Provider | `PermProviderWithdraw` (131072) |
| `ProviderRecoverBalance` | Original owner of the removed provider | `PermTokenTransfer` (16) |

## Agreement Transactions

| Message | Object Checked | Permission Flag(s) | Notes |
|---------|---------------|-------------------|-------|
| `AgreementOpen` | Provider | `PermProviderOpen` (262144) | Only for `guildMarket` policy. `openMarket` requires valid player only. `closedMarket` always denied. Also `PermTokenTransfer` (16) on the paying owner (self, or the guild named by `--owner-id`) — collateral leaves that owner's vault |
| `AgreementClose` | Agreement | `PermUpdate` (4) | |
| `AgreementCapacityIncrease` | Agreement | `PermUpdate` (4) | |
| `AgreementCapacityDecrease` | Agreement | `PermUpdate` (4) | |
| `AgreementDurationIncrease` | Agreement and paying owner | `PermUpdate` (4) and `PermTokenTransfer` (16) | Extension debits the owner vault |
