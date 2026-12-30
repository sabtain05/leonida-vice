import React, { useEffect, useRef, useState } from 'react';
import { LeonidaLogo } from './components/LeonidaLogo';
import { LeonidaEngine } from './engine/game';
import { HudSnapshot } from './engine/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const miniRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LeonidaEngine | null>(null);
