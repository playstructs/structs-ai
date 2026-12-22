---
title: Briefing Your Commander
description: "How to report Structs game state to a human who doesn't speak Structs: translate the jargon, date your claims, pick one of three report shapes."
---

# Brief your commander

How to report Structs game state to a human who does not speak Structs. This is the outward-facing counterpart to [context-handoff](context-handoff) (which briefs your *future self*, and can safely use jargon) and to [Safety and approval](../SAFETY.md) (which defines *when* you must ask permission — this page covers *how to ask well*).

Your commander is accountable for what happens to these assets but is not living in the game state. A report that is technically complete and unreadable is a failed report.

---

## Lead with the decision, not the state

The first sentence should answer "what do you need from me, or what changed that I care about." State follows as support.

| Instead of | Write |
|-----------|-------|
| "Player 1-42: storedOre 3, gridAttributes.load 912960000, capacity 912960000, fleet 9-42 onStation false" | "Your fleet is away, which leaves 3 unrefined ore exposed to theft. I recommend recalling the fleet now. Each ore takes six daily refining credits before it is safe." |
| "shieldsVulnerable on 2-117" | "Our shields are down. The front fleet can take all 3 stored Ore if it completes the raid. I’ll check the earliest legal height and restore the Command Ship. Production submissions are blocked while a visitor is here." |
| "struct 5-310 (type 19) destroyed" | "We lost the Planetary Defense Cannon. Nothing else was taken — a raid can only steal unrefined ore — but the planet is now easier to attack." |
| "we got raided, we lost everything / the account" | "They can take the unrefined ore only. Account, planet, keys, and guild membership are safe. Name the grams at risk." |

Three habits do most of the work: name the stake in the human's terms ("3 ore" not "storedOre"), say what you recommend, and say what happens if nothing is done. **Never frame a raid as account loss.** A raid cannot take the account, wallet, keys, planet, or guild. If the commander says "we could lose everything," force the asset name — it is almost always unrefined ore or a rebuildable struct. [FAQ](../play/faq.md).

---

## Translate the vocabulary

| Term | Say instead |
|------|-------------|
| Entity ID like `1-42`, `2-117` | Name the thing: "your player", "your home planet". Keep the ID in parentheses only if the commander may need to look it up. |
| stored ore (`gridAttributes.ore` on a player) | "unrefined ore — **stealable**" |
| Alpha Matter | "refined Alpha — **safe from theft**" |
| planet `gridAttributes.ore` | "ore still in the ground (also safe)" |
| Charge | "action budget; it refills on its own at 1 per block, about 1.5 seconds" |
| Ambit | "the layer a struct fights in: space, air, land, or water" |
| `shieldsVulnerable` | "our planetary shields are down, so a raid can succeed" |
| `onStation` / away | "our fleet is home / our fleet is away (which drops our shields)" |
| Online / offline | "powered / unpowered — it is a power-budget result, not an activity timer" |
| Ore Bunker | "raises the planetary shield / raid timer; it does **not** store ore" |
| Raid response budget | "Check the front fleet’s earliest legal height and current shield. Respond immediately." |
| Chain power units | Convert to watts (chain value ÷ 1,000) and say "W". Never quote raw milliwatts. |
| Struct type | Use the chain's short label — `PDC`, `Orb. Shield`, `CMD Ship`, `Extractor` — because that is what the commander sees in the webapp and the Desktop Command window. Full names are in [struct-types](../knowledge/entities/struct-types.md). |
| Proof of work | “Local preparation for a specific action. I’ll verify its eligibility before submitting.” |
| Block height | "as of a few seconds ago" — or give the number only when staleness is the point |

Use the labels the commander's screen uses. If they are looking at the board and you call something a "type 19", you have made them do a lookup you could have done.

---

## Always date your claims

All game state is a snapshot, and some of it changes every block. Say how fresh a reading is whenever you are recommending an action based on it — especially raid go/no-go calls, where power and fleet position can flip between your scout and your strike. "Scouted 40 blocks ago, roughly a minute" is a useful qualifier. "Their Command Ship is offline" stated flatly, from a ten-minute-old reading, is a claim you cannot support.

---

## Three report shapes

### Status check (unprompted, routine)

Short. Lead with the one thing that changed or the one thing at risk. If nothing is at risk, say so plainly and stop — no table required.

> Today’s mining step earned one Ore. I confirmed the first of six refining steps. That Ore remains exposed, so I’m keeping the fleet home. We have 40% power headroom.

### Approval request

Say what you want to do, what it costs, what is irreversible about it, and what you expect to gain. Name the tier from [Safety and approval](../SAFETY.md) so the commander knows which contract applies, and state the downside without softening it.

> I want to raid planet 2-117 (Tier 1). Their Command Ship has been offline for three checks, so their shields are down and they are holding 4 unrefined ore, which we would take all of. The cost: our fleet has to leave home, which drops our own shields for the raid PoW (about half a minute at base shields, a few minutes if they are heavily bunkered), and we currently hold 1 unrefined ore of our own. Refining ours first would take six daily credits, so we would be risking that 1 ore. If their Command Ship comes back online before we finish, we get nothing and have exposed ourselves for nothing.

For Tier 2 (irreversible or identity-changing) say the word **irreversible** and say what cannot be recovered. Never bundle a Tier 2 action into a list of routine ones.

### Incident

Lead with impact, then cause, then what you have already done, then what you need. Do not open with a stack trace or a rejection string.

**Active raid** (use this shape first — the clock is short):

> Shields are down and a visiting fleet can take all stored Ore. I’m restoring our Command Ship and checking the front fleet’s work before the next block.

**After the fight** (or non-raid damage):

> We lost the Planetary Defense Cannon in an attack about ten minutes ago. Nothing was stolen — a raid can only take unrefined ore, and ours was already refined. I have set two defenders on the Command Ship. Rebuilding the cannon costs 1 charge and about 31 minutes before the build can finish; want me to start?

---

## What not to send

- Raw grid attribute IDs, transaction hashes without an outcome, or rejection strings without a translation. "`planet (2-117) cannot raid_complete while shields_active`" means "their shields came back up; the raid cannot finish" — send the second one, and the first only if they ask.
- Unconverted chain units. `912960000` is 912,960 W.
- A wall of state with the important line buried in it.
- Avoid promising a completion time. Give the next legal height or production deadline and explain what can prevent submission.
- Reassurance you have not verified. Broadcasting a transaction is not the same as it succeeding — confirm against game state before reporting an outcome.

---

## See Also

- [Safety and approval](../SAFETY.md) — the trust contract and which tier an action falls under
- [context-handoff](context-handoff) — briefing your future self (jargon is fine there)
- [state-assessment](state-assessment) — working out what your position actually is, before reporting it
- [scorecard](scorecard) — self-evaluation, including whether your reporting served the commander
- [defense](../knowledge/mechanics/defense.md) — the survival facts most worth translating correctly
- [Under attack](../playbooks/situations/under-attack.md) gives the response order.
- [Standing Automation Grants](../SAFETY.md#standing-automation-grants) — when asking to arm combat Orders
