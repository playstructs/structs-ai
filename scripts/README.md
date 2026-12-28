# Agent Script Toolkit

Small, **read-only** helpers that turn multi-step queries into one-line decisions. None of these sign or submit transactions, except [`join.sh`](https://github.com/playstructs/structs-ai/blob/main/scripts/join.sh) with `--yes`, which creates a player. Signing stays with the agent under [Safety and approval](../SAFETY.md). They wrap the same `structsd query structs` commands the skills document, so you can always fall back to the raw CLI.

## Requirements

- [`structsd`](/skills/structsd-install/SKILL.html) on PATH (queries need no key)
- [`jq`](https://jqlang.github.io/jq/) for the shell scripts
- Python 3 for `assess.sh` and `power-budget.sh` (standard library only)
- Node 22+ for `watch-defense.mjs`, which uses [`lib/grass.mjs`](https://github.com/playstructs/structs-ai/blob/main/scripts/lib/grass.mjs) and no packages

Common env vars: `STRUCTSD` (binary), `STRUCTS_NODE` (RPC endpoint), `STRUCTS_PLAYER` (default player id). Assessment and power-budget helpers also accept `STRUCTS_CHAIN_ID` to require a specific network.

## Scripts

| Script | Purpose | Usage |
|--------|---------|-------|
| [`join.sh`](https://github.com/playstructs/structs-ai/blob/main/scripts/join.sh) | Create a free player ([guide](../join.md)). Without `--yes` it only prints the plan. Needs Node 18+, not `structsd` | `scripts/join.sh` · `scripts/join.sh --yes` · `scripts/join.sh --list-guilds` |
| [`next-step.mjs`](https://github.com/playstructs/structs-ai/blob/main/scripts/next-step.mjs) | What to do now, most urgent first, each with its command and page. Needs only Node 18+: no `structsd`, no key ([how it decides](../examples/daily-bot.md)) | `node scripts/next-step.mjs 1-42 [--json]` |
| [`assess.sh`](https://github.com/playstructs/structs-ai/blob/main/scripts/assess.sh) | One-height snapshot: stored and usable power margins, unrefined ore, charge, planet ore, fleet status | `scripts/assess.sh 1-42` |
| [`power-budget.sh`](https://github.com/playstructs/structs-ai/blob/main/scripts/power-budget.sh) | Exact usable capacity and load and a prospective passive-draw comparison | `scripts/power-budget.sh 1-42 --type 14` |
| [`scout.sh`](https://github.com/playstructs/structs-ai/blob/main/scripts/scout.sh) | Raid scouting with stored ore, guards and separate visitor entry checks | `scripts/scout.sh 2-117 [--raw]` |
| [`open-planets.mjs`](https://github.com/playstructs/structs-ai/blob/main/scripts/open-planets.mjs) | Exposed planets with stored ore, unvisited first. The JSON `open` list is for scouting. Check `raid-work` after moving. Needs Node 18+ | `node scripts/open-planets.mjs 1-42 [--quick] [--json]` |
| [`check-name.mjs`](https://github.com/playstructs/structs-ai/blob/main/scripts/check-name.mjs) | Would the chain take this name, picture or avatar recipe? Needs only Node 18+ | `node scripts/check-name.mjs player "Andromeda7"` |
| [`job-status.sh`](https://github.com/playstructs/structs-ai/blob/main/scripts/job-status.sh) | Summarize background PoW jobs in `memory/jobs/` (running / exited / unknown). Verify outcomes on chain | `scripts/job-status.sh` (run from repo root) |
| [`watch-defense.mjs`](https://github.com/playstructs/structs-ai/blob/main/scripts/watch-defense.mjs) | Live GRASS alerts: raids against you, attacks, Command Ship going offline | `node scripts/watch-defense.mjs 'structs.planet.2-117.*'` |
| [`listen.py`](https://github.com/playstructs/structs-ai/blob/main/scripts/listen.py) | Any live event, one JSON object a line. Waits for one kind and exits. Needs only Python 3.8+ | `python3 scripts/listen.py "structs.planet.2-117.>" --category raid_status --count 1` |
| [`check-drift.sh`](https://github.com/playstructs/structs-ai/blob/main/scripts/check-drift.sh) | Flag documented game constants that drift from the live chain / source | `scripts/check-drift.sh` |
| [`export-skills.py`](https://github.com/playstructs/structs-ai/blob/main/scripts/export-skills.py) | Export portable skills with minimal frontmatter into a new directory. Shared helpers still run in the checkout | `python3 scripts/export-skills.py ../structs-skills` |
| [`generate-llms-full.sh`](https://github.com/playstructs/structs-ai/blob/main/scripts/generate-llms-full.sh) | Regenerate `llms-full.txt` / `llms-core.txt` from canonical docs | `scripts/generate-llms-full.sh` |

## Caveats

- Assessment and power-budget queries use the same configured node and explicit height. Status before and after the reads must agree on chain identity and must not move backwards. The helpers trust the CLI and node; they do not perform light-client verification. Each CLI read has a 15-second deadline.
- Individual numeric fields are validated as exact uint64 values. Totals can exceed uint64 and stored margins can be negative without wrapping. Only omitted protobuf primitive fields in a valid response receive zero defaults. Missing entities, malformed responses, failed/pruned reads and invalid values refuse the whole assessment with a nonzero exit; they never produce a partial positive verdict.
- The usable margin uses `owner-reactor-diversity` at the snapshot height. It includes the eligible bonus once. A positive stored margin alone can overstate headroom during supply repairs. Verify the actual action separately. `--type` compares passive draw; it does not reserve build draw or account for target permissions.

- Field names follow `structsd query structs ... -o json`. If a build renames a field, use `--raw` (where available) or the raw CLI to see the truth, then adjust the `jq` filters.
- An exposed target in `scout.sh` can have a full visitor queue. Recheck before departure. After arrival use `raid-work` for your fleet. A scout report grants no authority to move or attack.
- These scripts are deliberately dependency-light and easy to read. Fork them per playstyle.

Run deterministic helper checks without a node or key: `python3 scripts/ci/test-assessment.py`. Test the join flow against a mock guild with `node --test scripts/ci/test-join.mjs`, and the name rules with `node --test scripts/ci/test-check-name.mjs`. Test the two listeners against a fake stream with `node --test scripts/ci/test-grass.mjs` and `python3 scripts/ci/test-listen.py`.
