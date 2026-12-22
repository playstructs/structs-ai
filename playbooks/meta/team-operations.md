---
title: Team operations across multiple players
description: "Run several accounts as one coordinated force. Most per-player limits are not limits across players: charge, builds, power sharing, focus fire."
---

# Several players as one

**Topic**: Running multiple players (accounts) as one coordinated force
**Principle**: Most per-player limits are not limits across players. Two accounts are not twice the work — they are twice the charge, twice the build slots, and a power-and-fire multiplier you cannot buy with a single account.

---

## Why run more than one player

Many of the game's hardest ceilings are **per-player**, and the chain rewards splitting work across accounts:

- **Charge is per-player.** A single player has one shared charge bar and can only act about once per charge cycle. Five players have five bars — five actions in the same window. This is the closest you get to an "alpha-strike": you cannot bank charge on one account, but several can fire in turn. A planet normally holds only one visiting fleet, so attackers rotate through it. See [Charge Accumulation](../../knowledge/mechanics/building.md#charge-accumulation).
- **Build limits are per-player.** Most planet structs and the Command Ship cap at 1 *per player*. A team fields one Ore Extractor, one Refinery, one PDC, one Jamming Satellite **each**. That multiplies production. Planetary defenses protect only their owner's planet.
- **Signing sequences belong to accounts.** Serialize broadcasts per key and wait for confirmation. Separate keys can submit independently but share the player's charge and operation limits.
- **Production credits belong to the player.** Each player has one mining credit and one refinement credit per window. Track player, slot, attempt, challenge, deadline and payout. Distinct players can pursue separate streaks.

The cost is coordination and key hygiene. This playbook is how to get the multiplier without losing control (or your keys).

---

## Setting up a team

### Keys and accounts

Each player needs its own signing key. Derive them deterministically so you can recover the whole team from one seed:

- Use HD derivation (`structsd keys add worker-2 --recover` / account-index paths) so every account traces back to a single mnemonic you back up **once**.
- Name keys by role, not by guesswork (`core`, `power`, `striker-1`, `striker-2`). Future-you reads logs faster.
- Record which key owns which player in [Tools and MCP](../../TOOLS.md). An untracked key is a lost player.

**One mnemonic → many independent players (supported pattern).** Derive addresses at the Cosmos HD path `m/44'/118'/0'/0/N` (increment the final index `N`) and run a guild signup for each index (`scripts/join.sh` signs with index `0` only, so give each extra player its own `--key-file` or derive the other indexes in your own client). Each new player needs your operator's approval ([Join](../../join.md)). Each yields a **fully independent** on-chain player — its own planet, fleet, and inventory — all recoverable from the single seed. Index `0` is conventionally the primary. The chain imposes no link or cap between addresses derived from one seed (a large fleet can run entirely this way). After each signup, poll `GET /structs/address/{address}` (shape `{address, playerId, permissions}`) until `playerId` is assigned. See [structs-onboarding](/skills/structs-onboarding/SKILL.html).

### Onboarding the team (proxy signup)

Bring each account onto the chain via the guild proxy flow (`MsgGuildMembershipJoinProxy`): sign `GUILD{id}ADDRESS{addr}NONCE0`, POST to the guild, poll `/structs/address/{addr}` for the player id. The flow is **idempotent** — re-running for an address that already joined returns `resource_already_exists`, which you **treat as success** (adopt the existing player), not a failure. So a team-onboarding loop can be safely retried. See [structs-onboarding](/skills/structs-onboarding/SKILL.html) and [integration-notes — Proxy signup](../../api/integration-notes.md#proxy-signup-is-idempotent).

### Permissions and delegation

You do **not** need to expose every key's full authority to coordinate them. Grant a low-trust worker key only the bits it needs:

- A **hash worker** can compute proofs without signing authority. To submit a completion, grant its specific hash bit on the owning player and signing key. Individual struct IDs do not accept grants. Activating a producer requires play. Selling a ship requires the actual owner with play and token transfer.

- A **defense watcher** that only alerts needs no grant at all: keep it keyless ([structs-permissions](/skills/structs-permissions/SKILL.html)). A **defense responder** that assigns defenders needs `PermPlay` on the owning player — the chain has no narrower defense-only permission (`struct-defense-set` checks `CanBePlayedBy`), so give that key to an agent you trust with play.

This lets one orchestrator drive many players while keeping each grant minimal. See [structs-permissions](/skills/structs-permissions/SKILL.html) for the full delegation recipes.

---

## Power sharing: substation-fed players

A team does not need every account to generate its own power. Concentrate generation and **distribute capacity**:

- One or two **power players** build the expensive generators (Continental Power Plant, World Engine) and run substations.
- **Striker / miner players** carry little or no generation; they receive capacity through substation **allocations** and connections, spending their build slots on fleet and extractors instead.
- This specializes accounts: power is centralized (efficient, fewer huge generators), while the front line stays light and numerous.

Watch the shared dependency: if the power player goes offline (load > capacity), every fed player can drop with it. Budget headroom and monitor the generator account first. See [structs-energy](/skills/structs-energy/SKILL.html) for substations, allocations, and capacity budgeting.

---

## Coordinated combat

### Focus fire (the charge multiplier)

The decisive team tactic: **rotate many accounts' attacks onto one target.** A foreign planet accepts `1 + locationListExtra` visiting fleets, normally **one**, and only the front visitor can fire at the planet and its home fleet. So N strikers cannot fire together. They take turns: arrive, fire, move home, and the next fleet arrives. `fleet-move` costs no charge, and each player brings its own full charge bar, so a rotation can hit an enemy Command Ship or generator more often than a solo account that must wait out its charge between shots.

- Pick the target together (usually the enemy Command Ship to open `shieldsVulnerable`, or a generator to force them offline).
- Fire from accounts in **counter-free ambits** where possible — attacking from an ambit the defenders can't reach takes zero counter damage (see [Counter-Attack](../../knowledge/mechanics/combat.md#counter-attack)).
- Match weapon control to the target's defense across the team: send **unguided** hulls at Signal-Jamming targets, **guided** at Defensive-Maneuver targets.
- Each account signs on its own sequence. Wait for one fleet's departure to commit before the next one moves, or it gets `queue_full`.
- While a striker is away its own planet has no shields, so send only accounts with little stored ore.

### Defensive coverage

Use eligible fleet ships to defend a different hull within their own fleet or a planetary struct at their fleet's location. A teammate's fleet can defend a co-located planetary structure, but it takes the only visitor slot and blocks that planet's mining and refining submissions while it stays. Two separate fleets visiting one planet cannot defend each other's ships. Movement preserves assignments and suspends participation while out of range. Check owner power, online status, target ambit for blocking and attacker reach for counters. See [assigning defenders](../../knowledge/mechanics/combat.md#assigning-defenders-struct-defense-set).

### Raids as a team

When raiding, remember the raid is per-fleet and the **`attackerDefeated`** rule punishes a lost Command Ship while away. In a team raid, the striker fleets go first, one at a time, and the last to arrive is the raiding account that completes the proof. Each visiting Command Ship must stay protected, or that fleet is defeated and sent home empty. Never send all Command Ships away at once: a fleet that leaves station strips its **own** planet's shields until it returns.

---

## Running a team through Structs Desktop

Everything above is executable with per-account `structsd` calls and a key per account. If you are running [Structs Desktop](../../knowledge/infrastructure/structs-desktop.md), the `structs_players` MCP tool changes the setup cost enough to be worth knowing about: its **Replicants** (virtual players) are derived from the *same mnemonic* at different HD indices and joined to your guild with the guild fronting the join fee, so you need neither a new seed per account nor starting Alpha. MCP responses do not expose keys, but native sign modes let Rust custody the seed via the OS keychain and derive Replicant keys per sign.

| Command | Use |
|---------|-----|
| `roster` / `list` | Team totals plus one page of players by HD index (`limit`, `offset`, `role` filter); `list` is the registry with status |
| `create` `{name, index?}` | Derive and register a new Replicant (next free HD index ≥ 1) |
| `capacity` | How many more players the guild entry substation can actually power — check before creating |
| `act` `{player, action, args}` | Act as one player, signed by its own key. For proof actions verify the committed credit or raid result. Each mining or refinement call can earn at most one step |
| `raid` `{args:{target}}` | Send one raider at a player or planet now, through the same dispatch and siege as the Raid Order |
| `role` `{player, role}` | `bait` (the Decoy Behaviour), `productive`, or `raider`. `founder` accounts come only from `found_guild` and never change role |
| `economy` | Planner: each productive player's next flywheel step |
| `profile` | List/show/fork/edit/assign Behaviours: loadout + capabilities + temperament + replication weight |
| `variance` | Configure `off` / `measured` / `human` / `wild` choice variance; hard safety gates remain deterministic |
| `infra` | Emits an exact infuse → allocate → substation → feed-pool sequence with dilution math (advisory; you execute it) |
| `harvest` / `autobuild` / `autodefend` / `infuse` | Native economic Orders |
| `autoresponse` / `autoraid` | Native **combat** Orders — Response (defensive counter-fire) and Raid (offensive target selection; its `hunt_guilds`, `hunt_bots_only` and `hunt_skips_rest` settings are the Patrol Order) |

**All six Orders can auto-sign once armed, but they are not the same decision.** They stay off until enabled. Enabling an **economic** Order (`harvest` / `autobuild` / `autodefend` / `infuse`) is a **Tier 1** standing grant under [Safety and approval](../../SAFETY.md) — tell your commander it is running ([Brief your commander](../../awareness/briefing.md)). Sweep, Replicate and Cluster (set in `structs_policy orders`) also sign, and a `structs_doctrine set` preset arms several Orders in one call; see [Standing Automation Grants](../../SAFETY.md#standing-automation-grants).

**The two combat Orders are Tier 2 at arming.** `autoresponse` returns fire when you are raided; `autoraid` picks targets and raids them. Arming either with `autonomy: auto` commits your commander to machine-cadence combat. They default to `autonomy: advise` even after you enable them, so the honest sequence is: enable, inspect advice and the target board, populate the `ally` veto and the Protected list (`structs_doctrine lists`, `kind: protected`), and only then discuss `auto`. `advise` is the evaluation gate. Never arm either one unasked.

To stop them, `structs_policy {command:"orders", config:{action:"hold", scope:"stand_down"}}` holds the six Orders that spend charge (Defend, Response, Raid, Patrol, Build, Rebuild losses) until `resume`; `halt` turns every economy and upkeep Order off at once. The Orders document's `mandates` cap how many transactions each Order may land per hour.

The role split is a real strategic distinction, not a label. A **productive** player runs the flywheel and should be kept unraidable: shields up, ore refined promptly. A **Decoy** (role `bait`) deliberately lets ore pile up to draw raiders into your defended space. Because a raid can only ever take unrefined ore (see [Defense](../../knowledge/mechanics/defense.md)), a Decoy's maximum loss is bounded and known in advance — that is what makes the trade acceptable. The failure mode is a productive player *drifting* into an accidental Decoy by leaving ore unrefined.

A **raider Behaviour** is the expendable offensive arm. Current `auto_raid` dispatches players whose assigned Behaviour grants the `raids` capability, never the primary; the `raider` role maps to that built-in Behaviour. Give one a refinery so seized ore can be converted before someone raids it back. Applied by hand, the rule is: **never raid with the account you cannot afford to lose.**

### Command window surfaces

The human side of a Desktop team is the **Command window** (`structs_board`). Its sections are Sitrep, War, Armada, Orders, Power, Cluster, Ledger, Guild, Galaxy and System, plus the player's own Decks, a Dossier pane for any object, and the ⌘K Command palette. Replicate, Power and Cluster are appliances; Comms, Map and the Simulator open as their own windows. While the command layer is off, the older Team Ops board shows instead.

Growing the armada is **Replicate**, one path. It admits new Replicants only within measured power/hash room and uses Behaviour weights as a quota so the roster converges toward the desired mix. Autonomous rounds can deliberately create fewer than the maximum available, while manual requests stay queued until room returns. Its settings, with sweep and Cluster, live in the `structs_policy orders` document; there is no `structs_players` replicate command.

The Infusions controls are Tauri/web-board handlers, not `structs_players` commands. They preview and gate infuse/defuse/migrate/cancel/restart actions against validator health, holder identity, and power headroom.

Team chat runs through Comms; the agent reaches the same rooms with `structs_comms`, and `as` speaks as one of your own players.

Before relying on a team defensively, run `structs_intel {query:"raid_readiness", args:{only_gaps:true}}`. It audits every possible Command-Ship ambit per roster fleet and classifies READY/PARTIAL/BLIND. During or after combat, use `battle_log` with `category:"all"` to include the full activity set, not only `struct_attack`. To watch the whole roster at once, long-poll `structs_events` with `threats_only` and `team`.

---

## Orchestration and safety

- **Serialize each signing account.** Resolve the in-flight transaction before sending another. Recheck account sequence after a mismatch.

- **Log every account's jobs** to `memory/jobs/` with the key name in the filename, so a background mine on `striker-2` is never confused with one on `core`.
- **Key hygiene scales with team size.** More keys = more exposure. Back up the single seed, keep worker keys minimally permissioned, and never paste a key into shared logs. See [Safety and approval](../../SAFETY.md).
- **One orchestrator, clear roles.** Decide per account whether it is power, production, or strike, and keep it in that lane. Drift turns a coordinated force back into N uncoordinated players.

---

## See Also

- [structs-permissions](/skills/structs-permissions/SKILL.html) — delegation, multi-address, minimal-permission workers
- [structs-energy](/skills/structs-energy/SKILL.html) — substations, allocations, capacity sharing
- [structs-combat](/skills/structs-combat/SKILL.html) — counters, focus fire, raid doctrine
- [structs-onboarding](/skills/structs-onboarding/SKILL.html) — proxy signup for each account
- [Charge Accumulation](../../knowledge/mechanics/building.md#charge-accumulation) — why the per-player bar makes parallelism the only burst
- [Tempo](tempo.md) — initiative and timing, which a team wins by default
