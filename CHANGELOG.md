# Changelog

All notable changes to Leonida Vice will be documented in this file.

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
