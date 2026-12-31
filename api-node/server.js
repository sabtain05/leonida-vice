import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const DATA_FILE = path.resolve(process.cwd(), 'leaderboard.json');

const HYPERCARS = [
  { id: 'chiron', name: 'Truffade Veyra Chiron', category: 'HYPERCAR • W16', topSpeedKmh: 373, nitroTopKmh: 477, accel: 64, style: 'hypercar', color: '#0b4fd6', neonColor: '#38bdf8' },
  { id: 'revuelto', name: 'Pegassi Revuelto SVJ', category: 'HYPERCAR • V12', topSpeedKmh: 359, nitroTopKmh: 459, accel: 62, style: 'track', color: '#ff5a00', neonColor: '#facc15' },
  { id: 'jesko', name: 'Overflod Jesko Absolut', category: 'MEGACAR • V8 TT', topSpeedKmh: 386, nitroTopKmh: 494, accel: 66, style: 'hypercar', color: '#d8e0eb', neonColor: '#f59e0b' },
  { id: 'sf90', name: 'Grotti SF90 Stradale', category: 'SUPERCAR • HYBRID V8', topSpeedKmh: 338, nitroTopKmh: 432, accel: 58, style: 'supercar', color: '#dc1428', neonColor: '#facc15' },
  { id: 'p1gtr', name: 'Progen P1 GTR', category: 'HYPERCAR • TRACK', topSpeedKmh: 352, nitroTopKmh: 450, accel: 60, style: 'track', color: '#10b981', neonColor: '#f97316' },
  { id: 'gt3rs', name: 'Pfister Comet GT3 RS', category: 'SUPERCAR • FLAT-6', topSpeedKmh: 324, nitroTopKmh: 415, accel: 56, style: 'track', color: '#facc15', neonColor: '#ef4444' },
  { id: 'portofino', name: 'Enus Vice Spyder', category: 'LUXURY • DROP-TOP', topSpeedKmh: 304, nitroTopKmh: 389, accel: 50, style: 'convertible', color: '#ec4899', neonColor: '#ef4444' },
  { id: 'vcpd', name: 'VCPD Vice Interceptor', category: 'PURSUIT • HYPER', topSpeedKmh: 352, nitroTopKmh: 450, accel: 62, style: 'police', color: '#0f172a', neonColor: '#38bdf8' }
];

const FLORIDA_DISTRICTS = [
  { id: 'ocean-drive', name: 'OCEAN DRIVE', vibe: 'Art Deco Neon Hotels, WELCOME TO LEONIDA Arch & Exotic Showcase Strip', spawn: { x: 248, z: 4 } },
  { id: 'vice-beach', name: 'VICE BEACH SHORELINE', vibe: 'Golden Florida Sand, Circling Seagulls, Lifeguard Towers, Pier & Atlantic Yachts', spawn: { x: 292, z: 40 } },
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
    version: '3.0.0',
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
  const nitroRuns = scores.filter(s => Boolean(s.nitroUsed)).length;
  res.json({
    totalRuns: scores.length,
    topCash,
    topSpeedKmh,
    totalContracts,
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
  process.stdout.write(`leonida-vice-api v2.0 listening on http://localhost:${PORT}\n`);
});