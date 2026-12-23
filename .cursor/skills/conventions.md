---
description: "The boilerplate every skill assumes: transaction flags, the entity-ID rule, the per-player charge bar, and proof-of-work policy. Read this once."
---

# Structs Skill Conventions

**The single source for the boilerplate every skill depends on.** Skills point here instead of repeating these rules. Read this once; the gameplay skills assume you know it.

This is not a gameplay skill — it has no `SKILL.md` and is not invoked directly. It is the shared reference the other skills link to.

---

## Transaction flags (TX_FLAGS)

On a v0.23.0 network there is no `--proof-only` and none of the work queries: see [what differs](/reference/commands/#versions).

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

Rules of thumb: on a v0.24.0 network, use the **CLI** to build, mine, refine and raid until Structs Desktop
[has an update for it](https://structs.ai/knowledge/infrastructure/structs-desktop). Otherwise prefer **MCP** when it's connected (it adds preflight checks, GPU hashing,
and a signing bridge that never exposes keys); otherwise use the **CLI** — every skill keeps
a full CLI path. MCP `structs_policy`/`structs_doctrine` map to your operator autonomy in
`config/operator.md`; they never widen autonomy beyond it. The
CLI commands shown throughout the skills are always the ground-truth fallback.

---

## The `--` entity-ID rule

Entity IDs contain dashes (`3-1`, `4-5`, `2-117`). The CLI parser treats a leading dash as a flag prefix, so unprotected IDs cause parse errors. **Always place `--` after all flags and before positional ID arguments:**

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

For these four helpers, `--proof-only` prints JSON without submitting. Otherwise a compute command can submit a completion. Serialize broadcasts from the same key and check each committed result. Keep transaction hashes separate from proof results and from production credit or payout. See [work and permissions](https://structs.ai/knowledge/mechanics/hashing).

---

## Charge is per-player, not per-struct

Charge is a **single shared bar per player**, not a value each struct carries:

```
charge = CurrentBlockHeight - player.lastActionBlock
```

Every charge-consuming action by **any** of your structs (build, activate, attack, move, defense change, stealth) requires charge on this one bar and resets it to 0 (charge is not a pool you spend down: it is simply blocks since your last charge action). It regenerates at 1 per block (about 1.5 seconds) whenever you are idle. To know whether an action can fire, query the **player**, not the struct.

Action costs: activate 2, build-initiate 1, trash 1, defense-change 1, Command Ship move 3, primary weapon 3-5, secondary weapon 3-5, stealth activate or deactivate 2. Deactivate (single or batch) costs 0 and works even while offline. Full table: [knowledge/mechanics/building#charge-accumulation](https://structs.ai/knowledge/mechanics/building). The practical constraint is **chaining**: each action resets the bar, so a burst of actions (activating several structs, repeated attacks) must be spaced by the next action's cost. The ante additionally refuses a second charge-consuming message from the same player in one block, and two charge messages in one transaction, so even 1-charge actions (build-initiate, trash) go one per block.

---

## Your Alpha lives in your vault

Every player (`1-N`) and guild (`0-N`) has a **vault**: a protocol-controlled bank account derived from the owner ID (`structsd query structs vault [owner-id]` → `address`; balances via `structsd query bank balances [address]`). It is not a keyring key and is never a signing address. The rule of thumb: **game income lands in the vault, game spends are paid from the vault, and your signing key pays only native fees.**

- Refined Alpha is deposited in the vault; `playerInventory.rocks` on the player query is the vault's spendable ualpha.
- `reactor-infuse` / `reactor-defuse` / `reactor-cancel-defusion` / `reactor-begin-migration` act on the vault unless `--delegator-address` names a registered key (or `--owner-id` names a guild vault you control).
- `struct-generator-infuse`, `guild-create` (2,000,000 ualpha) and guild rank purchases spend from the vault with no fallback to the key.
- Move funds with `vault-send [owner-id] [recipient-owner-id] [amount]` (vault→vault), `player-send -- [from-address] [to-address] [amount]` (vault→key or key→vault), or a plain `bank send` to the vault address (key→vault, paid gas).

Canonical explainer: [knowledge/mechanics/energy#vaults](https://structs.ai/knowledge/mechanics/energy). Skills say "from the vault" and assume this section.

---

A Fleet Depot (`12-N`) has its own vault. Verify custody, trade denomination, inventory and the recipient through the [Fleet Depot guide](https://structs.ai/knowledge/mechanics/fleet-depot). A type tracks stock. Only a deployed hull has a struct ID.

## Query pagination

Every paginated `structsd query structs` endpoint defaults to 100 rows and silently clamps `--limit` to 1000; `--count-total` is silently forced off, so `pagination.total` is always `0`; an `--offset` above 1000 is refused (`pagination offset exceeds maximum; use pagination key`). Walk large collections with `--page-key` from the previous response's `next_key`; do not size loops from `total`.

---

## One transaction at a time per account

The chain tracks a sequence number per account. Submitting two transactions from the **same** account before the first is included causes `account sequence mismatch`. Wait for inclusion and check the result before submitting from that key again. Different accounts can transact in parallel — this is the basis of multi-agent and delegation play (see [`structs-permissions`](/skills/structs-permissions/SKILL.html)).

---

## Scripting `structsd tx` (avoiding silent hangs)

When you wrap `structsd` in a shell script (batch migrations, loops, background jobs), three things make a run look "stuck" or "do nothing." All three have bitten real runs:

- **Do not capture stderr on a `tx`.** `structsd tx` writes the `Enter keyring passphrase:` prompt to **stderr** and reads the passphrase from stdin. Capturing output with `out=$(structsd tx ... 2>&1)` swallows the prompt, so the command blocks forever on invisible input. Instead, let stderr reach the terminal and capture only stdout (`structsd tx ... >"$tmp"`), or feed the passphrase non-interactively: `printf '%s\n' "$PASS" | structsd tx ...`. For a **batch of many txs**, a `file`/`os` keyring prompts **once per tx** — use `--keyring-backend test` (testnet) or pipe the passphrase, or you will be typing it hundreds of times.
- **Guard command substitution under `set -e`.** With `set -euo pipefail`, `st=$(structsd status ...)` that exits non-zero aborts the whole script **silently** (no error printed). Wrap it: `if st=$(structsd status --node "$NODE" -o json 2>&1); then rc=0; else rc=$?; fi`, merge stderr, and tolerantly extract the JSON (e.g. regex the first `{...}`) since `status` output varies across builds.
- **Never broadcast against a catching-up node.** If `structsd status` reports `sync_info.catching_up=true`, a `--broadcast-mode sync` tx is accepted but **never commits** — the classic "it hangs after broadcast." Check `catching_up=false` before broadcasting, and time out the commit-poll so a lagging node surfaces an error instead of spinning.

See [api/integration-notes.md](https://structs.ai/api/integration-notes) for the data-shape counterparts (including why a permission error always says "administrate").

---

## Skill authoring template

Every gameplay skill follows this shape so agents can navigate any skill the same way:

```
---
name: structs-<domain>
description: <what it does> + explicit "Use when ..." triggers.
level: beginner | core | advanced
domain: <one-or-two words>
---

# Title

**What this is** (3-5 plain sentences a human can read).

## When to use it
Signals/triggers that make this skill apply (wire to awareness/game-loop).

## Decisions
Beginner default(s) + advanced considerations. "Decisions live in" → playbook link(s).

## Procedure
Numbered steps. TX_FLAGS / -- / -D / charge are assumed from conventions.md (one-line pointer, not repeated).

## Commands reference
Table of the CLI commands used.

## Verification
How to confirm the action actually took effect (broadcast ≠ success).

## Errors
Common failures and fixes.

## See also
At least one playbook link and one awareness link.
```

**Frontmatter tags**: `level` (beginner / core / advanced) drives read-order in the generated index; `domain` groups related skills. Keep core skills ≤ ~250 lines (streaming and guild-stack are exempt). Never copy boilerplate that lives here — link to it.

---

## See also

- [SAFETY.md](https://structs.ai/SAFETY) — the trust contract, operation tiers, Approval Block pattern
- [AGENTS.md](https://structs.ai/AGENTS) — Critical Rules (the source of these conventions)
- [awareness/game-loop](https://structs.ai/awareness/game-loop) — when each skill applies
- [knowledge/mechanics/building](https://structs.ai/knowledge/mechanics/building) — PoW and charge ground truth
