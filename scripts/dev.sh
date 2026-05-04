#!/usr/bin/env bash
# scripts/dev.sh — foreground dev mode: starts backend+frontend, then tails both
# log streams in parallel. Ctrl+C cleanly stops everything.
# Usage:
#   ./scripts/dev.sh
#   ./scripts/dev.sh --help

set -euo pipefail

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
  cat <<'EOF'
Usage: ./scripts/dev.sh

Starts backend + frontend (via start.sh) and then tails both log files in the
foreground with [backend] / [frontend] line prefixes. Ctrl+C stops everything
including the background services.

For background-only mode use ./scripts/start.sh.
EOF
  exit 0
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LOG_DIR="$ROOT/scripts/logs"

# Start services in the background using start.sh.
"$SCRIPT_DIR/start.sh"

# Make sure log files exist so tail -f doesn't error on a race with first write.
mkdir -p "$LOG_DIR"
: > "$LOG_DIR/backend.log.touch" || true
touch "$LOG_DIR/backend.log" "$LOG_DIR/frontend.log"
rm -f "$LOG_DIR/backend.log.touch"

echo
echo "=> Tailing logs. Press Ctrl+C to stop both services."
echo

# Spawn tails with prefixes; track their PIDs so we can clean them up.
( tail -F "$LOG_DIR/backend.log"  | sed -u 's/^/[backend]  /' ) &
TAIL_BACKEND=$!
( tail -F "$LOG_DIR/frontend.log" | sed -u 's/^/[frontend] /' ) &
TAIL_FRONTEND=$!

cleanup() {
  # Suppress further traps so a double-Ctrl+C doesn't loop.
  trap - INT TERM EXIT
  echo
  echo "=> Cleaning up dev session"
  kill "$TAIL_BACKEND" "$TAIL_FRONTEND" 2>/dev/null || true
  "$SCRIPT_DIR/stop.sh" || true
}
trap cleanup INT TERM EXIT

# Wait on either tail; if one dies we still clean up via trap on EXIT.
wait "$TAIL_BACKEND" "$TAIL_FRONTEND"
