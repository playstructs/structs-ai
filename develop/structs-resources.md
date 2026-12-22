---
title: "structs:// MCP resource map (resync notes)"
description: How Structs Desktop derives MCP resource URIs from this corpus, what changed in the documentation redesign, and how to resync.
permalink: /develop/structs-resources
---

# `structs://` MCP resource map (resync notes)

A developer's build of Structs Desktop can serve this repo as MCP resources. **The installer
does not include it**, so in a normal install `resources/list` returns only the app's own
skills. Read the docs at [structs.ai](https://structs.ai) or from a clone instead.

## How URIs are derived (no hardcoding)

Desktop scans its compendium folder and builds one URI per `*.md` file:

```
structs://<relative-path-from-compendium-root>
```

(see `src-tauri/src/mcp/resources.rs` in the app). No path is hardcoded: `resources/list`
returns whatever files are there.

`make sync` fills the folder from a `structs-ai` checkout inside the app's repo. It copies
`knowledge`, `playbooks`, `patterns`, `awareness`, `protocols`, `schemas`, `api` and `skills`,
plus `QUICKSTART.md`, `AGENTS.md`, `TOOLS.md`, `COMMANDER.md` and `CHANGELOG.md`. It does not
copy `START.md`, `play/`, `help/`, `reference/`, `strategy/` or `develop/`, so their URIs do
not resolve.

**On macOS the two folders differ.** The script writes to `~/.config/structs-app/compendium`
and the app reads `~/Library/Application Support/structs-app/compendium`. Copy it across.

## What changed

- **Stubs:** `structs://QUICKSTART.md` and `structs://COMMANDER.md` now return a short pointer
  to the page that replaced them. The old `SOUL.md`, `IDENTITY.md` and `USER.md` are not copied.
- **Unchanged:** the mechanics, entities, economy, lore, playbooks, awareness, api and schemas
  URIs, so cached ones still resolve.

## Resync

1. Run `make sync` in `structs-desktop`, then restart the app.
2. Call `resources/list` again. Start from `structs://AGENTS.md`.

For the human/agent-facing interface catalog see [Tools and MCP](../TOOLS.md) and
[Structs Desktop](../knowledge/infrastructure/structs-desktop.md).
