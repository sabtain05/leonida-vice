import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const DATA_FILE = path.resolve(process.cwd(), 'leaderboard.json');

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
  res.json({ status: 'ok', service: 'leonida-vice-api', uptime: process.uptime() });
});

app.get('/api/leaderboard', (_req, res) => {
  const scores = readScores().sort((a, b) => b.cash - a.cash).slice(0, 20);
  res.json({ leaderboard: scores });
});

app.post('/api/score', (req, res) => {
  const player = String(req.body?.player || 'Anonymous').trim().slice(0, 24);
  const cash = Math.max(0, Math.floor(Number(req.body?.cash || 0)));
  const missions = Math.max(0, Math.floor(Number(req.body?.missions || 0)));
  const entry = { id: Date.now(), player, cash, missions, timestamp: new Date().toISOString() };
  const scores = readScores();
  scores.push(entry);
  scores.sort((a, b) => b.cash - a.cash);
  writeScores(scores.slice(0, 50));
  res.status(201).json({ saved: entry });
});

app.listen(PORT, () => {
  process.stdout.write(`leonida-vice-api listening on http://localhost:${PORT}\n`);
});