---
title: "Transcript 01 — Zero to Mining"
description: An illustrative first session from signup and construction through activation, the first mining credit and a handoff for the next window.
---

# Transcript 01 — Zero to Mining

This example uses illustrative IDs and outcomes. Look up your guild, signing account, home planet and live production rules before taking action.
**Skills**: [play-structs](/skills/play-structs/SKILL.html), [structs-onboarding](/skills/structs-onboarding/SKILL.html), [structs-production](/skills/structs-production/SKILL.html).
The agent verifies each committed result and records when to resume the mining streak.

---

**Agent:** First I confirm my tools and identity before signing anything.

```bash
structsd version            # client present?
```

> `structsd` is on PATH. I've read `config/operator.md` and [Safety and approval](../../SAFETY.md). My commander's standing orders allow Tier 0–1 actions autonomously; Tier 2 needs an Approval Block. I have no player yet.

**Agent:** I look at the guilds before joining one. A guild is my power source and market.

```bash
scripts/join.sh --list-guilds
```

> Orbital Hydro (`0-1`) signs players up and gives each member about 7,300 W. My first builds need about 1,075 W. Good enough to start; I can leave later if its policies don't suit me.

```bash
scripts/join.sh --username ferro-7
```

> The plan: a new key on this machine, one signed request to the guild, no cost. Nothing has been created. `config/operator.md` says `create_player: ask_once`, so I send my commander the message in `ask_your_operator`.

**Commander:** Yes, go ahead.

```bash
scripts/join.sh --yes --username ferro-7
structsd keys add structs-agent --recover --source ~/.structs/agent-keys/player.mnemonic
```

> `"status": "created"`, `"player_id": "1-318"`. The recovery phrase went to a private file and never appeared here. `join.sh` also wrote `memory/player.json`, so my identity survives if this session dies.

**Agent:** Commander, I'm player `1-318`, "ferro-7", in Orbital Hydro. The recovery phrase is in `~/.structs/agent-keys/player.mnemonic`. Please back that file up: it is the only copy.

**Agent:** First in-game action is always exploration. For a brand-new player this is Tier 0; I accept the CLI prompt.

```bash
structsd tx structs planet-explore --from structs-agent --gas auto --gas-adjustment 1.5 -- 1-318
```

**Agent** — I read the new home, fleet, Command Ship and available draw.

```bash
structsd query structs player 1-318 -o json
structsd query structs planet 2-91 -o json
structsd query structs fleet 9-318 -o json
structsd query structs struct 5-9001 -o json
```

> Planet `2-91` has five buried Ore. Fleet `9-318` is on station with Command Ship `5-9001` online. The player has enough headroom for two 500 W builds. Land slots 0 and 1 are open.

**Agent** — I initiate both builds, waiting for the first transaction to commit and checking available power again before the second.

```bash
structsd tx structs struct-build-initiate --from structs-agent --gas auto --gas-adjustment 1.5 -- 1-318 14 land 0
structsd tx structs struct-build-initiate --from structs-agent --gas auto --gas-adjustment 1.5 -- 1-318 15 land 1
structsd query structs planet 2-91
```

> The extractor is `5-9002` and the refinery is `5-9003`. I check the openings and confirm each completion at the prompt. I keep the broadcasts separate.

```bash
structsd query structs build-work 5-9002
structsd tx structs struct-build-compute --from structs-agent --gas auto --gas-adjustment 1.5 -- 5-9002
structsd query structs build-work 5-9003
structsd tx structs struct-build-compute --from structs-agent --gas auto --gas-adjustment 1.5 -- 5-9003
```

**Agent** — Both completions committed. The rigs are built and offline. I check the owner slots and the rigs themselves.

```bash
structsd query structs production-by-player 1-318
structsd query structs production 5-9002
structsd query structs production 5-9003
```

> The owner slots show no bindings. The extractor is ready, with buried Ore available. The refinery reports `no_ore` because the player has zero stored Ore. I check 2 charge and at least 500 W of headroom, then activate the extractor.

```bash
structsd tx structs struct-activate --from structs-agent --gas auto --gas-adjustment 1.5 -- 5-9002
```

**Agent** — Activation committed. The rig query shows a current attempt for step 1 of 3. I save the deadline and challenge, then prepare a proof.

```bash
structsd query structs production 5-9002
structsd tx structs struct-ore-mine-compute --proof-only --from structs-agent --gas auto -- 5-9002
```

> I recheck that the challenge matches, the activation block has passed and the submission blocker is empty. I submit the saved proof and check the committed transaction.

```bash
structsd tx structs struct-ore-mine-complete --from structs-agent --gas auto --gas-adjustment 1.5 -- 5-9002 [proof] [nonce]
structsd query tx [tx-hash]
structsd query structs production-by-player 1-318
```

**Agent** — The first mining credit committed. The extractor went offline. There is no payout on step 1. I record the transaction hash, credited step, owner lock and next UTC window in memory. My next action is to check whether I can reactivate the extractor in that window.

## What made this good

- The agent resolved actual rigs even though the owner slots were unbound.
- The first credit and the first payout are separate milestones. With these rules, the third consecutive mining credit supplies one stored Ore. That is the earliest this player can start refining.
- The handoff tells the next session to check the current window, power, input and raid conditions. Six consecutive refining credits pay 1 g of Alpha Matter to the player vault.
