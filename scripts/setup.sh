#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "Installing Node/Express API dependencies..."
(cd "$ROOT_DIR/api-node" && npm install)

echo "Installing React + TypeScript client dependencies..."
(cd "$ROOT_DIR/client" && npm install)

if command -v cargo >/dev/null 2>&1; then
  echo "Testing Rust physics engine..."
  (cd "$ROOT_DIR/engine-rust" && cargo test)
fi

if command -v go >/dev/null 2>&1; then
  echo "Building Go telemetry server..."
  (cd "$ROOT_DIR/server-go" && go build -o server-go .)
fi

if command -v gcc >/dev/null 2>&1; then
  echo "Compiling C city generator..."
  gcc -O2 "$ROOT_DIR/tools-c/mapgen.c" -o "$ROOT_DIR/tools-c/mapgen"
fi

if command -v g++ >/dev/null 2>&1; then
  echo "Compiling C++17 pursuit pathfinder..."
  g++ -std=c++17 -O2 "$ROOT_DIR/tools-cpp/pathfinder.cpp" -o "$ROOT_DIR/tools-cpp/pathfinder"
fi

if command -v dotnet >/dev/null 2>&1; then
  echo "Building C# admin CLI..."
  (cd "$ROOT_DIR/tools-csharp" && dotnet build)
fi

echo "Setup complete."