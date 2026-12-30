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

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', fontFamily: "'Inter', system-ui, -apple-system, sans-serif", userSelect: 'none' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />

      {hud && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <div style={pillStyle}>{hud.fps} FPS</div>
                <div style={{ ...pillStyle, color: '#fde68a' }}>FLORIDA • {hud.district}</div>
              </div>
