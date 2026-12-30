import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const DATA_FILE = path.resolve(process.cwd(), 'leaderboard.json');

