#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "=== Leonida Vice — Florida 3D Polyglot Setup ==="

echo "[1/7] Installing Node/Express Florida API dependencies..."
(cd "$ROOT_DIR/api-node" && npm install)

echo "[2/7] Installing & building Three.js + React + TypeScript 3D client..."
(cd "$ROOT_DIR/client" && npm install && npm run build)

if command -v cargo >/dev/null 2>&1; then
  echo "[3/7] Testing Rust 3D hypercar physics engine..."
  (cd "$ROOT_DIR/engine-rust" && cargo test)
fi

if command -v go >/dev/null 2>&1; then
  echo "[4/7] Testing & building Go 3D telemetry server..."
  (cd "$ROOT_DIR/server-go" && go test ./... && go build -o server-go .)
fi

if command -v gcc >/dev/null 2>&1; then
  echo "[5/7] Compiling C 3D Florida city generator..."
  gcc -Wall -Wextra -O2 "$ROOT_DIR/tools-c/mapgen.c" -lm -o "$ROOT_DIR/tools-c/mapgen"
fi

if command -v g++ >/dev/null 2>&1; then
  echo "[6/7] Compiling C++17 VCPD pursuit pathfinder..."
  g++ -std=c++17 -Wall -Wextra -O2 "$ROOT_DIR/tools-cpp/pathfinder.cpp" -o "$ROOT_DIR/tools-cpp/pathfinder"
fi

if command -v dotnet >/dev/null 2>&1; then
  echo "[7/7] Building C# Florida Operations Admin CLI..."
  (cd "$ROOT_DIR/tools-csharp" && dotnet build)
fi

echo "All Leonida Vice polyglot modules are ready."