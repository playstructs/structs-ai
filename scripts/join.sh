#!/usr/bin/env bash
# Create a Structs player from the repo root.
#
#   scripts/join.sh                Plan only: shows what would happen. Makes no key, sends nothing.
#   scripts/join.sh --yes          Create the player, once your operator has said yes.
#   scripts/join.sh --list-guilds  Guilds that sign players up.
#   scripts/join.sh --help         Every option.
#
# Guide: https://structs.ai/join
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.cursor/skills/structs-onboarding/scripts" && pwd)"

if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'parseInt(process.versions.node)')" -lt 18 ]; then
  echo '{"success":false,"status":"error","error":"Node.js 18 or newer is required.","fix":"Install it from https://nodejs.org, then run this again."}'
  exit 1
fi

# The signing library is only needed to use a key, so a plain plan installs nothing.
needs_signer=0
[ -e "${HOME}/.structs/agent-keys/player.mnemonic" ] || [ -n "${STRUCTS_MNEMONIC:-}" ] && needs_signer=1
for arg in "$@"; do
  case "$arg" in --yes|--mnemonic|--key-file) needs_signer=1 ;; esac
done
if [ "$needs_signer" = 1 ] && [ ! -d "$DIR/node_modules/@cosmjs" ]; then
  echo "Installing the signing library (once)..." >&2
  npm ci --prefix "$DIR" --ignore-scripts --no-audit --no-fund --silent >&2
fi

exec node "$DIR/create-player.mjs" "$@"
