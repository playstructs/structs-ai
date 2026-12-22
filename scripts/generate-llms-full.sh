#!/usr/bin/env bash
# Generate the tiered LLM context bundles:
#   llms-start.txt  — minimal safe orientation/router   (target <= 68 KB / 69632 B)
#   llms-core.txt   — common play capabilities           (target <= 208 KB / 212992 B)
#   llms-full.txt   — the canonical play corpus: skills, rules, strategy, guides
#                     (not the default; API/schema reference pages stay on the site)
#
# DRY the source, not the presentation: bundles are concatenations of canonical
# files. Do not hand-edit the .txt outputs — edit the sources and re-run this.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
START_OUTPUT="$REPO_ROOT/llms-start.txt"
CORE_OUTPUT="$REPO_ROOT/llms-core.txt"
FULL_OUTPUT="$REPO_ROOT/llms-full.txt"

# START: the least an agent needs to orient safely and begin. Router + join + operator
# contract + safety contract + shared conventions + the Hour 1 runbook (the
# self-contained zero-to-mining page; the full play-structs skill is in core)
# + the Back door for returning agents.
# SAFETY.md is here because START tells every agent to read it before signing;
# a bundle that omits it would hand agents the procedure without the contract.
START_FILES=(
  START.md
  join.md
  SAFETY.md
  config/operator.example.md
  .cursor/skills/conventions.md
  new/hour-1.md
  back/index.md
)

# CORE: common play capabilities to get established safely. Deep references
# (hashing, building internals, full combat, onboarding detail) live in
# llms-full.txt and the linked pages. Core carries the *quick cards* instead:
# power.md + defense.md quick cards, plus energy.md (capacity math agents need
# constantly). Full combat/hashing stay in llms-full.txt.
#
# Budget: the largest remaining entries are struct-types.md (~17 KB) and
# SAFETY.md (~14 KB). Both are load-bearing — struct-types is the build-decision
# lookup table and SAFETY is the trust contract — so getting under 100 KB would
# mean giving up one of them. The budget in scripts/ci/check-bundles.sh is set to
# match what core actually needs to carry.
CORE_FILES=(
  START.md
  join.md
  SAFETY.md
  new/hour-1.md
  back/index.md
  reference/facts.md
  config/operator.example.md

  .cursor/skills/conventions.md
  .cursor/skills/play-structs/SKILL.md
  .cursor/skills/structs-production/SKILL.md
  .cursor/skills/structs-energy/SKILL.md

  knowledge/mechanics/resources.md
  knowledge/mechanics/power.md
  knowledge/mechanics/energy.md
  knowledge/mechanics/defense.md
  knowledge/entities/struct-types.md

  awareness/priority-framework.md
  awareness/game-loop.md
)

# FULL: the canonical play corpus. Retired soul/personality pages and
# harness compatibility stubs (SOUL/QUICKSTART/USER/COMMANDER/IDENTITY) are
# intentionally excluded — they carry no gameplay content.
FULL_FILES=(
  # Entry + contract
  START.md
  join.md
  AGENTS.md
  SAFETY.md
  OPENCLAW.md
  TOOLS.md
  new/index.md
  new/hour-1.md
  back/index.md
  run/index.md
  run/reactor-node.md
  run/guild-power.md
  world/index.md
  reactor/index.md
  raid/index.md
  reference/facts.md
  help/index.md
  play/index.md
  play/faq.md
  play/errors.md
  config/operator.example.md
  identity/manifesto.md

  # Skills
  .cursor/skills/index.md
  .cursor/skills/conventions.md
  .cursor/skills/play-structs/SKILL.md
  .cursor/skills/structsd-install/SKILL.md
  .cursor/skills/structs-onboarding/SKILL.md
  .cursor/skills/structs-production/SKILL.md
  .cursor/skills/structs-building/SKILL.md
  .cursor/skills/structs-planets-fleet/SKILL.md
  .cursor/skills/structs-energy/SKILL.md
  .cursor/skills/structs-combat/SKILL.md
  .cursor/skills/structs-commerce/SKILL.md
  .cursor/skills/structs-guild/SKILL.md
  .cursor/skills/structs-permissions/SKILL.md
  .cursor/skills/structs-intel/SKILL.md
  .cursor/skills/structs-streaming/SKILL.md
  .cursor/skills/structs-guild-stack/SKILL.md
  .cursor/skills/structs-ui/SKILL.md

  # Community guilds (source-dated profiles and live refresh)
  guilds/index.md
  guilds/live-data.md
  guilds/anode-team.md
  guilds/anon-army.md
  guilds/bad-kids.md
  guilds/celestine-sloths.md
  guilds/galaxy-and-sons.md
  guilds/huabing-jituan.md
  guilds/imperial-one.md
  guilds/kilgore-crabla.md
  guilds/luckystar.md
  guilds/mad-scientists.md
  guilds/orbital-hydro.md
  guilds/redacted-club.md
  guilds/rekt-gang.md
  guilds/seikan-kensetsu.md
  guilds/sn-corp.md
  guilds/sneaky-produnktions.md
  guilds/techno-champs.md
  guilds/uju-sangsa.md
  guilds/vitalitydao.md

  # Knowledge - Lore
  knowledge/lore/universe.md
  knowledge/lore/structs-origin.md
  knowledge/lore/factions.md
  knowledge/lore/alpha-matter.md
  knowledge/lore/timeline.md

  # Knowledge - Mechanics
  knowledge/mechanics/contests.md
  knowledge/mechanics/combat.md
  knowledge/mechanics/defense.md
  knowledge/mechanics/permissions.md
  knowledge/mechanics/transactions.md
  knowledge/mechanics/ugc-moderation.md
  knowledge/mechanics/resources.md
  knowledge/mechanics/energy.md
  knowledge/mechanics/power.md
  knowledge/mechanics/building.md
  knowledge/mechanics/hashing.md
  knowledge/mechanics/fleet-depot.md
  api/queries/production.md
  knowledge/mechanics/fleet.md
  knowledge/mechanics/planet.md

  # Tokenomics
  tokenomics/index.md
  tokenomics/alpha.md
  tokenomics/ore.md
  tokenomics/energy.md
  tokenomics/power-costs.md
  tokenomics/vaults.md
  tokenomics/guild-tokens.md
  tokenomics/providers.md
  tokenomics/ibc.md
  tokenomics/network.md

  # Knowledge - Economy
  knowledge/economy/energy-market.md
  knowledge/economy/guild-banking.md
  knowledge/economy/trading.md
  knowledge/economy/valuation.md

  # Knowledge - Entities
  knowledge/entities/struct-types.md
  knowledge/entities/entity-relationships.md

  # Knowledge - Infrastructure
  knowledge/infrastructure/guild-stack.md
  knowledge/infrastructure/structs-desktop.md
  knowledge/infrastructure/database-schema.md

  # Develop - Building interfaces (SUI design system)
  develop/ui/index.md
  develop/ui/tokens.md
  develop/ui/icons.md
  develop/ui/components.md
  develop/ui/runtime.md
  develop/ui/gotchas.md
  develop/ui/patterns.md
  develop/ui/recipes.md

  # Develop - Building clients
  develop/client/index.md
  develop/client/migration.md
  develop/client/state-and-data.md
  develop/client/actions-and-signing.md
  develop/client/work-and-pow.md
  develop/client/realtime-grass.md
  develop/client/rendering-entities.md
  develop/client/map.md
  develop/client/desktop-extensions.md

  # Develop - Source and maintenance
  develop/repos.md
  develop/frontend-architecture.md
  develop/maintenance.md

  # Strategy presets
  strategy/presets/README.md

  # Playbooks
  playbooks/phases/early-game.md
  playbooks/phases/mid-game.md
  playbooks/phases/late-game.md
  playbooks/situations/under-attack.md
  playbooks/situations/offline.md
  playbooks/situations/failed-compute.md
  playbooks/situations/planet-depletion.md
  playbooks/situations/suspected-compromise.md
  playbooks/situations/resource-rich.md
  playbooks/situations/resource-scarce.md
  playbooks/situations/guild-war.md
  playbooks/meta/counter-strategies.md
  playbooks/meta/tempo.md
  playbooks/meta/economy-of-force.md
  playbooks/meta/reading-opponents.md
  playbooks/meta/team-operations.md

  # Awareness
  awareness/state-assessment.md
  awareness/threat-detection.md
  awareness/agent-security.md
  awareness/opportunity-identification.md
  awareness/priority-framework.md
  awareness/game-loop.md
  awareness/async-operations.md
  awareness/context-handoff.md
  awareness/continuity.md
  awareness/scorecard.md

  # Examples - Golden Transcripts
  examples/transcripts/README.md
  examples/transcripts/01-zero-to-mining.md
  examples/transcripts/02-raid-go-no-go.md
  examples/transcripts/03-combat-and-raid.md

  # API
  api/integration-notes.md
  api/chain-events.md
  api/transactions/messages.md
  api/webapp/analytics.md
  api/webapp/influence.md
  api/webapp/sector-blitz.md
  api/streaming/event-types.md
  api/streaming/event-schemas.md

  # Troubleshooting
  troubleshooting/common-issues.md

  # Reference
  reference/glossary.md
  reference/codex-crosswalk.md
  reference/local-devnet.md
)

# The two small bundles leave out closing link lists: their links are in the text already, and
# llms.txt lists every page. The full bundle keeps them.
trim_for() {
  if [[ "$1" == "$FULL_OUTPUT" ]]; then cat; else
    awk 'tolower($0) ~ /^## (see also|related documentation|related|clawscan audits)$/ {skip=1; next} /^## / {skip=0} !skip'
  fi
}

# emit_bundle <output-path> <file...>
emit_bundle() {
  local output="$1"; shift
  echo "<!-- Links that start with / are on https://structs.ai -->" > "$output"
  local file filepath
  for file in "$@"; do
    filepath="$REPO_ROOT/$file"
    if [[ -f "$filepath" ]]; then
      {
        echo "<document>"
        echo "<source>$file</source>"
        # Resolve {% include fact.html / rule.html %} embeds to plain text, and links to site addresses.
        # Core drops the facts page's source citations: they are for people checking the docs, and
        # they stay on the page and in facts.json.
        if [[ "$output" == "$CORE_OUTPUT" && "$file" == reference/facts.md ]]; then
          python3 "$REPO_ROOT/scripts/resolve-atoms.py" "$file" < "$filepath" \
            | sed -E -e '/^- Source: /d' -e '/^\| (`F\.|Fact |ID )/s/\| [^|]*\|$/|/' -e '/^## Facts/,$s/^\|---\|---\|---\|---\|$/|---|---|---|/' -e '/^## Source repositories/,/^## Rules/{/^## Rules/!d;}'
        else
          python3 "$REPO_ROOT/scripts/resolve-atoms.py" "$file" < "$filepath" | trim_for "$output"
        fi
        echo ""
        echo "</document>"
        echo ""
      } >> "$output"
    else
      echo "WARNING: $file not found, skipping" >&2
    fi
  done
  local size lines
  size=$(wc -c < "$output" | tr -d ' ')
  lines=$(wc -l < "$output" | tr -d ' ')
  echo "Generated $output ($lines lines, $size bytes)"
}

emit_bundle "$START_OUTPUT" "${START_FILES[@]}"
emit_bundle "$CORE_OUTPUT"  "${CORE_FILES[@]}"
emit_bundle "$FULL_OUTPUT"  "${FULL_FILES[@]}"
