#!/usr/bin/env bash
# Environment preflight: detect which interfaces an agent can use to
# play Structs, WITHOUT reading, printing, or exporting any secrets.
#
# Writes a capability profile to config/environment.json (gitignored) and prints
# a human/agent-readable summary. Safe to run anytime.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
mkdir -p config

MCP_URL="${STRUCTS_MCP_URL:-http://127.0.0.1:8420}"

have() { command -v "$1" >/dev/null 2>&1; }
yn() { [ "$1" = "1" ] && echo true || echo false; }

# --- structsd CLI ---
CLI=0; CLI_VER=""
if have structsd; then CLI=1; CLI_VER="$(structsd version 2>&1 | head -1)"; fi

# --- Desktop MCP (loopback health probe, unauthenticated) ---
MCP=0
if have curl; then
  if curl -fsS --max-time 2 "$MCP_URL/health" >/dev/null 2>&1; then MCP=1; fi
fi

# --- node (for create-player.mjs / watch-defense.mjs) ---
NODE=0; NODE_VER=""
if have node; then NODE=1; NODE_VER="$(node --version 2>&1)"; fi

# --- docker (Guild Stack) ---
DOCKER=0
if have docker; then DOCKER=1; fi

# --- psql (Guild Stack PostgreSQL client) ---
PSQL=0
if have psql; then PSQL=1; fi

# --- key presence (existence only; never read material) ---
KEY=0; KEY_COUNT=0
if [ "$CLI" = "1" ]; then
  KEY_COUNT="$(structsd keys list --output json 2>/dev/null | grep -c '"name"' || true)"
  [ "${KEY_COUNT:-0}" -gt 0 ] && KEY=1
fi

# --- player already recorded, or a join key saved? (existence only) ---
PLAYER=0; [ -f memory/player.json ] && PLAYER=1
JOINKEY=0; [ -f "$HOME/.structs/agent-keys/player.mnemonic" ] && JOINKEY=1

# --- operator profile present? ---
OPERATOR=0
[ -f config/operator.md ] && OPERATOR=1

# --- what the network runs, against what these pages describe ---
DOCS_VER="$(grep -m1 '^v[0-9]' .structsd-version 2>/dev/null)"; NET_VER=""
if have curl; then
  NET_VER="$(curl -fsS --max-time 8 "${STRUCTS_LCD:-https://public.testnet.structs.network}/cosmos/base/tendermint/v1beta1/node_info" 2>/dev/null | tr ',' '\n' | grep -A9 '"application_version"' | grep -m1 -o '"version":[[:space:]]*"[^"]*"' | sed 's/.*"v\{0,1\}\([0-9][^"]*\)"/v\1/')"
fi

cat > config/environment.json <<EOF
{
  "generated_at": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "structsd_cli": { "available": $(yn $CLI), "version": "${CLI_VER}" },
  "versions": { "docs": "${DOCS_VER}", "network": "${NET_VER}" },
  "desktop_mcp": { "available": $(yn $MCP), "url": "${MCP_URL}" },
  "node": { "available": $(yn $NODE), "version": "${NODE_VER}" },
  "docker": { "available": $(yn $DOCKER) },
  "psql": { "available": $(yn $PSQL) },
  "signing_key": { "present": $(yn $KEY), "count": ${KEY_COUNT:-0} },
  "player": { "recorded": $(yn $PLAYER), "join_key_saved": $(yn $JOINKEY) },
  "operator_profile": { "present": $(yn $OPERATOR) }
}
EOF

echo "== Structs preflight =="
echo "structsd CLI      : $([ $CLI = 1 ] && echo "yes ($CLI_VER)" || echo "NO — see .cursor/skills/structsd-install/")"
echo "network           : ${NET_VER:-no answer} (these pages describe ${DOCS_VER})$([ -n "$NET_VER" ] && [ "$NET_VER" != "$DOCS_VER" ] && echo " — NOT THE SAME: read reference/commands/index.md, Versions")"
# A development build answers with a branch name, which says nothing about the release it matches.
if [ $CLI = 1 ] && [ -n "$NET_VER" ] && [ "v${CLI_VER#v}" != "$NET_VER" ]; then
  echo "                    your structsd is ${CLI_VER}, not ${NET_VER}. Install the network's release: .cursor/skills/structsd-install/SKILL.md"
fi
echo "Desktop MCP       : $([ $MCP = 1 ] && echo "yes ($MCP_URL)" || echo "no (not running / not installed)")"
echo "node              : $([ $NODE = 1 ] && echo "yes ($NODE_VER)" || echo "no (needed for scripts/join.sh)")"
echo "docker            : $([ $DOCKER = 1 ] && echo "yes" || echo "no (Guild Stack unavailable)")"
echo "psql              : $([ $PSQL = 1 ] && echo "yes" || echo "no")"
echo "signing key       : $([ $KEY = 1 ] && echo "present ($KEY_COUNT)" || echo "none yet")"
echo "player            : $([ $PLAYER = 1 ] && echo "recorded in memory/player.json" || { [ $JOINKEY = 1 ] && echo "join key saved, no record here" || echo "none yet"; })"
echo "operator profile  : $([ $OPERATOR = 1 ] && echo "config/operator.md" || echo "none — defaults in config/operator.example.md apply")"
echo
USE="install structsd first"
if [ $CLI = 1 ]; then USE="structsd CLI"; fi
if [ $MCP = 1 ]; then
  case "$NET_VER" in
    ""|v0.2[0-3].*) USE="Desktop MCP (structs_* tools)" ;;
    *) USE="Desktop MCP to read; structsd to build, mine, refine and raid, until the app supports ${NET_VER}" ;;
  esac
fi
echo "Recommended interface: $USE"
echo "Profile written to config/environment.json"
echo
if [ $MCP = 1 ]; then
  echo "Next: call structs_dashboard. Structs Desktop may already have a player."
elif [ $PLAYER = 1 ]; then
  echo "Next: you have a player. Read back/index.md, then memory/."
elif [ $NODE = 1 ]; then
  echo "Next: scripts/join.sh shows how to get a free player. It changes nothing without --yes."
  echo "      Not allowed to create accounts? See join.md, 'Play without an account'."
else
  echo "Next: install Node.js 18+, then run scripts/join.sh. Until then, see join.md, 'Play without an account'."
fi
