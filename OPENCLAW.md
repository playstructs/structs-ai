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

3. **Skills** — `skills/` contains regular files generated from `.cursor/skills/`. Check the workspace's discovery list for `play-structs` and `structs-collaboration`.

4. **Seed missing files** (optional):

   ```
   openclaw setup --workspace /path/to/structs-ai
   ```

   This creates any missing OpenClaw-expected files (e.g., USER.md) without overwriting existing ones.

5. **Personal files** — [SOUL.md](SOUL.md), [IDENTITY.md](IDENTITY.md), [TOOLS.md](TOOLS.md), [COMMANDER.md](COMMANDER.md) and [USER.md](USER.md) may already contain an agent's identity, configuration, or personality. When pulling updates from the repo, **merge** new template content into your existing files — never overwrite them.

6. **Choose an interface** — for CLI use, check [structsd-install](/skills/structsd-install/SKILL.html). Desktop and public queries can cover many tasks.

7. **Check `config/operator.md`** — copy `config/operator.example.md` only if the private file is absent. Keep existing preferences and personal files. Never put secrets in it.

8. **Play** — try “Read START.md. Check whether I already have a player. I want to choose my first build and keep signing. Show me one decision at a time.” See [Join](join.md) for account consent.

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
| skills/ | Yes, generated copies |

---

## Portable skills

Use the repository checkout for installation. Published §SKILL.md§ pages are reader copies without the loader frontmatter. For a loader with a strict set of fields, export into a new directory outside your checkout.

§§§bash
python3 scripts/export-skills.py ../structs-skills
§§§

Copy the desired skill folders to the loader's discovery directory without overwriting personal files. Check the names in its skill list and open a read-only request first. The export preserves §name§, §description§ and bundled onboarding resources. Shared scripts, profile and memory paths still use the structs-ai checkout as the working directory.

## NanoClaw / PicoClaw

NanoClaw and PicoClaw extend the OpenClaw concept with different runtimes. Our skills use the AgentSkills format (SKILL.md with YAML frontmatter), which should work where that format is supported. Set the workspace to the structs-ai path and verify the skills directory is discovered. If your variant uses a different workspace layout, adjust the path accordingly.

---

## Troubleshooting

- **Skills not loading** — check the workspace root, discovery path and supported frontmatter. In a clean checkout, `bash scripts/gen-skills-mirror.sh` regenerates the entire `skills/` tree. Keep personal additions outside that generated directory.
- **OpenClaw overwrote my files** — Set `agent.skipBootstrap: true` and restore from git (`git checkout -- SOUL.md IDENTITY.md TOOLS.md COMMANDER.md USER.md`). If you had uncommitted personal changes, check `git stash list` or your `memory/` directory for session logs.
- **Joining fails** — Run `scripts/join.sh` from the structs-ai workspace. It needs Node.js 18 or newer and installs its own dependency. See [Join](join.md#problems).
