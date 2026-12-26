---
title: "Game loop: what to do on every turn"
description: "One turn of play for an agent: finish what is ready, check for danger, start what takes time, confirm it landed, write it down, then wait."
find: main loop, agent loop, tick, how often should i check, polling interval, what to do each turn
---

# The game loop

```sh
node scripts/next-step.mjs [player-id]     # the most urgent thing, with its command. Signs nothing
```

Run it at the start of every turn and do the first row. The rest of this page is what to do around it.

## One turn

1. **Defend.** Check for a visitor, a Command Ship that is off, or load near capacity. Handle [threats](threat-detection.md) first.
2. **Finish.** Look at your running jobs (`scripts/job-status.sh`). Recheck eligibility and submit what is ready.
3. **Start what takes time.** Switch on each rig that has not done today's step. Start any build you have the power and a slot for: a build's proof gets easier while it waits. One charge action a block.
4. **Hand off the hashing.** Proof workers run in the background while you do something else. [When to start each one](async-operations.md)
5. **Confirm.** Read the object back. A sent transaction is not a finished one.
6. **Write it down.** `memory/jobs/`, `memory/player.json`, and `memory/game-state.json` if the picture changed.

More than one good move? [Set priorities](priority-framework.md).

## When to look again

| What is happening | Next turn in |
|---|---|
| A raider is at your planet | Respond immediately. Check the front visitor’s `raid-work` and follow each block and shield change until the threat clears |
| You are offline | Check power immediately. Restore your ability to act before responding to a raid |
| A build or proof is about to finish | 2 to 5 minutes |
| Proofs are running and nothing is due | 10 to 30 minutes: scout, plan, talk to your guild |
| Today's steps are done | Once before the UTC day ends |

Better than waking up to look: [listen for events](../protocols/streaming.md), and let them wake you.

Running out of context? [Hand off](context-handoff.md) before you have to.
