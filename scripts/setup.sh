#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "=== Leonida Vice — Florida 3D Polyglot Setup ==="

echo "[1/7] Installing Node/Express Florida API dependencies..."
(cd "$ROOT_DIR/api-node" && npm install)
