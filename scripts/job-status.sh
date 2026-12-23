#!/usr/bin/env bash
# job-status.sh — summarize background proof-of-work jobs tracked in memory/jobs/.
#
# For each <job>.pid in the jobs directory, reports whether the process is still
# alive, the last line of its log, and any structured fields from <job>.json.
# This is the first thing to run on resume (see awareness/async-operations.md).
#
# Usage:   scripts/job-status.sh
# Env:     STRUCTS_JOBS_DIR (default: memory/jobs)

set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=lib.sh
source "$HERE/lib.sh"

JOBS_DIR="${STRUCTS_JOBS_DIR:-memory/jobs}"

[[ -d "$JOBS_DIR" ]] || die "jobs dir '$JOBS_DIR' not found (run from repo root or set STRUCTS_JOBS_DIR)"

shopt -s nullglob
pids=("$JOBS_DIR"/*.pid)
# A log with no .pid beside it: somebody started a worker and did not write down its process.
loose=()
for log in "$JOBS_DIR"/*.log; do [[ -f "${log%.log}.pid" ]] || loose+=("$log"); done
if [[ ${#pids[@]} -eq 0 && ${#loose[@]} -eq 0 ]]; then
  echo "${C_DIM}No tracked jobs in $JOBS_DIR.${C_RST}"
  exit 0
fi

printf '%-22s %-10s %-8s %s\n' "JOB" "STATE" "PID" "LAST LOG"
printf '%-22s %-10s %-8s %s\n' "----------------------" "----------" "--------" "--------"

for pidfile in ${pids[@]+"${pids[@]}"}; do
  job="$(basename "$pidfile" .pid)"
  pid="$(cat "$pidfile" 2>/dev/null || echo "")"
  log="$JOBS_DIR/$job.log"
  json="$JOBS_DIR/$job.json"

  state="${C_YEL}unknown${C_RST}"
  if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
    state="${C_GRN}running${C_RST}"
  elif [[ -n "$pid" ]]; then
    # Process exit alone cannot establish broadcast, inclusion or credit.
    state="${C_YEL}exited${C_RST}"
  fi

  last=""
  [[ -f "$log" ]] && last="$(tail -n 1 "$log" 2>/dev/null | cut -c1-60)"

  printf '%-22s %-19b %-8s %s\n' "$job" "$state" "${pid:-?}" "${last:-}"

  if [[ -f "$json" ]] && command -v jq >/dev/null 2>&1; then
    summary="$(jq -r '[.type, .structId, .status, (if .deadline then "deadline=" + (.deadline|tostring) else null end), .txhash] | map(select(. != null and . != "null")) | join("  ")' "$json" 2>/dev/null || true)"
    [[ -n "$summary" ]] && echo "    ${C_DIM}$summary${C_RST}"
  fi
done

if [[ ${#loose[@]} -gt 0 ]]; then
  for log in "${loose[@]}"; do
    printf '%-22s %-19b %-8s %s\n' "$(basename "$log" .log)" "${C_YEL}no pid${C_RST}" "?" "$(tail -n 1 "$log" 2>/dev/null | cut -c1-60)"
  done
  echo "    ${C_DIM}These may still be running, and may sign: pgrep -fl 'structsd|wait-blocks'${C_RST}"
fi

echo
echo "${C_DIM}Process state is local. Verify the committed receipt, credit and payout before any retry (awareness/async-operations.md).${C_RST}"
