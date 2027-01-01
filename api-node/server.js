import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const DATA_FILE = path.resolve(process.cwd(), 'leaderboard.json');

const HYPERCARS = [
  { id: 'thrax', name: 'Truffade Thrax', category: 'HYPERCAR • W16', topSpeedKmh: 373, nitroTopKmh: 477, accel: 64, style: 'hypercar', color: '#0b4fd6', neonColor: '#38bdf8' },
  { id: 'zentorno', name: 'Pegassi Zentorno', category: 'HYPERCAR • V12', topSpeedKmh: 366, nitroTopKmh: 468, accel: 63, style: 'track', color: '#1e222b', neonColor: '#ff5a00' },
  { id: 'omaggio', name: 'Grotti Turismo Omaggio', category: 'SUPERCAR • V8 TT', topSpeedKmh: 348, nitroTopKmh: 446, accel: 60, style: 'supercar', color: '#dc1428', neonColor: '#facc15' },
  { id: 'entitymt', name: 'Overflod Entity MT', category: 'MEGACAR • V8 TT', topSpeedKmh: 386, nitroTopKmh: 494, accel: 66, style: 'hypercar', color: '#dbe3ee', neonColor: '#f59e0b' },
  { id: 'emerus', name: 'Progen Emerus', category: 'HYPERCAR • TRACK', topSpeedKmh: 362, nitroTopKmh: 463, accel: 62, style: 'track', color: '#f97316', neonColor: '#22d3ee' },
  { id: 'comets2', name: 'Pfister Comet S2 Cabrio', category: 'SPORTS • FLAT-6', topSpeedKmh: 324, nitroTopKmh: 415, accel: 56, style: 'convertible', color: '#2dd4bf', neonColor: '#ef4444' },
  { id: 'coquette', name: 'Invetero Coquette D10', category: 'SUPERCAR • V8', topSpeedKmh: 342, nitroTopKmh: 437, accel: 58, style: 'supercar', color: '#facc15', neonColor: '#ef4444' },
  { id: 'hellfire', name: 'Bravado Gauntlet Hellfire', category: 'MUSCLE • SUPERCHARGED', topSpeedKmh: 331, nitroTopKmh: 424, accel: 61, style: 'muscle', color: '#7c3aed', neonColor: '#f43f5e' },
  { id: 'cheetah', name: 'Declasse Cheetah Classic', category: 'CLASSIC • FLAT-12', topSpeedKmh: 328, nitroTopKmh: 420, accel: 55, style: 'classic', color: '#f4f6f9', neonColor: '#ff3b9a' },
  { id: 'vcpd', name: 'VCPD Vice Interceptor', category: 'PURSUIT • INTERCEPTOR', topSpeedKmh: 362, nitroTopKmh: 463, accel: 63, style: 'police', color: '#0f172a', neonColor: '#38bdf8' }
];

const FLORIDA_DISTRICTS = [
  { id: 'ocean-drive', name: 'OCEAN DRIVE', vibe: 'Art Deco Neon Hotels, WELCOME TO LEONIDA Arch & 10-Car GTA Showcase Strip', spawn: { x: 248, z: 4 } },
  { id: 'vice-beach', name: 'VICE BEACH SHORELINE', vibe: 'Contoured Golden Sand Dunes, Circling Seagulls, Lifeguard Towers, Pier & Atlantic Yachts', spawn: { x: 292, z: 40 } },
  { id: 'brickell', name: 'BRICKELL DOWNTOWN', vibe: 'Emissive Glass Skyscrapers, Animated Signals & High-Speed Avenues', spawn: { x: -42, z: -84 } },
  { id: 'port-leonida', name: 'PORT LEONIDA', vibe: 'Coastal Industrial Causeways & Night Drift Circuits', spawn: { x: -84, z: 168 } }
];

const FLORIDA_CONTRACTS = [
  { id: 'ocean-run', kind: 'checkpoint', title: 'Ocean Drive Hyper Run', target: 'Brickell Beacon (-168, -168)', reward: 2500 },
  { id: 'speed-trap', kind: 'speed', title: 'Vice Beach Speed Trap', target: '320 KM/H on Ocean Drive', reward: 3000 },
  { id: 'drift-king', kind: 'drift', title: 'Sunset Drift King', target: '3.0s continuous handbrake drift', reward: 3200 },
  { id: 'nitro-blitz', kind: 'nitro', title: 'Coastal Nitro Blitz', target: '360 KM/H while boosting Nitrous', reward: 4000 },
  { id: 'port-express', kind: 'checkpoint', title: 'Port Leonida Express', target: 'Port Beacon (-84, 168)', reward: 3500 }
];

app.use(cors());
app.use(express.json());

function readScores() {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeScores(scores) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(scores, null, 2), 'utf8');
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'leonida-vice-api',
    version: '4.0.0',
    world: 'Florida 3D Open World',
    radio: 'Vice FM 98.4',
    uptime: Math.round(process.uptime())
  });
});

app.get('/api/hypercars', (_req, res) => {
  res.json({ count: HYPERCARS.length, hypercars: HYPERCARS });
});

app.get('/api/districts', (_req, res) => {
  res.json({ count: FLORIDA_DISTRICTS.length, districts: FLORIDA_DISTRICTS });
});

app.get('/api/contracts', (_req, res) => {
  res.json({ count: FLORIDA_CONTRACTS.length, contracts: FLORIDA_CONTRACTS });
});

app.get('/api/leaderboard', (_req, res) => {
  const scores = readScores().sort((a, b) => b.cash - a.cash).slice(0, 25);
  res.json({ leaderboard: scores });
});

app.get('/api/stats', (_req, res) => {
  const scores = readScores();
  const topCash = scores.reduce((m, s) => Math.max(m, s.cash || 0), 0);
  const topSpeedKmh = scores.reduce((m, s) => Math.max(m, s.topSpeedKmh || 0), 0);
  const totalContracts = scores.reduce((sum, s) => sum + (s.missions || 0), 0);
  const totalCrashes = scores.reduce((sum, s) => sum + (s.crashes || 0), 0);
  const nitroRuns = scores.filter(s => Boolean(s.nitroUsed)).length;
  res.json({
    totalRuns: scores.length,
    topCash,
    topSpeedKmh,
    totalContracts,
    totalCrashes,
    nitroRuns,
    featuredHypercars: HYPERCARS.length,
    activeContracts: FLORIDA_CONTRACTS.length
  });
});

app.post('/api/score', (req, res) => {
  const player = String(req.body?.player || 'Anonymous').trim().slice(0, 24) || 'Anonymous';
  const cash = Math.max(0, Math.floor(Number(req.body?.cash || 0)));
  const missions = Math.max(0, Math.floor(Number(req.body?.missions || 0)));
  const topSpeedKmh = Math.max(0, Math.min(520, Math.floor(Number(req.body?.topSpeedKmh || 0))));
  const wanted = Math.max(0, Math.min(5, Math.floor(Number(req.body?.wanted || 0))));
  const crashes = Math.max(0, Math.floor(Number(req.body?.crashes || 0)));
  const vehicle = String(req.body?.vehicle || 'ON FOOT').trim().slice(0, 36);
  const district = String(req.body?.district || 'OCEAN DRIVE').trim().slice(0, 32);
  const nitroUsed = Boolean(req.body?.nitroUsed);
  const underglowOn = Boolean(req.body?.underglowOn);

  const entry = {
    id: Date.now(),
    player,
    cash,
    missions,
    topSpeedKmh,
    wanted,
    crashes,
    vehicle,
    district,
    nitroUsed,
    underglowOn,
    timestamp: new Date().toISOString()
  };
  const scores = readScores();
  scores.push(entry);
  scores.sort((a, b) => b.cash - a.cash);
  writeScores(scores.slice(0, 60));
  res.status(201).json({ saved: entry });
});

app.listen(PORT, () => {
  process.stdout.write(`leonida-vice-api v4.0 listening on http://localhost:${PORT}\n`);
});