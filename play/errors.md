---
title: "Error index: match the string to a fix"
description: "Match the error substring you're seeing to its fix. Fuller explanations live in the troubleshooting guides."
permalink: /play/errors
---

# Error index: match the string to a fix

Match the substring you see to the fix. Fuller explanations live in
[`troubleshooting/`](../troubleshooting/common-issues.md).

<div data-tool="error"><p><strong>What does this error mean?</strong> In a browser, paste an error here. By hand: search the table below, or <a href="/errors.json">errors.json</a>, for a fixed part of the message.</p></div>

| Error substring | Meaning | Fix |
|-----------------|---------|-----|
| `account sequence mismatch` | Two submissions used the same signing sequence | Send one transaction per key at a time. Confirm the committed result before submitting another. Proof-only workers can overlap. |
| `struct owner must match planet` | You tried to build on a planet that is not yours — usually because you have no planet yet | Explore first: `planet-explore -- [player-id]`, then build on the planet ID it gives you. Check `planetId` with `structsd query structs player [player-id]`. [Hour 1](../new/hour-1.md) |
| `needs a command struct before deploy` / `needs an online command struct` (1450) | No Command Ship yet, or it is offline. The fleet and Command Ship appear at your first `planet-explore`; planet builds need the Command Ship online | Explore first if you have no fleet. If the Command Ship is offline, free power and activate it. [fleet](../knowledge/mechanics/fleet.md) |
| `cannot build while away` / `cannot … while away` (1453) | Your fleet is off station (away from your planet), so planet actions are refused and your planet is raidable | Move the fleet home: `fleet-move -- [fleet-id] [your-planet-id]`. [defense](../knowledge/mechanics/defense.md) |
| `(X) not found` (1050) | The ID you gave does not exist, or names the wrong kind of object (a struct ID where a fleet ID is needed, for example) | Check the ID: the prefix says the kind (`1-` player, `2-` planet, `5-` struct, `9-` fleet). Look it up with `structsd query structs struct [id]`, or paste it into the [Lab](/lab/)'s Inspect box. |
| `struct (X) is … but must be …` (1250) | The struct is in the wrong state for that action: not built yet, already online, offline, or destroyed | Read its state first (`structsd query structs struct [id]`): finish the build before activating it; activate only what is offline; a destroyed struct cannot be used. [building](../knowledge/mechanics/building.md) |
| `is empty, nothing to mine` | Your planet's ore has all been mined | Refine the ore you hold, then explore a new planet. [planet](../knowledge/mechanics/planet.md) |
| `new planet cannot be explored while current planet` | Your current planet still has ore to mine | Mine it out first; you can only explore again once it is empty. [planet](../knowledge/mechanics/planet.md) |
| `required charge of N` … `only had M` (1200) | Not enough charge. Charge is the number of blocks since your last charge action, and every charge action resets it to 0 | Wait N − M more blocks (a few seconds each). Build 1, activate 2, move 3, an attack its weapon's charge. [building](../knowledge/mechanics/building.md#charge-accumulation) |
| `cannot handle new load requirements (required: X, available: Y)` (1201) | Not enough power headroom for the new load (values in mW). If the two numbers are tiny and equal, like `required: 1, available: 1`, it is the per-player build limit instead: you already own the maximum of that struct type | For power: deactivate structs you don't need, choose a better-powered guild, or raise capacity. For the build limit: most planet structs and the Command Ship are 1 per player, so use the one you have. [power](../knowledge/mechanics/power.md) · [build limits](../knowledge/mechanics/building.md) · [guild power](../run/guild-power.md) |
| `is offline due to power` (1201) | Your load is above your capacity, so you cannot act | Shed load first: deactivating costs no charge and works while offline. [offline](../playbooks/situations/offline.md) |
| `out of gas` | Missing/low gas, or estimate exceeded the meter | Always pass `--gas auto --gas-adjustment 1.5`. Free gameplay txs still need it. |
| `insufficient funds` naming a `structs1…` address you don't recognise | Your **vault** is short, not your key — infusion, generator fuel, agreements, Central Bank and rank purchases all pay from the vault | Check `playerInventory.rocks`; find the vault address with `structsd query structs vault [your-id]`, then fund it from your key: `player-send -- [your-address] [vault-address] [amount]ualpha`. [energy.md — Vaults](../knowledge/mechanics/energy.md#vaults-where-game-alpha-lives). |
| `insufficient funds` / fee on a free action | Tx fell off the free path (mixed modules) | Keep a tx purely Structs; don't mix bank/gov messages. See [transactions](../knowledge/mechanics/transactions.md). |
| `address is not registered as a player` (ante 2010) | Fresh key tried `reactor-infuse` or another gameplay message before a player exists | Create the player first: [`scripts/join.sh`](../join.md) (free), or `structsd tx staking delegate` if the key holds Alpha. [onboarding](/skills/structs-onboarding/SKILL.html). |
| `already used their charge action this block` (2021) / `multiple charge-consuming messages` (2020) | One charge-consuming message per player per block/tx | Send one charge action per block, and wait until your charge covers the next one: it grows by 1 per block and every charge action resets it to 0. Build-initiate and trash need 1, activate 2, move 3, and an attack its weapon's charge (3 or more; see struct types). So builds can go one block apart; an activate needs two blocks after your last charge action. [building.md](../knowledge/mechanics/building.md#charge-accumulation). |
| `exceeded per-block message cap` (2040) / `CheckTx free-tx cap` (2041) | 40 messages per player per block, 5 queued free txs per address | Spread submissions across blocks; a stuck mempool clears next block. [transactions](../knowledge/mechanics/transactions.md). |
| `reactor stake cap exceeded` (1613) | Reactor already holds ≥30% of bonded stake | Pick another reactor; check `reactor-stake-share` headroom first. [energy skill](/skills/structs-energy/SKILL.html). |
| `vault_owner_mismatch` | Both `--owner-id` and `--delegator-address` given, and the address is not that owner's vault | Drop one flag; default is your own vault. |
| `unsupported_supply` | Allocation/substation admission found a cycle, an overloaded or jailed ancestor, or >2,048 upstream objects | Source from a healthier supply; simplify the chain. [energy.md](../knowledge/mechanics/energy.md). |
| `deletion_pending` | Substation is mid-delete; new connections refused | Connect to another substation (or the guild's new entry substation). |
| `expiration_height_full` | 256 agreements already expire at that end height | Shift `duration` by a block. [commerce skill](/skills/structs-commerce/SKILL.html). |
| `duplicate_infusion` / wrong coin on generator | `struct-generator-infuse` takes exactly one coin (`ualpha` or `alpha`) | Pass a single denomination. |
| `primary_full_access_required` | Tried to narrow the primary address below `PermAll` | Register a second key for the limited role instead. [permissions](/skills/structs-permissions/SKILL.html). |
| `self_defense` | Struct set to defend itself | Pick a different, co-located fleet struct. |
| `unknown command` / `unknown flag` | Wrong CLI name or an ID parsed as a flag | Check the command name; put `--` before entity IDs (`... -- 4-5`). See [conventions](/skills/conventions.html). |
| `not online` / power / capacity | You're offline (load > capacity) | [Offline card](../playbooks/situations/offline.md). |
| `under_raid` | A visiting raid fleet blocks mining and refining submissions even with shields up | Continue local work with `--proof-only`. When clear, recheck the original attempt, deadline, Ore and power before submitting. [Production](/skills/structs-production/SKILL.html) |
| `queue_full` | Visiting-fleet slot full (`1 + locationListExtra`, default extra `0` → one visitor) | Wait for a departure or send a fleet home. [fleet.md](../knowledge/mechanics/fleet.md). |
| `cannot defend` / `StructCannotDefend` | Target type has `canDefend: false` (planetary types, including Ore Bunker) | Assign a fleet-type defender only. [combat.md](../knowledge/mechanics/combat.md). |
| `is_owner` | Founder already owns a guild | Transfer that guild before founding another. [guild skill](/skills/structs-guild/SKILL.html). |
| `recipient_not_eligible` | `uguild.*` send to IBC, escrow, or an unregistered address | Send only to a registered player, a player/guild vault, the structs module, or a provider pool. [guild-banking](../knowledge/economy/guild-banking.md). |
| `legacy_charter_fields_not_supported` | `guild-create` sent with proof/nonce/founder fields | Send only `[reactor id] [endpoint] [substation id]`; founding costs 2,000,000 ualpha from your vault. [guild skill](/skills/structs-guild/SKILL.html). |
| `rank_purchase_disabled` / `outside_purchase_range` / `quoted_price_exceeded` / `rank_changed` / `membership_changed` / `rank_purchase_admission_disabled` | Rank-sale guard tripped | Re-read `guild [id]` (`rankPurchase*`, your current rank), raise `max-price`, or pick a rank in range. [guild skill](/skills/structs-guild/SKILL.html). |
| `work-failure` | Work verification failed | Read the reason and live job. Check eligibility and proof identity before submitting. A visitor blocks production submission while the same challenge can remain valid. [Failed compute](../playbooks/situations/failed-compute.md) |
| primary-address / `PermAll` | `player-update-primary-address` signed by a limited key | Sign from an address that holds `PermAll`. [permissions](../knowledge/mechanics/permissions.md) · [agent security](../awareness/agent-security.md). |
| `not onStation` / fleet | Fleet must be on station to build/act there | Move the fleet and verify status before committing. |
| planner says `no ... can reach` / `unreachable`, but raw state says legal | `structs_strike` reach planning can false-negative on stale or normalized attacker/fleet state | Refresh the attacker, target, and fleets. Verify attacker Online, matching weapon reach, and actual planet co-location (resolve fleet `locationId` to its planet). If those live checks hold, use the ordinary chain attack preflight; the planner refusal is advisory. [combat skill](/skills/structs-combat/SKILL.html). |
| `no available slots` | Planet/ambit slot full | Free a slot or build elsewhere. See [building](../knowledge/mechanics/building.md). |
| shield / raid completion rejected | The live fleet/Command Ship raidability gate closed; this is not determined by the displayed shield number | Re-scout the on-station fleet and Command Ship state. [failed compute](../playbooks/situations/failed-compute.md). |
| broadcast ok but nothing changed | Broadcast ≠ success; a precondition failed | Query state to confirm. [transaction issues](../troubleshooting/common-issues.md#transaction-issues). |
| `structs-ante/2004` / nested Structs message | Structs action inside authz/group, invalid proposal reference, or traversal limit | Send gameplay messages directly; inspect [nested execution rules](../knowledge/mechanics/transactions.md#direct-messages-and-nested-execution). |
| Station input rises but player share stays fixed | A nonzero `connectionCapacityMaximum` may be binding | Query the station’s cap and delivered share; see [energy](../knowledge/mechanics/energy.md#substations-connectioncapacity-dilutes). |
| `Invalid Recovery Key` (game client) | The Recovery Key is not a valid key (an unknown word, a wrong checksum or a missing word), or no account in this guild has it | Check each word's spelling and order and try again. This is the only recovery screen that means the key is wrong. |
| `Recovery Unavailable` (game client) | The key was not the problem: recovery could not finish because of server or network trouble | Try again in a moment. Do not assume the account is lost or the key is wrong. |
| Field Generator missing from the Deploy menu (game client) | New players unlock it through the Performance Review: it appears once "Infuse 1 Alpha Matter in the Guild Reactor" is complete and "Build a Field Generator" is offered. Players who had built beyond the Command Ship or mined before keep it | Complete the reactor infusion objective. Only the game client has this gate: the chain and `structsd` accept a Field Generator build without it. [building](../knowledge/mechanics/building.md) |
| permission / unauthorized | Missing permission bit for the action | [permissions](../knowledge/mechanics/permissions.md); skill: [permissions](/skills/structs-permissions/SKILL.html). |

Not here? Search [`troubleshooting/common-issues.md`](../troubleshooting/common-issues.md),
[`troubleshooting/error-codes.md`](../troubleshooting/error-codes.md), and
[`troubleshooting/edge-cases.md`](../troubleshooting/edge-cases.md).
