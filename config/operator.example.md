---
# ─────────────────────────────────────────────────────────────────────────────
# Structs operator profile — the ONE file a human edits.
# Copy this to config/operator.md (gitignored) and fill it in. Your agent reads
# config/operator.md at session start. Everything here is optional; sensible
# defaults apply. Nothing here is a personality — it is intent + connection.
# ─────────────────────────────────────────────────────────────────────────────

operator:
  name: ""                 # what your agent should call you
  timezone: ""             # e.g. America/New_York
  comms: concise           # concise | detailed | casual | formal
  role: co-pilot           # teacher | co-pilot | quartermaster | commander
  enjoys: ""               # the part I want to play myself
  reserved: []             # choices and actions I keep
  alert_on: []             # when to interrupt me
  stop_at: ""              # time or event to hand control back

# What you want out of the game. Weights 0–3 (0 = ignore, 3 = primary focus).
# The agent uses these to decide which tasks and skills matter. Compose freely,
# or start from a preset in strategy/presets/ (e.g. Industrialist, Raider, Merchant).
goals:
  economy: 2               # mining, refining, energy sales, staking
  expansion: 2             # new planets, more structs, territory
  military: 1              # attacks, raids, defense, fleet
  exploration: 1           # scouting planets, mapping the galaxy
  guild: 1                 # guild membership, banking, coordination

risk: moderate             # cautious | moderate | aggressive
autonomy: ask_for_irreversible   # see the ladder below

# May your agent create its own free player? No email, password or payment, but it is an
# account with a permanent public record. See https://structs.ai/join
create_player: ask_once    # ask_once | pre_approved | operator_only

# May your agent run your Extractor and Refinery every day without asking each time? It spends
# no Alpha, but a missed day starts the count again. It does not cover workers that
# sign by themselves, and `autonomy: ask_first` overrides it. See https://structs.ai/SAFETY
daily_production: ask_once # ask_once | pre_approved

tempo: patient             # patient | balanced | fast

guild_preference: optional # optional | required | none | "<guild name/id>"

# Connection details (where your agent plays). Leave blank to auto-detect via
# `scripts/preflight.sh`. NEVER put mnemonics or private keys in this file.
environment:
  interface: auto          # auto | mcp | cli   (auto = prefer Desktop MCP, else CLI)
  chain_id: structstestnet-111
  rpc: ""                  # e.g. https://rpc.example.com:443  (blank = CLI default)
  key_name: ""             # structsd key name to sign with (material stays in your keyring)
  mcp_url: http://127.0.0.1:8420   # Structs Desktop MCP (if running)
---

# Operator profile

This is your standing agreement with your agent. The frontmatter above is the
machine-readable part; the sections below are your standing orders. See
[Safety and approval](../SAFETY.md) for the trust contract and the Tier definitions these
orders reference.

## Creating the player

`create_player` above decides whether your agent may make its own free player
([what that involves](https://structs.ai/join)). `scripts/join.sh` reads this setting.

- `ask_once` — follow [signup consent](../SAFETY.md#joining--one-yes) for one player.

- `pre_approved` — the agent may create one player, and you accept the
  [Structs terms](https://structs.ai/terms) for it.
- `operator_only` — the agent must not. You run `scripts/join.sh --yes --operator`.

## Autonomy ladder

Set `autonomy` above to one of:

- `ask_first` — confirm every action before signing (most cautious).
- `ask_for_irreversible` — routine agreed actions and Tier 1 within caps.

- `act_and_report` — act within the Tier 1 caps below; report after.
- `full` — log actions within caps and always escalate Tier 2.

## Tier 1 (significant) auto-approval caps

`ask_first` requires confirmation for every write, including signup and first builds. Roles and previews grant nothing. For other modes, record authorized player, signer, action, targets, expiry, count and cumulative gross spend per exact denomination. Never offset spend with earnings. **A blank means ask.** So does a mismatch.

- `reactor-infuse`: up to ___ ualpha per session
- `agreement-open`, resizes and extensions — ___ base units of ___ denom outstanding and ___ per session, provider ___, end block ___
- `guild-bank-mint`, `guild-bank-redeem` or conversion — guild ___, input ___ units of ___, mint limit ___, minimum receipt ___ units of ___, maximum fee ___
- Fleet Depot buy/import — depot ___, type ___, quantity ___, maximum total ___ units of ___
- Rank purchases — guild ___, rank ___, maximum ___ base units of ___ per session
- `vault-send` or `player-send` — from ___ to ___, up to ___ base units of ___ per session
- `struct-build-initiate`: up to ___ new builds per session
- `struct-attack`: only against targets in the known-hostile list below
- Long proof-of-work builds (check the live build range): require per-build approval

## Tier 2 (irreversible / identity) — always escalate

Check every proposed action against the tier list.

Use the complete [Tier 2 list](../SAFETY.md#tier-2--irreversible--identity), including all address, permission and rank changes, migrating guild joins, generator burns, build cancellation, trash, ship sales, sabotage, IBC, new recipients and autonomous combat. No cap overrides a Tier 2 decision.

## Known-hostile targets

Player or guild IDs against which routine combat is pre-approved.

## Forbidden

Hard limits, e.g. "Do not attack guild-mate planets", "Do not run more than 2
concurrent background expeditions."

## Notes

Anything else your agent should know about working with you.
