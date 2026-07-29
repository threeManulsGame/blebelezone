#!/usr/bin/env bash
# Cron-friendly: start serve-forever only if healthcheck fails (idempotent).
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
LOG="${ZONE_ROMANCE_LOG:-/tmp/zone-romance-serve.log}"

if npm run healthcheck >/dev/null 2>&1; then
  exit 0
fi

echo "[ensure-serve] $(date -Is) health failed — starting serve-forever" >>"$LOG"
nohup npm run serve:8080 >>"$LOG" 2>&1 &
sleep 4
if npm run healthcheck; then
  echo "[ensure-serve] $(date -Is) recovered" >>"$LOG"
  exit 0
fi
echo "[ensure-serve] $(date -Is) still unhealthy" >>"$LOG"
exit 1
