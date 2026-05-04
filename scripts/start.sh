#!/usr/bin/env bash
# scripts/start.sh — boot backend (FastAPI/uvicorn) + frontend (Next.js) in background.
# Idempotent: skips dependency installs if already provisioned.
# Usage:
#   ./scripts/start.sh            # start both services
#   ./scripts/start.sh --help     # show this help

set -euo pipefail

# ---------- help ----------
if [[ "${1:-}" == "--help" || "${1:-}" == "-h" ]]; then
  cat <<'EOF'
Usage: ./scripts/start.sh

Boots backend (FastAPI on :8000) and frontend (Next.js on :3000) in the
background, writing PIDs to scripts/pid/ and logs to scripts/logs/.

First run will:
  - create backend/.venv and install Python deps (uv if available, else pip)
  - run pnpm install (or npm install) in frontend/

Stop with: ./scripts/stop.sh
EOF
  exit 0
fi

# ---------- paths ----------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
PID_DIR="$ROOT/scripts/pid"
LOG_DIR="$ROOT/scripts/logs"
mkdir -p "$PID_DIR" "$LOG_DIR"

# ---------- pre-flight ----------
if [[ ! -f "$ROOT/.env" ]]; then
  echo "[FAIL] $ROOT/.env not found." >&2
  echo "       Copy .env.example to .env and fill in values:" >&2
  echo "       cp .env.example .env" >&2
  exit 1
fi

# Refuse to start if a previous run is still alive.
check_already_running() {
  local name="$1"
  local pidfile="$PID_DIR/${name}.pid"
  if [[ -f "$pidfile" ]]; then
    local pid
    pid="$(cat "$pidfile" 2>/dev/null || true)"
    if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
      echo "[FAIL] $name already running (pid $pid). Run ./scripts/stop.sh first." >&2
      exit 1
    fi
    rm -f "$pidfile"
  fi
}
check_already_running backend
check_already_running frontend

# ---------- backend ----------
echo "=> Starting backend"
cd "$ROOT/backend"

if [[ ! -d ".venv" ]]; then
  echo "   -- creating Python venv (.venv)"
  python3 -m venv .venv
  # shellcheck disable=SC1091
  source .venv/bin/activate
  if command -v uv >/dev/null 2>&1; then
    echo "   -- installing deps via uv"
    uv pip install -e .
  else
    echo "   -- installing deps via pip"
    python -m pip install --upgrade pip >/dev/null
    pip install -e .
  fi
else
  # shellcheck disable=SC1091
  source .venv/bin/activate
fi

# Editable install supplies uvicorn, fastapi, etc. Repair if venv was partially created.
if ! "$ROOT/backend/.venv/bin/python" -c "import uvicorn" 2>/dev/null; then
  echo "   -- backend venv missing deps; running pip install -e ."
  if command -v uv >/dev/null 2>&1; then
    uv pip install -e .
  else
    "$ROOT/backend/.venv/bin/python" -m pip install -q -e .
  fi
fi

# Always invoke uvicorn via this venv's Python — a global `uvicorn` on PATH (e.g. conda)
# would spawn the wrong interpreter and miss deps like `postgrest`.
PYTHON_BIN="$ROOT/backend/.venv/bin/python"
if [[ ! -x "$PYTHON_BIN" ]]; then
  echo "[FAIL] Backend venv missing interpreter: $PYTHON_BIN" >&2
  exit 1
fi

# Run uvicorn with nohup so it survives terminal close; setsid for clean process group.
nohup "$PYTHON_BIN" -m uvicorn app.main:app \
  --host 0.0.0.0 --port 8000 --reload \
  >"$LOG_DIR/backend.log" 2>&1 &
BACKEND_PID=$!
echo "$BACKEND_PID" > "$PID_DIR/backend.pid"
echo "   [OK] backend pid $BACKEND_PID"

deactivate 2>/dev/null || true

# ---------- frontend ----------
echo "=> Starting frontend"
cd "$ROOT/frontend"

# Detect package manager: prefer pnpm, fall back to npm.
PKG_MGR=""
if command -v pnpm >/dev/null 2>&1; then
  PKG_MGR="pnpm"
elif command -v npm >/dev/null 2>&1; then
  PKG_MGR="npm"
else
  echo "[FAIL] Neither pnpm nor npm found in PATH." >&2
  # Best effort: stop backend we just started so we don't leave a stray process.
  kill "$BACKEND_PID" 2>/dev/null || true
  rm -f "$PID_DIR/backend.pid"
  exit 1
fi

if [[ ! -d "node_modules" ]]; then
  echo "   -- installing JS deps via $PKG_MGR install"
  if [[ "$PKG_MGR" == "pnpm" ]]; then
    pnpm install
  else
    npm install
  fi
fi

# Next.js only auto-loads `.env*` from `frontend/`; mirror root `.env` so middleware
# always sees NEXT_PUBLIC_* (also gitignored via root `.env.local`).
cp "$ROOT/.env" "$ROOT/frontend/.env.local"

if [[ "$PKG_MGR" == "pnpm" ]]; then
  nohup pnpm dev >"$LOG_DIR/frontend.log" 2>&1 &
else
  nohup npm run dev >"$LOG_DIR/frontend.log" 2>&1 &
fi
FRONTEND_PID=$!
echo "$FRONTEND_PID" > "$PID_DIR/frontend.pid"
echo "   [OK] frontend pid $FRONTEND_PID ($PKG_MGR)"

# Give services a moment to bind ports / fail fast.
sleep 2

# Quick liveness check: if either died immediately, surface the log tail.
post_check() {
  local name="$1" pid="$2"
  if ! kill -0 "$pid" 2>/dev/null; then
    echo "[FAIL] $name died during startup. Last 20 log lines:" >&2
    tail -n 20 "$LOG_DIR/${name}.log" >&2 || true
    return 1
  fi
}
post_check backend "$BACKEND_PID" || exit 1
post_check frontend "$FRONTEND_PID" || exit 1

cat <<EOF

[OK] Backend:  http://localhost:8000
[OK] Frontend: http://localhost:3000
[OK] API Docs: http://localhost:8000/docs

Logs:
  Backend:  scripts/logs/backend.log
  Frontend: scripts/logs/frontend.log

Stop with: ./scripts/stop.sh
EOF
