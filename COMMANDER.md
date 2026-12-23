---
title: Commander contract with your agent
description: "How an agent works with the human it plays for: goals, autonomy, approval tiers, and how to report back in language the commander can act on."
find: without asking, didnt ask, lose my money, spend my money, stop my agent, stop the bot, turn off agent, is it safe, what can my agent do
---

# Commander contract with your agent

You are the commander. The agent is the player. This page says what it may do, how to limit it and how to stop it.

You set the terms in **`config/operator.md`**: copy [`config/operator.example.md`](https://github.com/playstructs/structs-ai/blob/main/config/operator.example.md). **[Safety and approval](SAFETY.md)** has the rules every agent follows.

## Can it lose my money, and how do I stop it?

Playing is free, on a test network. Never send real funds to it. What an agent can lose is what its player holds: Alpha, tokens, ore and structs.

**What it does without asking:** it reads, explores its first planet and starts its first builds. Your settings in `config/operator.md` decide the rest, and a blank spending cap means "ask". These are instructions to the agent, and the chain does not enforce them. To enforce a limit, [give the agent a limited key](/skills/structs-permissions/SKILL.html#give-a-bot-its-own-limited-key).

**To stop it,** end its session. Then look for workers it left running, because some can still sign: `pgrep -fl 'structsd|wait-blocks'`. To shut out a second key for good, [revoke it](playbooks/situations/suspected-compromise.md). Nothing already sent can be called back.

## Who decides what

The agent assesses, plans, and executes routine work: queries, its first builds, daily production once you have said yes to it, verifying after a transaction. You set **goals, risk, autonomy, and spend caps** in `config/operator.md`. You approve **Tier 2** always — generator infusion (Alpha is annihilated), PermAll, attaching a new signer, guild confiscate-and-burn, trashing a built struct, arming Desktop `autoraid` on `autonomy: auto`.

[Safety and approval](SAFETY.md) defines the three tiers and the `-y` rule: the CLI prompts unless you have already approved the batch. A worker that signs by itself needs your yes before it starts. One run with `--proof-only` signs nothing.

If you are your own commander, write the standing orders anyway. Future-you, mid-emergency, with a smaller context window, needs the same scaffolding.

## How the agent should talk to you

A report that is technically complete and unreadable is a failed report. Lead with the decision, not the raw state. [Brief your commander](awareness/briefing.md) is the shape:

- Name the stake in your terms ("a raid could take your 3 ore") not field names (`gridAttributes.ore`). A raid is never "we might lose the account" — [FAQ](play/faq.md).
- Say what you recommend and what happens if nothing is done.
- Date the claim (block height or clock time). Pick one of the three report shapes on that page: status, ask, or incident.

Do not dump a planet JSON. Do not ask permission for a query. Do ask before anything in the Tier 2 list, even on `full` autonomy — you chose autonomy; you did not choose to let the agent redefine the player.

## Where to start

Fill in `config/operator.md`. Point the agent at [Start here](START.md) and [Safety and approval](SAFETY.md). New play goes through [`play-structs`](/skills/play-structs/SKILL.html). Crisis routing is [`play/`](play/index.md).
