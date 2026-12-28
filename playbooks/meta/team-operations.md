---
title: Team operations across multiple players
description: "Run several accounts as one coordinated force. Most per-player limits are not limits across players: charge, builds, power sharing, focus fire."
---

# Several players as one

Start with the [Replicant team drill](/skills/structs-replicants/SKILL.html). Confirm each player's authority and [who owns the next move](/skills/structs-collaboration/SKILL.html) before coordinating actions.

## Why run more than one player

Many of the game's limits are **per player**:

- **Charge.** Five players have five bars, so five actions in the time of one. You cannot save charge on one account, but several can fire in turn.
- **Build limits.** Each player has one Extractor, one Refinery, one cannon and one Jamming Satellite. Planet defenses protect only their owner's planet.
- **Production.** Each player earns one mining and one refining credit per window.
- **Signing.** Two keys can send at the same time. Two keys of the **same** player still share its charge.

The cost is coordination and key safety.

---

## Setting up a team

### Keys and accounts

Each player needs its own key. **One recovery phrase can make them all:** derive addresses at `m/44'/118'/0'/0/N`, one index for each player, and run a guild signup for each. Each is a **fully independent** player, with its own planet, fleet and inventory. Index `0` is usually the main one. The chain does not link them or limit how many.

`scripts/join.sh` signs with index `0` only, so give each extra player its own `--key-file` or derive the other indexes in your own client. Each new player needs your operator's approval ([Join](../../join.md)).

Name keys by role (`core`, `power`, `striker-1`), and record which key owns which player in [Tools and MCP](../../TOOLS.md). An untracked key is a lost player.

### Onboarding the team (proxy signup)

Signup is safe to run again for each address: [how it works](../../api/integration-notes.md#proxy-signup-is-idempotent).

### Permissions and delegation

You do **not** need to expose every key's full authority to coordinate them. Grant a low-trust worker key only the bits it needs:

- A **hash worker** can compute proofs without signing authority. To submit a completion, grant its specific hash bit on the owning player and signing key. Individual struct IDs do not accept grants. Activating a producer requires play. Selling a ship requires the actual owner with play and token transfer.

- A **defense watcher** that only alerts needs no grant at all: keep it keyless ([structs-permissions](/skills/structs-permissions/SKILL.html)). A **defense responder** that assigns defenders needs `PermPlay` on the owning player — the chain has no narrower defense-only permission (`struct-defense-set` checks `CanBePlayedBy`), so give that key to an agent you trust with play.

This lets one orchestrator drive many players while keeping each grant minimal. See [structs-permissions](/skills/structs-permissions/SKILL.html) for the full delegation recipes.

---

## Power sharing: substation-fed players

One or two **power players** build the big generators and run substations. **Strikers and miners** draw from them, and use their build slots for fleet and rigs.

If the power player's supply fails, everyone they feed can go offline too. Keep a margin, and watch that account first. See [structs-energy](/skills/structs-energy/SKILL.html).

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

Everything above works with `structsd` and a key for each account. In [Structs Desktop](../../knowledge/infrastructure/structs-desktop.md), the `structs_players` tool makes the players for you. Its **Replicants** come from the *same recovery phrase*, and the guild pays for them to join, so you need no new phrase and no Alpha. The app keeps the keys and never shows them.

Every command and Order: [Structs Desktop](../../knowledge/infrastructure/structs-desktop.md#structs_players-commands). Run `capacity` before you create players: it says how many more your guild can power. Use the release CLI to mine, refine, build and raid.

**All six Orders can auto-sign once armed, but they are not the same decision.** They stay off until enabled. Enabling an **economic** Order (`harvest` / `autobuild` / `autodefend` / `infuse`) is a **Tier 1** standing grant under [Safety and approval](../../SAFETY.md) — tell your commander it is running ([Brief your commander](../../awareness/briefing.md)). Sweep, Replicate and Cluster (set in `structs_policy orders`) also sign, and a `structs_doctrine set` preset arms several Orders in one call; see [Standing Automation Grants](../../SAFETY.md#standing-automation-grants).

**The two combat Orders are Tier 2 at arming.** `autoresponse` returns fire when you are raided; `autoraid` picks targets and raids them. Arming either with `autonomy: auto` commits your commander to machine-cadence combat. They default to `autonomy: advise` even after you enable them, so the honest sequence is: enable, inspect advice and the target board, populate the `ally` veto and the Protected list (`structs_doctrine lists`, `kind: protected`), and only then discuss `auto`. `advise` is the evaluation gate. Never arm either one unasked.

To stop them, `structs_policy {command:"orders", config:{action:"hold", scope:"stand_down"}}` holds the six Orders that spend charge (Defend, Response, Raid, Patrol, Build, Rebuild losses) until `resume`. `halt` holds **every** Order, combat included. The Orders document's `mandates` cap how many transactions each Order may land per hour.

**Productive** players keep their shields up and refine at once. A **Decoy** (role `bait`) lets ore pile up to draw raiders into your defended space. A raid takes only unrefined ore, so its largest loss is known in advance. The mistake to avoid is a productive player who becomes a Decoy by accident, by leaving ore unrefined.

A **raider** is the one you can lose. The Raid Order sends only players whose Behaviour allows raids, never your main one. Give it a refinery, so seized ore is safe quickly. **Never raid with the account you cannot afford to lose.**

Before you rely on a team for defense, run `structs_intel {query:"raid_readiness", args:{only_gaps:true}}`.

---

## Orchestration and safety

- **One transaction at a time for each key.**
- **Log every job** in `memory/jobs/`, with the key name in the filename.
- **Key hygiene scales with team size.** More keys = more exposure. Back up the single seed, keep worker keys minimally permissioned, and never paste a key into shared logs. See [Safety and approval](../../SAFETY.md).
- **Give each account one job:** power, production or strike.

## See also

[Permissions](/skills/structs-permissions/SKILL.html) · [Energy](/skills/structs-energy/SKILL.html) · [Combat](/skills/structs-combat/SKILL.html)
