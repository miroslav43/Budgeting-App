#!/usr/bin/env bash
# scripts/restart.sh — stop then start. Forwards extra args to both scripts.
# Usage:
#   ./scripts/restart.sh
#   ./scripts/restart.sh --with-supabase   # forwarded to stop.sh
#   ./scripts/restart.sh --help

set -euo pipefail

if [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
  cat <<'EOF'
Usage: ./scripts/restart.sh [args...]

Runs ./scripts/stop.sh then ./scripts/start.sh, forwarding any args to both.
Args that don't apply to one script are simply not consumed by it (start.sh
only knows --help; stop.sh accepts --with-supabase).
EOF
  exit 0
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=> Restart: stopping"
"$SCRIPT_DIR/stop.sh" "$@"

echo
echo "=> Restart: starting"
"$SCRIPT_DIR/start.sh"
