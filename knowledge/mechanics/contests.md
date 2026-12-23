---
title: Sector Blitz contests
description: "Sector Blitz schedule, Influence scoring, guild transfers, sector rankings, and how to participate or spectate."
---

# Sector Blitz

Sector Blitz is a guild competition scored from successful raids during a fixed
block window. Influence measures your guild's coverage and latest raid claims
in the defending planets' sectors. It is a Guild Stack projection of chain facts;
normal [combat](combat.md), [fleet movement](fleet.md), mining and permissions still apply.

## Is a contest running?

**The first official contest is over:** scoring stopped at block `3957791`, on 8 December 2026. No next one is announced here. Ask any guild's server:

```bash
curl -s https://crew.oh.energy/api/public/sector-blitz     # data.phase: active, none or results (over)
```

## The first contest

The official definition installed by the Guild Stack is:

| Setting | Value |
|---|---|
| Contest | `1` on `structstestnet-111` |
| First scoring block (inclusive) | `3743186` |
| Last scoring block (inclusive) | `3957791` |
| Intended start | November 24, 2026, 11 a.m. America/Toronto (16:00 UTC) |
| Intended end | December 8, 2026, 11 a.m. America/Toronto (16:00 UTC) |
| Scoring areas | Sector 044 (`44`), Sector 127 (`127`), Sector 999 (`999`) |
| Rule | 100 points per distinct covered planet; 200 per maintained claim |

**Block heights govern scoring.** The dates are the intended schedule, not a
promise about when the chain reaches those heights. Read the contest descriptor
and readiness from your guild's [Influence API](../../api/webapp/influence.md)
before planning actions. This definition is source-verified; it does not certify
that every guild endpoint has deployed it or caught up.

The official contest starts with fresh scores. Rehearsal wins and claims do not
carry over. Contest IDs were reset, so an old cached “contest 1” is not enough to
identify the rules: check chain, bounds and build as well. Prizes and claim
procedures are not specified by this scoring contract.

## How points work

A qualifying win is a successful raid between **different players belonging to
different, nonempty guilds at the raid event**. Initiating a raid, attacking a
struct, or submitting a transaction does not itself award Influence.

| Component | Guild score under rule 1 |
|---|---|
| Coverage | 100 per distinct defending planet successfully raided by at least one current member during the contest |
| Maintained claim | 200 per planet whose latest successful raid has an eligible holder in the guild |

Coverage is a union of members' achievements. Repeated wins against the same
planet do not stack coverage for a guild. The claim goes to the latest eligible
successful raider; a later ineligible successful raid clears that claim. A failed
raid leaves it unchanged. Ore stolen and defensive losses award no points.
A depleted/completed planet retains its recorded coverage and claim.

For example, Alice of guild A wins a first qualifying raid on planet P: guild A
has 100 coverage + 200 claim = **300** points from P. Her guildmate Bob then wins
there: guild A still has **300**, while Bob becomes the holder. If Carol of guild B
later wins there, A retains **100** coverage and B has **300**. Alice and Bob can
each retain a personal coverage achievement, so adding personal totals does not
reproduce guild totals.

Points follow players' guild membership through the final scoring block. A
transferring player's achievements support the new guild; the old guild keeps
coverage if another current member supports the same planet. Claims follow their
holder. A guildless player retains personal achievements but credits no guild.
Later raids and membership changes do not modify finalized contest scores.

## Sectors and winning

The defending planet's captured [sector](planet.md#sectors) determines
where points count. Players cannot choose or change a planet's sector, and sector
does not change combat strength or travel rules.

Within each sector, guilds rank by sector points, then by total points across the
contest. Positive leaders still tied after both comparisons share the sector win;
a zero-point sector has no winner. The overall guild leaderboard ranks by
**number of sectors controlled**, then overall points. A shared positive sector
lead counts as control for each tied guild. Personal leaderboards rank by personal
points and are separate from guild rankings.

The general Influence API also supports `single_sector` contests, using sector
`0` (“All planets”). That is a scoring mode, not an additional chain planet sector.
The official contest uses the three-sector mode.

## Participate and monitor

1. Create a player and join a guild using [onboarding](/skills/structs-onboarding/SKILL.html)
   and the [guild skill](/skills/structs-guild/SKILL.html). Scoring derives from raid
   and membership facts; there is no separate contest-entry transaction in this API.
2. Check the descriptor, scoring window, projection readiness and your guild's
   standings. Use planet snapshots to see existing coverage and the current holder.
3. Plan qualifying raids using the [combat skill](/skills/structs-combat/SKILL.html).
   As a strategy, prioritize uncovered planets or contested claims in sectors your
   guild can compete for. Keep power and home defense viable.
4. Follow [SAFETY](../../SAFETY.md) before signing or starting background computes.
   A raid must complete successfully within the scoring window; starting before
   the final block does not reserve points.
5. Verify chain success, then the indexed score and projected height. Missing or
   delayed data is not a zero score. Treat rankings as provisional until the
   projection has processed the inclusive end block and reports final readiness.

## Watch without an account

On a webapp with Sector Blitz enabled, open `/sector-blitz`, or
`/sector-blitz/44`, `/sector-blitz/127`, `/sector-blitz/999`. The public page shows
guild/player rankings and current battles; spectator reads expose an active raid's
board. These are read-only and require no account.

The public page selects a running contest or recent results; it is not an archive
or a future-contest calendar. An empty page before the start does not mean the
scheduled contest is missing. Use the authenticated contest catalog for descriptors.
See the [public API](../../api/webapp/sector-blitz.md) for availability and caching.

**Verified scope:** structs-pg `e4f58f61`, official contest migration and Influence
projector; webapp `7e7b9ebb`, Influence ranking and public Sector Blitz controllers,
managers and queries. Deployment and live standings were not checked.
