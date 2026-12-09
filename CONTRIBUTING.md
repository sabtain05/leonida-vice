# Contributing to Leonida Vice

Contributions are welcome across all modules of the repository.

## Development Workflow

1. Fork the repository and create a feature branch:
   ```bash
   git checkout -b feat/your-feature
   ```
2. Install dependencies and verify builds locally:
   ```bash
   bash scripts/setup.sh
   ```
3. Verify the frontend production build passes cleanly:
   ```bash
   cd client && npm run build
   ```
4. Commit your changes using clear, conventional commit messages (`feat:`, `fix:`, `chore:`, `docs:`).
5. Push your branch and open a Pull Request against `main`.

## Module Guidelines
- `client/` — Keep React + TypeScript strict-mode clean with zero console or build errors.
- `engine-rust/` — Run `cargo test` before submitting physics or collision changes.
- `server-go/` — Format with `gofmt` and ensure `go build .` passes.
- `api-node/` — Keep endpoints backwards-compatible and CORS-enabled.
- `tools-c/`, `tools-cpp/`, `tools-csharp/` — Keep tooling standard-library focused and cross-platform (Windows, macOS, Linux).

## Rules
- Keep code clean, self-documenting, and cross-platform.
- Do not commit `node_modules/`, `dist/`, `target/`, or compiled binaries.
- Ensure changes in `client/` remain zero-error in both local development and Vercel production builds.