---
title: "Tempo: who sets the pace of the game"
description: The player who sets the pace controls the game. When to speed up, when to slow down, and how parallelism buys initiative.
---

# Tempo

**Topic**: Initiative, pressure, and timing  
**Principle**: The player who sets the pace controls the game. Reactive play loses.

---

## What Is Tempo?

Tempo is the speed and direction of the game. The player ahead on tempo acts; the player behind reacts. Acting first means choosing the engagement, the target, the moment. Reacting means responding to someone else's choices—always at a disadvantage.

---

## Being Ahead vs Behind

**Ahead on tempo**:

- You explore as soon as your planet is empty and your ore is safe
- You raid before they fortify
- You build before they can respond
- You set the terms of engagement

**Behind on tempo**:

- You're always catching up
- Your builds are reactions to threats
- You defend when you'd rather expand
- Others choose when and where to fight

The Entrepreneur and Explorer naturally seek tempo. The Achiever follows a plan that may or may not match the game's pace. The Killer creates tempo through aggression—or loses it by overcommitting.

---

## When to Slow Down

Sometimes the right move is to accumulate, not act.

**Slow down when**:

- You're overextended—consolidate before expanding again
- You lack resources for the next move—build reserves
- The opponent is baiting you—don't take the fight they want
- Depletion is coming—prepare migration, don't waste on attacks
- Allies need time—coordination requires patience

The Speculator understands this: sometimes the best trade is no trade. The Socializer knows that rushing alliances creates weak bonds. Tempo is not always speed.

---

## When to Speed Up

Pressure wins when you have the advantage.

**Speed up when**:

- You're stronger—attack before they catch up
- They're vulnerable—raid before they refine, hit before they fortify
- The window is closing—depletion, guild mobilization, their next build
- You have initiative—use it or lose it

The Killer feels this instinctively. The Entrepreneur builds to create these windows. Strike when the moment is right.

---

## Tempo Through Parallelism

Use each job's own timing rule. A productive session can include several read-only queries and proof computations while you wait for one signed action to commit.

| Job | How to plan it |
| --- | --- |
| Build | Reserve the draw and check `build-work` for each individual struct. Use `firstLegalHeight` and the live target to schedule submission. |
| Raid | Read `raid-work` for the visiting fleet. Recheck the front position, shield exposure and challenge after any change. |
| Mine or refine | The work stays fixed within the active rules. Start early enough to finish before the exclusive window deadline. |
| Sell a ship | Use `fleet-depot-sell-work`. Reference R is eligible for execution from R+1 through R+3,600. Requote the bid before signing. |

A construction job can progress while you solve a production step. A second signer for the same player cannot earn a second mining credit that window. Serialize submissions from each signing account and resolve an uncertain transaction by hash before retrying. See [async operations](../../awareness/async-operations.md).

## Build Orders and Tempo

1. Confirm the home fleet's Command Ship is on station and online. Initiate the extractor and refinery as soon as charge, slots and build draw allow.
2. Both producers finish offline. Activate the extractor when buried ore is present. The refinery requires stored ore. If a mining payout arrives before rollover, use the remaining window for the first refinery step when feasible.
3. Each credited step releases its rig's draw. If power is tight, run the two bookings in sequence within the same window. Extra power can allow both at once. Each operation still has its own daily lock.
4. Protect ore between extraction and refinement. The default extraction payout takes three consecutive steps and refinement takes six. Keep defense and provider expiry in view while waiting for the next window.

See the [early-game schedule](../phases/early-game.md) for an example starting with no stored ore.

---

## The Danger of Reactive Play

Reactive players:

- Build defenses only after being raided
- Scout and plan the next move only after the planet is empty
- Join guilds only when isolated
- Refine only when under attack

By then it's too late. The raider already took the ore. The planet is dry. The guild has no power to spare. The attack is underway.

Break the cycle. Act before you must react.

---

## See Also

- [Early Game](../phases/early-game.md) — Build order and opening tempo
- [Mid Game](../phases/mid-game.md) — Tempo in expansion
- [Under Attack](../situations/under-attack.md) — When to counter-attack (timing)
- [Counter-Strategies](counter-strategies.md) — Tempo as a counter (vs Entrepreneur, Killer)
- [Economy of Force](economy-of-force.md) — Tempo costs resources
