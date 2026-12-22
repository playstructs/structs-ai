#!/usr/bin/env bash
# Wait until the network has made this many more blocks. Prints nothing until it is done.
#   scripts/wait-blocks.sh 569     wait for 569 blocks
#   scripts/wait-blocks.sh         print the seconds per block, over the last 1,000
# Block time changes, so count blocks, not minutes. Reads only; needs curl and no key.
set -uo pipefail
API="${STRUCTS_LCD:-https://public.testnet.structs.network}/cosmos/base/tendermint/v1beta1/blocks"
field() { curl -fsS --max-time 20 "$API/$1" 2>/dev/null | tr ',{' '\n\n' | grep -m1 "\"$2\"" | sed 's/.*:[[:space:]]*"\([^"]*\)".*/\1/'; }
height() { field latest height; }
stamp() { field "$1" time | sed 's/\..*//; s/Z$//'; }
secs() { date -u -d "$1" +%s 2>/dev/null || date -u -j -f '%Y-%m-%dT%H:%M:%S' "$1" +%s; }

now="$(height)"
[ -n "$now" ] || { echo "the network did not answer: $API/latest" >&2; exit 1; }
if [ $# -eq 0 ]; then
  a="$(stamp "$((now - 1000))")"; b="$(stamp "$now")"
  [ -n "$a" ] && [ -n "$b" ] || { echo "the network did not answer" >&2; exit 1; }
  awk -v d="$(( $(secs "$b") - $(secs "$a") ))" 'BEGIN { printf "%.2f seconds per block\n", d / 1000 }'
  exit 0
fi
case "$1" in *[!0-9]*|'') echo "usage: scripts/wait-blocks.sh [blocks]" >&2; exit 2;; esac
until=$((now + $1))
while :; do
  now="$(height)"
  [ -n "$now" ] && [ "$now" -ge "$until" ] && exit 0
  sleep 15
done
