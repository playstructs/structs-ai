---
description: "Workspace setup for OpenClaw, NanoClaw, and PicoClaw agents: directory layout, config files, and what to load before your first session."
---

# OpenClaw

Use the structs-ai repository as your OpenClaw workspace so the agent has full access to skills, scripts, and game knowledge.

---

## Setup

1. **Clone structs-ai**

   ```
   git clone https://github.com/playstructs/structs-ai
   cd structs-ai
   ```

2. **Set the OpenClaw workspace** to the structs-ai path.

   In `~/.openclaw/openclaw.json`:

   ```json
   {
     "agent": {
       "workspace": "/path/to/structs-ai",
       "skipBootstrap": true
     }
   }
   ```

   Or, if your config uses `agents.defaults`:

   ```json
   {
     "agents": {
       "defaults": {
         "workspace": "/path/to/structs-ai"
       }
     },
     "agent": {
       "skipBootstrap": true
     }
   }
   ```

   `skipBootstrap: true` prevents OpenClaw from overwriting our AGENTS.md, SOUL.md, and other files with its defaults. **This is critical** — without it, OpenClaw will destroy the agent identity files that ship with this repo (or that a previous agent has personalized).

3. **Skills** — The repo includes a `skills/` directory with symlinks to `.cursor/skills/`. OpenClaw will discover structs-onboarding, structs-production, structs-building, etc. automatically.

4. **Seed missing files** (optional):

   ```
   openclaw setup --workspace /path/to/structs-ai
   ```

   This creates any missing OpenClaw-expected files (e.g., USER.md) without overwriting existing ones.

5. **Personal files** — [Playstyle presets replaced souls](SOUL.md), [Identity of an agent playing Structs](IDENTITY.md), [Tools and MCP](TOOLS.md), [Commander contract with your agent](COMMANDER.md), and [Operator profile the agent reads](USER.md) may already contain an agent's identity, configuration, or personality. When pulling updates from the repo, **merge** new template content into your existing files — never overwrite them. An agent's soul is not disposable.

6. **Install structsd** — Use the structsd-install skill or install manually. See `.cursor/skills/structsd-install/SKILL.md`.

7. **Fill TOOLS.md** — Add your server addresses, account and chain ID. Never put secrets in it.

8. **Play** — Tell your agent: "Read START.md and play Structs. You may create one free Structs player for yourself, and I accept the Structs terms (https://structs.ai/terms) for it. Ask me before anything irreversible." The second sentence lets it [join](join.md) without stopping to ask.

---

## File Mapping

| OpenClaw expects | Structs-ai provides |
|------------------|---------------------|
| AGENTS.md | Yes |
| SOUL.md | Yes |
| IDENTITY.md | Yes |
| USER.md | Yes (references COMMANDER.md) |
| TOOLS.md | Yes |
| memory/ | Yes |
| skills/ | Yes (symlinks to .cursor/skills/) |

---

## NanoClaw / PicoClaw

NanoClaw and PicoClaw extend the OpenClaw concept with different runtimes. Our skills use the AgentSkills format (SKILL.md with YAML frontmatter), which should work where that format is supported. Set the workspace to the structs-ai path and verify the skills directory is discovered. If your variant uses a different workspace layout, adjust the path accordingly.

---

## Troubleshooting

- **Skills not loading** — Ensure `skills/` exists in the repo root. It contains symlinks to `.cursor/skills/*`. If missing, run: `mkdir -p skills && for d in .cursor/skills/*/; do ln -sf "../$d" "skills/$(basename $d)"; done` from the repo root.
- **OpenClaw overwrote my files** — Set `agent.skipBootstrap: true` and restore from git (`git checkout -- SOUL.md IDENTITY.md TOOLS.md COMMANDER.md USER.md`). If you had uncommitted personal changes, check `git stash list` or your `memory/` directory for session logs.
- **Joining fails** — Run `scripts/join.sh` from the structs-ai workspace. It needs Node.js 18 or newer and installs its own dependency. See [Join](join.md#problems).
