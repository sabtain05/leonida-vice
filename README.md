# Leonida Vice

Realistic 3D Florida / Vice Beach polyglot open-world action & hypercar sandbox.

Live Demo: [leonida-vice.vercel.app](https://leonida-vice.vercel.app/)

## Highlights
- **Realistic 3D Florida World & Contoured Beach Terrain**: Physical atmospheric sky dome with PMREM reflections, 4 dynamic Time-of-Day presets (Miami Golden Hour, Tropical Noon, Neon Vice Night, Florida Dawn), animated Atlantic ocean shader with shoreline surf foam, exact boardwalk & sand dune ground-height alignment (`getGroundHeight`), Ocean Drive Art Deco neon hotels, illuminated `WELCOME TO LEONIDA` arch, animated intersection traffic signals, Brickell Downtown emissive glass skyscrapers, warm streetlight pools, swaying curved palm trees, circling Vice Beach seagulls, lifeguard towers, marina pier, and bobbing yachts.
- **10 GTA V & VI-Inspired Sculpted Exotics**: Multi-part sculpted clearcoat bodywork, dark recessed wheel arches, articulated damageable hoods, cabin interiors, twin-plenum engine bays, `"VICE 6"` plates, dynamic SpotLight headlights, toggleable Neon Underglow (`U`), rechargeable Nitrous boost (`Shift`) with twin afterburner flames, drift smoke, and golden beach sand tire-dust FX (**Truffade Thrax**, **Pegassi Zentorno**, **Grotti Turismo Omaggio**, **Overflod Entity MT**, **Progen Emerus**, **Pfister Comet S2 Cabrio**, **Invetero Coquette D10**, **Bravado Gauntlet Hellfire**, **Declasse Cheetah Classic**, and **VCPD Vice Interceptor**).
- **Traffic Avoidance, Solid Collisions & Crash Damage**: Oncoming and lane-blocked traffic brakes to a full stop instead of passing through vehicles; high-speed collisions trigger solid rigid-body deflection, flying sparks & debris, camera shock, progressive hood bend, engine smoke & fire, fiery explosions into charred wrecks, and quick `$250` roadside repair (`K`).
- **Living Florida Crowd, 5 Rotating Contracts & Vice FM 98.4**: Articulated 3D pedestrians, joggers, beachgoers, VCPD patrols, rotating Checkpoint/Speed Trap/Drift/Nitro contracts, procedural V10/V8/SUV/diesel audio synth, horn/siren (`H`), and live **Vice FM 98.4** synthwave radio (`R`).

## Controls
| Key | Action |
|---|---|
| `W A S D` / Arrows | Walk / Drive & Steer |
| `Shift` | Nitrous Boost (in car) / Sprint (on foot) |
| `E` / `F` | Enter / Exit nearby vehicle |
| `Space` | Handbrake Drift & Rapid Nitro Recharge |
| `K` | Repair damaged vehicle (`$250`) |
| `U` | Toggle Hypercar Neon Underglow |
| `R` | Toggle Vice FM 98.4 Synthwave Radio |
| `H` | Honk Horn / VCPD Siren Chirp |
| `V` | Summon a random GTA V/VI Exotic |
| `C` | Cycle Camera (Chase / Wide / Hood) |
| `T` | Cycle Time of Day (Golden Hour / Noon / Night / Dawn) |
| `Right-Drag` | Orbit camera around character or vehicle |
| `1` – `4` + `Left-Click` | Switch & fire weapons |
| `P` / `Esc` | Pause menu |

## Polyglot Architecture (v4.0)
- `client/` — Three.js + React + TypeScript 3D Florida engine, 10 GTA V/VI vehicles, exact beach terrain alignment, solid car collisions, crash explosions & Web Audio synth
- `engine-rust/` — Rust (`leonida_physics` v0.4.0) ground-height sampler, forward traffic obstacle detection, solid car-to-car collision & crash damage, Nitrous/sand physics & ocean wave math
- `server-go/` — Go (v4.0) real-time 3D telemetry hub, fleet health/wreck/Nitro/Neon analytics (`/api/fleet`), live crash & speed records (`/api/records`) & VCPD pursuit dispatch (`/api/pursuits`)
- `api-node/` — Node.js + Express.js REST API (`/api/hypercars`, `/api/districts`, `/api/contracts`, `/api/leaderboard`, `/api/stats`, `/api/score`)
- `tools-c/` — C procedural 3D Florida city, beach elevation profile, `WELCOME TO LEONIDA` arch, traffic signals, seagulls, palm trees & landmark JSON layout generator
- `tools-cpp/` — C++17 weighted A* VCPD Interceptor avenue pursuit pathfinder with traffic signal timing, Nitrous straightaways & wreck avoidance (`--from`, `--to`, `--nitro`, `--avoid-wrecks`, `--time-sec`, `--json`)
- `tools-csharp/` — C# (.NET) Florida Operations CLI v4 (`summary`, `leaderboard`, `hypercars`, `contracts`, `fleet`, `records`, `pursuits`)
- `scripts/` — Automated polyglot setup, test & launch shell scripts

## Local Run
```bash
bash scripts/setup.sh
bash scripts/start.sh
```

### Run Polyglot Tools Individually
```bash
# Rust 3D physics + Nitrous & sand tests
cd engine-rust && cargo test

# Go 3D telemetry, fleet & records tests
cd server-go && go test ./...

# C 3D Florida map, arch, traffic signals & seagulls generator
./tools-c/mapgen | head -c 300

# C++17 VCPD Nitrous pursuit pathfinder
./tools-cpp/pathfinder --from 1,1 --to 7,4 --nitro --time-sec 12 --json

# C# Florida Operations Admin CLI
cd tools-csharp && dotnet run -- summary
```

---

<strong>A Sabtain Ali Production</strong>