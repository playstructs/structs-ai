---
description: "How to add capability to Structs Desktop: a new MCP tool, a new Console page, serving SUI over HTTP, or agent-driven UI."
---

# Extending Structs Desktop

How to add capability to [structs-desktop](../repos.md) — a new MCP tool, a
new Console page, or agent-driven UI — rather than how to use what's already there.

For *using* the existing tools, see [Tools and MCP](../../TOOLS.md) and
[Structs Desktop](../../knowledge/infrastructure/structs-desktop.md).

Structs Desktop is Tauri 2: a Rust backend (`src-tauri/`) hosting an embedded MCP server,
and a webview frontend (`frontend/`) built on [SUI](../ui/index.md). The two halves are
worth understanding separately, because most contributions touch only one.

---

## Adding an MCP tool

Tools live in `src-tauri/src/mcp/tools/`, one module per surface:

```
action.rs   board.rs      board_pages.rs  comms.rs      dashboard.rs
doctrine.rs events.rs     format.rs       hasher.rs     infusions.rs
intel.rs    map.rs        mass_action.rs  players.rs    policy.rs
sequence.rs strike.rs     system.rs
```

The server advertises exactly 14 tools: `structs_action`, `structs_dashboard`,
`structs_hash`, `structs_intel`, `structs_policy`, `structs_events`,
`structs_sequence`, `structs_players`, `structs_map`, `structs_board`,
`structs_comms`, `structs_doctrine`, `structs_strike`, and `structs_system`.
`structs_comms` (the game's Matrix chat) is the newest. Agent-driven components
belong to `structs_board`; `structs_ui` is only a retired-call migration stub.

The shape to follow is **one tool per surface with an operation parameter**, not one tool
per operation. `structs_action` covers every game action, and guild and power operations
as `op` sub-commands (`guild {op}`, `treasury {op}`, `provider {op}`), rather than exposing
forty separate build/move/attack tools. Tools that change state follow two conventions a
new tool should copy: the description says which calls only read, and a consequential or
disruptive call previews or is refused until the caller sends `confirm: true`
(`found_guild`, `structs_hash config enabled:false`, the `structs_system` infrastructure
keys). That keeps the tool list legible to a model — which is
the actual constraint, since a long flat tool list degrades selection accuracy.

Around the tools sit the pieces that make them safe and fast, and a new tool should reuse
rather than reimplement them:

| Module | Provides |
|---|---|
| `tx_queue.rs`, `tx_retry.rs`, `txq_bridge.rs` | Transaction queueing and retry — the same serialise-don't-track-sequences discipline as the [webapp queue](actions-and-signing.md#the-dual-lane-queue) |
| `tx_gate.rs`, `mandate.rs`, `order_book.rs` | Priority admission for every signed transaction; each Order's `max_tx_per_hour` cap; the Orders hold and signer pause, which refuse a write at signing time |
| `policy.rs` | The policy engine. Its `primary_home_guard` blocks moving or raiding with the primary's fleet; it is not a gate every signature passes |
| `error_translator.rs` | Chain errors into text an agent can act on |
| `enrich.rs`, `roster_cache.rs` | Resolving IDs to names without a round trip per lookup |
| `event_buffer.rs`, `board_feed.rs` | The event stream behind the board |
| `telemetry.rs`, `watchdog.rs` | Health and liveness |

The automation loops (`auto_build.rs`, `auto_harvest.rs`, `auto_defend.rs`,
`auto_raid.rs`, `auto_infuse.rs`, `auto_response.rs`) are the closest thing to worked
examples of a long-running background capability, and `loop_util.rs` holds the shared
cadence machinery. In the app they are all **Orders**; a new loop should report the same
states (running · holding · blocked by ‹X›), honour `structs_policy orders` `hold` and
`halt` (which holds every Order), and count its sends against the Orders document's per-loop `mandates`
(`max_tx_per_hour`).

---

## Adding a Console page

The **Console** is the operations window that `structs_board` reads. Its areas are Armada,
Energy, Assets, Guild, Work, Intel, Sim and System, plus Messages and the ⌘K menu. The code
is in `frontend/console/`: `shell.js` holds the rail and the router, `kit.js` the shared
parts, and each area has a `room-*.js` file that registers itself:

```js
Shell.register('lab', {
  title: 'Intel',
  about: 'stats, telemetry, grass, history',
  subs: [['stats', 'STATS'], ['telemetry', 'TELEMETRY']],
  render(ctx) { ctx.host.append(/* … */); },
});
```

| Key | Meaning |
|---|---|
| `title`, `about` | The area's name and one line about it |
| `subs` | Its tabs, as `[id, label]` |
| `owns` | Optional. Maps an older address to the tab that now holds it |
| `render(ctx)` | Draws the page. Called again each time the page is opened or refreshed |

`ctx` gives you `host` (where to draw), `sub` and `rest` (the address), `load` (reads, then
draws, with a loading and a failed state), `refresh`, `alive()` and `cleanup(fn)`. An area
shows on the rail only if `RAIL` in `shell.js` lists its id. Add the script to
`console/index.html`.

**If a page polls, pick the interval from how fast the underlying thing changes.** Stop the
timer with `cleanup`, and skip a beat when `alive()` is false or the window is hidden. Every
page polling at 1s is how a console becomes a load generator against its own backend.

### Tauri commands are not MCP tools

Internal `#[tauri::command]` handlers may back the Console without changing
`tools/list`. Infusions is the canonical example. Its handlers live in `tools/infusions.rs`,
which registers no MCP tool: `mcp_infusions`,
`mcp_infusion_preview`, `mcp_infusion_infuse`, `mcp_infusion_defuse`,
`mcp_infusion_migrate`, `mcp_infusion_cancel_defusion`, and
`mcp_infusion_restart` are native/web-board handlers, not a `structs_infusions`
MCP tool. Keep that distinction explicit in UI and docs.

Mutating native handlers must call `require_trusted`: windows that render other players'
content (the game, the old Comms, map and raid windows, the Simulator, the menu) cannot sign
or rewrite config. The Console and Messages windows can. The bearer-authenticated web board
has its own explicit route allowlist; add a web route only after deciding whether bearer possession should grant it.

Two lessons from the Console's feed apply to any agent-facing feed:

**Collapse repetition.** A live sample of the event stream was 85 of 104 entries from
three message templates, 54 of them the same automation line. Consecutive entries from
the same source with the same shape now collapse into one row with a count.

**Sort by severity, not only by time.** Important entries also go into a **Needs you**
list, apart from the stream. Chronological order alone buries the raid alarm under routine
chatter.

---

## Serving SUI over HTTP: `rebase_css_urls`

The board is served under `/board`, but `sui.css` references its assets from the web root
(`url("/img/sui/…")`). This is [the asset-path gotcha](../ui/gotchas.md#asset-paths-are-root-absolute),
and Structs Desktop solves it by rewriting CSS on the way out:

```rust
/// Prefix root-absolute `url(...)` targets with `/board`. Leaves relative URLs,
/// `data:` URIs and absolute URLs with a scheme untouched.
fn rebase_css_urls(bytes: &[u8]) -> Vec<u8> {
    let Ok(css) = std::str::from_utf8(bytes) else {
        return bytes.to_vec();
    };
    let mut out = String::with_capacity(css.len() + 512);
    let mut rest = css;
    while let Some(i) = rest.find("url(") {
        out.push_str(&rest[..i + 4]);
        rest = &rest[i + 4..];
        // Preserve whichever quote style the source used.
        let quote = rest.chars().next().filter(|c| *c == '"' || *c == '\'');
        let after_quote = if quote.is_some() { &rest[1..] } else { rest };
        if let Some(q) = quote {
            out.push(q);
        }
        if after_quote.starts_with('/') {
            out.push_str("/board");
        }
        rest = after_quote;
    }
    out.push_str(rest);
    out.into_bytes()
}
```

It only touches targets beginning with `/`, so relative paths, `data:` URIs and
`https://` URLs pass through unchanged, and it preserves the original quote style. Port
this to whatever language you are serving from — it is about fifteen lines and it is the
difference between a styled board and a page of invisible icons.

The board is also available over SSE (`board_events`), with keep-alive comments roughly
every 15 seconds so SSH tunnels don't idle out. Lagged receivers are allowed to skip,
because each page re-polls on its own cadence anyway.

---

## Agent-driven UI, and its hard limit

`ui_bridge.rs` lets an agent push declarative UI directives into the webview — a `notify`
to say something, or a `prompt` to ask something and await the answer.

The constraint applies to the **agent directive channel** and is stated in the module header:

```
//! UI directives are display/elicitation only — they CANNOT sign. Any action the
```

An agent can ask a human a question. It cannot use a `structs_board.component` directive
to obtain a signature. Do not generalize that into “the whole board is read-only”:
trusted native Console handlers and selected bearer-authenticated web-board
routes can sign. Keeping the directive channel separate from those authority-bearing
paths is the relevant boundary — see [Safety and approval](../../SAFETY.md).

Three further guards worth knowing before you build on it:

- The whole channel is behind an `agent_ui` policy toggle the human controls. Disabled
  means directives are dropped, not queued.
- Rate limiting is a sliding window; excess directives are dropped.
- A `notify` that cannot reach a window degrades to a one-line feed entry rather than
  disappearing.
- A notice becomes a line in the Console's feed and a prompt becomes a Needs you row. Only
  `open_menu` and `map_preview` touch the main game view.

Directives are deduped by `directive_id`, so a repeated push is harmless. Take advantage
of that: retrying is safer than tracking whether the first attempt landed.

---

*Checked by reading the source of structs-desktop v0.3.35 (`fa2a638`) on 22 December 2026:
`src-tauri/src/mcp/handler.rs`, `tools/{board_pages,infusions}.rs`, `web_board.rs`,
`ui_bridge.rs`, `frontend/console/shell.js` and `room-*.js`.*
