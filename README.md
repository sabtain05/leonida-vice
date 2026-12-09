# Leonida Vice

Lightweight 2.5D open world action sandbox.

## Architecture
- `client/` — React + TypeScript 2.5D Canvas engine & Web Audio synthesizer
- `engine-rust/` — Rust collision & drift physics library
- `server-go/` — Go real-time telemetry server
- `api-node/` — Node.js + Express.js leaderboard REST API
- `tools-c/` — C procedural city generator
- `tools-cpp/` — C++17 pursuit A* pathfinder
- `tools-csharp/` — C# (.NET 8) leaderboard admin CLI
- `scripts/` — Cross-platform setup & launch shell scripts

## Local Run
```bash
bash scripts/setup.sh
bash scripts/start.sh
```

---

<strong>A Sabtain Ali Production</strong>