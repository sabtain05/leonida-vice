import React, { useEffect, useRef, useState } from 'react';
import { LeonidaLogo } from './components/LeonidaLogo';
import { LeonidaEngine } from './engine/game';
import { HudSnapshot } from './engine/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const miniRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LeonidaEngine | null>(null);
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const eng = new LeonidaEngine(canvasRef.current, setHud);
    eng.attachMinimap(miniRef.current);
    engineRef.current = eng;
    eng.start();
    return () => eng.destroy();
  }, []);

  useEffect(() => {
    if (engineRef.current && miniRef.current) {
      engineRef.current.attachMinimap(miniRef.current);
    }
  }, [hud?.paused]);

