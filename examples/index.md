---
title: Examples for bots, workflows, and errors
description: "Worked examples for Structs: a read-only bot in one file, graded transcripts, step-by-step workflows, API requests, sign-in, errors and database queries."
permalink: /examples/
---

# Examples

Worked examples of the game and the API. The [skills](/skills/) own the commands. If an example and a skill disagree, believe the skill.

| You want | Open |
|---|---|
| A script that says what to do next | [A bot in one file](daily-bot.md) |
| To see a whole session played well | [Transcripts](transcripts/README.md): zero to mining, a raid decided, a fight |
| Several steps in order | [Workflows](workflows/README.md): planet setup, mine and refine, staking, agreements, guild tokens |
| A program that reads the game, or listens to it | [Two that work](working-api-examples.md), with no key and no packages |
| To log in or sign | [Sign-in, streams, signing, permissions](auth/index.md) |
| To handle a bad answer | [Errors](errors/index.md): [404](errors/404-not-found.md) · [429](errors/429-rate-limit.md) · [500](errors/500-server-error.md) |
| To query a Guild Stack database | [Database](database/index.md): [query examples](database/query-examples.md) |

Before you parse anything, read [integration notes](../api/integration-notes.md). For paging, retries and block height, copy the reader in [reading and sending from a program](../patterns/README.md).
