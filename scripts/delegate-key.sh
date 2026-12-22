#!/usr/bin/env bash
# Prepare a second key for a player, with the signed proof `address-register` asks for.
# Sends nothing: it prints the command to run.
#
#   scripts/delegate-key.sh --player-id 1-42                  A play-only key
#   scripts/delegate-key.sh --player-id 1-42 --permissions N  Another set of permissions
#   scripts/delegate-key.sh --help                            Every option
#
# Guide: https://structs.ai/skills/structs-permissions/SKILL
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.cursor/skills/structs-onboarding/scripts" && pwd)"

if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'parseInt(process.versions.node)')" -lt 18 ]; then
  echo '{"success":false,"error":"Node.js 18 or newer is required.","fix":"Install it from https://nodejs.org, then run this again."}'
  exit 1
fi
case " $* " in *" --help "*|*" -h "*) ;; *)
  if [ ! -d "$DIR/node_modules/@cosmjs" ]; then
    echo "Installing the signing library (once)..." >&2
    npm ci --prefix "$DIR" --ignore-scripts --no-audit --no-fund --silent >&2
  fi ;;
esac

exec node "$DIR/delegate-key.mjs" "$@"
