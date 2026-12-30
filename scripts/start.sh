#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PIDS=()

cleanup() {
  for pid in "${PIDS[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT INT TERM

echo "Starting Leonida Vice — Florida 3D Open World Stack..."
echo "  • Node API:      http://localhost:${PORT:-4000}/api/health"
echo "  • Go Telemetry:  http://localhost:${GO_PORT:-8080}/health"
echo "  • 3D Client:     http://localhost:5173"

(cd "$ROOT_DIR/api-node" && npm start) &
PIDS+=($!)

if command -v go >/dev/null 2>&1; then
  (cd "$ROOT_DIR/server-go" && go run .) &
  PIDS+=($!)
fi

(cd "$ROOT_DIR/client" && npm run dev) &
PIDS+=($!)

wait