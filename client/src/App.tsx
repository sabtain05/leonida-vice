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
    <div style={{ position: 'relative', width: '100vw', height: '100vh', overflow: 'hidden', fontFamily: 'system-ui, sans-serif' }}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />

      {hud && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', padding: 14, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ background: 'rgba(12,11,20,0.86)', border: '1px solid rgba(0,240,255,0.4)', borderRadius: 999, padding: '5px 12px', fontSize: 12, fontWeight: 700, color: '#00f0ff', width: 'fit-content' }}>
                {hud.fps} FPS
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
              <div style={{ background: 'rgba(12,11,20,0.86)', border: '1px solid rgba(255,255,255,0.16)', borderRadius: 12, padding: '10px 14px', minWidth: 215 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 900 }}>
                  <span style={{ color: '#4ade80', fontSize: 19 }}>${hud.cash.toLocaleString()}</span>
                  <span style={{ color: '#00f0ff', fontSize: 12 }}>{hud.clock}</span>
                </div>
                <div style={{ textAlign: 'right', color: '#ffb800', margin: '4px 0' }}>
                  {'★'.repeat(hud.wanted)}{'☆'.repeat(5 - hud.wanted)}
                </div>
                <div style={{ height: 7, background: 'rgba(255,255,255,0.12)', borderRadius: 99, overflow: 'hidden', marginBottom: 4 }}>
                  <div style={{ height: '100%', width: `${hud.hp}%`, background: 'linear-gradient(90deg,#dc2626,#ef4444)' }} />
                </div>
                <div style={{ height: 7, background: 'rgba(255,255,255,0.12)', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${hud.armor}%`, background: 'linear-gradient(90deg,#0284c7,#38bdf8)' }} />
                </div>
                <div style={{ fontSize: 12, display: 'flex', justifyContent: 'space-between', marginTop: 7 }}>
                  <span>{hud.weaponName}</span>
                  <span style={{ color: '#ffb800' }}>{hud.weaponAmmo}</span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div style={{ position: 'relative', width: 152, height: 152, borderRadius: 14, border: '2px solid rgba(255,255,255,0.35)', overflow: 'hidden', background: '#090c16' }}>
              <canvas ref={miniRef} width={152} height={152} style={{ width: '100%', height: '100%', display: 'block' }} />
              <div style={{ position: 'absolute', bottom: 5, left: 5, right: 5, textAlign: 'center', background: 'rgba(10,10,16,0.85)', borderRadius: 6, padding: '2px 6px', fontSize: 10, fontWeight: 800 }}>
                {hud.district}
              </div>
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
          <div style={{ width: '100%', maxWidth: 420, background: 'rgba(14,13,22,0.96)', border: '1px solid rgba(255,255,255,0.18)', borderRadius: 20, padding: '30px 26px', textAlign: 'center' }}>
            <LeonidaLogo />
            <button type="button" onClick={() => engineRef.current?.setPaused(false)} style={{ width: '100%', marginTop: 10, padding: 14, border: 'none', borderRadius: 12, background: 'linear-gradient(90deg,#ff2e93,#ff7a3d)', color: '#fff', fontWeight: 900, fontSize: 15, letterSpacing: '0.08em', cursor: 'pointer' }}>
              {hud.gameOver ? 'RESPAWN AT VICE BEACH' : 'ENTER LEONIDA'}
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