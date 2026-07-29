#!/usr/bin/env bash
# Single-instance production server on :8080 — rebuild if needed, restart on crash.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PORT="${ZONE_ROMANCE_PORT:-8080}"
HOST="${ZONE_ROMANCE_HOST:-0.0.0.0}"
LOCKFILE="${ZONE_ROMANCE_LOCK:-/tmp/zone-romance-serve.lock}"
LOG_TAG="[serve-forever]"

cd "$ROOT"

exec 9>"$LOCKFILE"
if ! flock -n 9; then
  echo "$LOG_TAG already running (lock $LOCKFILE). Use: npm run healthcheck"
  exit 0
fi

ensure_dist() {
  if [[ -f dist/index.html && -f dist/story/ep1.json ]]; then
    return 0
  fi
  echo "$LOG_TAG building dist…"
  if npm run build; then
    return 0
  fi
  echo "$LOG_TAG build failed — retry later"
  return 1
}

echo "$LOG_TAG zone-romance → http://${HOST}:${PORT}/ (pid $$, lock $LOCKFILE)"

while true; do
  if ! ensure_dist; then
    sleep 15
    continue
  fi

  ZONE_ROMANCE_HOST="$HOST" ZONE_ROMANCE_PORT="$PORT" node scripts/static-serve.mjs &
  child=$!
  wait "$child" || true
  echo "$LOG_TAG server exited (pid $child) — restart in 2s"
  sleep 2
done
