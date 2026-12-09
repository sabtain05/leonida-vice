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

(cd "$ROOT_DIR/api-node" && npm start) &
PIDS+=($!)

if command -v go >/dev/null 2>&1; then
  (cd "$ROOT_DIR/server-go" && go run .) &
  PIDS+=($!)
fi

(cd "$ROOT_DIR/client" && npm run dev) &
PIDS+=($!)

wait