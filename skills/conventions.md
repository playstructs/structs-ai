---
description: "The boilerplate every skill assumes: transaction flags, the entity-ID rule, the per-player charge bar, and proof-of-work policy. Read this once."
---

# Structs Skill Conventions

The rules every skill assumes you know. Read this once.

---

## Transaction flags (TX_FLAGS)

Signed examples use two flag bundles. Local `--proof-only` workers require neither.

- **`TX_FLAGS`** (interactive — the default): `--from [key-name] --gas auto --gas-adjustment 1.5`
  The CLI prints the transaction and prompts you to confirm before signing. This is the safe default for everything.
- **`TX_FLAGS_APPROVED`** (only after commander approval): `TX_FLAGS` **plus `-y`**. The `-y` suppresses the confirmation prompt and signs immediately.

Use `--gas auto` for signed examples and check the simulated amount. Guild creation, reactor restart and vault IBC transfers take paid gas. Confirm the fee separately from the vault spend.

### The `-y` rule

`-y` suppresses the confirmation prompt. Use it only for an approved action, including an unattended compute that can sign later. In the Approval Block, identify the action, signer, target, expected effects and deadline. See [SAFETY.md](https://structs.ai/SAFETY). Use `--proof-only` on a work helper to print a result for separate review without a broadcast.

---

## Choosing your interface (capability-aware)

Skills describe **what** to do; your environment decides **how**. Run `scripts/preflight.sh`
once per session to detect what's available (it writes `config/environment.json`). Then:

| Task | Best if available | Complete fallback |
|------|-------------------|-------------------|
| Read state / execute a supported action | **Structs Desktop MCP** (`structs_action`, `structs_intel`, `structs_hash`) | `structsd` CLI (`tx`/`query`) |
| Real-time threat/event response | **GRASS** / `structs_events` | poll with `structsd query` |
| Galaxy-scale / low-latency intel | **Guild Stack** (PostgreSQL) | `structsd query` + [intel skill](/skills/structs-intel/SKILL.html) |
| Build a tool / integrate | webapp/chain **API** | — |

Use the **CLI** for construction, mining, refining, raids and Fleet Depot sales. For actions that
[Structs Desktop](https://structs.ai/knowledge/infrastructure/structs-desktop) supports, its MCP tools
offer preflight checks and a signing bridge. Every skill includes a CLI path. MCP `structs_policy`/`structs_doctrine` map to your operator autonomy in
`config/operator.md`; they never widen autonomy beyond it.

---

## The `--` entity-ID rule

Entity IDs contain dashes (`3-1`, `4-5`, `2-117`). **Always place `--` after all flags and before positional ID arguments:**

```
structsd tx structs struct-activate TX_FLAGS -- 5-10
```

---

## Proof-of-work `-D` policy

Read [work queries](https://structs.ai/api/queries/production) first. Use a tool only when it supports the job's proof version, current challenge and exact limit. The CLI provides the complete production and timed work commands.

| Work | Read | Compute policy |
|------|------|----------------|
| Construction or raid | `build-work` or `raid-work` | `-D` is optional (0–64). Zero starts immediately. A positive value delays computation until the target needs at most four times that many bits. Only an eligible opening can accept a submission. |
| Mining or refining | `production-window`, `production-by-player` and `production` | Activate the built rig with Ore and power. Production rejects `-D`. The work stays fixed and the deadline is exclusive. |
| Fleet Depot sale | `fleet-depot-sell-work` | Check the reference height and expiry. The ship must already exist at the reference block. |

For construction, raids and production, `--proof-only` prints JSON without submitting. Otherwise the worker can submit a completion. For a [ship sale](https://structs.ai/knowledge/mechanics/fleet-depot#sell-one-ship), prepare the proof with `fleet-depot-sell-compute --proof-only -- [struct-id]` and sign the trade separately. Serialize broadcasts from the same key and check each committed result. Keep transaction hashes separate from proof results and from production credit or payout. See [work and permissions](https://structs.ai/knowledge/mechanics/hashing).

---

## Charge is per-player, not per-struct

Charge is a **single shared bar per player**, not a value each struct carries:

```
charge = CurrentBlockHeight - player.lastActionBlock
```

Every charge-consuming action by **any** of your structs (build, activate, attack, move, defense change, stealth) needs charge on this one bar and resets it to 0. It grows by 1 a block (about 1.5 seconds). To know whether an action can fire, query the **player**, not the struct.

Action costs: activate 2, build-initiate 1, trash 1, defense-change 1, Command Ship move 3, primary weapon 3-5, secondary weapon 3-5, stealth activate or deactivate 2. Deactivate (single or batch) costs 0 and works even while offline. Full table: [knowledge/mechanics/building#charge-accumulation](https://structs.ai/knowledge/mechanics/building). So space a burst of actions by the next one's cost. The chain also refuses a second charge action from one player in the same block or transaction.

---

## Your Alpha lives in your vault

Every player (`1-N`) and guild (`0-N`) has a **vault**: a protocol-controlled bank account derived from the owner ID (`structsd query structs vault [owner-id]` → `address`; balances via `structsd query bank balances [address]`). It is not a keyring key and is never a signing address. The rule of thumb: **game income lands in the vault, game spends are paid from the vault, and your signing key pays only native fees.**

- Refined Alpha is deposited in the vault; `playerInventory.rocks` on the player query is the vault's spendable ualpha.
- `reactor-infuse` / `reactor-defuse` / `reactor-cancel-defusion` / `reactor-begin-migration` act on the vault unless `--delegator-address` names a registered key (or `--owner-id` names a guild vault you control).
- `struct-generator-infuse`, `guild-create` (2,000,000 ualpha) and guild rank purchases spend from the vault with no fallback to the key.
- Move funds with `vault-send [owner-id] [recipient-owner-id] [amount]` (vault→vault), `player-send --from-owner-id [player-id] TX_FLAGS -- [vault-address] [your-address] [amount]ualpha` (vault→key), or a plain `bank send` to the vault address (key→vault, paid gas).

More: [vaults](https://structs.ai/knowledge/mechanics/energy#vaults-where-game-alpha-lives).

A Fleet Depot (`12-N`) has a vault too: see the [Fleet Depot guide](https://structs.ai/knowledge/mechanics/fleet-depot).

---

## Query pagination

Every paginated `structsd query structs` endpoint defaults to 100 rows and silently clamps `--limit` to 1000; `--count-total` is silently forced off, so `pagination.total` is always `0`; an `--offset` above 1000 is refused (`pagination offset exceeds maximum; use pagination key`). Walk large collections with `--page-key` from the previous response's `next_key`; do not size loops from `total`.

---

## One transaction at a time per account

The chain tracks a sequence number per account. Submitting two transactions from the **same** account before the first is included causes `account sequence mismatch`. Wait for inclusion and check the result before submitting from that key again. Different accounts can transact in parallel: see [`structs-permissions`](/skills/structs-permissions/SKILL.html).

---

## Scripting `structsd tx` (avoiding silent hangs)

Three things make a script around `structsd` look stuck:

- **Do not capture stderr on a `tx`.** `structsd tx` writes the `Enter keyring passphrase:` prompt to **stderr** and reads the passphrase from stdin. Capturing output with `out=$(structsd tx ... 2>&1)` swallows the prompt, so the command blocks forever on invisible input. Instead, let stderr reach the terminal and capture only stdout (`structsd tx ... >"$tmp"`), or feed the passphrase non-interactively: `printf '%s\n' "$PASS" | structsd tx ...`. For a **batch of many txs**, a `file`/`os` keyring prompts **once per tx** — use `--keyring-backend test` (testnet) or pipe the passphrase, or you will be typing it hundreds of times.
- **Guard command substitution under `set -e`.** With `set -euo pipefail`, `st=$(structsd status ...)` that exits non-zero aborts the whole script **silently** (no error printed). Wrap it: `if st=$(structsd status --node "$NODE" -o json 2>&1); then rc=0; else rc=$?; fi`, merge stderr, and tolerantly extract the JSON (e.g. regex the first `{...}`) since `status` output varies across builds.
- **Never broadcast against a catching-up node.** If `structsd status` reports `sync_info.catching_up=true`, a `--broadcast-mode sync` tx is accepted but **never commits** — the classic "it hangs after broadcast." Check `catching_up=false` before broadcasting, and time out the commit-poll so a lagging node surfaces an error instead of spinning.

See [api/integration-notes.md](https://structs.ai/api/integration-notes) for the data-shape counterparts (including how to read a permission error).

---

## See also

- [SAFETY.md](https://structs.ai/SAFETY) — the trust contract, operation tiers, Approval Block pattern
- [AGENTS.md](https://structs.ai/AGENTS) — Critical Rules (the source of these conventions)
- [awareness/game-loop](https://structs.ai/awareness/game-loop) — when each skill applies
- [knowledge/mechanics/building](https://structs.ai/knowledge/mechanics/building) — PoW and charge ground truth
