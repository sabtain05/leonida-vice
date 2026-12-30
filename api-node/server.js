import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const DATA_FILE = path.resolve(process.cwd(), 'leaderboard.json');

const HYPERCARS = [
  { id: 'chiron', name: 'Truffade Veyra Chiron', category: 'HYPERCAR • W16', topSpeedKmh: 373, accel: 64, style: 'hypercar', color: '#0b4fd6' },
  { id: 'revuelto', name: 'Pegassi Revuelto SVJ', category: 'HYPERCAR • V12', topSpeedKmh: 359, accel: 62, style: 'track', color: '#ff5a00' },
