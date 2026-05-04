#!/usr/bin/env bash
# scripts/stop.sh — stop backend + frontend processes started by start.sh.
# Idempotent: safe to run multiple times.
# Usage:
#   ./scripts/stop.sh                   # stop backend + frontend
#   ./scripts/stop.sh --with-supabase   # also run `supabase stop` if available
#   ./scripts/stop.sh --help

set -euo pipefail

WITH_SUPABASE=0
for arg in "$@"; do
  case "$arg" in
    --with-supabase) WITH_SUPABASE=1 ;;
    -h|--help)
      cat <<'EOF'
Usage: ./scripts/stop.sh [--with-supabase]

Stops backend and frontend processes whose PIDs are recorded in scripts/pid/.
Sends SIGTERM, waits up to 10s, then SIGKILL.

  --with-supabase   Also run `supabase stop` if the binary is on PATH and a
                    supabase/ directory exists at the project root.
EOF
      exit 0
      ;;
    *)
      echo "[FAIL] unknown argument: $arg" >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PID_DIR="$ROOT/scripts/pid"

stop_one() {
  local name="$1"
  local pidfile="$PID_DIR/${name}.pid"

  if [[ ! -f "$pidfile" ]]; then
    echo "[OK] $name not running (no pid file)"
    return 0
  fi

  local pid
  pid="$(cat "$pidfile" 2>/dev/null || true)"

  if [[ -z "$pid" ]] || ! kill -0 "$pid" 2>/dev/null; then
    echo "[OK] $name not running (stale pid file)"
    rm -f "$pidfile"
    return 0
  fi

  echo "=> Stopping $name (pid $pid)"
  kill "$pid" 2>/dev/null || true

  # Wait up to 10 seconds for graceful shutdown.
  local i=0
  while (( i < 10 )); do
    if ! kill -0 "$pid" 2>/dev/null; then
      break
    fi
    sleep 1
    i=$(( i + 1 ))
  done

  if kill -0 "$pid" 2>/dev/null; then
    echo "   -- still alive after 10s, sending SIGKILL"
    kill -KILL "$pid" 2>/dev/null || true
    sleep 1
  fi

  rm -f "$pidfile"
  echo "[OK] $name stopped"
}

stop_one backend
stop_one frontend

if (( WITH_SUPABASE == 1 )); then
  if command -v supabase >/dev/null 2>&1 && [[ -d "$ROOT/supabase" ]]; then
    echo "=> Stopping local Supabase"
    (cd "$ROOT" && supabase stop) || echo "[FAIL] supabase stop returned non-zero (continuing)"
    echo "[OK] Supabase stopped"
  else
    echo "[OK] Supabase skip (binary or supabase/ dir not found)"
  fi
fi
