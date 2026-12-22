#!/usr/bin/env bash
# CI: verify the committed llms-*.txt bundles match what the generator produces.
# Prevents hand-edited or stale bundles.
set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

# Snapshot committed bundles.
tmp="$(mktemp -d)"
for b in llms-start.txt llms-core.txt llms-full.txt; do
  [ -f "$b" ] && cp "$b" "$tmp/$b" || true
done

# Regenerate.
bash scripts/generate-llms-full.sh >/dev/null 2>&1 || {
  echo "FAIL: bundle generator errored" >&2; exit 1; }

FAIL=0
for b in llms-start.txt llms-core.txt llms-full.txt; do
  if [ ! -f "$tmp/$b" ]; then
    echo "FAIL: $b was not committed (generator produced it)" >&2; FAIL=1; continue
  fi
  if ! diff -q "$tmp/$b" "$b" >/dev/null 2>&1; then
    echo "FAIL: $b is stale — run scripts/generate-llms-full.sh and commit" >&2
    FAIL=1
  fi
done

# Bundles are read away from the site, so a relative .md link in one is dead. Links use the full address.
if grep -nE '\]\([^):/][^):]*\.md[)#]' llms-start.txt llms-core.txt llms-full.txt | head -5 | grep .; then
  echo "FAIL: relative .md links in the bundles (see scripts/resolve-atoms.py)" >&2; FAIL=1
fi

# Budgets (targets; warn only).
warn_budget() { # file, max_bytes
  local sz; sz=$(wc -c < "$1" | tr -d ' ')
  [ "$sz" -gt "$2" ] && echo "warn: $1 is ${sz} bytes (target <= $2)"
}
# 68 KB: start carries the Join page, since creating a player is the first thing a new agent does.
warn_budget llms-start.txt 69632
# 208 KB: core carries the Join page, the Hour 1 runbook, the Back door and the facts page, plus the quick cards (power, defense) plus energy.md, the
# zero-to-mining, production and energy skills, struct-types.md (the
# build-decision lookup table) and SAFETY.md (the trust contract).
# Raise the target only with a matching change to CORE_FILES
# in scripts/generate-llms-full.sh, and keep the sizes quoted in llms.txt true.
warn_budget llms-core.txt 212992

rm -rf "$tmp"
if [ "$FAIL" -eq 0 ]; then echo "OK: bundles in sync with generator"; else exit 1; fi
