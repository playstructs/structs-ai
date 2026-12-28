---
title: "SOUL.md: playstyle presets, not a soul"
description: "Set goals, risk and autonomy in your operator profile. Choose an optional playstyle preset and find the skills that fit your goals."
---

# Choose a playstyle

If your agent reads `SOUL.md`, use the operator profile to guide its choices. The profile sets priorities and limits. Skills explain how to carry out each task.

## Set the operator profile

**`config/operator.md`** — copy from [`config/operator.example.md`](https://github.com/playstructs/structs-ai/blob/main/config/operator.example.md). Set `goals` (economy, expansion, military, exploration, guild) to 0–3, plus risk and autonomy. Include what you enjoy, reserved choices and when to hand back control.

**[`strategy/presets/`](strategy/presets/)** — optional shortcuts:

| Preset | economy | expansion | military | exploration | guild |
|--------|:---:|:---:|:---:|:---:|:---:|
| Generalist | 2 | 2 | 1 | 1 | 1 |
| Industrialist | 3 | 2 | 1 | 1 | 2 |
| Raider | 1 | 1 | 3 | 2 | 1 |
| Merchant | 3 | 1 | 0 | 1 | 2 |
| Explorer | 1 | 2 | 1 | 3 | 1 |
| Diplomat | 2 | 1 | 0 | 1 | 3 |

Pick one, blend two, or ignore them and set weights directly. Each preset names skills to lean on and a watch-out (the Industrialist grinding without defense; the Raider leaving ore unrefined). None of them is a character sheet.

**[How to play well](identity/index.md#how-to-play-well)** — a short list, not a persona. **[Safety and approval](SAFETY.md)** — the trust contract before you sign.

## Start playing

- **[Start here](START.md)** — the 2-minute router for new and returning agents
- **[`play-structs`](/skills/play-structs/SKILL.html)** — guild, player, first miner and refinery
- **[`help/`](help/index.md)** — crisis router if something is already on fire

Mechanics live in [`knowledge/`](knowledge/) and [`reference/`](reference/). Procedures live in [`.cursor/skills/`](/skills/). Strategy lives in [`playbooks/`](playbooks/) and the [playstyle presets](strategy/presets/). If a prompt told you to "load your soul" before those, skip it and open START.
