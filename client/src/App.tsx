import React, { useEffect, useRef, useState } from 'react';
import { LeonidaEngine, PRESETS } from './engine/game';
import { HudSnapshot, PresetKey } from './engine/types';
import { LeonidaLogo } from './components/LeonidaLogo';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<LeonidaEngine | null>(null);
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState<HudSnapshot | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const eng = new LeonidaEngine(canvasRef.current, setHud);
    engineRef.current = eng;
    eng.start();
    return () => eng.destroy();
  }, []);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', fontFamily: 'system-ui, sans-serif' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />

      {hud && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ background: 'rgba(12,11,20,0.86)', border: '1px solid rgba(0,240,255,0.4)', borderRadius: 999, padding: '5px 12px', fontSize: 12, fontWeight: 700, color: '#00f0ff', width: 'fit-content' }}>
                {hud.fps} FPS • {PRESETS[hud.preset].label}
              </div>
              <div style={{ background: 'rgba(12,11,20,0.86)', borderLeft: '3px solid #ffb800', borderRadius: 10, padding: '8px 12px', maxWidth: 280 }}>
                <div style={{ fontSize: 10, color: '#ffb800', fontWeight: 800 }}>{hud.missionTag}</div>
                <div style={{ fontSize: 13, fontWeight: 800 }}>{hud.missionTitle}</div>
                <div style={{ fontSize: 11, color: '#b3a7c9' }}>{hud.missionDesc}</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
                <button type="button" onClick={() => engineRef.current?.cycleTime()} style={btnStyle}>Time: {hud.timeLabel}</button>
                <button type="button" onClick={() => setMuted(Boolean(engineRef.current?.toggleMute()))} style={btnStyle}>Audio: {muted ? 'Off' : 'On'}</button>
                <button type="button" onClick={() => engineRef.current?.setPaused(!hud.paused)} style={btnStyle}>Pause</button>
              </div>
              <div style={{ background: 'rgba(12,11,20,0.86)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 12, padding: '10px 14px', minWidth: 210 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900 }}>
                  <span style={{ color: '#4ade80', fontSize: 19 }}>${hud.cash.toLocaleString()}</span>
                  <span style={{ color: '#00f0ff', fontSize: 12 }}>{hud.clock}</span>
                </div>
                <div style={{ textAlign: 'right', color: '#ffb800', margin: '4px 0' }}>
                  {'★'.repeat(hud.wanted)}{'☆'.repeat(5 - hud.wanted)}
                </div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                  <span>{hud.weaponName}</span>
                  <span style={{ color: '#ffb800' }}>{hud.weaponAmmo}</span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div style={{ background: 'rgba(12,11,20,0.86)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 10, padding: '8px 14px', fontSize: 12, fontWeight: 800 }}>
              {hud.district}
            </div>
            <div style={{ background: 'rgba(12,11,20,0.86)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 12, padding: '8px 14px', textAlign: 'right' }}>
              <div style={{ fontSize: 22, fontWeight: 900 }}>{hud.gear} • {hud.speedKmh} KM/H</div>
              <div style={{ fontSize: 11, color: '#f472b6', fontWeight: 700 }}>{hud.vehicleName}</div>
            </div>
          </div>
        </div>
      )}

      {hud?.bannerVisible && (
        <div style={{ position: 'absolute', top: '20%', left: '50%', transform: 'translateX(-50%)', background: 'rgba(14,12,24,0.94)', border: '1px solid #ff2e93', borderRadius: 14, padding: '12px 24px', textAlign: 'center' }}>
          <div style={{ fontSize: 20, fontWeight: 900, color: '#ff2e93' }}>{hud.bannerTitle}</div>
          <div style={{ fontSize: 12, color: '#e6dcf7' }}>{hud.bannerSub}</div>
        </div>
      )}

      {hud?.paused && (
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(8,8,16,0.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 18 }}>
          <div style={{ width: '100%', maxWidth: 520, background: 'rgba(14,13,22,0.96)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: 20, padding: 26 }}>
            <div style={{ fontSize: 11, color: '#00f0ff', fontWeight: 800, letterSpacing: '0.2em' }}>POLYGLOT CROSS-PLATFORM EDITION</div>
            <h1 style={{ fontSize: 34, margin: '6px 0 8px', color: '#ff2e93' }}>LEONIDA VICE</h1>
            <p style={{ fontSize: 13, color: '#b3a7c9', marginBottom: 14 }}>React + TypeScript Client • Rust Physics • Go Telemetry • Node/Express API • C/C++/C# Tooling</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 16 }}>
              {(['low', 'balanced', 'ultra'] as PresetKey[]).map(k => (
                <button key={k} type="button" onClick={() => engineRef.current?.setPreset(k)} style={{ ...btnStyle, padding: 10, borderColor: hud.preset === k ? '#ff2e93' : 'rgba(255,255,255,0.2)' }}>
                  {PRESETS[k].label}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => engineRef.current?.setPaused(false)} style={{ width: '100%', padding: 14, border: 'none', borderRadius: 12, background: 'linear-gradient(90deg,#ff2e93,#ff7a3d)', color: '#fff', fontWeight: 900, fontSize: 15, cursor: 'pointer' }}>
              ENTER LEONIDA
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const btnStyle: React.CSSProperties = {
  background: 'rgba(14,13,22,0.88)',
  border: '1px solid rgba(255,255,255,0.22)',
  color: '#fff',
  borderRadius: 9,
  padding: '6px 10px',
  fontSize: 11,
  fontWeight: 700,
  cursor: 'pointer'
};