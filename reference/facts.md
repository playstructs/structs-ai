---
title: "Facts and rules: the single source"
description: "Every number and rule the Structs docs depend on, stored once with its source in the pinned chain release. Generated from the atom files."
kind: reference
authority: source
verified_against: "structsd v0.24.0 (0cc3a0b9ec0974dcfd668ab862f9ab562ec0575d)"
verified_at: 2026-12-23
generated_by: scripts/gen-atoms.py
---

# Facts and rules: the single source

> Generated from `_data/facts.json` and `_data/rules.json`. Do not hand-edit: change the atom, then run `scripts/gen-atoms.py`.
> Agents: the same data is at [`/facts.json`](/facts.json) and [`/rules.json`](/rules.json).

Verified against **structsd v0.24.0 (0cc3a0b9ec0974dcfd668ab862f9ab562ec0575d)** on 2026-12-23. Source paths are in the structsd repository unless they name another one. Times are for blocks of about 1.5 seconds.

When two pages disagree, this page wins. If this page is wrong, fix the atom: every page that embeds it changes too, and the claim lint (`scripts/ci/check-claims.py`) stops the old wording from coming back.

Use structsd v0.24.0 on structstestnet-111. Verify application_version.version at https://public.testnet.structs.network/cosmos/base/tendermint/v1beta1/node_info and check that block heights advance before submitting work.

## Source repositories

| Repository | Pinned commit |
|---|---|
| [structsd](https://github.com/playstructs/structsd) | [`0cc3a0b9ec09`](https://github.com/playstructs/structsd/tree/0cc3a0b9ec0974dcfd668ab862f9ab562ec0575d) (v0.24.0) |
| [structs-pg](https://github.com/playstructs/structs-pg) | [`e2abe896d627`](https://github.com/playstructs/structs-pg/tree/e2abe896d6276b351354b4456788e08c3900050e) |
| [docker-structs-pg](https://github.com/playstructs/docker-structs-pg) | [`4b3d50e11f80`](https://github.com/playstructs/docker-structs-pg/tree/4b3d50e11f80ad22210f42f96332730700c2ecdb) |
| [docker-structs-guild](https://github.com/playstructs/docker-structs-guild) | [`3c4a60716112`](https://github.com/playstructs/docker-structs-guild/tree/3c4a607161127f81842040575556ec65f4776436) |
| [structs-webapp](https://github.com/playstructs/structs-webapp) | [`b7ef5c5d72f8`](https://github.com/playstructs/structs-webapp/tree/b7ef5c5d72f8fd247f3134c9bfed52b47fb56b86) |
| [docker-structsd](https://github.com/playstructs/docker-structsd) | [`ddd475ba25c4`](https://github.com/playstructs/docker-structsd/tree/ddd475ba25c426d31ffdb49037bbf9e0965e36e1) |
| [structs-tsa](https://github.com/playstructs/structs-tsa) | [`9240a0516be0`](https://github.com/playstructs/structs-tsa/tree/9240a0516be0bebcf071975d256f0f444d2858ef) |

## Rules

### R.reactor.is-validator

Every reactor is a validator. When a validator is created, the chain initializes its reactor; infusing a reactor is delegating stake to that validator. A jailed validator's reactor produces no power until it is unjailed and bonded again, which restores power automatically.

- Canonical page: [reactor/index.md](../reactor/index.md)
- Source: `x/structs/keeper/hooks.go:40-43 (AfterValidatorCreated -> ReactorInitialize); x/structs/keeper/hooks.go:84-86; x/structs/keeper/reactor_hooks.go`

### R.raid.gate

A raid can finish only while the defender's shields are down: their Command Ship is away, off, destroyed or missing. While it is home and on, the shields are up and no raid can finish, whatever the shield number says.

- Canonical page: [knowledge/mechanics/defense.md](../knowledge/mechanics/defense.md)
- Source: `x/structs/keeper/planet_cache.go (IsDefenderCommandStructVulnerable) and x/structs/types/timed_work.go`

### R.power.offline

Load above usable capacity blocks actions that require power. Compare load + structsLoad with usablePrimaryCapacity from owner-reactor-diversity plus the connected station’s connectionCapacity at the same height. The Command Ship retains its own online status. Production also depends on the current window and an active job. Check effective load and the fleet position before judging raid risk.

- Canonical page: [knowledge/mechanics/energy.md](../knowledge/mechanics/energy.md)
- Source: `x/structs/keeper/player_cache.go, player_primary_supply.go, query_owner_reactor_diversity.go, production_cache.go and planet_cache.go`

### R.raid.loot

A raid takes only the defender's stored (unrefined) ore. Its settlement never takes refined Alpha, the vault, the account, or generator fuel. Fighting during a raid can still destroy structs, and a generator that is destroyed for any reason (combat, trashing, or its planet's completion at explore) loses its fuel.

- Canonical page: [knowledge/mechanics/defense.md](../knowledge/mechanics/defense.md)
- Source: `x/structs/keeper/msg_server_planet_raid_complete.go:128-131; x/structs/keeper/generator_power_queue.go:204-207; x/structs/keeper/infusion_cache.go:342-361`

### R.refine.parallel

Activate each completed producer explicitly. Mining requires buried Ore and refining requires stored Ore, both at activation and submission. Both jobs can run together when supplied and powered. Each successful step takes its rig offline and locks that operation for the player until the next window.

- Canonical page: [.cursor/skills/structs-production/SKILL.md](../.cursor/skills/structs-production/SKILL.md)
- Source: `x/structs/keeper/production.go`

### R.refine.under-raid

Any visiting raid fleet blocks both production submissions, including behind raised shields. Computation may continue. Recheck the same attempt, deadline, supply and Ore when the fleet leaves. An unchanged proof can qualify before the window closes.

- Canonical page: [playbooks/situations/under-attack.md](../playbooks/situations/under-attack.md)
- Source: `x/structs/keeper/production.go`

### R.compute.same-key

Local proof work can overlap. Serialize signed submissions per key and wait for each committed result before using the next account sequence.

- Canonical page: [SAFETY.md](../SAFETY.md)
- Source: `Cosmos SDK account sequence and x/structs/client/cli/timed_work.go`

### R.player.create

A new key becomes a player through guild signup or a native staking delegate. reactor-infuse from an unregistered address is rejected (2010).

- Canonical page: [.cursor/skills/structs-onboarding/SKILL.md](../.cursor/skills/structs-onboarding/SKILL.md)
- Source: `app/ante/structs_decorator.go:147-152; app/ante/errors.go:40-41; x/structs/keeper/hooks.go:84-86; x/structs/keeper/vault_context.go:11-16`

### R.cmd.granted

A player's fleet and Command Ship are created the first time the fleet is used, normally the first planet-explore. The Command Ship starts online only if the player can carry its 50 W draw. Planet builds need it online and the fleet on station.

- Canonical page: [knowledge/mechanics/fleet.md](../knowledge/mechanics/fleet.md)
- Source: `x/structs/keeper/fleet_cache.go:43-59; x/structs/keeper/struct_context.go:127-148; x/structs/keeper/planet_cache.go:572-582`

### R.pow.d-gate

Production and depot sale workers reject -D. Build and raid workers support -D as a local delay. Read the current challenge and inclusive limit from the job query. Use --proof-only for local output without a broadcast.

- Canonical page: [.cursor/skills/conventions.md](../.cursor/skills/conventions.md)
- Source: `x/structs/client/cli/timed_work.go, tx_struct_mine_compute.go and tx_struct_refine_compute.go`

### R.grass.subjects

Planet activity (raids, structs, fleets) is published on structs.planet.{planet_id}.{owner_player_id}; subscribe with structs.planet.{planet_id}.*. There are no structs.struct.*, structs.fleet.* or structs.global subjects; blocks arrive on consensus.

- Canonical page: [.cursor/skills/structs-streaming/SKILL.md](../.cursor/skills/structs-streaming/SKILL.md)
- Source: `structs-pg/deploy/trigger-grass-planet-activity-20260707-add-owner-player-id.sql:17-33; docker-structs-pg/sync-state/internal/db/notify.go:29-38`

### R.grass.raid-status

raid_status events carry the chain's RaidStatus names in detail.status: initiated, ongoing, shieldsVulnerable, attackerDefeated, attackerRetreated, raidSuccessful, demilitarized.

- Canonical page: [api/streaming/event-schemas.md](../api/streaming/event-schemas.md)
- Source: `proto/structs/structs/keys.proto:85-93 (enum raidStatus); docker-structs-pg/sync-state/internal/events/raid.go:78-94`

### R.build.difficulty-700

Only the Ore Refinery and the Field Generator have build difficulty 700; other planet structs range from 720 to 5,000, and the Ore Extractor is 10.

- Canonical page: [knowledge/entities/struct-types.md](../knowledge/entities/struct-types.md)
- Source: `x/structs/types/genesis_struct_type.go:1158-1854`

### R.reactor.location

Reactors are not on planets. Each reactor is backed by a validator; a dying planet does not take a reactor with it. A reactor is not owned by a guild: its guildId field has no live writer, and a guild's primary reactor is only a preference.

- Canonical page: [knowledge/mechanics/energy.md](../knowledge/mechanics/energy.md)
- Source: `proto/structs/structs/reactor.proto (validator); proto/structs/structs/planet.proto (no reactor field); x/structs/keeper/reactor_cache.go:77 (SetGuildId has no callers); x/structs/keeper/msg_server_guild_create.go:75`

### R.tx.y-flag

Keep confirmation interactive by default. Obtain commander approval for the exact transaction before adding -y. A worker that submits needs approval before launch. Proof-only output authorizes no transaction.

- Canonical page: [SAFETY.md](../SAFETY.md)
- Source: `policy (SAFETY.md)`

### R.perm.defense-set

Setting defenders (struct-defense-set) requires PermPlay on the struct's owning player; there is no narrower defense-only permission. A watcher that only alerts needs no grant.

- Canonical page: [.cursor/skills/structs-permissions/SKILL.md](../.cursor/skills/structs-permissions/SKILL.md)
- Source: `x/structs/keeper/msg_server_struct_defense_set.go:42; x/structs/keeper/struct_cache.go:493-494`

### R.reactor.commission-fixed

A reactor’s energy commission is fixed at 4% at creation. The validator’s Cosmos commission applies separately to the distribution of transaction fees. Staking mints no Alpha.

- Canonical page: [reactor/index.md](../reactor/index.md)
- Source: `x/structs/keeper/reactor_hooks.go:113 (0.04 at ReactorInitialize); x/structs/keeper/reactor_hooks.go:341-345 (ReactorUpdateFromValidator is empty)`

### R.grid.allocation-source

An allocation's source can be a guild, a player, a bonded reactor or a substation. A struct cannot be an allocation source.

- Canonical page: [knowledge/mechanics/energy.md](../knowledge/mechanics/energy.md)
- Source: `x/structs/keeper/struct_cache.go:522 (CanAllocateAsSourceBy: unacceptable_source); x/structs/keeper/msg_server_allocation_create.go:31-48`

### R.guild.entry-substation

Every guild join path connects the joining member to the guild's entry substation (or to a --substation-id override where the path allows one). Changing the entry substation affects only members who join afterwards; existing members must be moved.

- Canonical page: [run/guild-power.md](../run/guild-power.md)
- Source: `x/structs/keeper/guild_membership_cache.go:198-207,251-260,319-324; x/structs/keeper/player_cache.go:464-474`

### R.grid.infusion-not-substation

Infusing a reactor raises only the reactor's share and the infuser's own capacity; it does not power any substation. Power reaches a substation only through an allocation into it. An automated allocation on the infused source resizes itself as that source's capacity changes, which is the one way an infusion flows through on its own. It takes the whole source, so never put one on a player whose own structs need that power.

- Canonical page: [run/guild-power.md](../run/guild-power.md)
- Source: `x/structs/keeper/infusion_cache.go:132-201; x/structs/keeper/allocation_context.go:326-338`

### R.reactor.bonded-only

A reactor produces energy only while its validator is bonded and not jailed. Unjailing and re-entering the active set restores power automatically; reactor-restart only re-syncs stored state and cannot make an unbonded validator produce power.

- Canonical page: [reactor/index.md](../reactor/index.md)
- Source: `x/structs/keeper/reactor_energy.go:13-23; x/structs/keeper/hooks.go:25-31; x/structs/keeper/msg_server_reactor_restart.go:11-14`

### R.charge.cost

Charge is the number of blocks since your last charge action, and every charge action resets it to 0. An action needs charge at least its cost: build-initiate and trash 1, activate 2, move 3, an attack its weapon's charge (3 or more). The ante also accepts only one charge action per player per block (2021).

- Canonical page: [knowledge/mechanics/building.md](../knowledge/mechanics/building.md)
- Source: `x/structs/keeper/player_cache.go:189-191,276-279; x/structs/keeper/msg_server_struct_activate.go:44; x/structs/keeper/msg_server_struct_attack.go:50; x/structs/types/genesis_struct_type.go (ActivateCharge 2, MoveCharge 3, BuildCharge 1)`

### R.planet.complete-at-explore

A planet with 0 ore is not destroyed on its own. It stays active until its owner runs planet-explore; explore then completes it, destroys every struct still on it and sends its fleets away.

- Canonical page: [knowledge/mechanics/planet.md](../knowledge/mechanics/planet.md)
- Source: `x/structs/keeper/planet_cache.go:718-757 (AttemptComplete); x/structs/keeper/msg_server_planet_explore.go:59 (its only caller)`

### R.combat.post-destruction

Post-destruction damage is dealt to the struct that destroyed the dying struct, not to its neighbours, and every current struct type sets it to 0.

- Canonical page: [knowledge/mechanics/combat.md](../knowledge/mechanics/combat.md)
- Source: `x/structs/keeper/struct_cache.go:708-727 (applyPostDestructionDamageCore); x/structs/types/genesis_struct_type.go (PostDestructionDamage: 0 on all 22 types)`

### R.generator.no-failure

Generators have no random failure chance. Fuel burns on infusion. Disabling a generator suspends power until reactivation. Destruction permanently ends its output.

- Canonical page: [knowledge/mechanics/energy.md](../knowledge/mechanics/energy.md)
- Source: `x/structs/keeper/msg_server_struct_generator_infuse.go; x/structs/keeper/generator_power_queue.go (no failure roll)`

### R.starfighter.attack-run-unguided

The Starfighter's primary weapon is guided; its secondary, Attack Run (3 shots of 1 damage, 1 guaranteed, the rest at 1/3), is unguided.

- Canonical page: [knowledge/entities/struct-types.md](../knowledge/entities/struct-types.md)
- Source: `x/structs/types/genesis_struct_type.go (Starfighter SecondaryWeaponControl: TechWeaponControl_unguided)`

### R.build.no-alpha

Building costs charge, power (build draw while building, passive draw once online) and proof-of-work. It costs no Alpha Matter.

- Canonical page: [knowledge/mechanics/building.md](../knowledge/mechanics/building.md)
- Source: `x/structs/keeper/msg_server_struct_build_initiate.go; x/structs/types/genesis_struct_type.go (BuildCharge, BuildDraw, PassiveDraw; no Alpha cost field)`

### R.guild.no-leave

There is no message to leave a guild and none to delete one. A member leaves only by being kicked or by joining or founding another guild.

- Canonical page: [.cursor/skills/structs-guild/SKILL.md](../.cursor/skills/structs-guild/SKILL.md)
- Source: `proto/structs/structs/tx.proto (Msg service: no leave or delete message)`

### R.guild.join-policy

joinInfusionMinimum gates only the direct join; a minimum of 0 lets any registered player join directly. Invites and requests never check the minimum, and they exist only when the guild's policy for them is permissioned or member; both default to closed.

- Canonical page: [.cursor/skills/structs-guild/SKILL.md](../.cursor/skills/structs-guild/SKILL.md)
- Source: `x/structs/keeper/msg_server_guild_membership_join.go:56-221; x/structs/keeper/guild_cache.go:271-353; x/structs/types/guild.go:145-158`

### R.guild.kick

guild-membership-kick acts on the signer's own guild unless --guild-id names another. The owner cannot be kicked, a member can kick only worse (higher-numbered) ranks, and the kicked player keeps their direct permission grants.

- Canonical page: [.cursor/skills/structs-guild/SKILL.md](../.cursor/skills/structs-guild/SKILL.md)
- Source: `x/structs/keeper/msg_server_guild_membership_kick.go:25-27; x/structs/keeper/guild_membership_context.go:158-212`

### R.guild.owner-transfer

guild-update-owner-id erases the outgoing owner's direct permission row on the guild. Their membership and rank do not change, so they stay a member.

- Canonical page: [.cursor/skills/structs-guild/SKILL.md](../.cursor/skills/structs-guild/SKILL.md)
- Source: `x/structs/keeper/guild_cache.go:704-719; x/structs/keeper/msg_server_guild_update_owner_id.go:31-42`

### R.guild.ranks

Guild ranks are trust tiers: lower is more trusted, 1 is the top, and 101 is the default entry rank. Rank 0 is invalid. Rank permissions sit in a 25-slot register per object and guild and can grant every permission except PermAdmin; setting member ranks or the entry rank needs ownership or a direct PermAdmin grant.

- Canonical page: [knowledge/mechanics/permissions.md](../knowledge/mechanics/permissions.md)
- Source: `x/structs/types/keys.go:69,91-92; x/structs/keeper/msg_server_player_update_guild_rank.go:26-60; x/structs/keeper/permissions_context.go:339-347; app/ante/maps.go:191`

### R.market.agreements

Connect the agreement allocation to a substation for delivery. The consumer can close an agreement. A provider owner can begin irreversible closure in batches. Remaining agreements continue service until settled or expired. Closing prevents opens, extensions and resizes.

- Canonical page: [knowledge/economy/energy-market.md](../knowledge/economy/energy-market.md)
- Source: `x/structs/keeper/msg_server_agreement_open.go, msg_server_agreement_close.go and msg_server_provider_delete.go`

### R.grid.allocation-rules

Allocations point only at substations. Only dynamic allocations can be updated; static and automated ones cannot be deleted unless guild-sourced, when a guild admin may. An automated allocation takes the source's whole capacity, so on a player it leaves nothing for their own structs. Delete needs PermSourceAllocation on the source or PermDelete on the allocation; transfer needs PermAdmin on the allocation.

- Canonical page: [knowledge/mechanics/energy.md](../knowledge/mechanics/energy.md)
- Source: `x/structs/keeper/allocation_context.go:184; x/structs/keeper/allocation_cache.go:217-220; x/structs/keeper/msg_server_allocation_delete.go:28-52; x/structs/keeper/msg_server_allocation_transfer.go:27-61`

### R.bank.supply

A mint's Alpha and token amounts are chosen independently, so a mint can dilute holders. Redemption pays floor(amount × collateral ÷ supply) minus the convert-out fee. The collateral pool is a module account raids cannot touch, and confiscate-and-burn leaves it untouched.

- Canonical page: [knowledge/economy/guild-banking.md](../knowledge/economy/guild-banking.md)
- Source: `x/structs/keeper/guild_cache.go:373-437,543-624,626-694; x/structs/keeper/msg_server_guild_bank_mint.go:26-52`

### R.generator.credit

The player who infuses a generator pays from their player vault and receives the power, even on someone else’s generator. The owner bears the passive draw. A generator cannot supply an allocation directly.

- Canonical page: [knowledge/mechanics/energy.md](../knowledge/mechanics/energy.md)
- Source: `x/structs/keeper/msg_server_struct_generator_infuse.go:30-143 (infusion keyed to the calling player); x/structs/keeper/struct_cache.go:522`

### R.production.credit

The first committed block in each UTC window sets the clock. Submit after the activation block. A successful step earns credit. Only the last step in a streak pays out. Missing a window breaks the streak. Deactivation cancels that attempt. Recheck production-window for the live rules.

- Canonical page: [knowledge/mechanics/resources.md](../knowledge/mechanics/resources.md)
- Source: `x/structs/keeper/production.go and x/structs/types/production_rules.go`

### R.work.timed

Use build-work or raid-work at a committed height. Waiting jobs can be computed. Submit only an eligible job with matching challenge and a score at or below its exact limit. Live shield changes can move raid eligibility in either direction. Promotion binds the job to the new front fleet.

- Canonical page: [knowledge/mechanics/hashing.md](../knowledge/mechanics/hashing.md)
- Source: `x/structs/types/timed_work.go and x/structs/client/cli/timed_work.go`

### R.depot.sale

A sale retires a specific hull into inventory counted by type. A sale proof reserves neither stock nor price. For a reference R the hull must exist at R and the sale must execute from R+1 through R+3,600 inclusive. Supply a positive minimum payout and confirm the guild token denomination.

- Canonical page: [knowledge/mechanics/fleet-depot.md](../knowledge/mechanics/fleet-depot.md)
- Source: `x/structs/keeper/fleet_depot_market.go and x/structs/types/fleet_depot.go`

### R.vault.sweep

Preview the affected address before registration, rotation or revocation. Staking settles first. A partial sweep can leave funds controlled by the old key. Reconcile the committed events and balances.

- Canonical page: [knowledge/mechanics/permissions.md](../knowledge/mechanics/permissions.md)
- Source: `x/structs/keeper/sweep.go`

### R.vault.ibc

A paid vault transfer needs PermTokenTransfer and an absolute packet timeout. Track the source channel and packet sequence to acknowledgement or timeout. Local inclusion establishes packet commitment only.

- Canonical page: [knowledge/economy/guild-banking.md](../knowledge/economy/guild-banking.md)
- Source: `x/structs/keeper/msg_server_vault_ibc_transfer.go`

### R.provider.pricing

Capacity must be a whole multiple of rateCapacity. Service costs rate × (capacity ÷ rateCapacity) × blocks. Consumer cancellation rounds the fee up on each cancelled portion. Check closing and reserve state before quoting service.

- Canonical page: [knowledge/economy/energy-market.md](../knowledge/economy/energy-market.md)
- Source: `x/structs/keeper/provider_cache.go and provider_obligation.go`

### R.ibc.routes

Only vouchers with a known ICS-20 trace have an outbound transfer path. Native Alpha has no approved outbound route. Guild tokens, Ore and ships cannot be exported.

- Canonical page: [knowledge/economy/trading.md](../knowledge/economy/trading.md)
- Source: `app/ibc_transfer.go and app/ibc_alpha.go`

### R.gov.actions

Community proposals can signal opinion, schedule or cancel a software upgrade, or pause or resume IBC transfers. The application checks every action at submission and execution.

- Canonical page: [api/transactions/messages.md](../api/transactions/messages.md)
- Source: `app/governance.go`

### R.staking.penalty

Pending withdrawals pay an eligible redelegation penalty first. The active delegation can cover at most the remaining penalty within the available shares.

- Canonical page: [knowledge/mechanics/energy.md](../knowledge/mechanics/energy.md)
- Source: `app/staking_penalties.go`

### R.api.readiness

Use a ready snapshot for the required models. Before signing, check transaction_ready, the network and the current chain state. A ready index can still be behind the node.

- Canonical page: [api/webapp/README.md](../api/webapp/README.md)
- Source: `structs-pg/deploy/v024-readiness.sql; structs-webapp/src/js/util/ChainProtocol.js; structs-tsa/tsa/protocol.py`

### R.depot.ledger

A Fleet Depot trade has two flows. The buyer spends guild tokens and receives ships. The seller receives guild tokens and parts with the ships. The ledger counts ships by type using struct- followed by the type ID as a history label. Only the payment is a bank transfer.

- Canonical page: [api/webapp/ledger.md](../api/webapp/ledger.md)
- Source: `docker-structs-pg/sync-state/internal/bank/depot_trade.go (appendShipment); docker-structs-pg/sync-state/internal/bank/process.go`

## Facts

| ID | Value | Meaning | Source |
|---|---|---|---|
| `F.chain.id` | `structstestnet-111` | Current testnet chain ID | `docker-structs-guild/.env.example:3; structs-webapp/src/js/constants/ChainConstants.js:3` |
| `F.chain.activation_height` | `4,796,000` | Activation height of the testnet protocol | `docker-structsd/scripts/upgrades.conf.sh:18; structs-pg/deploy/v024-readiness.sql` |
| `F.chain.protocol` | `v0.24.0` | Protocol for signing and Guild API snapshots | `structs-webapp/src/js/constants/ChainConstants.js; structs-tsa/tsa/protocol.py` |
| `F.api.contract` | `structs-api-v024-1` | Guild API contract | `structs-pg/deploy/v024-readiness.sql; structs-webapp/src/js/constants/ChainConstants.js` |
| `F.api.inventory` | `current-claims-v1` | Inventory authority required by the web client | `structs-webapp/src/js/util/ChainProtocol.js (isSupportedSnapshot)` |
| `F.tsa.tip_gap` | `5` blocks | Maximum lead of the node tip over the indexed height when TSA prepares a transaction | `structs-tsa/tsa/protocol.py (observation)` |
| `F.net.rpc` | `https://public.testnet.structs.network:26657` | Public RPC endpoint (set as `node` in client.toml) | `docker-structs-guild/.env.example:7-8` |
| `F.net.lcd` | `https://public.testnet.structs.network` | Public REST (LCD) endpoint | `docker-structs-guild/.env.example:7` |
| `F.chain.block_time` | `1.5` s | Time between blocks, measured over 400,000 blocks in December 2026. It changes: count blocks, or measure with scripts/wait-blocks.sh. | `Node configuration and observed block timestamps` |
| `F.build.extractor.difficulty` | `10` | Ore Extractor build range | `x/structs/types/genesis_struct_type.go (BuildDifficulty)` |
| `F.build.refinery.difficulty` | `700` | Ore Refinery build range | `x/structs/types/genesis_struct_type.go (BuildDifficulty)` |
| `F.charge.build_initiate` | `1` | Charge cost of struct-build-initiate, for all 22 struct types | `x/structs/types/genesis_struct_type.go (BuildCharge: 1 on every type)` |
| `F.charge.per_block` | `1` | Charge-consuming messages accepted per player per block (a second one fails with 2021) | `app/ante/errors.go:48-49; app/ante/throttle.go:86-113` |
| `F.planet.start_ore` | `5` | Ore in a newly explored planet | `x/structs/types/keys.go:345` |
| `F.planet.slots` | `4` | Slots per ambit on a new planet | `x/structs/types/keys.go:346` |
| `F.power.player` | `25` W | Player base draw | `x/structs/types/keys.go:325 (PlayerPassiveDraw = 25000 mW)` |
| `F.power.cmd` | `50` W | Command Ship passive draw | `x/structs/types/genesis_struct_type.go (type 1, PassiveDraw 50000)` |
| `F.power.extractor` | `500` W | Ore Extractor build and passive draw | `x/structs/types/genesis_struct_type.go (type 14, 500000)` |
| `F.power.refinery` | `500` W | Ore Refinery build and passive draw | `x/structs/types/genesis_struct_type.go (type 15, 500000)` |
| `F.power.onboarding` | `1075` W | Load with player, Command Ship, Extractor and Refinery all online (derived) | `F.power.player + F.power.cmd + F.power.extractor + F.power.refinery` |
| `F.energy.unit` | `1 ualpha = 1 mW` | Infusion converts stake to power one to one, so 1 gram of Alpha is about 1 kW | `x/structs/keeper/reactor_hooks.go (infusion power = stake in ualpha, in mW); x/structs/types/keys.go:325 shows the mW unit (PlayerPassiveDraw 25000 = 25 W)` |
| `F.substation.passthrough` | `90` % | Share of a substation's capacity it can pass on to connections | `x/structs/types/substation_capacity.go:3-7 (SubstationUsableCapacity = floor(90% of incoming))` |
| `F.reactor.commission` | `4` % | Default reactor commission; the infuser keeps the rest | `x/structs/keeper/reactor_hooks.go:113` |
| `F.reactor.stake_cap` | `30` % | Limit on the target’s post-inflow stake share once 10 validators bond simultaneously. The cap stays active and existing balances remain intact (error 1613) | `x/structs/types/params.go:10-11; x/structs/keeper/reactor_stake_cap.go:43-131; x/structs/types/errors.go:242` |
| `F.reactor.diversity_max` | `50` % | Maximum owner diversity bonus for stake spread across reactors | `x/structs/types/params.go:12-13` |
| `F.guild.create_cost` | `2,000,000` ualpha | Cost of guild-create, paid from the founder's vault | `x/structs/keeper/msg_server_guild_create.go:65` |
| `F.grass.planet_subject` | `structs.planet.{planet_id}.{owner_player_id}` | NATS subject for planet activity (raids, structs, fleets); subscribe with structs.planet.{planet_id}.* | `structs-pg/deploy/trigger-grass-planet-activity-20260707-add-owner-player-id.sql:17-33` |
| `F.grass.block_subject` | `consensus` | NATS subject for the latest indexed height. A catch-up batch can emit only its final height. | `docker-structs-pg/sync-state/internal/db/notify.go:29-38` |
| `F.grass.raid_statuses` | `initiated, ongoing, shieldsVulnerable, attackerDefeated, attackerRetreated, raidSuccessful, demilitarized` | Values of detail.status on raid_status events | `proto/structs/structs/keys.proto:85-93; docker-structs-pg/sync-state/internal/events/raid.go:78-94` |
| `F.build.command.range` | `160` blocks | Command Ship build range | `x/structs/types/timed_work.go` |
| `F.work.opening` | `31` bits | Build and raid opening threshold | `x/structs/types/timed_work.go` |
| `F.production.window` | `86,400` seconds | Default UTC production window, aligned to Unix epoch | `x/structs/types/production_rules.go (DefaultProductionRules)` |
| `F.production.work` | `600,000,000` | Default work per production step | `x/structs/types/production_work.go (ProductionWork)` |
| `F.mine.steps` | `3` consecutive windows | How long mining takes to yield one stored Ore under default rules | `x/structs/types/production_rules.go (DefaultProductionRules)` |
| `F.refine.steps` | `6` consecutive windows | Refining duration for one payout under default rules | `x/structs/types/production_rules.go (DefaultProductionRules)` |
| `F.refine.payout` | `1,000,000` ualpha | Refining payout to the player vault for one stored Ore | `x/structs/keeper/production.go (completeProduction) and keeper/player_cache.go (DepositRefinedAlpha)` |
| `F.depot.window` | `3600` blocks | Sale reference lifetime starting the block after the reference | `x/structs/types/fleet_depot.go (FleetDepotWindow)` |
| `F.sweep.denoms` | `100` denominations | Maximum non-Alpha denominations per bounded sweep | `x/structs/keeper/sweep.go (MaxSweepDenoms)` |
| `F.provider.batch` | `32` agreements | Maximum settlements per provider-delete call | `x/structs/keeper/provider_cache.go (ProviderDeleteBatchMax)` |
| `F.agreement.expiry_cap` | `256` agreements | Maximum agreements in one expiry height | `x/structs/types/keys.go (AgreementExpirationBucketCap)` |
| `F.governance.upgrade_lead` | `100,000` blocks | Minimum lead remaining for a software upgrade at tally | `app/governance.go (MinimumUpgradeLeadBlocks)` |
