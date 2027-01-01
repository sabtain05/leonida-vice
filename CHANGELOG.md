# Changelog

All notable changes to Leonida Vice will be documented in this file.

## [01-01-2027] — GTA V & VI Exotic Fleet, Exact Beach Elevation, Traffic Braking & Crash System (v4.0)

### Added
- **10 GTA V & VI-Inspired Sculpted Vehicles (`client/src/engine/vehicles.ts`)**:
  - Expanded fleet with multi-part sculpted bodywork, dark recessed wheel arches, articulated damageable hoods, cabin interiors (seats, roll hoops, steering wheel), twin-plenum rear engine bays, LED light signatures, and `"VICE 6"` license plates: **Truffade Thrax**, **Pegassi Zentorno**, **Grotti Turismo Omaggio**, **Overflod Entity MT**, **Progen Emerus**, **Pfister Comet S2 Cabrio**, **Invetero Coquette D10**, **Bravado Gauntlet Hellfire**, **Declasse Cheetah Classic**, and **VCPD Vice Interceptor**
- **Exact Beach & Boardwalk Terrain Elevation (`client/src/engine/world.ts`, `game.ts`)**:
  - Added shared `getGroundHeight(x, z)` and `getGroundSlope(x, z, angle)` terrain alignment so vehicles, pedestrians, lifeguard towers, and beach umbrellas sit flush on top of the boardwalk and contoured Vice Beach sand dunes without ever sinking
- **Traffic Head-On Avoidance, Solid Car-to-Car Collisions & Crash System (`client/src/engine/game.ts`, `types.ts`, `App.tsx`)**:
  - Added forward & head-on obstacle detection so oncoming NPC traffic brakes to a full stop instead of passing through other cars
  - Added oriented dual-sphere solid vehicle-to-vehicle collision separation and momentum deflection
  - Added full crash damage mechanics: impact sparks, flying paint/metal debris, camera shock, progressive hood bend, engine smoke (<65% HP), hood fire embers (<35% HP), fiery explosions & charred wrecks at 0% HP, HUD `BODY` integrity bar, crash counter, and quick `$250` repair (`K`)
- **100% Comment-Free Codebase & Polyglot v4.0 Sync**:
  - Removed all source comments across every language folder
  - `engine-rust/` (v0.4.0): Added `sample_ground_height`, `has_forward_traffic_obstacle`, `resolve_car_to_car_collision`, and 7/7 passing unit tests
  - `server-go/` (v4.0): Added vehicle integrity, wreck status, and crash totals to telemetry, `/api/fleet`, `/api/records`, and tests
  - `api-node/` (v4.0): Synced 10-car GTA V & VI exotic catalog and crash tracking stats
  - `tools-c/`: Added `sandElevationProfile` and exact ground-height coordinates on palms & lifeguard towers
  - `tools-cpp/`: Added `--avoid-wrecks` routing option for VCPD pursuit pathfinding
  - `tools-csharp/`: Added vehicle body HP, wreck count, and total crashes reporting in CLI v4

## [31-12-2026] — Nitrous, Neon Vice Night, Vice FM & Polyglot v3.0

### Added
- **Neon Vice Night Overhaul & Vehicle Lighting (`client/src/engine/world.ts`, `vehicles.ts`, `game.ts`)**:
  - Luminous indigo twilight sky, emissive glowing Brickell skyscraper windows, warm streetlight ground illumination pools, dynamic `THREE.SpotLight` player headlight beam, dual road projection cones, and toggleable additive **Neon Underglow** (`U`)
- **Hypercar Nitrous Boost, Beach Sand FX & Audio (`client/src/engine/game.ts`, `audio.ts`, `App.tsx`)**:
  - Rechargeable **NITRO** boost (`Shift` while driving, faster recharge while drifting) with `+28%` top speed, twin cyan/violet exhaust afterburner flames, FOV widen, camera vibration, and turbo audio
  - Golden sand tire-dust plumes & sand traction drag when driving on Vice Beach
  - Procedural **Vice FM 98.4** synthwave radio (`R`) and dual-tone car horn / VCPD siren chirp (`H`)
- **Living Florida Landmarks & 5 Rotating Contracts (`world.ts`, `game.ts`, `types.ts`)**:
  - Illuminated **`WELCOME TO LEONIDA`** Ocean Drive landmark arch (`512px` neon marquee), 9 animated intersection traffic signal gantries, and 10 circling flapping coastal seagulls over Vice Beach
  - 5 rotating Florida contracts (Ocean Drive Hyper Run, Vice Beach Speed Trap 320+ KM/H, Sunset Drift King 3.0s, Coastal Nitro Blitz 360+ KM/H, Port Leonida Express) with live HUD progress bar, district entry toasts, and personal Top Speed badge
- **Polyglot Stack Sync (v3.0)**:
  - `engine-rust/` (v0.3.0): Added Nitrous boost, drift nitro recharge, Vice Beach sand traction drag, and 2 new unit tests (`6/6` passing)
  - `server-go/` (v3.0): Extended telemetry with Nitrous, Neon Underglow, Vice FM, drift duration, and contract progress; added `/api/records` endpoint and updated unit tests
  - `api-node/` (v3.0): Added `/api/contracts`, Nitrous top speed & neon colors on `/api/hypercars`, Vice FM metadata, and `nitroRuns` analytics on `/api/stats`
  - `tools-c/`: Added `WELCOME TO LEONIDA` arch, 9 intersection traffic signals, emissive skyscraper metadata, and 10 circling seagulls to `mapgen.c`
  - `tools-cpp/`: Added traffic signal phase timing (`--time-sec`) and Nitrous straightaway routing (`--nitro`) with ETA calculation to `pathfinder.cpp`
  - `tools-csharp/`: Added `contracts` and `records` CLI commands plus live N2O/Neon/Vice FM telemetry display in `program.cs`

## [30-12-2026] — Realistic 3D Florida Open World & Polyglot v2.0

### Added
- **Realistic 3D Florida Environment (`client/src/engine/world.ts`, `textures.ts`)**:
  - Physical atmospheric sky dome (`Sky`) with live PMREM reflections, `ACESFilmicToneMapping`, soft player-tracking shadows, and 4 Time-of-Day presets (Miami Golden Hour, Tropical Noon, Neon Vice Night, Florida Dawn)
  - Custom animated Atlantic Ocean shader with turquoise-to-deep water gradients, wave ripples, sun specular shimmer, and breaking shoreline surf foam
  - Ocean Drive Art Deco hotels with glowing neon signs, Brickell Downtown reflective glass skyscrapers with aviation beacons, swaying curved Florida palm trees with coconuts, Vice Beach lifeguard towers, wooden marina pier, and bobbing luxury yachts
- **Sculpted Realistic Supercars & Hypercars (`client/src/engine/vehicles.ts`)**:
  - Beveled aerodynamic bodies, dark-tinted glass canopies, clearcoat metallic paint, carbon-fiber splitters/diffusers/wings, quad exhausts, steering multi-spoke alloy wheels with colored brake calipers, soft AO contact shadows, drift smoke, and gear-shift exhaust flame pops
  - Exotic Florida fleet: Truffade Veyra Chiron, Pegassi Revuelto SVJ, Overflod Jesko Absolut, Grotti SF90 Stradale, Progen P1 GTR, Pfister Comet GT3 RS, Enus Vice Spyder, and VCPD Vice Interceptor
- **Articulated Realistic Florida Pedestrians (`client/src/engine/characters.ts`)**:
  - Anatomically proportioned smooth 3D humans with jointed hips, knees, shoulders, elbows, diverse outfits, hair styles, sunglasses, and natural walking/sprinting/fleeing crowd AI
- **Upgraded HUD & Camera (`client/src/App.tsx`, `client/src/engine/game.ts`, `types.ts`)**:
  - Smooth third-person follow camera with dynamic hypercar speed FOV, right-drag orbit, Chase/Wide/Hood views (`C`), hypercar summon (`V`), digital RPM tachometer, and radar minimap
- **Polyglot Stack Upgrades (v2.0)**:
  - `engine-rust/` (v0.2.0): Added 3D Florida building collision (`resolve_entity_building_3d`), 6-speed hypercar aerodynamic & drift physics (`step_hypercar_physics`), exhaust backfire detection, Atlantic ocean wave sampler (`sample_ocean_wave`), and unit tests
  - `server-go/`: Upgraded to 3D telemetry (`x, y, z, heading, speedKmh, gear, rpmRatio, vehicle, district, timeOfDay`), added `/api/fleet` and `/api/pursuits` VCPD dispatch endpoints plus `main_test.go`
  - `api-node/`: Added `/api/hypercars`, `/api/districts`, `/api/stats`, and enriched `/api/leaderboard` + `/api/score` with top speed, vehicle, district, and wanted stars
  - `tools-c/`: Upgraded `mapgen.c` to generate realistic 3D Florida city blocks, Art Deco hotels, skyscrapers, curved palms, lifeguard towers, pier, and yachts matching `world.ts`
  - `tools-cpp/`: Upgraded `pathfinder.cpp` to weighted 3D Florida avenue A* routing with traffic costs, turn penalties, district labels, and `--from`/`--to`/`--json` CLI flags
  - `tools-csharp/`: Upgraded `program.cs` into a multi-command Florida Operations CLI (`summary`, `leaderboard`, `hypercars`, `fleet`, `pursuits`)
  - `scripts/`: Updated `setup.sh` and `start.sh` to build, test, and launch all 7 polyglot modules

## [09-12-2026]

### Added
- React + TypeScript 2.5D open-world action-driving client (`client/`)
- Procedural Web Audio ballistic, 4-gear vehicle, tire-drift, fire, and ocean sound engine
- Rust collision and drift physics library (`engine-rust/`)
- Go real-time player telemetry server (`server-go/`)
- Node.js + Express.js leaderboard REST API (`api-node/`)
- C procedural city generator (`tools-c/`)
- C++17 pursuit A* pathfinder (`tools-cpp/`)
- C# (.NET 8) leaderboard admin CLI (`tools-csharp/`)
- Cross-platform setup and launch shell scripts (`scripts/`)
- Vercel production deployment configuration (`vercel.json`)